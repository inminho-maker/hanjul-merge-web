import {KO} from './strings.ko.js';
export function setupDiagnostics(store){
 const record=value=>{store.data.errors.push({at:Date.now(),message:String(value).slice(0,500)});store.data.errors=store.data.errors.slice(-50);store.save();};
 window.addEventListener('error',e=>record(e.message));window.addEventListener('unhandledrejection',e=>record(e.reason?.message||e.reason));
 document.getElementById('pref-contact').onclick=async()=>{const text=JSON.stringify({errors:store.data.errors},null,2);if(window.hanjulContact){try{await window.hanjulContact(text);}catch{}return;}const d=document.createElement('dialog');const p=document.createElement('p');p.textContent=KO.문구440;const area=document.createElement('textarea');area.readOnly=true;area.value=text;area.setAttribute('aria-label',KO.문구441);const close=document.createElement('button');close.textContent=KO.문구144;close.onclick=()=>d.close();d.append(p,area,close);document.body.append(d);d.onclose=()=>d.remove();d.showModal();};return {record};
}
