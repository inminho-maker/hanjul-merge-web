import {detailFeatures} from './records.js';
import {KO} from './strings.ko.js';
import {ANIMALS} from './animal-catalog.js';
import {mergeLevel} from '../core/merge.mjs';
import {animalTile} from './animal-motion.js';
import {itemIcon} from './item-icons.js';
export function setupCollection(store){
 const $=id=>document.getElementById(id),found=new Set(store.data.discovered);
 // 과거 기록에서 확실히 확인되는 최고 단계만 복구한다. 미리보기는 발견이 아니다.
 for(const record of store.data.logs)if(record.best)found.add(mergeLevel(record.best));
 const save=()=>{store.data.discovered=[...found].filter(n=>n>=1&&n<=16).sort((a,b)=>a-b);store.save();};save();
 function art(a,unlocked,live=false){const wrap=document.createElement('div');wrap.className='collection-art'+(unlocked?live?' collection-live':'':' undiscovered');wrap.append(animalTile(a.level,unlocked?a.name:KO.문구88,{quiet:!unlocked||!live,variant:a.level}));if(!unlocked){const q=document.createElement('b');q.textContent='?';q.setAttribute('aria-hidden','true');wrap.append(q);}return wrap;}
 function list(){
  $('collectionCount').textContent=found.size+'/16';
  $('collectionGrid').replaceChildren(...ANIMALS.map(a=>{const unlocked=found.has(a.level),b=document.createElement('button');b.className='collection-card';b.append(art(a,unlocked,true));const label=document.createElement('strong');label.textContent=a.level+' · '+(unlocked?a.name:KO.문구89);b.append(label);b.onclick=()=>{$('detailArt').replaceChildren(art(a,unlocked,true));$('detailName').textContent=unlocked?a.name:KO.문구90;$('detailNote').textContent=unlocked?a.level+[KO.문구91]:a.level+KO.문구92;detailFeatures(a,store,unlocked);$('animalDetail').showModal();};return b;}));
 }
 $('guideBtn').onclick=()=>$('guide').showModal();$('collectionBtn').onclick=()=>{list();$('collection').showModal();};
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
 for(const id of ['collection','animalDetail','guide']){const dialog=$(id);let outside=false;const isOutside=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};dialog.addEventListener('pointerdown',e=>outside=isOutside(e));dialog.addEventListener('click',e=>{if(outside&&isOutside(e))dialog.close();outside=false;});}
 $('animalDetail').addEventListener('close',()=>$('detailArt').replaceChildren());
 $('collection').addEventListener('close',()=>$('collectionGrid').replaceChildren());
 for(const [kind,name,note] of [['undo',KO.문구70,KO.문구93],['remove',KO.문구71,KO.문구94],['reroll',KO.문구72,KO.문구95],['stash',KO.문구96,KO.문구97],['take',KO.문구74,KO.문구98]]){const row=document.createElement('div');row.append(itemIcon(kind));const text=document.createElement('span');text.textContent=name+' · '+note;row.append(text);$('guideItems').append(row);}
 return {result(levels){const set=new Set(levels);return ANIMALS.filter(a=>set.has(a.level)).map(a=>{const card=document.createElement('div');card.className='result-animal';card.dataset.level=a.level;card.dataset.acquired=String(set.has(a.level));card.append(art(a,set.has(a.level)));const label=document.createElement('small');label.textContent=String(a.level);card.append(label);return card;});},discover(g,event){store.observe(g,event);let changed=false;const values=[...g.row,...(g.bag??[]),...(event?.effects??[]).flatMap(e=>[e.from,e.made])];if(event?.v)values.push(event.v);for(const n of values){const level=mergeLevel(n);if(!found.has(level)){found.add(level);changed=true;}}if(changed)save();return values.map(mergeLevel);}};
}
