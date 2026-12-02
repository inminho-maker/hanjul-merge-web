import {KO} from './strings.ko.js';
import {mergeGuideHints} from '../core/merge.mjs';
const messages={first:KO.문구403,merge:KO.문구404,reward:KO.문구405,space:KO.문구406,bag:KO.문구407};
export function setupAccessibility(store,toast){
 const controls=document.getElementById('settings-play');for(const [key,title] of [['hints',KO.문구408],['numbers',KO.문구409],['contrast',KO.문구410]]){const label=document.createElement('label');label.className='setting';label.textContent=title;const input=document.createElement('input');input.type='checkbox';input.id='pref-'+key;input.checked=store.data.settings[key];input.setAttribute('aria-label',title);input.onchange=()=>{store.setting(key,input.checked);apply();};label.append(input);controls.append(label);}
 function apply(){document.documentElement.dataset.numbers=String(store.data.settings.numbers);document.documentElement.dataset.contrast=String(store.data.settings.contrast);}
 function labelButtons(){for(const button of document.querySelectorAll('button'))if(!button.getAttribute('aria-label')||button.dataset.autoLabel==='true'){button.dataset.autoLabel='true';button.setAttribute('aria-label',button.textContent.trim()||button.title||KO.문구144);}}
 const observer=new MutationObserver(labelButtons);observer.observe(document.body,{childList:true,subtree:true});labelButtons();apply();
 function once(key){if(!store.data.settings.hints||store.data.hintsSeen[key])return;store.data.hintsSeen[key]=true;store.event('hint',{key});toast(messages[key]);if(key==='first'){const marker=document.createElement('span');marker.className='first-hint';marker.textContent=KO.문구411;document.querySelector('.controls').append(marker);setTimeout(()=>marker.remove(),2500);}}
 return {show(g,event){for(const key of mergeGuideHints(g,event))once(key);},bag(){once('bag');}};
}
