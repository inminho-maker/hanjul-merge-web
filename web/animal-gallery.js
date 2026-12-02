import {KO} from './strings.ko.js';
import {animalTile} from './animal-motion.js';
import {animalNames} from './render.js';
const gallery=document.getElementById('gallery');
for(let level=1;level<=16;level++){
 const card=document.createElement('section');card.className='card';const frame=document.createElement('div');frame.className='frame';frame.append(animalTile(level,animalNames[2**level],{variant:level}));
 const title=document.createElement('p');title.className='name';title.textContent=level+' · '+animalNames[2**level];card.append(frame,title);gallery.append(card);
}
let paused=false;document.getElementById('pause').onclick=e=>{paused=!paused;document.documentElement.dataset.sleepPaused=String(paused);e.currentTarget.setAttribute('aria-pressed',String(paused));e.currentTarget.textContent=paused?[KO.문구261]:KO.문구262;};
let reduced=false;document.getElementById('reduce').onclick=e=>{reduced=!reduced;document.documentElement.dataset.reduced=String(reduced);e.currentTarget.setAttribute('aria-pressed',String(reduced));};
// 비교 페이지에서 잠꼬대 자세를 고정해 작은 동작도 확인할 수 있게 한다.
 document.getElementById('demonstrate').onclick=e=>{if(reduced)return;const on=gallery.classList.toggle('showcase');e.currentTarget.textContent=on?[KO.문구263]:KO.문구264;};
 document.addEventListener('visibilitychange',()=>document.documentElement.dataset.sleepPaused=String(paused||document.hidden));
