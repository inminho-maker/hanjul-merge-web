// 놀이 고르기 화면과 미니게임 화면 틀. 각 게임의 규칙은 core/ 에만 있고(디펜스: core/defense.mjs) 여기는 화면 전환·HUD·시작/끝 패널만 담당한다.
import {MODES,MINI_TEXT,ANIMAL_NAMES} from './minigames.ko.js';
import {defenseMode} from './defense.js';

const IMG=l=>'assets/animals-v5/'+l+'.webp';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
function img(level){const i=document.createElement('img');i.src=IMG(level);i.alt=ANIMAL_NAMES[level]||'';i.className='animal';i.draggable=false;return i;}
const center=(stage,target)=>{const r=stage.getBoundingClientRect(),t=target.getBoundingClientRect();return [t.left-r.left+t.width/2,t.top-r.top+t.height/2];};
const fmt=n=>Number(n).toLocaleString('ko-KR');

export function setupMinigames({store,audio,onMain,onHome,reduced=()=>false,rng=Math.random}){
 const T=MINI_TEXT;const app=document.getElementById('app'),homeSection=document.getElementById('home');
 /* ----- 놀이 고르기 ----- */
 const select=el('section');select.id='modeSelect';select.hidden=true;
 const sh=el('div','mini-head');const sBack=el('button','mini-back',T.select.back);const sTitle=el('h2','',T.select.title);sh.append(sBack,sTitle,el('span','mini-head-spacer'));
 const list=el('div','mode-list');select.append(sh,list);
 function renderList(){list.replaceChildren();for(const def of MODES){const card=el('div','mode-card'+(def.main?' main':''));card.setAttribute('role','button');card.tabIndex=0;card.dataset.mode=def.id;card.append(img(def.icon));const name=el('div','mode-name',def.name);if(def.main){const pill=el('span','mode-pill',T.select.main);name.append(pill);}card.append(name,el('div','mode-tag',def.tag));const best=def.main?store.best('free'):store.miniBest(def.id);card.append(el('div','mode-best',best>0?T.select.best+fmt(best)+T.screen.points:T.select.none));list.append(card);}}
 list.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('mode-card')){e.preventDefault();e.target.click();}});
 list.addEventListener('click',e=>{const card=e.target.closest('.mode-card');if(!card)return;try{audio?.play('button');}catch{}const def=MODES.find(m=>m.id===card.dataset.mode);if(!def)return;if(def.main){closeAll();onMain();}else open(def);});
 sBack.onclick=()=>{closeAll();onHome();};
 /* ----- 게임 화면 ----- */
 const mini=el('section');mini.id='mini';mini.hidden=true;
 const mh=el('div','mini-head');const mBack=el('button','mini-back',T.screen.back);const mTitle=el('h2');const mHelp=el('button','',T.screen.help);mh.append(mBack,mTitle,mHelp);
 const stats=el('div','mini-stats');const sScore=el('b','','0'),sBest=el('b','','0'),sThird=el('b','','0'),sThirdLabel=el('span','','');
 for(const [label,b] of [['점수',sScore],['최고',sBest]]){const d=el('div');d.append(el('span','',label),b);stats.append(d);}
 {const d=el('div');d.append(sThirdLabel,sThird);stats.append(d);}
 const stage=el('div','mini-stage');const foot=el('p','mini-foot');
 const over=el('div','mini-over');const panel=el('div','mini-panel');const oTitle=el('h3'),oDesc=el('p'),oScore=el('div','mini-score'),oPrimary=el('button','',T.screen.start),oActions=el('div','mini-actions'),oOthers=el('button','',T.screen.others),oHome=el('button','',T.screen.home);
 oActions.append(oOthers,oHome);panel.append(oTitle,oDesc,oScore,oPrimary,oActions);over.append(panel);
 mini.append(mh,stats,stage,foot);
 homeSection.after(select,mini);
 mBack.onclick=()=>{stopMode();openSelect();};
 oOthers.onclick=()=>{stopMode();openSelect();};
 oHome.onclick=()=>{closeAll();onHome();};
 mHelp.onclick=()=>{if(!current)return;if(running&&!paused)pause();else showOverlay({title:current.def.name,desc:current.def.desc,primary:running?T.screen.resume:T.screen.start,score:null});};

 let current=null,running=false,paused=false,raf=0,last=0,overlayMode='';
 function showOverlay({title,desc,primary,score,record}){oTitle.textContent=title;oDesc.textContent=desc||'';oDesc.hidden=!desc;if(score===null||score===undefined){oScore.hidden=true;}else{oScore.hidden=false;oScore.replaceChildren(fmt(score),el('small','',T.screen.points+(record?T.screen.record:'')));}oPrimary.textContent=primary;over.hidden=false;stage.append(over);}
 function hideOverlay(){over.hidden=true;}
 const api={
  stage,rng,
  hud(score,third,warn){sScore.textContent=fmt(score);sThird.textContent=third;sThird.classList.toggle('warn',Boolean(warn));},
  best(){return current?store.miniBest(current.def.id):0;},
  float(x,y,text,size){const f=el('div','mini-float',text);f.style.left=x+'px';f.style.top=y+'px';if(size)f.style.fontSize=size+'px';stage.append(f);setTimeout(()=>f.remove(),1000);},
  burst(x,y,n,color){if(reduced())return;for(let i=0;i<n;i++){const b=el('i','mini-burst');const a=Math.random()*Math.PI*2,d=40+Math.random()*70;b.style.cssText=`left:${x}px;top:${y}px;background:${color||'#fff'};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d}px`;stage.append(b);setTimeout(()=>b.remove(),650);}},
  shake(){if(reduced())return;stage.classList.remove('mini-shake');void stage.offsetWidth;stage.classList.add('mini-shake');},
  sound(name,...a){try{audio?.play(name,...a);}catch{}},
  end(score,reason){if(!running)return;running=false;const id=current.def.id;const before=store.miniBest(id);store.setMiniBest(id,score);store.event('mini-end',{mode:id,score,reason});sBest.textContent=fmt(store.miniBest(id));showOverlay({title:reason||T.screen.over,desc:'',primary:T.screen.again,score,record:score>before&&score>0});},
 };
 function open(def){closeAll();mini.hidden=false;current={def,mode:FACTORIES[def.id](api,def)};mTitle.textContent=def.name;sThirdLabel.textContent=def.third||'';foot.textContent=def.foot||'';sBest.textContent=fmt(store.miniBest(def.id));stage.replaceChildren();current.mode.mount();stage.append(over);running=false;paused=false;showOverlay({title:def.name,desc:def.desc,primary:T.screen.start,score:null});current.mode.resize?.();if(!raf){last=0;raf=requestAnimationFrame(loop);}}
 function startRound(){if(!current)return;hideOverlay();running=true;paused=false;current.mode.start();api.hud(0,current.mode.third?.()??'0');current.mode.resize?.();}
 function pause(){if(!running||paused)return;paused=true;showOverlay({title:T.screen.paused,desc:'',primary:T.screen.resume,score:null});}
 function resume(){if(!running)return;paused=false;hideOverlay();last=0;}
 oPrimary.onclick=()=>{if(running&&paused)resume();else startRound();};
 function stopMode(){if(current){current.mode.stop?.();current=null;}running=false;paused=false;mini.hidden=true;if(raf){cancelAnimationFrame(raf);raf=0;}}
 function openSelect(){renderList();select.hidden=false;mini.hidden=true;}
 function closeAll(){stopMode();select.hidden=true;mini.hidden=true;}
 function loop(t){raf=requestAnimationFrame(loop);if(!current||mini.hidden)return;const dt=Math.min(0.05,last?(t-last)/1000:0.016);last=t;if(running&&!paused)current.mode.tick?.(dt);current.mode.draw?.();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pause();});
 addEventListener('resize',()=>current?.mode.resize?.());
 document.addEventListener('keydown',e=>{if(mini.hidden||!current)return;if(!over.hidden){if(e.key==='Enter'||e.key===' '){e.preventDefault();oPrimary.click();}return;}if(!running||paused)return;if(e.key==='Escape'){pause();return;}if(current.mode.key?.(e))e.preventDefault();});
 // 화면 검증용 손잡이 (게임 규칙과 무관)
 window.__hanjulMini={get mode(){return current?.mode;},get id(){return current?.def.id;}};
 return {openSelect,close:closeAll,isOpen:()=>!select.hidden||!mini.hidden,back(){if(!mini.hidden){if(running&&!paused){pause();return true;}stopMode();openSelect();return true;}if(!select.hidden){closeAll();onHome();return true;}return false;}};
}

const FACTORIES={defense:defenseMode};
