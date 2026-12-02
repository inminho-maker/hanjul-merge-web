import {pixelAnimate,snapPixel} from './pixel-motion.js';
import {setupDiagnostics} from './diagnostics.js';
import {setupStability} from './stability.js';
import {setupAccessibility} from './accessibility.js';
import {setupRecords,TITLES} from './records.js';
import {KO,localize} from './strings.ko.js';
import {reactAnimal,sceneReaction,setupCreatures} from './animal-react.js';
import {createInputBuffer,installGroundInput,touchSurface} from './input.js';
import {haptic} from './haptics.js';
import {josa} from './josa.js';
import {setupPreferences} from './preferences.js';
import {setupUI} from './ui.js';
import {setupFlow,shareCard} from './flow.js';
// 화면은 코어의 행동과 결과를 연결한다. 합체·종료·아이템 규칙은 코어에만 있다.
import {mergeBestValue,mergeRefreshCards,MERGE_MAX,MERGE_UNDOS,MERGE_REMOVES,MERGE_REROLLS,MERGE_STASHES,MERGE_TAKES,MERGE_BAG_MAX,MERGE_REFILL_FROM,MERGE_CARD_REFRESH,mergeNew,mergeStash,mergeTake,mergeUpgrade,mergeLevel,mergePlace,mergeUndo,mergeRemove,mergeReroll,mergePick,mergeActions,mergeDailyNo,mergeDailyRng,mergeRng,MERGE_FINAL} from '../core/merge.mjs';
import {setupCollection} from './collection.js';
import {itemIcon} from './item-icons.js';
import {formatTime} from './session.js';
import {CONFIG} from './config.js';
import {createStore} from './store.js';
import {uploadLogs} from './sync.js';
import {createAudio} from './audio.js';
import {createFX} from './fx.js';
import {createFeel} from './feel.js';
import {setupMinigames} from './minigames.js';
import {$,fmt,renderGame,tile,animalNames} from './render.js';

localize();document.getElementById("loading")?.remove();
const query=new URLSearchParams(location.search);
const testing=['localhost','127.0.0.1'].includes(location.hostname)&&query.get('test')==='1';
const config={...CONFIG};
if(testing){config.HOME_SCREEN=query.get('home')==='1';config.DAILY_VISIBLE=query.get('daily')==='1';if(query.get('account')==='1')config.LOGIN_MODE='google-optional';if(query.get('ad')==='0')config.AD_SLOT=false;}
let storage;try{storage=localStorage;}catch{}
const store=createStore(storage,testing?'hanjul.test.'+(query.get('case')||'default'):'hanjul.v2');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>store.data.settings.effects==='off'||(store.data.settings.effects==='system'&&motion.matches);
const audio=createAudio(()=>store.data.settings),fx=createFX(()=>reduced()||store.data.settings.effects==='particles-off'),feel=createFeel(reduced);
let activePreview=store.data.settings.preview;
const recordMode=()=>mode+(activePreview===1?'-hard':'');
let mode='free',g,rng,removing=false,gameId,startedAt,baseline,undosUsed=0,removesUsed=0,rerollsUsed=0,picks=[],dailyNo,dateKey;
let firstHint=false,endTimer,toastTimer,recordSound=false,home=store.data.home||config.HOME_SCREEN;
let stashesUsed=0,takesUsed=0,bagSelected=-1,bagOpen=false;
let paused=false,elapsedMs=0,tickAt=null,rewardWaiting=false,rewardTimer;
const toastArea=document.createElement('div');toastArea.id='toastArea';document.querySelector('.stats').after(toastArea);
const collection=setupCollection(store);
let runFound=new Set();
function elapsed(){return elapsedMs+(tickAt===null?0:performance.now()-tickAt);}
function stopClock(){elapsedMs=elapsed();tickAt=null;}
function persist(){if(!g)return;store.data.home=home;store.data.session={version:1,g,mode,preview:activePreview,gameId,startedAt,baseline,undosUsed,removesUsed,rerollsUsed,stashesUsed,takesUsed,picks,dailyNo,dateKey,rngState:rng.getState(),elapsedMs:elapsed(),home,runFound:[...runFound]};store.save();}
function layers(){
 const hasReward=mergeActions(g).pick.length>0;
 const reward=!rewardWaiting&&!paused&&!home&&!$('settings').open&&hasReward;
 $('offer').hidden=!reward;$('pausePanel').hidden=!paused||home||$('settings').open;
 $('shade').hidden=!(reward||paused)||home;
 $('game').inert=Boolean(reward||paused||home);$('modes').inert=Boolean(reward||paused);
 document.documentElement.dataset.sleepPaused=String(paused||home||reward||g.over||document.hidden||$('settings').open);
 $('pauseTime').textContent=KO.문구1+formatTime(elapsed());
 if(paused||home||hasReward||g.over||document.hidden||$('settings').open||bagOpen)stopClock();else if(tickAt===null)tickAt=performance.now();
 if(reward)close('result');
 flow?.update(g);$('startBtn').textContent=KO.문구2;$('settingsRestartBtn').hidden=home;
 persist();
}
function pauseGame(){inputBuffer.clear();hideBag();stopClock();paused=true;removing=false;clearTimeout(endTimer);close('result');fx.clear();render();$('resumeBtn').focus();}
function resumeGame(){paused=false;home=false;$('home').hidden=true;$('game').hidden=false;layers();if(g.over)showResult();else if(!$('offer').hidden)$('offer').querySelector('button').focus();else $('settingsBtn').focus();}
function goHome(){minigames.close();stopClock();store.setBest(recordMode(),g.score);store.log({gameId,mode:recordMode(),dailyNo:mode==='daily'?dailyNo:null,start:startedAt,end:Date.now(),score:g.score,best:mergeBestValue(g,[...runFound]),moves:g.moves,elapsedMs:elapsed(),undosUsed,removesUsed,rerollsUsed,stashesUsed,takesUsed,reason:'quit',runFound:[...runFound],endRowLength:g.row.length});clearTimeout(endTimer);close('result');hideBag();fx.clear();home=true;paused=false;$('home').hidden=false;$('game').hidden=true;layers();$('startBtn').focus();}
const close=id=>{if($(id).open)$(id).close();};
function toast(text){
 const el=$('toast');(document.querySelector('dialog[open] .sheet')||document.getElementById('toastArea')).append(el);
 el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200);
}
function settings(){
 preferences?.apply();audio.update();

 $('previewSetting').value=String(store.data.settings.preview);
 document.documentElement.dataset.reduced=String(reduced());
 $('soundSetting').checked=store.data.settings.sound;$('vibrationSetting').checked=store.data.settings.vibration;

 if(reduced())fx.clear();
 document.querySelector('meta[name="theme-color"]').content=document.documentElement.dataset.theme==='dark'?'#182724':'#f7f8f3';
}
function render(event){
 accessibility?.show(g,event);
 sceneReaction(event,g.row.length);
 if(event?.chain)store.setChain(event.chain);
 document.querySelector('.after-group').hidden=activePreview===1;
 const refresh=mergeActions(g);$('refreshCards').disabled=!refresh.refresh;$('refreshCards').textContent=KO.문구3+refresh.refreshLeft+'/'+MERGE_CARD_REFRESH;
 const today=new Date(),key=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const dailyButton=document.querySelector('[data-mode="daily"]');dailyButton.disabled=store.dailyRemaining(key)===0;dailyButton.title=dailyButton.disabled?[KO.문구4]:KO.문구5;
 dailyButton.textContent=dailyButton.disabled?[KO.문구4]:KO.문구6+store.dailyRemaining(key)+KO.문구7;
 if(event?.offered&&!reduced()){rewardWaiting=true;clearTimeout(rewardTimer);rewardTimer=setTimeout(()=>{rewardWaiting=false;layers();},360);}
 for(const level of collection.discover(g,event))runFound.add(level);for(const key of store.award(g))toast(TITLES[key]);
 $('playTime').textContent=formatTime(elapsed());
 let hint=firstHint&&g.moves===0?[KO.문구8]:'';
 if(event?.chain)hint=(event.chain>1?KO.문구9+event.chain+'! ':KO.문구10)+'+'+fmt(event.gained);
 renderGame(g,{best:store.best(recordMode()),removing,hint},event);

 $('homeRecord').textContent=KO.문구11+fmt(store.data.daily[String(dailyNo)+(activePreview===1?'-hard':'')]?.score||0)+KO.문구12;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));layers();
}
function newGame(seed){
 document.getElementById('row').classList.remove('falling-asleep');
 document.querySelectorAll('.bag-flight,.touch-feedback,.first-hint').forEach(el=>{el.getAnimations().forEach(a=>a.cancel());el.remove();});
 inputBuffer.clear();
 const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 if(mode==='daily'&&!store.startDaily(today)){toast(KO.문구4);return false;}
 activePreview=store.data.settings.preview;
 runFound=new Set();
 clearTimeout(rewardTimer);rewardWaiting=false;
 hideBag();
 stopClock();elapsedMs=0;paused=false;
 clearTimeout(endTimer);fx.clear();close('result');removing=false;undosUsed=0;removesUsed=0;rerollsUsed=0;stashesUsed=0;takesUsed=0;picks=[];recordSound=false;
 const date=new Date();dateKey=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');dailyNo=mergeDailyNo(dateKey);
 rng=mode==='daily'?mergeDailyRng(dateKey):mergeRng(seed??crypto.getRandomValues(new Uint32Array(1))[0]);
 g=mergeNew(rng);gameId=store.uuid();startedAt=Date.now();baseline=store.best(recordMode());
 firstHint=!store.data.hintSeen;render();return true;
}
function shareText(){
 const head=config.APP_NAME+(mode==='daily'?' #'+dailyNo:KO.문구13);
 const url=new URL(location.href);url.search='';url.hash='';
 return head+' · '+fmt(g.score)+KO.문구14+fmt(g.moves)+KO.문구15+KO.문구16+mergeLevel(mergeBestValue(g,[...runFound]))+KO.문구17+formatTime(elapsed())+(window.Capacitor?.isNativePlatform?.()?'':'\n'+url.href);
}
function showResult(){
 const today=new Date().toDateString();$('resultTime').dataset.outing=String(store.data.logs.filter(x=>new Date(x.start).toDateString()===today).length);
 $('resultTitle').textContent=KO.끝인사[Math.floor(Math.random()*KO.끝인사.length)];
 if(!g.over||removing||home||paused||mergeActions(g).pick.length||$('settings').open)return;
 const actions=mergeActions(g);
 $('ovScore').textContent=fmt(g.score);if(!reduced()){const target=g.score,start=performance.now(),id=gameId;const count=now=>{if(gameId!==id||!$('result').open)return;const part=Math.min(1,Math.floor((now-start)/100)/6);$('ovScore').textContent=fmt(Math.round(target*part));if(part<1)requestAnimationFrame(count);};requestAnimationFrame(count);}
 $('ovSub').textContent=KO.문구16+mergeLevel(mergeBestValue(g,[...runFound]))+KO.문구18+g.moves+KO.문구19+(undosUsed+removesUsed+rerollsUsed+stashesUsed+takesUsed)+KO.문구7;
 $('ovRecord').textContent=g.score>baseline?[KO.문구20]:KO.문구21+fmt(store.best(recordMode()))+KO.문구12;
 $('cardRow').replaceChildren(...collection.result(runFound));
 $('resultTime').textContent=KO.문구1+formatTime(elapsed())+' · 오늘 '+$('resultTime').dataset.outing+'번째 나들이';$('cardMeta').textContent=KO.문구22+runFound.size+'/16';
 $('ovContinue').hidden=true;$('ovUndo').disabled=!actions.undo;$('ovRemove').disabled=!actions.removable.length;
 $('ovOffer').hidden=!actions.pick.length;$('ovOfferCount').textContent=g.offers>1?'×'+g.offers:'';
 if(!$('result').open)$('result').showModal();
}
function endGame(){
 stopClock();persist();
 const entry={gameId,mode:recordMode(),dailyNo:mode==='daily'?dailyNo:null,start:startedAt,end:Date.now(),score:g.score,best:mergeBestValue(g,[...runFound]),moves:g.moves,itemsUsed:undosUsed+removesUsed,undosUsed,removesUsed,rerollsUsed,stashesUsed,takesUsed,bagCount:g.bag?.length??0,picks:[...picks],offersLeft:g.offers,elapsedMs:elapsed(),reason:'over',runFound:[...runFound],endRowLength:g.row.length};
 store.setBest(recordMode(),g.score);if(mode==='daily')store.setDaily(String(dailyNo)+(activePreview===1?'-hard':''),{score:g.score,best:mergeBestValue(g,[...runFound]),moves:g.moves,row:[...g.row]});
 store.log(entry);uploadLogs([entry],store.data.id).catch(()=>{});
 audio.play('over');if(g.score>baseline&&!recordSound){audio.play('record');recordSound=true;}
 $('board').classList.remove('shake');void $('board').offsetWidth;$('board').classList.add(reduced()?'fade':'shake');
 document.getElementById('row').classList.add('falling-asleep');const id=gameId;clearTimeout(endTimer);endTimer=setTimeout(()=>{if(gameId===id&&g.over)showResult();},reduced()?0:360);
 if(store.unavailable)toast(KO.문구23);
}
function canInput(){return !document.querySelector('#guide[open],#collection[open],#animalDetail[open]')&&!home&&!paused&&!$('settings').open&&!bagOpen&&!mergeActions(g).pick.length;}
const inputBuffer=createInputBuffer((side,at,surface)=>{commitPlace(side,surface);const delay=performance.now()-at;if(testing){window.__inputDelays??=[];window.__inputDelays.push(delay);console.info(KO.문구24,delay);}});
function place(side,at=performance.now(),surface=null){if(canInput()||bagOpen)inputBuffer.push(side,at,surface);}
function commitPlace(side,surface=null){
 if(bagOpen){take(side);return;}
 if(!canInput()||removing||!mergeActions(g).place)return;
 const r=mergePlace(g,side,rng);g=r.state;store.data.hintSeen=true;
 const timing=testing?{start:performance.now()}:null;
 render(r);if(timing)timing.render=performance.now();haptic(r.chain>1?'chain':r.chain?'merge':'place',store.data.settings.vibration);if(timing)timing.haptic=performance.now();if(surface)audio.touch(surface);if(r.chain||!surface)audio.play(r.chain?'merge':'place',r.made,r.chain);if(timing)timing.audio=performance.now();fx.play(r);feel.play(r);if(timing){timing.fx=performance.now();window.__placeTiming=timing;}if(r.offered)offered();if(g.over)endGame();
}
// 128 이상을 만들어 보충 카드가 생겼을 때 (규칙은 코어, 여기서는 알림만)
function offered(){audio.play('offer');toast(KO.문구25);}
function pick(kind){
 if(home||paused||$('settings').open)return;const r=mergePick(g,kind);if(!r.ok){toast(r.reason===KO.문구26?[KO.문구27]:KO.문구28);return;}
 g=r.state;picks.push(kind);render();document.querySelectorAll('.items b').forEach(b=>pixelAnimate(b,[{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],{duration:reduced()?0:250}));audio.play('pick');if(g.over)showResult();
}
function fail(reason){haptic('error',store.data.settings.vibration);toast(reason===KO.문구29?mergeLevel(MERGE_FINAL)+[KO.문구30]:reason===KO.문구31?[KO.문구32]:KO.문구28);}
function undo(){
 if(!canInput()||g.over)return;const r=mergeUndo(g);if(!r.ok){fail(r.reason);return;}
 clearTimeout(endTimer);g=r.state;undosUsed++;removing=false;close('result');fx.clear();render();audio.play('undo');
}
function toggleRemove(){
 if(!canInput()||g.over)return;
 if(removing){cancelRemove();return;}
 if(!mergeActions(g).removable.length){toast(KO.문구33);return;}
 clearTimeout(endTimer);removing='remove';close('result');render();
}
function cancelRemove(){removing=false;render();if(g.over)showResult();}
function removeAt(index){
 const r=mergeRemove(g,index,rng);if(!r.ok){fail(r.reason);return;}
 g=r.state;removesUsed++;removing=false;close('result');render(r);audio.play('remove');if(r.chain)audio.play('merge',r.made,r.chain);fx.play(r);feel.play(r,{entered:false});if(r.offered)offered();if(g.over)endGame();
}
function reroll(){
 if(!canInput())return;const r=mergeReroll(g,rng);if(!r.ok){fail(r.reason);return;}
 g=r.state;rerollsUsed++;removing=false;render();reactAnimal($('next').querySelector('.animal'),reduced());audio.play('reroll');
}
async function share(){
 const text=shareText(),card=await shareCard({title:config.APP_NAME,score:g.score,moves:g.moves,levels:[...runFound]});store.event('share-click',{gameId,mode});
 try{
 if(window.hanjulNativeShare){await window.hanjulNativeShare({title:config.APP_NAME,text,dataUrl:card.dataUrl});store.event('share',{gameId});return;}
 if(typeof navigator.share==='function'){const file=new File([card.blob],KO.문구305,{type:'image/png'});await navigator.share({title:config.APP_NAME,text,...(navigator.canShare?.({files:[file]})?{files:[file]}:{})});store.event('share',{gameId});return;}
 await copy(text);store.event('copy',{gameId});toast(KO.문구34);
 }catch(e){if(e.name!=='AbortError')toast(KO.문구35);}finally{pauseGame();}
}
async function copy(text){
 if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return;}catch{}}
 const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;left:0;top:0;opacity:0';($('result').open?$('result'):document.body).append(t);t.select();
 const ok=document.execCommand('copy');t.remove();if(!ok)throw new Error(KO.문구36);
}
$('refreshCards').onclick=()=>{if(home||paused||$('settings').open)return;const result=mergeRefreshCards(g,rng);if(!result.ok)return;g=result.state;render();audio.play('refresh');};
$('leftBtn').onclick=()=>place('L');$('rightBtn').onclick=()=>place('R');
$('undoBtn').onclick=undo;$('removeBtn').onclick=toggleRemove;$('rerollBtn').onclick=reroll;
$('ovUndo').onclick=undo;$('ovRemove').onclick=toggleRemove;$('cancelRemove').onclick=cancelRemove;
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(b.dataset.pick));
// 선택만으로 횟수를 소비하지 않는다. 좌우로 놓는 순간 코어가 확정한다.
 function bagControls(){
  $('bagDrawer').hidden=!bagOpen;$('game').classList.toggle('bag-open',bagOpen);
  document.querySelectorAll('#game .items,#board,.stage').forEach(el=>el.inert=bagOpen);
  $('leftBtn').disabled=$('rightBtn').disabled=bagOpen?bagSelected<0:!mergeActions(g).place||removing;
  $('leftBtn').textContent=bagOpen?[KO.문구37]:KO.문구38;$('rightBtn').textContent=bagOpen?[KO.문구39]:KO.문구40;
 }
 function hideBag(){bagOpen=false;bagSelected=-1;$('bagDrawer').hidden=true;$('game').classList.remove('bag-open');document.querySelectorAll('#game .items,#board,.stage').forEach(el=>el.inert=false);if(g)bagControls();}
 function flyAnimal(n,from,to){
  if(reduced())return;const im=tile(n);im.className='tile-image animal bag-flight';im.style.cssText='left:'+from.left+'px;top:'+from.top+'px;width:'+from.width+'px;height:'+from.height+'px';document.body.append(im);
  const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2;
  const animation=pixelAnimate(im,[{translate:'0 0',opacity:1},{translate:snapPixel(dx*.25)+'px '+snapPixel(dy*.2-16)+'px',opacity:1},{translate:snapPixel(dx*.5)+'px '+snapPixel(dy*.5-24)+'px',opacity:1},{translate:snapPixel(dx*.75)+'px '+snapPixel(dy*.75-12)+'px',opacity:1},{translate:snapPixel(dx)+'px '+snapPixel(dy)+'px',opacity:0}],{duration:600});animation.onfinish=()=>im.remove();setTimeout(()=>im.remove(),650);
 }
 $('bagSymbol').append(itemIcon('stash'));
 for(const [id,kind] of [['undoBtn','undo'],['removeBtn','remove'],['rerollBtn','reroll'],['stashBtn','stash'],['takeBtn','take']])$(id).querySelector('.item-icon').replaceChildren(itemIcon(kind));
 $('stashBtn').onclick=()=>{if(!canInput())return;if(removing==='stash'){cancelRemove();return;}if(!mergeActions(g).stash){toast(KO.문구444);return;}clearTimeout(endTimer);removing='stash';close('result');render();};
function stashAt(target,fromEl){accessibility.bag();const value=target==='next'?g.next:target==='after'?g.after:g.row[target];const from=(fromEl||$('next')).getBoundingClientRect(),r=mergeStash(g,rng,target);if(!r.ok){fail(r.reason);return;}g=r.state;stashesUsed++;removing=false;close('result');render(r.target==='row'?r:undefined);flyAnimal(value,from,$('bagAnchor').getBoundingClientRect());audio.play('stash');if(r.chain){audio.play('merge',r.made,r.chain);fx.play(r);}pixelAnimate($('bagAnchor'),[{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],{duration:reduced()?0:280});toast(KO.문구41);if(r.offered)offered();if(g.over)endGame();}
$('next').addEventListener('click',()=>{if(removing==='stash'&&canInput())stashAt('next',$('next'));});$('after').addEventListener('click',()=>{if(removing==='stash'&&canInput())stashAt('after',$('after'));});
 $('takeBtn').onclick=()=>{if(!canInput()||!mergeActions(g).take)return;removing=false;bagSelected=-1;bagOpen=true;$('bagHint').textContent=KO.문구42;
  $('bagList').replaceChildren(...g.bag.map((n,i)=>{const button=document.createElement('button');button.dataset.bagIndex=i;button.append(tile(n,{variant:200+i,quiet:true}));button.setAttribute('aria-label',animalNames[n]+' '+mergeLevel(n)+KO.문구43);button.setAttribute('aria-pressed','false');button.onclick=()=>{bagSelected=i;document.querySelectorAll('[data-bag-index]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.bagIndex)===i)));$('bagHint').textContent=animalNames[n]+josa(animalNames[n],KO.문구44)+KO.문구45+mergeLevel(n)+KO.문구43;bagControls();};return button;}));bagControls();layers();$('bagList').querySelector('button')?.focus();};
 function take(side){if(!bagOpen||paused||home||$('settings').open)return;if(bagSelected<0){$('bagHint').textContent=KO.문구46;return;}const from=$('bagList').children[bagSelected].getBoundingClientRect(),n=g.bag[bagSelected],r=mergeTake(g,bagSelected,side,rng);if(!r.ok){fail(r.reason);return;}g=r.state;takesUsed++;hideBag();render(r);const target=document.querySelector('[data-index="'+r.index+'"]');if(target)flyAnimal(n,from,target.getBoundingClientRect());audio.play(r.chain?'merge':'take',r.made,r.chain);fx.play(r);feel.play(r);if(r.offered)offered();if(g.over)endGame();}
 $('closeBag').onclick=()=>{hideBag();render();$('takeBtn').focus();};
 $('againBtn').onclick=()=>newGame();$('shareBtn').onclick=share;
$('board').onclick=e=>{
 if(!canInput())return;const block=e.target.closest('[data-index]');
 if(removing){if(block)(removing==='stash'?stashAt:removeAt)(Number(block.dataset.index),block);else cancelRemove();return;}
 if(block){reactAnimal(block.querySelector('.animal'),reduced(),{sound:true});for(const adjacent of [block.previousElementSibling,block.nextElementSibling]){const a=adjacent?.querySelector('.animal');if(a){a.dataset.neighborReaction='glance';reactAnimal(a,reduced());}}return;}
 const b=$('board').getBoundingClientRect();
 const x=e.detail===0&&block?block.getBoundingClientRect().left+block.clientWidth/2:e.clientX;
 place(x<b.left+b.width/2?'L':'R');
};
$('settingsBtn').onclick=()=>{if(home){settings();$('settings').showModal();layers();}else pauseGame();};
$('resumeBtn').onclick=resumeGame;
$('quitBtn').onclick=()=>flow.confirmHome();
$('pauseSettingsBtn').onclick=()=>{settings();$('settings').showModal();layers();};
$('closeSettings').onclick=()=>close('settings');
$('settings').addEventListener('close',()=>{layers();if(paused)$('pauseSettingsBtn').focus();});
$('settings').onclick=e=>{if(e.target===$('settings')){const r=e.target.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)close('settings');}};
$('result').addEventListener('cancel',e=>e.preventDefault());
for(const [id,key] of [['soundSetting','sound'],['vibrationSetting','vibration']]){
 $(id).onchange=e=>{store.setting(key,e.target.type==='checkbox'?e.target.checked:e.target.value);settings();if(key==='sound')audio.unlock();};
}
$('googleBtn').onclick=()=>toast(KO.문구47);
$('privacyBtn').onclick=async()=>{const dialog=document.createElement('dialog'),sheet=document.createElement('div');sheet.className='sheet';const parsed=new DOMParser().parseFromString(await (await fetch('./privacy.html')).text(),'text/html');sheet.append(...parsed.body.childNodes);const button=document.createElement('button');button.textContent=KO.문구144;button.onclick=()=>dialog.close();sheet.append(button);dialog.append(sheet);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();};
function restart(){minigames?.close();$('modes').hidden=!config.DAILY_VISIBLE;if(mode==='daily'&&store.dailyRemaining([new Date().getFullYear(),String(new Date().getMonth()+1).padStart(2,'0'),String(new Date().getDate()).padStart(2,'0')].join('-'))===0){toast(KO.문구4);return;}home=false;$('home').hidden=true;$('game').hidden=false;close('settings');hideBag();newGame();if(!reduced())pixelAnimate($('next'),[{translate:'0 24px',opacity:0},{translate:'0 0',opacity:1}],{duration:240});}
// 홈의 '시작'은 놀이 고르기 화면으로 간다. 본편 카드를 고르면 restart, 미니게임 카드는 minigames.js 가 맡는다.
const minigames=setupMinigames({store,audio,reduced,onMain:()=>{restart();},onHome:()=>{home=true;$('home').hidden=false;$('game').hidden=true;$('modes').hidden=!config.DAILY_VISIBLE;layers();$('startBtn').focus();}});
$('startBtn').onclick=()=>{close('settings');$('home').hidden=true;$('game').hidden=true;$('modes').hidden=true;minigames.openSelect();};$('restartBtn').onclick=restart;$('settingsRestartBtn').onclick=restart;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{const previous=mode;mode=b.dataset.mode;if(!newGame())mode=previous;});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&!b.classList.contains('slot')){audio.knock();if(b.closest('.items')||b.dataset.pick)haptic('item',store.data.settings.vibration);}},true);
document.addEventListener('pointerdown',()=>audio.unlock(),{passive:true});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select,textarea'))return;
 if(!home&&!$('settings').open&&mergeActions(g).pick.length&&!paused&&['1','2','3'].includes(e.key)){e.preventDefault();pick(mergeActions(g).pick[Number(e.key)-1]);return;}
 if(e.key==='Escape'&&paused&&!$('settings').open){e.preventDefault();resumeGame();return;}
 if(e.key==='Escape'&&removing){e.preventDefault();cancelRemove();return;}
 if(bagOpen&&!paused){if(e.key==='Escape'){e.preventDefault();$('closeBag').click();}else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();take(e.key==='ArrowLeft'?'L':'R');}return;}
 if(!canInput())return;const k=e.key.toLowerCase();
 if(['arrowleft','arrowright','z','x','c','1','2','3'].includes(k)){e.preventDefault();audio.unlock();}
 if(k==='arrowleft')place('L');else if(k==='arrowright')place('R');else if(k==='z')undo();else if(k==='x')toggleRemove();else if(k==='c')reroll();
 else if(['1','2','3'].includes(k)){const kind=mergeActions(g).pick[Number(k)-1];if(kind)pick(kind);}
});
$('previewSetting').onchange=e=>{store.setting('preview',Number(e.target.value));toast(KO.문구49);};
motion.addEventListener('change',settings);
document.title=config.APP_NAME;document.querySelectorAll('[data-app-name]').forEach(e=>e.textContent=config.APP_NAME);
$('version').textContent=config.APP_NAME+' '+config.VERSION;
document.querySelector('.rule-note').textContent=mergeLevel(MERGE_FINAL)+KO.문구50+MERGE_REFILL_FROM+KO.문구51;
$('guideCapacity').textContent=KO.문구52+MERGE_MAX+KO.문구53+(MERGE_MAX+1)+KO.문구54;
$('guideBag').textContent=KO.문구55+MERGE_BAG_MAX+KO.문구56+MERGE_STASHES+KO.문구57+MERGE_TAKES+KO.문구58;
$('guideRewards').textContent=mergeLevel(MERGE_REFILL_FROM)+KO.문구59+MERGE_REFILL_FROM+KO.문구60+MERGE_CARD_REFRESH+KO.문구61+MERGE_UNDOS+KO.문구62+MERGE_REMOVES+KO.문구63+MERGE_REROLLS+KO.문구58;
$('modes').hidden=!config.DAILY_VISIBLE;$('ad-slot').hidden=!config.AD_SLOT;
$('googleBtn').hidden=config.LOGIN_MODE!=='google-optional';$('accountText').hidden=config.LOGIN_MODE==='google-optional';
$('home').hidden=!home;$('game').hidden=home;
// 도전은 앱 안의 버튼으로만 시작한다.
const flow=setupFlow(store,{resume:resumeGame,restart,home:goHome,settings:()=>store.data.settings});
const preferences=setupPreferences(store,{changed:settings,toast});
setupUI(store,audio);setupRecords(store);const accessibility=setupAccessibility(store,toast);const diagnostics=setupDiagnostics(store);const stability=setupStability(store,{toast,retry:()=>store.save()});
settings();
const saved=store.data.session;
if(saved){activePreview=saved.preview===1?1:2;runFound=new Set((Array.isArray(saved.runFound)?saved.runFound:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=16));({g,mode,gameId,startedAt,baseline,undosUsed,removesUsed,rerollsUsed,picks,dailyNo,dateKey,elapsedMs}=saved);g=mergeUpgrade(g);stashesUsed=saved.stashesUsed??0;takesUsed=saved.takesUsed??0;rng=mergeRng(1);rng.setState(saved.rngState);home=config.HOME_SCREEN||saved.home===true;paused=!home;$('home').hidden=!home;$('game').hidden=home;render();}
else newGame(testing?Number(query.get('seed')||7):undefined);
setInterval(()=>{$('playTime').textContent=formatTime(elapsed());if(tickAt!==null)persist();},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!home)pauseGame();});
addEventListener('pagehide',()=>{stopClock();persist();});
addEventListener('pageshow',e=>{if(e.persisted&&!home)pauseGame();});
window.hanjul={get state(){return structuredClone(g);},get elapsedMs(){return elapsed();},get records(){return structuredClone(store.data);}};
if(testing)window.hanjul.test={
 newGame:(seed=7)=>newGame(seed),
 setState:s=>{clearTimeout(endTimer);close('result');hideBag();g=mergeUpgrade(structuredClone(s));removing=false;render();if(g.over)endGame();},
 get particleCount(){return fx.particleCount;},shareText,audio,stability,diagnostics,
};
// 로컬 화면 검증용 고정 장면. 일반 플레이에서는 활성화되지 않는다.
if(testing&&query.get('preview')==='reward'){g={...mergeNew(rng),row:[128],offers:1,best:128};render();}
if(testing&&query.get('preview')==='pause')pauseGame();
if(testing&&['haven','bag'].includes(query.get('preview'))){g={...mergeNew(rng),row:[2,4,8,16,32,64,128,256,512],next:8192,after:16384,bag:[2,4,8,16,32,2,4,8,16,32]};render();if(query.get('preview')==='bag')$('takeBtn').click();}
// 설치 후 재접속은 캐시로 가능하다. 최초 실행에는 로컬 또는 웹 서버가 필요하다.
if(!window.__HANJUL_STANDALONE__&&location.protocol!=='file:'&&'serviceWorker' in navigator&&!testing&&!window.Capacitor?.isNativePlatform?.())navigator.serviceWorker.register('./sw.js').catch(()=>{});

// 안드로이드 앱의 뒤로가기·백그라운드 전환도 같은 저장/일시정지를 사용한다.
window.addEventListener('hanjul-native-pause',()=>{if(!home)pauseGame();else persist();});
window.addEventListener('hanjul-native-back',e=>{
 for(const dialog of [...document.querySelectorAll('dialog[open]')].reverse()){if(dialog.id!=='result'){e.preventDefault();dialog.close();return;}}
 for(const id of ['animalDetail','collection','guide','settings'])if($(id).open){e.preventDefault();close(id);return;}
 if(home){if(minigames.back())e.preventDefault();return;}e.preventDefault();if(bagOpen){hideBag();render();}else if(removing)cancelRemove();else if(paused)resumeGame();else pauseGame();
});

setupCreatures();
const ground=document.getElementById('ground');
installGroundInput({ground,next:$('next'),enabled:canInput,place,cancelRemove:()=>{if(!removing)return false;cancelRemove();return true;},feedback:e=>{const regions=[['.stump','wood'],['.stone','stone'],['[data-touch-surface=water]','water']].flatMap(([selector,surface])=>[...ground.querySelectorAll(selector)].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>({surface,...el.getBoundingClientRect().toJSON()})));const surface=touchSurface(e.clientX,e.clientY,regions);ground.dataset.surface=surface;return surface;}});
ground.dataset.hint=String(g.moves<3);

window.addEventListener('hanjul-animal-sound',e=>audio.animal(e.detail.level));

// 일반 메뉴 버튼은 짧게 응답하고 게임 행동의 전용 효과음과 중복하지 않는다.
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.disabled&&b.closest('#home, #settings, #guide, #collection'))audio.play('button');});
