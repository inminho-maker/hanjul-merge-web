// 동물 디펜스 규칙 (화면·저장소 무관). 좌표는 논리 크기(ARENA) 기준이고 화면은 비율만 맞춰 그린다.
// rng 는 0 이상 1 미만의 수를 돌려주는 함수. 넘기지 않으면 Math.random.
const R=rng=>(rng?rng():Math.random());
const pickOne=(arr,rng)=>arr[Math.floor(R(rng)*arr.length)];

export const DEF={
 COLS:6,ROWS:5,                 // 유닛을 놓는 사각형 칸
 ARENA:{W:360,H:330},           // 논리 크기
 TRACK:26,                      // 바깥 길 폭 (적이 도는 길)
 CAP_BASE:20,                   // 유닛 상한 기본값. 스테이지(웨이브) 하나 막을 때마다 +1
 WAVE_SEC:30,                   // 웨이브 간격
 SPAWN_PER_SEC:2,               // 웨이브 중 적 등장 속도
 LIMIT:60,                      // 살아 있는 적이 이 수가 되면 끝
 START_GOLD:120,
 DRAW_BASE:20,DRAW_STEP:1,      // 뽑기 값: 기본 + 뽑은 횟수×증가분
 SELL_RATE:0.5,                 // 판매 시 투자액 회수 비율
 MAX_TIER:5,
 TIER_DMG:3.6,                  // 합성 1단계당 공격력 배수 (3마리 합보다 좋다)
 TIER_RATE:1.1,TIER_RANGE:8,
 UPGRADE_BASE:30,UPGRADE_STEP:25,UPGRADE_DMG:0.2,  // 동물별 강화: 값 = BASE+STEP×단계, 단계당 공격력 +20%
 BOSS_EVERY:5,
 HP_BASE:12,HP_GROWTH:1.26,         // 적 체력 = HP_BASE × HP_GROWTH^(웨이브-1). 봇 기준 끝 웨이브 중앙 22, 약 9분 (2026-12-02 1.22→1.26)
 INCOME_PER_SEC:0.5,               // 기본 수입(초당 골드). 골드 0으로 멍하니 기다리는 구간을 없앤다
};
// 동물별 특화. 숫자 키는 동물 단계(그림 파일 번호)와 같다.
export const KINDS={
 1:{name:'병아리',role:'속사',desc:'아주 빠르게 콕콕',dmg:4,rate:3,range:70},
 2:{name:'햄스터',role:'쌍발',desc:'한 번에 둘을 때려요',dmg:5,rate:1.4,range:85,targets:2},
 4:{name:'토끼',role:'저격',desc:'멀리 있는 적도 맞혀요',dmg:16,rate:0.8,range:160},
 5:{name:'고양이',role:'강타',desc:'느리지만 한 방이 커요',dmg:34,rate:0.5,range:90},
 6:{name:'여우',role:'둔화',desc:'맞은 적이 느려져요',dmg:4,rate:1.2,range:95,slow:0.5,slowSec:1.5},
 8:{name:'강아지',role:'범위',desc:'주변 적도 같이 맞아요',dmg:8,rate:0.9,range:90,splash:42},
};
export const KIND_IDS=Object.keys(KINDS).map(Number);
export const ENEMY_LOOKS=[10,11,12,13,14,15,16];

/* ---------- 좌표 ---------- */
export function cellCenter(col,row){const {W,H}=DEF.ARENA,T=DEF.TRACK;const cw=(W-T*2)/DEF.COLS,ch=(H-T*2)/DEF.ROWS;return {x:T+cw*(col+0.5),y:T+ch*(row+0.5)};}
export function cellAt(x,y){const {W,H}=DEF.ARENA,T=DEF.TRACK;if(x<T||y<T||x>W-T||y>H-T)return null;const cw=(W-T*2)/DEF.COLS,ch=(H-T*2)/DEF.ROWS;return {col:Math.min(DEF.COLS-1,Math.floor((x-T)/cw)),row:Math.min(DEF.ROWS-1,Math.floor((y-T)/ch))};}
// 바깥 길: 사각형 둘레를 시계 방향으로 돈다. t 는 0 이상 둘레 미만.
export const trackLength=()=>{const {W,H}=DEF.ARENA,T=DEF.TRACK/2;return 2*(W-2*T)+2*(H-2*T);};
export function trackPos(t){const {W,H}=DEF.ARENA,T=DEF.TRACK/2;const w=W-2*T,h=H-2*T,P=2*w+2*h;let s=((t%P)+P)%P;if(s<w)return {x:T+s,y:T};s-=w;if(s<h)return {x:W-T,y:T+s};s-=h;if(s<w)return {x:W-T-s,y:H-T};s-=w;return {x:T,y:H-T-s};}

/* ---------- 유닛 능력치 ---------- */
export function unitStats(unit,mods={}){
 const base=KINDS[unit.kind];const g=mods.global||{},k=(mods.kinds||{})[unit.kind]||{};const up=(mods.upgrades||{})[unit.kind]||0;
 const tier=unit.tier||1;
 const dmg=base.dmg*Math.pow(DEF.TIER_DMG,tier-1)*(1+DEF.UPGRADE_DMG*up)*(g.dmg||1)*(k.dmg||1);
 const rate=base.rate*Math.pow(DEF.TIER_RATE,tier-1)*(g.rate||1)*(k.rate||1);
 const range=(base.range+DEF.TIER_RANGE*(tier-1))*(g.range||1)*(k.range||1);
 return {dmg,rate,range,targets:base.targets||1,splash:base.splash||0,slow:base.slow?Math.max(0.2,base.slow*(g.slow||1)):0,slowSec:base.slowSec||0,dps:dmg*rate*(base.targets||1)};
}
export const drawCost=state=>DEF.DRAW_BASE+DEF.DRAW_STEP*state.draws;
export const unitCap=state=>DEF.CAP_BASE+state.cleared+(state.mods.capBonus||0);
export const upgradeCost=(state,kind)=>DEF.UPGRADE_BASE+DEF.UPGRADE_STEP*((state.mods.upgrades||{})[kind]||0);
export const sellValue=unit=>Math.floor(unit.invest*DEF.SELL_RATE);

/* ---------- 웨이브 ---------- */
export function waveSpec(wave){const boss=wave%DEF.BOSS_EVERY===0;const hp=Math.round(DEF.HP_BASE*Math.pow(DEF.HP_GROWTH,wave-1));return {count:10+wave*2,hp,speed:34+Math.min(26,wave*1.5),gold:1+Math.floor(wave/4),boss,bossHp:hp*25,bossGold:15+wave*3,clearBonus:10+wave*3};}

/* ---------- 웨이브 선택지 ---------- */
export const CHOICES={
 dmg_all:{text:'모든 동물 공격력 +12%',apply:m=>{m.global.dmg*=1.12;}},
 rate_all:{text:'모든 동물 공격 속도 +10%',apply:m=>{m.global.rate*=1.10;}},
 range_all:{text:'모든 동물 사거리 +8%',apply:m=>{m.global.range*=1.08;}},
 gold_plus:{text:'적 처치 골드 +1',apply:m=>{m.goldBonus=(m.goldBonus||0)+1;}},
 cap_plus:{text:'동물 상한 +2',apply:m=>{m.capBonus=(m.capBonus||0)+2;}},
 slow_more:{text:'여우 둔화 더 강하게',apply:m=>{m.global.slow=(m.global.slow||1)*0.8;}},
 gold_now:{text:'지금 골드 +60',apply:(m,s)=>{s.gold+=60;}},
};
for(const k of KIND_IDS){CHOICES['dmg_'+k]={text:KINDS[k].name+' 공격력 +30%',kind:k,apply:m=>{m.kinds[k].dmg*=1.3;}};CHOICES['rate_'+k]={text:KINDS[k].name+' 공격 속도 +25%',kind:k,apply:m=>{m.kinds[k].rate*=1.25;}};}
export function rollChoices(state,rng){const owned=new Set(state.units.map(u=>u.kind));const pool=Object.keys(CHOICES).filter(id=>{const c=CHOICES[id];if(c.kind&&!owned.has(c.kind))return false;if(id==='slow_more'&&!owned.has(6))return false;return true;});const out=[];while(out.length<3&&pool.length){const i=Math.floor(R(rng)*pool.length);out.push(pool.splice(i,1)[0]);}return out;}

/* ---------- 상태 ---------- */
export function defenseNew(rng){
 const kinds={};for(const k of KIND_IDS)kinds[k]={dmg:1,rate:1,range:1};
 return {gold:DEF.START_GOLD,wave:0,waveTimer:12,spawn:null,enemies:[],units:[],shots:[],kills:0,draws:0,cleared:0,nextId:1,time:0,over:false,choice:null,
  mods:{global:{dmg:1,rate:1,range:1,slow:1},kinds,upgrades:{},goldBonus:0,capBonus:0},waveAlive:0};
}
const emptyCells=state=>{const used=new Set(state.units.map(u=>u.col+','+u.row));const out=[];for(let r=0;r<DEF.ROWS;r++)for(let c=0;c<DEF.COLS;c++)if(!used.has(c+','+r))out.push({col:c,row:r});return out;};
export const unitAt=(state,col,row)=>state.units.find(u=>u.col===col&&u.row===row)||null;

/* ---------- 행동 ---------- */
export function defenseDraw(state,rng){
 if(state.over)return {ok:false,reason:'over'};const cost=drawCost(state);if(state.gold<cost)return {ok:false,reason:'gold',cost};
 if(state.units.length>=unitCap(state))return {ok:false,reason:'cap'};const cells=emptyCells(state);if(!cells.length)return {ok:false,reason:'full'};
 const cell=pickOne(cells,rng);const kind=pickOne(KIND_IDS,rng);const unit={id:state.nextId,kind,tier:1,col:cell.col,row:cell.row,cd:0,invest:cost};
 return {ok:true,unit,state:{...state,gold:state.gold-cost,draws:state.draws+1,nextId:state.nextId+1,units:[...state.units,unit]}};
}
export function mergeGroups(state){const by={};for(const u of state.units){if(u.tier>=DEF.MAX_TIER)continue;const k=u.kind+':'+u.tier;(by[k]??=[]).push(u);}return Object.values(by).filter(g=>g.length>=3).map(g=>({kind:g[0].kind,tier:g[0].tier,ids:g.slice(0,3).map(u=>u.id)}));}
export function defenseMerge(state,unitId,rng){
 if(state.over)return {ok:false,reason:'over'};const groups=mergeGroups(state);if(!groups.length)return {ok:false,reason:'none'};
 let g=groups[0];if(unitId!=null){const u=state.units.find(x=>x.id===unitId);const found=u&&groups.find(x=>x.kind===u.kind&&x.tier===u.tier);if(found){g=found;if(!g.ids.includes(unitId)){g={...g,ids:[unitId,...g.ids.filter(i=>i!==unitId)].slice(0,3)};}}}
 const three=g.ids.map(id=>state.units.find(u=>u.id===id));const keep=three.find(u=>u.id===unitId)||three[0];
 const merged={id:state.nextId,kind:g.kind,tier:g.tier+1,col:keep.col,row:keep.row,cd:0,invest:three.reduce((n,u)=>n+u.invest,0)};
 return {ok:true,unit:merged,state:{...state,nextId:state.nextId+1,units:[...state.units.filter(u=>!g.ids.includes(u.id)),merged]}};
}
export function defenseSell(state,unitId){const u=state.units.find(x=>x.id===unitId);if(!u)return {ok:false};const gold=sellValue(u);return {ok:true,gold,state:{...state,gold:state.gold+gold,units:state.units.filter(x=>x.id!==unitId)}};}
export function defenseMove(state,unitId,col,row){const u=state.units.find(x=>x.id===unitId);if(!u||col<0||row<0||col>=DEF.COLS||row>=DEF.ROWS)return {ok:false};const other=unitAt(state,col,row);
 const units=state.units.map(x=>x.id===unitId?{...x,col,row}:other&&x.id===other.id?{...x,col:u.col,row:u.row}:x);return {ok:true,swapped:Boolean(other),state:{...state,units}};}
export function defenseUpgrade(state,kind){if(!KINDS[kind])return {ok:false};const cost=upgradeCost(state,kind);if(state.gold<cost)return {ok:false,reason:'gold',cost};const upgrades={...state.mods.upgrades,[kind]:(state.mods.upgrades[kind]||0)+1};return {ok:true,cost,state:{...state,gold:state.gold-cost,mods:{...state.mods,upgrades}}};}
export function defenseChoose(state,id){if(!state.choice||!state.choice.includes(id))return {ok:false};const c=CHOICES[id];const mods=structuredClone(state.mods);const next={...state,mods,choice:null};c.apply(mods,next);return {ok:true,state:next};}

/* ---------- 시뮬레이션 ---------- */
function startWave(state){const wave=state.wave+1,spec=waveSpec(wave);return {...state,wave,waveTimer:DEF.WAVE_SEC,spawn:{left:spec.count+(spec.boss?1:0),acc:0,spec,bossLeft:spec.boss?1:0},waveAlive:0};}
export function defenseStep(state,dt,rng){
 if(state.over||state.choice)return {state,events:[]};
 const events=[];let s={...state,enemies:state.enemies.map(e=>({...e})),units:state.units.map(u=>({...u})),shots:state.shots.filter(sh=>sh.life>0).map(sh=>({...sh,life:sh.life-dt}))};
 s.time+=dt;s.waveTimer-=dt;if(DEF.INCOME_PER_SEC>0)s.gold+=DEF.INCOME_PER_SEC*dt;if(s.waveTimer<=0){s=startWave(s);events.push({type:'wave',wave:s.wave,boss:s.spawn.spec.boss});}
 // 적 등장
 if(s.spawn&&s.spawn.left>0){s.spawn={...s.spawn,acc:s.spawn.acc+dt*DEF.SPAWN_PER_SEC};while(s.spawn.acc>=1&&s.spawn.left>0){s.spawn.acc-=1;s.spawn.left--;const spec=s.spawn.spec;const boss=s.spawn.bossLeft>0&&s.spawn.left===0;if(boss)s.spawn.bossLeft=0;
   s.enemies.push({id:s.nextId++,hp:boss?spec.bossHp:spec.hp,maxHp:boss?spec.bossHp:spec.hp,speed:boss?spec.speed*0.7:spec.speed,t:0,gold:boss?spec.bossGold:spec.gold,boss,slow:0,look:ENEMY_LOOKS[(s.wave+(boss?3:0))%ENEMY_LOOKS.length],wave:s.wave});s.waveAlive++;}}
 // 적 이동
 const P=trackLength();for(const e of s.enemies){const mult=e.slow>0?e.slowMult:1;e.t+=e.speed*mult*dt;if(e.t>=P){e.t-=P;e.laps=(e.laps||0)+1;}if(e.slow>0)e.slow-=dt;}
 // 유닛 공격: 사거리 안에서 가장 앞선(둘레 진행이 큰) 적부터
 const pos=e=>trackPos(e.t);const dead=new Set();
 for(const u of s.units){u.cd-=dt;if(u.cd>0)continue;const st=unitStats(u,s.mods);const c=cellCenter(u.col,u.row);
  const inRange=s.enemies.filter(e=>!dead.has(e.id)&&e.hp>0).map(e=>({e,p:pos(e)})).filter(o=>Math.hypot(o.p.x-c.x,o.p.y-c.y)<=st.range).sort((a,b)=>(b.e.t+(b.e.laps||0)*P)-(a.e.t+(a.e.laps||0)*P));
  if(!inRange.length)continue;u.cd=1/st.rate;
  for(const {e,p} of inRange.slice(0,st.targets)){s.shots.push({x:c.x,y:c.y,tx:p.x,ty:p.y,life:0.12,kind:u.kind});
   const hit=[e];if(st.splash)for(const o of inRange)if(o.e!==e&&Math.hypot(o.p.x-p.x,o.p.y-p.y)<=st.splash)hit.push(o.e);
   for(const h of hit){h.hp-=st.dmg;if(st.slow){h.slow=st.slowSec;h.slowMult=st.slow;}if(h.hp<=0&&!dead.has(h.id)){dead.add(h.id);const gold=h.gold+(s.mods.goldBonus||0);s.gold+=gold;s.kills++;events.push({type:'kill',x:p.x,y:p.y,gold,boss:h.boss});}}}}
 if(dead.size){s.enemies=s.enemies.filter(e=>!dead.has(e.id));}
 // 스테이지 통과: 이번 웨이브의 적을 다 내보냈고 살아 있는 적이 없으면
 if(s.spawn&&s.spawn.left===0&&s.enemies.length===0&&!s.spawn.cleared){s.spawn={...s.spawn,cleared:true};s.cleared++;s.gold+=s.spawn.spec.clearBonus;s.choice=rollChoices(s,rng);events.push({type:'clear',wave:s.wave,bonus:s.spawn.spec.clearBonus});}
 if(s.enemies.length>=DEF.LIMIT){s.over=true;events.push({type:'over'});}
 return {state:s,events};
}
export const defenseScore=state=>state.cleared*100+state.kills;
export function defenseSkipWait(state){if(state.spawn&&state.spawn.left>0)return state;return {...state,waveTimer:Math.min(state.waveTimer,0.01)};}
