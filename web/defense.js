// 동물 디펜스 화면. 규칙·수치는 core/defense.mjs 에만 있고 여기는 그리기·입력·패널만 담당한다.
import * as D from '../core/defense.mjs';
import {ANIMAL_NAMES} from './minigames.ko.js';

const IMG=l=>'assets/animals-v5/'+l+'.webp';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const fmt=n=>Number(n).toLocaleString('ko-KR');
const STAR='★';

export function defenseMode(api){
 const stage=api.stage;const {W,H}=D.DEF.ARENA;
 const images={};for(let l=1;l<=16;l++){const i=new Image();i.src=IMG(l);images[l]=i;}
 let s,scale=1,ox=0,oy=0,selected=null,drag=null,pressTimer=0,panel=null,lastEvents=[],goldFlash=0,waveBanner=null;const drops=new Map();
 // DOM
 let top,gGold,gWave,gEnemy,gWaveBar,gEnemyBar,wrap,cv,ctx,dock,bDraw,bMerge,bUp,bSkip,bTrash,info,overlay;
 function mount(){
  stage.classList.add('def-stage');
  top=el('div','def-top');const tGold=el('div','def-stat gold');gGold=el('b','def-gold','0');tGold.append(el('span','','골드'),gGold);const tWave=el('div','def-stat');gWave=el('b','def-wave','');gWaveBar=el('i','def-bar');tWave.append(el('span','','웨이브'),gWave,gWaveBar);const tEnemy=el('div','def-stat');gEnemy=el('b','def-enemy','');gEnemyBar=el('i','def-bar red');tEnemy.append(el('span','','적 / 동물'),gEnemy,gEnemyBar);top.append(tGold,tWave,tEnemy);
  wrap=el('div','def-wrap');cv=document.createElement('canvas');ctx=cv.getContext('2d');wrap.append(cv);
  dock=el('div','def-dock');const mk=(name,cls)=>{const b=el('button','def-btn '+(cls||''));b.append(el('span','def-btn-name',name),el('small','def-btn-sub',''));return b;};bDraw=mk('뽑기');bMerge=mk('합성');bUp=mk('강화');bSkip=mk('다음 웨이브');bTrash=el('button','def-btn def-trash','🗑');bTrash.title='여기에 끌어다 놓으면 팔아요';
  dock.append(bDraw,bMerge,bUp,bSkip,bTrash);info=el('div','def-info','');
  overlay=el('div','def-overlay');overlay.hidden=true;overlay.addEventListener('click',e=>{if(e.target===overlay&&panel==='up')closePanel();});
  stage.append(top,wrap,dock,info,overlay);
  bDraw.onclick=()=>act(D.defenseDraw(s,api.rng),r=>{selected=r.unit.id;drops.set(r.unit.id,0.5);const k=D.KINDS[r.unit.kind];flash(cell(r.unit),k.name+' · '+k.role,'#fff',14);api.sound('button');},{gold:'골드가 모자라요',cap:'동물 상한이에요 (스테이지를 막으면 +1)',full:'빈칸이 없어요'});
  bMerge.onclick=()=>merge();
  bUp.onclick=()=>{if(panel==='up'){closePanel();}else openUpgrade();};
  bSkip.onclick=()=>{if(!s||s.over||s.choice)return;s=D.defenseSkipWait(s);};
  bTrash.onclick=()=>{if(selected!=null)sell(selected);else say('동물을 고른 뒤 누르거나, 꾹 눌러 끌어다 놓으세요');};
  cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',onUp);cv.addEventListener('pointercancel',onUp);
 }
 function resize(){if(!wrap)return;const r=wrap.getBoundingClientRect();if(r.width<10||r.height<10)return;scale=Math.min(r.width/W,r.height/H);const cw=Math.floor(W*scale),ch=Math.floor(H*scale);const dpr=devicePixelRatio||1;cv.style.width=cw+'px';cv.style.height=ch+'px';cv.width=cw*dpr;cv.height=ch*dpr;ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);ox=(r.width-cw)/2;oy=r.top-stage.getBoundingClientRect().top;}
 function start(){s=D.defenseNew(api.rng);selected=null;drag=null;panel=null;drops.clear();closePanel();overlay.hidden=true;waveBanner={text:'12초 뒤 첫 웨이브 · 뽑기로 동물을 놓으세요',t:3};resize();hud();}
 function stop(){clearTimeout(pressTimer);closePanel();stage.classList.remove('def-stage');}
 /* ----- 도우미 ----- */
 const cell=u=>D.cellCenter(u.col,u.row);
 function toStage(p){return [ox+p.x*scale,oy+p.y*scale];}
 function flash(p,text,color,size){const [x,y]=toStage(p);api.float(x,y,text,size||16);if(color)api.burst(x,y,8,color);}
 function say(text){info.classList.remove('card');info.textContent=text;info.classList.add('say');clearTimeout(info._t);info._t=setTimeout(()=>{info.classList.remove('say');describe();},1800);}
 function act(r,ok,reasons){if(!s||s.over)return;if(r.ok){s=r.state;ok?.(r);hud();}else if(reasons?.[r.reason])say(reasons[r.reason]);}
 function hud(){if(!s)return;gGold.textContent=fmt(Math.floor(s.gold))+'G';const next=Math.max(0,Math.ceil(s.waveTimer));const bossNext=D.waveSpec(s.wave+1).boss;const spawning=s.spawn&&s.spawn.left>0;
  gWave.textContent=(s.wave?s.wave:'준비')+(spawning?' · 오는 중':' · '+next+'초 뒤')+(bossNext?' ⚠보스':'');gWave.classList.toggle('warn',bossNext&&next<=10);gWaveBar.style.setProperty('--p',spawning?1:(1-s.waveTimer/D.DEF.WAVE_SEC));
  gEnemy.textContent=s.enemies.length+'/'+D.DEF.LIMIT+' · '+s.units.length+'/'+D.unitCap(s);gEnemy.classList.toggle('warn',s.enemies.length>=D.DEF.LIMIT*0.75);gEnemyBar.style.setProperty('--p',s.enemies.length/D.DEF.LIMIT);
  const sub=(b,t)=>{b.querySelector('.def-btn-sub').textContent=t;};
  sub(bDraw,D.drawCost(s)+'G');bDraw.disabled=s.gold<D.drawCost(s)||s.units.length>=D.unitCap(s);
  const groups=D.mergeGroups(s);bMerge.disabled=!groups.length;if(groups.length){const sel=s.units.find(u=>u.id===selected);const g=(sel&&groups.find(x=>x.kind===sel.kind&&x.tier===sel.tier))||groups[0];const a=D.unitStats({kind:g.kind,tier:g.tier},s.mods),b=D.unitStats({kind:g.kind,tier:g.tier+1},s.mods);sub(bMerge,D.KINDS[g.kind].name+' '+a.dmg.toFixed(0)+'→'+b.dmg.toFixed(0));}else sub(bMerge,'같은 동물 3마리');
  sub(bUp,'동물별');sub(bSkip,spawning?'진행 중':'바로 부르기');bSkip.disabled=Boolean(spawning);
  api.hud(D.defenseScore(s),String(s.wave),s.enemies.length>=D.DEF.LIMIT*0.75);describe();}
 function describe(){if(!s||info.classList.contains('say'))return;const u=s.units.find(x=>x.id===selected);info.replaceChildren();info.classList.toggle('card',Boolean(u));
  if(!u){info.textContent='동물을 누르면 정보 · 꾹 눌러 끌면 이동 · 같은 동물 3마리면 합성';return;}
  const k=D.KINDS[u.kind],st=D.unitStats(u,s.mods);const im=el('img');im.src=IMG(u.kind);const txt=el('div','def-card-text');txt.append(el('b','',k.name+' '+STAR.repeat(u.tier)+' · '+k.role),el('small','',k.desc+' · 공격 '+st.dmg.toFixed(0)+' × 초당 '+st.rate.toFixed(1)+' · 사거리 '+st.range.toFixed(0)));
  const sellB=el('button','def-btn small','팔기 '+D.sellValue(u)+'G');sellB.onclick=()=>sell(u.id);info.append(im,txt,sellB);}
 function merge(){if(!s||s.over)return;const r=D.defenseMerge(s,selected,api.rng);if(!r.ok){say('같은 동물 3마리가 있어야 해요');return;}s=r.state;selected=r.unit.id;drops.set(r.unit.id,0.4);const p=cell(r.unit);flash(p,D.KINDS[r.unit.kind].name+' '+STAR.repeat(r.unit.tier)+'!','gold',22);api.shake();api.sound('merge');hud();}
 function sell(id){const r=D.defenseSell(s,id);if(!r.ok)return;const u=s.units.find(x=>x.id===id);s=r.state;if(selected===id)selected=null;flash(cell(u),'+'+r.gold+'G 판매','#ffd166');hud();}
 /* ----- 입력 ----- */
 const pt=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/scale,y:(e.clientY-r.top)/scale};};
 function onDown(e){if(!s||s.over||s.choice||panel)return;const p=pt(e);const c=D.cellAt(p.x,p.y);const u=c?D.unitAt(s,c.col,c.row):null;try{cv.setPointerCapture(e.pointerId);}catch{}
  if(u){drag={id:u.id,x:p.x,y:p.y,sx:p.x,sy:p.y,moving:false};clearTimeout(pressTimer);pressTimer=setTimeout(()=>{if(drag&&drag.id===u.id){drag.moving=true;bTrash.classList.add('hot');}},320);selected=u.id;describe();}
  else if(c&&selected!=null){act(D.defenseMove(s,selected,c.col,c.row));}
  else{selected=null;describe();}}
 function onMove(e){if(!drag)return;const p=pt(e);drag.x=p.x;drag.y=p.y;if(!drag.moving&&Math.hypot(p.x-drag.sx,p.y-drag.sy)>10){drag.moving=true;bTrash.classList.add('hot');}if(drag.moving){const t=bTrash.getBoundingClientRect();bTrash.classList.toggle('over',e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom);}}
 function onUp(e){clearTimeout(pressTimer);bTrash.classList.remove('hot','over');if(!drag)return;const d=drag;drag=null;if(!d.moving)return;
  const t=bTrash.getBoundingClientRect();if(e.clientX>=t.left&&e.clientX<=t.right&&e.clientY>=t.top&&e.clientY<=t.bottom){sell(d.id);return;}
  const c=D.cellAt(d.x,d.y);if(c)act(D.defenseMove(s,d.id,c.col,c.row));}
 /* ----- 패널 ----- */
 function closePanel(){panel=null;overlay.hidden=true;overlay.replaceChildren();}
 function openUpgrade(){panel='up';overlay.hidden=false;overlay.replaceChildren();const box=el('div','def-panel');const head=el('div','def-panel-head');const close=el('button','def-btn small','✕ 닫기');close.onclick=closePanel;head.append(el('h3','','동물 강화'),close);box.append(head,el('p','','단계마다 그 동물의 공격력 +20%. 보유 중인 동물부터 올리세요.'));
  const owned=new Set(s.units.map(u=>u.kind));for(const k of [...D.KIND_IDS].sort((a,b)=>Number(owned.has(b))-Number(owned.has(a)))){const row=el('div','def-up-row'+(owned.has(k)?'':' dim'));const im=el('img');im.src=IMG(k);const lv=s.mods.upgrades[k]||0;const txt=el('div');txt.append(el('b','',D.KINDS[k].name+' · '+D.KINDS[k].role+(lv?' · +'+lv:'')),el('small','',D.KINDS[k].desc+(owned.has(k)?'':' · 없음')));const cost=D.upgradeCost(s,k);const b=el('button','def-btn small',cost+'G');b.disabled=s.gold<cost;b.onclick=()=>{act(D.defenseUpgrade(s,k),()=>{api.sound('button');openUpgrade();},{gold:'골드가 모자라요'});};row.append(im,txt,b);box.append(row);}
  overlay.append(box);}
 function openChoice(){panel='choice';overlay.hidden=false;overlay.replaceChildren();const box=el('div','def-panel');box.append(el('h3','','스테이지 '+s.cleared+' 통과! 능력을 하나 고르세요'));const cards=el('div','def-choices');
  for(const id of s.choice){const c=D.CHOICES[id];const b=el('button','def-choice');if(c.kind){const im=el('img');im.src=IMG(c.kind);b.append(im);}else b.append(el('span','def-choice-icon',id.startsWith('gold')?'G':id==='cap_plus'?'+':'✦'));b.append(el('span','',c.text));b.onclick=()=>{const r=D.defenseChoose(s,id);if(r.ok){s=r.state;closePanel();api.sound('button');hud();}};cards.append(b);}
  box.append(cards);overlay.append(box);}
 /* ----- 진행 ----- */
 function tick(dt){if(!s||s.over)return;if(s.choice){if(panel!=='choice')openChoice();return;}
  const r=D.defenseStep(s,dt,api.rng);s=r.state;let gained=0,gx=0,gy=0,n=0;
  for(const ev of r.events){if(ev.type==='kill'){gained+=ev.gold;gx+=ev.x;gy+=ev.y;n++;if(ev.boss){flash({x:ev.x,y:ev.y},'보스 처치 +'+ev.gold+'G','gold',22);api.shake();}}
   else if(ev.type==='wave'){waveBanner={text:'웨이브 '+ev.wave+(ev.boss?' · 보스!':''),t:2};if(ev.boss)api.shake();}
   else if(ev.type==='clear'){waveBanner={text:'스테이지 '+ev.wave+' 통과! +'+ev.bonus+'G · 동물 상한 +1',t:2.5};api.sound('merge');}
   else if(ev.type==='over'){hud();api.end(D.defenseScore(s),'적이 가득 찼어요 (웨이브 '+s.wave+')');return;}}
  if(n){goldFlash=0.3;if(n<=2||Math.random()<0.3)flash({x:gx/n,y:gy/n},'+'+gained+'G',null,14);}
  if(waveBanner){waveBanner.t-=dt;if(waveBanner.t<=0)waveBanner=null;}
  if(goldFlash>0)goldFlash-=dt;gGold.classList.toggle('flash',goldFlash>0);
  hud();if(s.choice)openChoice();}
 function key(e){if(e.key==='d'||e.key==='D'){bDraw.click();return true;}if(e.key==='m'||e.key==='M'){merge();return true;}if(e.key==='u'||e.key==='U'){bUp.click();return true;}if(e.key==='n'||e.key==='N'){bSkip.click();return true;}if(e.key==='Delete'||e.key==='Backspace'){if(selected!=null)sell(selected);return true;}return false;}
 /* ----- 그리기 ----- */
 function draw(){if(!s||!ctx)return;const T=D.DEF.TRACK;ctx.clearRect(0,0,W,H);
  // 바깥 길
  ctx.fillStyle='#d9b77a';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#8c6a3a';ctx.lineWidth=2;ctx.strokeRect(T/2,T/2,W-T,H-T);
  // 안쪽 들판과 칸
  ctx.fillStyle='#a9d46c';ctx.fillRect(T,T,W-T*2,H-T*2);const cw=(W-T*2)/D.DEF.COLS,ch=(H-T*2)/D.DEF.ROWS;ctx.strokeStyle='#8fbf55';ctx.lineWidth=1;for(let c=0;c<=D.DEF.COLS;c++){ctx.beginPath();ctx.moveTo(T+c*cw,T);ctx.lineTo(T+c*cw,H-T);ctx.stroke();}for(let r=0;r<=D.DEF.ROWS;r++){ctx.beginPath();ctx.moveTo(T,T+r*ch);ctx.lineTo(W-T,T+r*ch);ctx.stroke();}
  // 합성 가능 표시
  const mergeIds=new Set(D.mergeGroups(s).flatMap(g=>g.ids));
  // 선택 유닛 사거리
  const sel=s.units.find(u=>u.id===selected);if(sel){const c=cell(sel),st=D.unitStats(sel,s.mods);ctx.save();ctx.fillStyle='#fff3';ctx.strokeStyle='#fff';ctx.setLineDash([6,4]);ctx.beginPath();ctx.arc(c.x,c.y,st.range,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();ctx.fillStyle='#ffd16666';ctx.fillRect(T+sel.col*cw,T+sel.row*ch,cw,ch);}
  // 유닛
  ctx.imageSmoothingEnabled=false;
  for(const u of s.units){if(drag&&drag.moving&&drag.id===u.id)continue;const c=cell(u);let dy=0;const t=drops.get(u.id);if(t!==undefined){const k=Math.max(0,t-0.016);if(k<=0)drops.delete(u.id);else drops.set(u.id,k);dy=-(k/0.5)*(k/0.5)*120;if(k<0.05){ctx.save();ctx.fillStyle='#fff8';ctx.beginPath();ctx.ellipse(c.x,c.y+ch*0.35,cw*0.45,6,0,0,Math.PI*2);ctx.fill();ctx.restore();}}drawUnit(u,c.x,c.y+dy,cw,ch,mergeIds.has(u.id));}
  // 적
  for(const e of s.enemies){const p=D.trackPos(e.t);const size=e.boss?40:26;const im=images[e.look];ctx.save();ctx.filter='grayscale(1) brightness(0.55)'+(e.slow>0?' hue-rotate(180deg) brightness(.8)':'');if(im?.complete&&im.naturalWidth)ctx.drawImage(im,p.x-size/2,p.y-size/2,size,size);ctx.restore();
   const w=e.boss?40:22,h=e.boss?5:3;ctx.fillStyle='#000a';ctx.fillRect(p.x-w/2,p.y-size/2-h-2,w,h);ctx.fillStyle=e.boss?'#ef476f':'#06d6a0';ctx.fillRect(p.x-w/2,p.y-size/2-h-2,w*Math.max(0,e.hp/e.maxHp),h);}
  // 탄환
  for(const sh of s.shots){ctx.save();ctx.globalAlpha=Math.max(0,sh.life/0.12);ctx.strokeStyle=sh.kind===6?'#7fc8f8':sh.kind===5?'#ef476f':'#fff8d0';ctx.lineWidth=sh.kind===5?4:2;ctx.beginPath();ctx.moveTo(sh.x,sh.y);ctx.lineTo(sh.tx,sh.ty);ctx.stroke();ctx.restore();}
  // 끌고 있는 유닛
  if(drag&&drag.moving){const u=s.units.find(x=>x.id===drag.id);if(u){ctx.save();ctx.globalAlpha=.85;drawUnit(u,drag.x,drag.y-10,cw,ch,false);ctx.restore();}}
  // 배너
  if(waveBanner){ctx.save();ctx.globalAlpha=Math.min(1,waveBanner.t);ctx.font='900 18px Galmuri11,monospace';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='#5a3a10';ctx.shadowBlur=6;ctx.fillText(waveBanner.text,W/2,H/2);ctx.restore();}
 }
 function drawUnit(u,x,y,cw,ch,mergeable){const size=Math.min(cw,ch)*0.86;const im=images[u.kind];if(mergeable){ctx.save();ctx.strokeStyle='#ffd166';ctx.lineWidth=3;ctx.globalAlpha=.6+.4*Math.sin(performance.now()/150);ctx.strokeRect(x-cw/2+2,y-ch/2+2,cw-4,ch-4);ctx.restore();}
  if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x-size/2,y-size/2,size,size);
  if(u.tier>1){ctx.save();ctx.font='900 11px Galmuri11,monospace';ctx.textAlign='center';ctx.fillStyle='#ffd166';ctx.strokeStyle='#5a3a10';ctx.lineWidth=3;const t=STAR.repeat(Math.min(u.tier,5));ctx.strokeText(t,x,y+size/2+1);ctx.fillText(t,x,y+size/2+1);ctx.restore();}}
 return {mount,start,stop,tick,draw,key,resize,third:()=>'0',_state:()=>s,_set:v=>{s=v;hud();},_scale:()=>({scale,ox,oy})};
}
