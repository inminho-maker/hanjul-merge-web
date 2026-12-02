import {KO} from './strings.ko.js';
import {mergeThemeUnlocks} from '../core/merge.mjs';
import {ANIMALS} from './animal-catalog.js';
// 2026-12-01: 화면 방향은 세로 고정만 지원한다(가로 모드 옵션 제거).
export const preferenceDefaults={sfxVolume:.7,musicVolume:.4,ambientVolume:.4,background:'realtime',orientation:'portrait',effects:'system',season:true,fontSize:'normal',largeButtons:false,favorite:0,decoration:0,hints:true,numbers:false,contrast:false};
export function cleanPreferences(raw={}){
 const out={...preferenceDefaults};
 for(const [key,value] of Object.entries(out)){
  const candidate=raw[key];
  if(typeof candidate!==typeof value)continue;
  if(typeof value==='boolean')out[key]=candidate;
  else if(typeof value==='number'&&Number.isFinite(candidate))out[key]=key.endsWith('Volume')?Math.max(0,Math.min(1,candidate)):Math.max(0,Math.min(16,Math.floor(candidate)));
 }
 for(const [key,values] of Object.entries({background:['day','night','realtime','system'],orientation:['portrait'],effects:['all','particles-off','off','system'],fontSize:['small','normal','large']}))if(values.includes(raw[key]))out[key]=raw[key];
 if(raw.preferencesVersion!==1){
  if(raw.theme==='dark'&&(!raw.background||raw.background==='realtime'))out.background='night';
  else if(!raw.background&&raw.theme==='light')out.background='day';
  if(raw.reducedMotion===true)out.effects='off';
 }
 out.preferencesVersion=1;
 return out;
}
export function setupPreferences(store,{changed,toast}){
 const sheet=document.querySelector('#settings .sheet'),root=document.documentElement;
 const group=document.createElement('section');group.id='preferences';
 let section;
 const heading=(text,id)=>{section=document.createElement('details');section.id='settings-'+id;section.name='settings-group';const summary=document.createElement('summary');summary.textContent=text;section.append(summary);group.append(section);};
 const move=(id,target=section)=>{const el=document.getElementById(id);if(el)target.append(el.closest('.setting')||el);};
 function control(key,label,type,options){const wrap=document.createElement('label');wrap.className='setting';wrap.textContent=label;const input=document.createElement(type==='select'?'select':'input');input.id='pref-'+key;input.dataset.preference=key;input.setAttribute('aria-label',label);if(type==='select'){for(const [value,text] of options){const o=new Option(text,value);input.add(o);}}else{input.type=type;if(type==='range'){input.min=0;input.max=1;input.step=.01;}}
 input.addEventListener(type==='range'?'input':'change',()=>{store.setting(key,type==='checkbox'?input.checked:type==='range'||['favorite','decoration'].includes(key)?Number(input.value):input.value);apply();changed();});wrap.append(input);
 if(type==='range'){wrap.classList.add('volume-setting');const output=document.createElement('output');output.htmlFor=input.id;output.id=input.id+'-value';wrap.append(output);}
 section.append(wrap);}
 heading(KO.문구99,'sound');move('soundSetting');move('vibrationSetting');for(const [key,label] of [['sfxVolume',KO.문구100],['musicVolume',KO.문구101],['ambientVolume',KO.문구102]])control(key,label,'range');
 heading(KO.문구103,'screen');control('background',KO.문구104,'select',[['day',KO.문구105],['night',KO.문구106],['realtime',KO.문구107],['system',KO.문구108]]);control('effects',KO.문구112,'select',[['all',KO.문구113],['particles-off',KO.문구114],['off',KO.문구115],['system','시스템 따라가기']]);
 const note=document.createElement('p');note.textContent=KO.문구116;section.append(note);
 control('season',KO.문구117,'checkbox');control('fontSize',KO.문구118,'select',[['small',KO.문구119],['normal',KO.문구120],['large',KO.문구121]]);control('largeButtons',KO.문구122,'checkbox');control('decoration',KO.문구123,'select',[[0,KO.문구124],[4,KO.문구125],[8,KO.문구126],[12,KO.문구127],[16,KO.문구128]]);control('favorite',KO.문구129,'select',[[0,KO.문구130],...ANIMALS.map(a=>[a.level,a.name])]);
 heading('플레이','play');move('previewSetting');move('settingsRestartBtn');section.append(sheet.querySelector('.rule-note'));
 heading('데이터·정보','data');move('accountSetting');section.append(sheet.querySelector('.app-info'));
 for(const [id,label] of [['credits',KO.문구132],['contact',KO.문구133],['backup',KO.문구134],['restore',KO.문구135],['reset',KO.문구136]]){const b=document.createElement('button');b.id='pref-'+id;b.textContent=label;b.setAttribute('aria-label',label);section.append(b);}
 document.getElementById('themeSetting')?.closest('.setting').remove();document.getElementById('motionSetting')?.closest('.setting').remove();sheet.append(group);
 const greeting=document.createElement('p');greeting.id='timeGreeting';document.getElementById('home').append(greeting);
 const sky=document.createElement('div');sky.className='time-sky';sky.setAttribute('aria-hidden','true');sky.innerHTML='<span class="moon"></span><span class="stars">·　·　　·　·</span>';document.querySelector('.stage').prepend(sky);
 function apply(){const s=store.data.settings;const hour=(location.search.includes('test=1')&&Number.isFinite(window.__auditHour))?window.__auditHour:new Date().getHours();const time=s.background==='night'?'night':s.background==='day'?'day':s.background==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'night':'day'):hour<6||hour>=20?'night':hour<10?'morning':hour<17?'day':'sunset';greeting.textContent=hour<6?[KO.문구137]:hour<12?[KO.문구138]:hour<18?[KO.문구139]:KO.문구140;root.dataset.time=time;root.dataset.theme=time==='night'?'dark':'light';root.dataset.reduced=String(s.effects==='off'||(s.effects==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches));root.dataset.season=s.season?['winter','spring','summer','autumn'][Math.floor((new Date().getMonth()+1)%12/3)]:'none';root.dataset.orientation='portrait';root.dataset.effects=s.effects;root.dataset.fontSize=s.fontSize;root.dataset.largeButtons=String(s.largeButtons);root.dataset.decoration=String(s.decoration);root.dataset.backgroundStopped=String(document.hidden||root.dataset.reduced==='true');root.style.setProperty('--user-font-scale',s.fontSize==='large'?1.2:s.fontSize==='small'?.9:1);
 // 연출을 끄는 순간 이미 재생 중인 프레임도 종료한다.
 if(root.dataset.reduced==='true')for(const animation of document.getAnimations()){try{if(Number.isFinite(animation.effect.getComputedTiming().endTime))animation.finish();else animation.cancel();}catch{animation.cancel();}}
 for(const input of group.querySelectorAll('input[type=range]'))input.disabled=!s.sound;
 for(const input of group.querySelectorAll('[data-preference]')){const value=s[input.dataset.preference];if(input.type==='checkbox')input.checked=value;else input.value=String(value);if(input.type==='range'){const text=Math.round(Number(value)*100)+'%';document.getElementById(input.id+'-value').textContent=text;input.setAttribute('aria-valuetext',text);}}
 for(const o of document.getElementById('pref-decoration').options)o.disabled=!mergeThemeUnlocks(store.data.discovered).includes(Number(o.value));
 for(const o of document.getElementById('pref-favorite').options)o.disabled=Number(o.value)!==0&&!store.data.discovered.includes(Number(o.value));
 const recent=store.data.discovered.slice(-4);const favorite=s.favorite||recent[Math.floor(Math.random()*recent.length)]||1;const homeImage=document.querySelector('#home>img');homeImage.src='assets/animals-v5/'+favorite+'.webp';homeImage.alt=ANIMALS[favorite-1]?.name||KO.문구141;
 if(window.hanjulOrientation)window.hanjulOrientation('portrait').catch(()=>toast(KO.문구142));
 }
 document.addEventListener('visibilitychange',apply);matchMedia('(prefers-color-scheme: dark)').addEventListener('change',apply);matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',apply);setInterval(apply,60000);
 document.getElementById('pref-credits').onclick=()=>{const d=document.createElement('dialog');const p=document.createElement('p');p.textContent=KO.문구143;const b=document.createElement('button');b.textContent=KO.문구144;b.onclick=()=>d.close();d.append(p,b);document.body.append(d);d.onclose=()=>d.remove();d.showModal();};
 document.getElementById('pref-contact').onclick=()=>toast(KO.문구145);
 document.getElementById('pref-backup').onclick=async()=>{if(window.hanjulBackup){try{await window.hanjulBackup(JSON.stringify(store.data));}catch{toast(KO.문구434);}return;}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(store.data)],{type:'application/json'}));a.download=KO.문구146;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 document.getElementById('pref-restore').onclick=async()=>{if(window.hanjulRestore){try{const result=await window.hanjulRestore();store.importData(JSON.parse(result.content));location.reload();}catch{toast(KO.문구435);}return;}const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const data=JSON.parse(await input.files[0].text());if(!data||!Array.isArray(data.logs)||!data.settings)throw Error();store.importData(data);location.reload();}catch{toast(KO.문구147);}};input.click();};
 document.getElementById('pref-reset').onclick=()=>{const d=document.createElement('dialog');const p=document.createElement('p');p.textContent=KO.문구148;for(const [text,action] of [[KO.문구149,()=>d.close()],[KO.문구150,()=>{store.importData({});location.reload();}]]){const b=document.createElement('button');b.textContent=text;b.onclick=action;d.append(b);}d.prepend(p);document.body.append(d);d.onclose=()=>d.remove();d.showModal();};
 apply();return {apply};
}
