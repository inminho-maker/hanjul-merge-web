import {pixelAnimate,snapPixel} from './pixel-motion.js';
import {KO} from './strings.ko.js';
import {itemIcon} from './item-icons.js';
export function setupUI(store,audio){
 document.getElementById('settingsBtn').replaceChildren(itemIcon('pause'));
 const root=document.documentElement;
 const updateHeader=()=>{const now=new Date(),day=now.toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'}),today=store.data.logs.filter(x=>new Date(x.start).toDateString()===now.toDateString());document.getElementById('rankStatus').textContent=day+' · '+(now.getHours()<12?[KO.문구151]:KO.문구152)+KO.문구153+(today.length+1)+KO.문구154+Math.max(0,...today.map(x=>x.score))+KO.문구12;};updateHeader();setInterval(updateHeader,60000);
 for(const dialog of document.querySelectorAll('dialog')){if(dialog.id==='result')continue;let down=null;dialog.addEventListener('pointerdown',e=>{const r=dialog.getBoundingClientRect();down={x:e.clientX,y:e.clientY,handle:e.clientY-r.top<36,outside:e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};});dialog.addEventListener('pointerup',e=>{if(down&&(down.handle&&e.clientY-down.y>70||down.outside&&e.target===dialog))dialog.close();down=null;});}
 document.addEventListener('change',e=>{if(e.target.matches('input[type=checkbox],select'))audio.knock();});
 for(const id of ['score','moves','bagCount']){const el=document.getElementById(id);new MutationObserver(()=>{if(root.dataset.reduced!=='true')pixelAnimate(el,[{translate:'0 4px',opacity:.5},{translate:'0 0',opacity:1}],{duration:120});}).observe(el,{childList:true});}
 for(const b of document.querySelectorAll('.items button'))new MutationObserver(()=>{if(!b.disabled&&root.dataset.reduced!=='true')pixelAnimate(b,[{filter:'brightness(1.3)'},{filter:'brightness(1)'}],{duration:180});}).observe(b,{attributes:true,attributeFilter:['disabled']});
}
