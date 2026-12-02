// 한줄 합체: 게임 규칙 순수 로직 (화면·저장소와 무관). 문구 함수(mergeBoard 등)는 채팅용 v1 문구.
export const MERGE_MAX=9;         // 새 판은 정정된 9칸 기준. 기존 판의 max는 보존한다.
export const MERGE_SAFE_MOVES=6;   // 초반 보호: 이 수(0부터 셈)보다 앞에 놓이는 숫자는 2·4만
// 아이템은 되돌리기·제거·바꾸기·보관·꺼내기 각 5회로 시작 (2026-12-01 사용자 결정, '일단'). 이전: 3·3·3·2·2. 광고로 추가 없음. 2026-11-25 '공용 3 + 바꾸기 5'에서 바뀜 (결정기록)
export const MERGE_UNDOS=5;        // 한 판 되돌리기 횟수
export const MERGE_REMOVES=5;      // 한 판 블록 제거 횟수
export const MERGE_REROLLS=5;      // 한 판 미리보기 바꾸기 횟수
export const MERGE_STASHES=5;
export const MERGE_TAKES=5;
export const MERGE_CARD_REFRESH=5;
export const MERGE_DAILY_TRIES=3;
// 보충: 기준 이상 합체마다 선택권 1개. 다섯 종류에서 중복 없이 세 장을 뽑아 하나를 선택한다.
// 선택권이 남아 있으면 화면 입력을 막고 반드시 선택한다. 되돌리면 그 수에서 얻은 선택권·고른 아이템도 함께 사라진다.
export const MERGE_REFILL_FROM=64;      // 합체로 이 값 이상이 만들어질 때마다 보상 카드 1 (2026-12-02: 128 → 64)
export const MERGE_CARD_EVERY=50;       // 그와 별개로 합체 50번마다 보상 카드 1 (리듬 카드, 2026-12-02 추가 → 12-03 사용자 요청 30 → 50). 0이면 끔
export const MERGE_ITEM_MAX=10;         // 아이템 종류별 보유 상한. 상한인 종류는 보상 카드 선택지에 안 나오고, 전부 상한이면 카드도 안 나온다 (2026-12-03)
export const MERGE_REFILL_KINDS=['undo','remove','reroll','stash','take'];
const REFILL_FIELD={undo:'undos',remove:'removes',reroll:'rerolls',stash:'stashes',take:'takes'};
export const MERGE_BAG_MAX=10;
export const mergeLevel=n=>n>0?Math.log2(n):0;
// 이전 판의 점수와 숫자 순서는 그대로 유지한다.
export function mergeUpgrade(g){return {...g,merges:g.merges??0,bag:g.bag??[],stashes:g.stashes??1,takes:g.takes??1,...(g.prev?{prev:mergeUpgrade(g.prev)}:{})};}
export const mergeItemCount=(g,kind)=>g[REFILL_FIELD[kind]]??0;
export const mergeItemFull=(g,kind)=>mergeItemCount(g,kind)>=MERGE_ITEM_MAX;
function rewardChoices(g,count,rng){
 // 이미 쌓인 카드에서 상한에 닿은 종류를 빼고, 남은 종류가 없는 카드는 버린다
 const queue=[...(g.rewardChoices??Array.from({length:g.offers??0},()=>['undo','remove','reroll']))].map(c=>c.filter(k=>!mergeItemFull(g,k))).filter(c=>c.length);
 for(let i=0;i<count;i++){const pool=MERGE_REFILL_KINDS.filter(k=>!mergeItemFull(g,k)),choices=[];for(let j=0;j<3&&pool.length;j++)choices.push(pool.splice(Math.min(pool.length-1,Math.floor(rng()*pool.length)),1)[0]);if(choices.length)queue.push(choices);}
 return queue;
}
const countRefill=(effects,from)=>from>0?effects.filter(e=>e.made>=from).length:0;
// 보상 카드 수 = 큰 합체(refill 이상) 수 + 합체 누적이 cardEvery 의 배수를 지날 때마다 1
const countOffers=(g,effects)=>{const every=g.cardEvery??MERGE_CARD_EVERY;const before=g.merges??0,after=before+effects.length;const rhythm=every>0?Math.floor(after/every)-Math.floor(before/every):0;return countRefill(effects,g.refill??MERGE_REFILL_FROM)+rhythm;};
const mergesAfter=(g,effects)=>(g.merges??0)+effects.length;
export const MERGE_FINAL=65536;    // 16단계. 내부 값은 기존 점수·저장 호환용, 화면은 단계 표시.
export const mergeIsFinal=n=>n>=MERGE_FINAL;
const canMerge=(a,b)=>a===b&&!mergeIsFinal(a);
// 화면은 아래 행동 가능 정보만 사용하고 아이템·최종 단계 규칙을 재구현하지 않는다.
export function mergeActions(g){return {
 place:!g.over,undo:Boolean(g.prev)&&g.undos>0,reroll:!g.over&&g.rerolls>0,
 removable:g.row.map((n,i)=>!mergeIsFinal(n)&&g.removes>0?i:-1).filter(i=>i>=0),
 stash:Object.values(mergeStashTargets(g)).some(v=>Array.isArray(v)?v.length>0:v),stashTargets:mergeStashTargets(g),
 take:!g.over&&(g.takes??1)>0&&(g.bag??[]).length>0,
 refresh:(g.offers??0)>0&&(g.refreshes??0)<MERGE_CARD_REFRESH,
 refreshLeft:Math.max(0,MERGE_CARD_REFRESH-(g.refreshes??0)),
 pick:(g.offers??0)>0?[...(g.rewardChoices?.[0]??['undo','remove','reroll'])]:[],
};}
export const MERGE_DAY_ZERO='2026-11-24'; // 오늘의 도전 #1 날짜

// ── 난수 ─────────────────────────────────────────────
// 문자열 → 32비트 해시 (FNV-1a). 같은 문자열이면 어디서 돌려도 같은 값.
export function mergeHash(str){let h=0x811c9dc5;for(const ch of String(str)){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0;}return h>>>0;}
// 시드 고정 난수 (mulberry32). 같은 시드 → 같은 숫자 순서. Math.random 대신 넘겨 쓴다.
export function mergeRng(seed){let a=(seed>>>0)||1;const random=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};random.getState=()=>a;random.setState=value=>{a=value>>>0;};return random;}
// 오늘의 도전 번호: MERGE_DAY_ZERO가 #1. date는 Date 또는 'YYYY-MM-DD' (기기 날짜 기준).
export function mergeDailyNo(date=new Date()){
 const d=typeof date==='string'?date:[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 return Math.floor((Date.parse(d+'T00:00:00Z')-Date.parse(MERGE_DAY_ZERO+'T00:00:00Z'))/86400000)+1;
}
export const mergeDailySeed=no=>mergeHash('한줄합체-daily-'+no);
export const mergeDailyRng=(date=new Date())=>mergeRng(mergeDailySeed(mergeDailyNo(date)));

// ── 규칙 ─────────────────────────────────────────────
// safe=true 이면 2·4만 (초반 보호). 아니면 2:55% 4:30% 8:12% 16:3%.
export function mergeSpawn(rng=Math.random,safe=false){const r=rng();if(safe)return r<0.65?2:4;return r<0.55?2:r<0.85?4:r<0.97?8:16;}
// 새 판. opts.safe = 초반 보호 수(기본 6), opts.max = 칸 한도(기본 9),
// opts.undos / removes / rerolls = 아이템 시작 횟수(기본 각 3), opts.refill = 보충 기준 숫자(기본 128, 0이면 보충 없음).
export function mergeNew(rng=Math.random,opts={}){
 const safe=opts.safe??MERGE_SAFE_MOVES,max=opts.max??MERGE_MAX;
 const undos=opts.undos??MERGE_UNDOS,removes=opts.removes??MERGE_REMOVES,rerolls=opts.rerolls??MERGE_REROLLS,refill=opts.refill??MERGE_REFILL_FROM,cardEvery=opts.cardEvery??MERGE_CARD_EVERY;
 return {row:[],bag:[],stashes:opts.stashes??MERGE_STASHES,takes:opts.takes??MERGE_TAKES,merges:0,cardEvery,next:mergeSpawn(rng,0<safe),after:mergeSpawn(rng,1<safe),score:0,moves:0,best:0,over:false,safe,max,undos,removes,rerolls,refill,offers:0,rewardChoices:[],refreshes:0};
}
// 미리보기는 제외하고 현재 줄·가방·이번 판 합체/발견 기록의 최고 값을 집계한다.
export function mergeBestValue(g,levels=[]){
 return Math.max(0,g.best||0,...(g.row??[]),...(g.bag??[]),...levels.filter(n=>Number.isInteger(n)&&n>=1&&n<=mergeLevel(MERGE_FINAL)).map(n=>2**n));
}
export function mergePlace(g,side,rng=Math.random){
 const row=[...g.row],v=g.next,prevBest=g.best,safe=g.safe??MERGE_SAFE_MOVES;
 // 되돌린 뒤 다시 두면 미리 뽑아 둔 숫자를 그대로 씀 (되돌리기로 다음 숫자를 바꿀 수 없음)
 const after=g.pendingAfter??mergeSpawn(rng,g.moves+2<safe);
 const {prev:_p,pendingAfter:_a,...snap}=g;
 const s={...snap,row,next:g.after,after,moves:g.moves+1,prev:{...snap,pendingAfter:after}};
 let chain=0,made=v,gained=0;
 const effects=[];
 if(side==='L'){row.unshift(v);while(row.length>1&&canMerge(row[0],row[1])){const m=row[0]*2;effects.push({index:0,from:row[0],made:m});row.splice(0,2,m);chain++;made=m;gained+=m;}}
 else {row.push(v);while(row.length>1&&canMerge(row[row.length-1],row[row.length-2])){const m=row[row.length-1]*2;effects.push({index:row.length-2,from:row.at(-1),made:m});row.splice(row.length-2,2,m);chain++;made=m;gained+=m;}}
 s.score=g.score+gained;
 s.best=Math.max(g.best,...row);
 s.over=row.length>(g.max??MERGE_MAX);
 const offered=countOffers(g,effects);
 s.merges=mergesAfter(g,effects);
 s.rewardChoices=rewardChoices(g,offered,rng);s.offers=s.rewardChoices.length;
 return {state:s,v,side,chain,made,gained,effects,offered,index:side==='L'?0:row.length-1,newBest:s.best>prevBest?s.best:0};
}
// 되돌리기(되돌리기 1 소모): 바로 전 상태로 (게임 끝난 뒤에도 가능 = 이어하기). 남은 횟수가 없으면 그대로.
// 직전 상태의 횟수로 돌아가므로 그 행동에 쓴 제거·바꾸기는 돌아오고, 그 수에서 얻은 선택권과 고른 제거·바꾸기는 사라진다.
// 고른 되돌리기는 이 되돌리기에 쓰인 셈이 된다 (얻고-되돌리기 반복으로 아이템을 늘릴 수 없음).
export function mergeUndo(g){
 const undos=g.undos??MERGE_UNDOS;
 if(!g.prev)return {state:g,ok:false,reason:'없음'};
 if(undos<=0)return {state:g,ok:false,reason:'횟수'};
 return {state:{...g.prev,undos:undos-1,refreshes:g.refreshes??0},ok:true,reason:''};
}
// 현재 대기 중인 첫 카드 묶음만 다시 뽑고 뒤의 선택권은 보존한다.
export function mergeRefreshCards(g,rng=Math.random){
 if(!(g.offers>0))return {state:g,ok:false,reason:'카드 없음'};
 if((g.refreshes??0)>=MERGE_CARD_REFRESH)return {state:g,ok:false,reason:'없음'};
 const current=g.rewardChoices??Array.from({length:g.offers},()=>['undo','remove','reroll']);
 const choices=rewardChoices({...g,offers:0,rewardChoices:[]},1,rng)[0];if(!choices)return {state:g,ok:false,reason:'없음'};
 return {state:{...g,refreshes:(g.refreshes??0)+1,rewardChoices:[choices,...current.slice(1)]},ok:true,reason:''};
}
// 보충 선택(선택권 1 소모): 제시된 세 종류 중 하나 +1. 되돌리기 대상이 아니다(prev 그대로).
export function mergePick(g,kind){
 const offers=g.offers??0,field=REFILL_FIELD[kind];
 if(offers<=0)return {state:g,ok:false,reason:'없음'};
 if(!field||!mergeActions(g).pick.includes(kind))return {state:g,ok:false,reason:'종류'};
 if(mergeItemFull(g,kind))return {state:g,ok:false,reason:'상한'};
 const next={...g,[field]:(g[field]??0)+1};const rest=rewardChoices({...next,rewardChoices:(g.rewardChoices??[]).slice(1),offers:offers-1},0,()=>0);
 return {state:{...next,offers:rest.length,rewardChoices:rest},ok:true,reason:'',kind};
}
// 블록 제거(제거 1 소모): 줄의 index 번째 블록을 뺀다. 빈 자리 양옆이 같으면 합쳐지고 연쇄한다(점수 포함). 128 이상이 만들어지면 선택권도 쌓인다.
// 게임이 끝난 뒤(12칸)에도 쓸 수 있어 이어하기가 된다. 되돌리기로 취소 가능(되돌리기 1 소모).
// 줄에서 index 자리를 비운 뒤 양옆이 같으면 합체·연쇄한다(왼쪽 우선). 제거와 '줄에서 보관'이 함께 쓴다.
function collapseAt(source,index){
 const row=[...source];row.splice(index,1);
 let j=index,gained=0,chain=0,made=0,effectIndex=index;
 const effects=[];
 while(j>0&&j<row.length&&canMerge(row[j-1],row[j])){
  const m=row[j-1]*2;effects.push({index:j-1,from:row[j],made:m});made=m;effectIndex=j-1;row.splice(j-1,2,m);gained+=m;chain++;j=j-1;
  if(j>0&&canMerge(row[j-1],row[j]))continue;      // 왼쪽과 또 같으면 j 그대로 (row[j-1] vs row[j])
  j=j+1;                                   // 아니면 오른쪽과 비교 (row[j] vs row[j+1])
 }
 return {row,gained,chain,made,effectIndex,effects};
}
export function mergeRemove(g,index,rng=Math.random){
 const removes=g.removes??MERGE_REMOVES;
 if(removes<=0)return {state:g,ok:false,reason:'횟수',gained:0,chain:0};
 if(!(index>=0&&index<g.row.length))return {state:g,ok:false,reason:'위치',gained:0,chain:0};
 if(mergeIsFinal(g.row[index]))return {state:g,ok:false,reason:'최종',gained:0,chain:0};
 const removed=g.row[index];const {row,gained,chain,made,effectIndex,effects}=collapseAt(g.row,index);
 const {prev:_p,pendingAfter:_a,...snap}=g;
 const offered=countOffers(g,effects);
 const s={...snap,row,removes:removes-1,merges:mergesAfter(g,effects),offers:(g.offers??0)+offered,score:g.score+gained,best:Math.max(g.best,...row,0),over:row.length>(g.max??MERGE_MAX),prev:{...snap,pendingAfter:g.pendingAfter}};
 s.rewardChoices=rewardChoices(g,offered,rng);s.offers=s.rewardChoices.length;
 return {state:s,ok:true,reason:'',removed,gained,chain,made,offered,index:effectIndex,effects,newBest:s.best>g.best?s.best:0};
}
// 미리보기 바꾸기(바꾸기 1 소모): 들어올 숫자·그다음을 새로 뽑는다. 들어올 숫자는 반드시 달라진다.
// 초반 보호는 그대로 적용. 되돌리기로 취소 가능(되돌리기 1 소모). 게임 끝난 뒤에는 의미 없으므로 불가.
export function mergeReroll(g,rng=Math.random){
 const rerolls=g.rerolls??MERGE_REROLLS,safe=g.safe??MERGE_SAFE_MOVES;
 if(g.over)return {state:g,ok:false,reason:'종료'};
 if(rerolls<=0)return {state:g,ok:false,reason:'횟수'};
 let next=mergeSpawn(rng,g.moves<safe),tries=0;
 while(next===g.next&&tries++<8)next=mergeSpawn(rng,g.moves<safe);
 if(next===g.next)next=next===2?4:2;            // 보호 구간 등에서 계속 같으면 강제로 다른 값
 const after=mergeSpawn(rng,g.moves+1<safe);
 const {prev:_p,pendingAfter:_a,...snap}=g;
 return {state:{...snap,next,after,rerolls:rerolls-1,prev:{...snap,pendingAfter:g.pendingAfter}},ok:true,reason:'',from:[g.next,g.after],to:[next,after]};
}
// 보관(2026-12-01): 들어올 동물('next')·그다음('after')·줄의 동물(인덱스) 중 하나를 골라 가방에 넣는다.
// 다음/그다음을 보관하면 그 자리는 새로 뽑고, 줄에서 보관하면 제거처럼 빈자리를 메우며 양옆이 같으면 합체·연쇄한다. 16단계는 어디서든 보관 불가.
export function mergeStashTargets(g){
 const base=!g.over&&(g.stashes??1)>0&&(g.bag??[]).length<MERGE_BAG_MAX;
 return {next:base&&!mergeIsFinal(g.next),after:base&&!mergeIsFinal(g.after),row:base?g.row.map((n,i)=>mergeIsFinal(n)?-1:i).filter(i=>i>=0):[]};
}
export function mergeStash(g,rng=Math.random,target='next'){
 const t=mergeStashTargets(g),kind=typeof target==='number'?'row':target;
 const allowed=kind==='row'?t.row.includes(target):Boolean(t[kind]);
 if(!allowed){const value=kind==='row'?g.row[target]:g[kind];return {state:g,ok:false,reason:value!==undefined&&mergeIsFinal(value)?'최종':kind==='row'?'위치':'불가',gained:0,chain:0};}
 const {prev:_p,pendingAfter:_a,...snap}=mergeUpgrade(g);
 const safe=g.safe??MERGE_SAFE_MOVES;
 if(kind==='next'){
  const after=g.pendingAfter??mergeSpawn(rng,g.moves+2<safe);
  return {ok:true,target:'next',gained:0,chain:0,state:{...snap,bag:[...snap.bag,g.next],stashes:snap.stashes-1,next:g.after,after,prev:{...snap,pendingAfter:after}}};
 }
 if(kind==='after'){
  const after=g.pendingAfter??mergeSpawn(rng,g.moves+2<safe);
  return {ok:true,target:'after',gained:0,chain:0,state:{...snap,bag:[...snap.bag,g.after],stashes:snap.stashes-1,after,prev:{...snap,pendingAfter:after}}};
 }
 const removed=g.row[target];const {row,gained,chain,made,effectIndex,effects}=collapseAt(g.row,target);
 const offered=countOffers(g,effects);
 const state={...snap,bag:[...snap.bag,removed],stashes:snap.stashes-1,row,merges:mergesAfter(g,effects),offers:(g.offers??0)+offered,score:g.score+gained,best:Math.max(g.best,...row,0),over:false,prev:{...snap,pendingAfter:g.pendingAfter}};
 state.rewardChoices=rewardChoices(g,offered,rng);state.offers=state.rewardChoices.length;
 return {ok:true,target:'row',state,removed,gained,chain,made,offered,index:effectIndex,effects,newBest:state.best>g.best?state.best:0};
}
// 가방 어느 친구든 골라 양 끝에 놓는다. 다음 미리보기는 소비하지 않는다.
export function mergeTake(g,index,side,rng=Math.random){
 if(!mergeActions(g).take||!Number.isInteger(index)||index<0||index>=g.bag.length||!['L','R'].includes(side))return {state:g,ok:false,reason:'불가'};
 const {prev:_p,...snap}=mergeUpgrade(g),bag=[...snap.bag],v=bag.splice(index,1)[0];
 const r=mergePlace({...snap,next:v,pendingAfter:g.after},side,rng);
 r.state={...r.state,next:g.next,after:g.after,moves:g.moves,bag,takes:snap.takes-1,prev:snap};
 if(g.pendingAfter!==undefined)r.state.pendingAfter=g.pendingAfter;
 return {...r,ok:true};
}
const MERGE_ICONS={2:'⚪',4:'🟡',8:'🟠',16:'🔴',32:'🟣',64:'🔵',128:'🟢',256:'⭐',512:'🌟',1024:'💎',2048:'🐑',4096:'🐧',8192:'🐹',16384:'🦫',32768:'🐷',65536:'🐉'};
export const mergeTile=n=>(MERGE_ICONS[n]||'🔥')+n;
// 결과 카드용: 줄을 이모지만으로 (예: ⚪🟡🔴🟢⭐)
export const mergeEmojiRow=row=>row.map(n=>MERGE_ICONS[n]||'🔥').join('');
export function mergeParse(text){
 const t=String(text||'').trim().toLowerCase();
 if(['시작','다시','ㄱ'].includes(t))return 'start';
 if(['◀ 왼쪽','왼쪽','왼','l','1','←','◀'].includes(t))return 'L';
 if(['오른쪽 ▶','오른쪽','오','r','2','→','▶'].includes(t))return 'R';
 if(['되돌리기','되돌','취소','u','z','↩'].includes(t))return 'undo';
 return null;
}
export function mergeBoard(g){
 const n=g.row.length,left=MERGE_MAX-n;
 return [n?'◀ '+g.row.map(mergeTile).join(' ')+' ▶':'◀ (비어 있음) ▶',
  '칸 '+n+'/'+MERGE_MAX+(left<=2&&left>=0?'  ⚠️ '+left+'칸 남음':''),'',
  '들어올 숫자 ➜ '+mergeTile(g.next)+'   그다음 '+mergeTile(g.after),'점수 '+g.score].join('\n');
}
export function mergeMoveLine(r){
 const lines=[r.side==='L'?'◀ 맨 앞에 '+mergeTile(r.v)+' 붙임':'맨 뒤에 '+mergeTile(r.v)+' 붙임 ▶'];
 if(r.chain){const c=r.chain===1?'합체!':r.chain===2?'💥 연쇄 x2!':r.chain===3?'💥💥 연쇄 x3!!':r.chain===4?'🔥🔥🔥 연쇄 x4!!!':'🌋 연쇄 x5 미쳤다!!!!';lines.push(c+' '+mergeTile(r.made)+' 완성');}
 if(r.newBest>=64)lines.push('🎉 최고 숫자 '+mergeTile(r.newBest)+' 달성!');
 return lines.join('\n');
}
export const MERGE_INTRO='🔗 한줄 합체\n숫자를 줄의 맨 앞(◀) 또는 맨 뒤(▶)에 붙여요.\n붙인 자리 옆이 같은 숫자면 합체! '+MERGE_MAX+'칸 넘치면 끝.';
export function mergeOverText(r,g,prevBestScore){
 const record=g.score>prevBestScore?'🏅 내 최고 기록 경신!':'내 최고 기록 '+prevBestScore;
 return mergeMoveLine(r)+'\n💥 넘쳤다! 게임 끝\n\n점수 '+g.score+'  ·  최고 숫자 '+mergeTile(g.best)+'  ·  '+g.moves+'수\n'+record;
}
// 랭킹 rows: [{rank,nick,score,best,me}]
export function mergeRankText(data,limit=10){
 const rows=(data?.top||[]).slice(0,limit),me=data?.me;
 const lines=['🏆 한줄 합체 랭킹',''];
 if(!rows.length)lines.push('아직 기록이 없어요. 첫 기록을 세워 보세요!');
 for(const x of rows)lines.push((x.rank<=3?['🥇','🥈','🥉'][x.rank-1]:x.rank+'.')+' '+x.nick+' — '+x.score+'점 ('+mergeTile(x.best)+')'+(x.me?'  ← 나':''));
 lines.push('');
 lines.push(me?.rank?'내 순위 '+me.rank+'위 / '+data.total+'명 · 최고 '+me.score+'점':'내 기록 없음 — 한 판 끝내면 등록돼요.');
 return lines.join('\n');
}
// 장식 해금은 발견 종류 수만 사용하며 게임 아이템이나 점수에 영향을 주지 않는다.
export function mergeThemeUnlocks(discovered=[]){const count=new Set(discovered.filter(n=>Number.isInteger(n)&&n>=1&&n<=16)).size;return [0,4,8,12,16].filter(n=>n<=count);}
export function mergeAchievements({games=0,moves=0,discovered=[],bestChain=0,hour=12}={}){
 const found=new Set(discovered.filter(n=>Number.isInteger(n)&&n>=1&&n<=16));
 return Object.entries({first:games>=1,sleep:moves>=100,friends:found.size>=8,dragon:found.has(16),chain:bestChain>=4,owl:(hour>=20||hour<6)&&moves>0}).filter(([,yes])=>yes).map(([key])=>key);
}
export function mergeGuideHints(g,event){return [['first',g.moves===0],['merge',event?.chain>0],['reward',g.offers>0],['space',g.max-g.row.length===1]].filter(([,yes])=>yes).map(([key])=>key);}
