import {pixelCreature} from './pixel-creatures.js';
import {pixelAnimate,snapPixel} from './pixel-motion.js';
import {KO} from './strings.ko.js';
// 반응은 화면에만 존재한다. 게임 상태·점수·난수는 변경하지 않는다.
const touched=new WeakMap();
const resets=new WeakMap();
const chickPoses=['annoyed','glance','back'].map(name=>'assets/art/approved/chick-'+name+'.webp');
if(typeof Image!=='undefined')for(const src of chickPoses){const image=new Image();image.src=src;}
let idleTimer;
export const REACTIONS=[KO.문구171,KO.문구172,KO.문구173];
export function reactAnimal(root,reduced=false,{sound=false}={}){
 const n=(touched.get(root)??0)+1;touched.set(root,n);
 const stage=Math.min(n,3),level=Number(root.dataset.level)||1;
 if(sound)globalThis.dispatchEvent(new CustomEvent('hanjul-animal-sound',{detail:{level}}));
 root.dataset.reaction=String(stage);root.setAttribute('aria-description',REACTIONS[stage-1]);
 root.dataset.reacting='true';
 const visual=root.querySelector('.animal-visual')||root;
 const image=visual.querySelector('.animal-pillow');
 clearTimeout(resets.get(root));
 if(level===1&&image){
  image.src=chickPoses[stage-1];root.dataset.pose='approved';
  resets.set(root,setTimeout(()=>{image.src='assets/animals-v5/1.webp';delete root.dataset.pose;},600));
 }
 visual.getAnimations().forEach(a=>a.cancel());
 const lift=stage===2?-16:-12,side=root.closest('#row')?0:stage===3?-4:4;
 if(!reduced){
  const poses=stage===3?[{translate:'0 0'},{translate:side+'px -12px'},{translate:'0 -4px'},{translate:-side+'px -12px'},{translate:'0 0'}]:[{translate:'0 0'},{translate:side+'px '+lift+'px'},{translate:-side+'px '+lift+'px'},{translate:'0 0'}];
  const a=pixelAnimate(visual,poses,{duration:600});
  a.onfinish=()=>{a.cancel();delete root.dataset.reacting;};
 }else setTimeout(()=>delete root.dataset.reacting,600);
 return stage;
}
export function sceneReaction(event,population=0){
 const scene=document.querySelector('.background-creatures');if(!scene)return;
 clearTimeout(idleTimer);const creatures=[...scene.children];creatures.forEach((el,i)=>{el.hidden=i>=Math.min(7,2+population);});
 idleTimer=setTimeout(()=>{const squirrel=creatures[7];if(!squirrel||document.hidden||document.documentElement.dataset.reduced==='true')return;squirrel.hidden=false;const motion=pixelAnimate(squirrel,[{translate:'-24px 0',opacity:0},{translate:'0 0',opacity:1},{translate:'24px 0',opacity:0}],{duration:1200});motion.onfinish=()=>{motion.cancel();squirrel.hidden=true;};},15000);
 scene.dataset.response=event?.chain>2?'fly':event?.chain?'startle':'settle';
 for(const el of scene.children){el.getAnimations().forEach(a=>a.cancel());if(document.documentElement.dataset.reduced==='true'||!event)continue;const a=pixelAnimate(el,[{translate:'0 0'},{translate:(event?.chain?20:4)+'px -8px'},{translate:'0 0'}],{duration:600});a.onfinish=()=>a.cancel();}
}
export function idleAnimal(animal){
 const visual=animal.querySelector('.animal-visual');
 if(!visual||animal.dataset.reacting==='true')return;
 animal.dataset.idle='yawn';
 const motion=pixelAnimate(visual,[{translate:'0 0'},{translate:'0 -8px'},{translate:'0 -12px'},{translate:'0 -8px'},{translate:'0 0'}],{duration:1600});
 const clear=()=>{delete animal.dataset.idle;motion.cancel();};
 motion.onfinish=clear;motion.oncancel=()=>delete animal.dataset.idle;
}
export function setupCreatures(){
 setInterval(()=>{
  if(document.hidden||document.documentElement.dataset.sleepPaused==='true'||document.documentElement.dataset.reduced==='true')return;
  const animals=[...document.querySelectorAll('#row .animal')];const animal=animals[Math.floor(Date.now()/20000)%animals.length];
  if(animal)idleAnimal(animal);
 },20000);
 const scene=document.querySelector('.background-creatures');
 scene.replaceChildren(...[KO.문구174,KO.문구175,KO.문구176,KO.문구177,KO.문구178,KO.문구179,KO.문구180,KO.문구181].map((name,i)=>{const el=document.createElement('span');el.className='background-creature';el.dataset.creature=name;const [x,y]=[[15,12],[76,8],[54,2],[84,74],[12,68],[85,27],[38,19],[8,44]][i];el.style.cssText=`--creature-index:${i};left:${x}%;top:${y}%`;el.append(pixelCreature(i));el.setAttribute('aria-label',name+KO.문구182);return el;}));
}
