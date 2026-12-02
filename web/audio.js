import {mergeLevel} from '../core/merge.mjs';
import {AUDIO_FILES,createAudioFiles} from './audio-files.js';
// 검수된 파일을 우선 재생하고 준비 전·재생 실패에는 기존 합성음으로 복귀한다.
export function scheduleWoodKnock(context){
 const t=context.currentTime;
 for(const [frequency,volume,decay] of [[185,.16,.105],[427,.075,.065],[913,.028,.025]]){
  const o=context.createOscillator(),g=context.createGain();o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(frequency*.86,t+decay);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.0015);g.gain.exponentialRampToValueAtTime(.00001,t+decay);
  o.connect(g).connect(context.destination);o.start(t);o.stop(t+decay+.005);o.onended=()=>{o.disconnect();g.disconnect();};
 }
}
export function createAudio(settings,options={}){
 const bank=createAudioFiles(options);let lastSource=null,unlockPromise;
 let context,master,muted=false,musicBlocked=false;const channels={},voices=[];let latency=null;
 function prepare(){if(!context||master)return;master=context.createGain();master.connect(context.destination);for(const key of ['sfx','music','ambient']){channels[key]=context.createGain();channels[key].connect(master);}update();}
 function update(){if(!master)return;const now=context.currentTime;master.gain.setValueAtTime(muted||!settings().sound?0:1,now);for(const key of Object.keys(channels))channels[key].gain.setTargetAtTime(key==='music'&&musicBlocked?0:(settings()[key+'Volume']??.5),now,.03);}
 function silence(value){muted=value;update();if(value)for(const v of voices.splice(0))try{v.o.stop();}catch{}}
 globalThis.document?.addEventListener('visibilitychange',()=>silence(document.hidden));globalThis.addEventListener?.('hanjul-native-pause',()=>silence(true));globalThis.addEventListener?.('hanjul-native-active',()=>silence(false));globalThis.addEventListener?.('hanjul-audio-focus',e=>{musicBlocked=Boolean(e.detail?.otherMusic);update();});
 // 오디오 장치는 실제 첫 조작에서 열고 홈 로딩에서는 만들지 않는다.
 function unlock(){
  if(!settings().sound)return Promise.resolve(false);
  try{
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return Promise.resolve(false);
   context??=new C();prepare();update();void bank.preload(context);
   if(context.state==='running')return Promise.resolve(true);
   if(unlockPromise)return unlockPromise;
   const start=performance.now();
   unlockPromise=context.resume().then(()=>{latency=performance.now()-start;return context.state==='running';}).catch(()=>false).finally(()=>{unlockPromise=null;});
   return unlockPromise;
  }catch{return Promise.resolve(false);}
 }
 function file(key,fallback,{priority=1}={}){
  if(muted||!settings().sound)return;
  const started=performance.now();
  const run=()=>{
   if(muted||!settings().sound||context?.state!=='running'||performance.now()-started>(priority>1?2000:250))return;
   const buffer=bank.get(key);
   if(buffer&&priority>1&&voices.length>=12){const lowest=voices.reduce((a,b)=>a.priority<=b.priority?a:b);try{lowest.o.stop();}catch{}const index=voices.indexOf(lowest);if(index>=0)voices.splice(index,1);}
   if(buffer&&voices.length<12){
    let source;
    try{
     source=context.createBufferSource();source.buffer=buffer;source.connect(channels.sfx);
     const voice={o:source,priority};source.onended=()=>{source.disconnect();const i=voices.indexOf(voice);if(i>=0)voices.splice(i,1);};
     source.start();voices.push(voice);lastSource={key,source:'file'};return;
    }catch{try{source?.disconnect();}catch{}}
   }
   lastSource={key,source:'fallback'};fallback();
  };
  const afterUnlock=()=>{
   if(bank.get(key)===undefined&&(options.files??AUDIO_FILES)[key]?.length)void bank.load(key,context).then(run);else run();
  };
  const ready=unlock();if(context?.state==='running')afterUnlock();else void ready.then(ok=>{if(ok)afterUnlock();});
 }
 function animal(level){
  if(!Number.isInteger(level)||level<1||level>16)return;
  file('animal-'+String(level).padStart(2,'0'),()=>synthetic('place',2**level),{priority:4});
 }
 function touch(surface){
  const fallback={grass:'place',wood:'undo',stone:'remove',water:'pick'}[surface];
  if(fallback)file('touch-'+surface,()=>synthetic(fallback));
 }

 function tone(freq,delay,duration,gain=.045,type='sine',end=freq,channel='sfx',priority=1){
 if(!context||context.state!=='running'||muted||!settings().sound)return;
 if(voices.length>=12){const lowest=voices.reduce((a,b)=>a.priority<=b.priority?a:b);if(lowest.priority>priority)return;try{lowest.o.stop();}catch{}voices.splice(voices.indexOf(lowest),1);}
 const pitch=.95+Math.random()*.1;freq*=pitch;end*=pitch;gain=Math.min(.08,gain)/Math.sqrt(Math.max(1,voices.length));
 const t=context.currentTime+delay,o=context.createOscillator(),g=context.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(end,25),t+duration);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(channels[channel]);const voice={o,priority};voices.push(voice);o.start(t);o.stop(t+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();const i=voices.indexOf(voice);if(i>=0)voices.splice(i,1);};
 }
 function knock(){if(!context)return;tone(185,0,.105,.04,'sine',159);}
 const fileEffects=new Set(['place','undo','remove','reroll','stash','take','pick','offer','refresh','button']);
 function play(kind,value=2,chain=1){
  // 합체 알림음을 겹치지 않아 새 동물의 울음이 묻히지 않게 한다.
  if(kind==='merge'){const level=mergeLevel(value);animal(level);if(chain>1)synthetic('chain',value,chain);if(level>=9)synthetic('thump',value,chain);return;}
  if(fileEffects.has(kind))file('effect-'+kind,()=>synthetic(kind,value,chain));else synthetic(kind,value,chain);
 }
 function synthetic(kind,value=2,chain=1){
 const rank=Math.max(1,Math.log2(value||2));
 if(settings().sound&&context)try{unlock();
 if(kind==='place')tone(520-rank*15,0,.045+rank*.002,.018,'triangle');
 if(kind==='merge'){const f=280+rank*50;for(let i=0;i<Math.min(chain,4);i++){tone(f*2**(i/12),i*.025,.1,.025+rank*.002,'sine',f,'sfx',3);if(rank>5)tone(f/2,i*.025,.12,.018,'triangle',f/2,'sfx',3);}}
 if(kind==='chain'){for(let i=1;i<Math.min(chain,5);i++)tone(440*2**((i*3)/12),.05+i*.07,.09,.03,'sine',440,'sfx',3);}
 if(kind==='thump'){tone(95,0,.26,.07,'triangle',55,'sfx',3);tone(48,.02,.3,.05,'sine',40,'sfx',3);}
 if(kind==='over')tone(180,0,.22,.06,'triangle',50);
 if(kind==='undo')tone(620,0,.13,.035,'sine',310);
 if(kind==='remove'){tone(220,0,.08,.03,'triangle');tone(660,.055,.09,.025);}
 if(kind==='reroll'){tone(390,0,.06);tone(520,.06,.06);tone(780,.12,.08);}
 if(kind==='record')for(const [i,f] of [523,659,784].entries())tone(f,i*.07,.1,.035);
 if(kind==='offer'){tone(660,0,.08,.03);tone(880,.08,.12,.03);}
 if(kind==='button')tone(520,0,.035,.018,'triangle');
 if(kind==='refresh')tone(600,0,.09,.025,'sine',780);
 if(kind==='take')tone(330,0,.1,.025,'sine',440);
 if(kind==='stash')tone(220,0,.1,.025,'sine',110);
 if(kind==='pick')tone(740,0,.1,.03,'sine',370);
 }catch{}
 if(settings().vibration&&typeof navigator.vibrate==='function')try{if(kind==='over')navigator.vibrate(80);}catch{}
 }
 return {unlock,play,animal,touch,knock,update,silence,background(channel='music'){unlock();tone(channel==='music'?220:110,0,.3,.01,'sine',110,channel,0);},get status(){return {muted,musicBlocked,voices:voices.length,latency,lastSource,readyFiles:bank.ready,contextState:context?.state??'uncreated',volumes:Object.fromEntries(Object.keys(channels).map(k=>[k,k==='music'&&musicBlocked?0:(settings()[k+'Volume']??.5)]))};}};
}
