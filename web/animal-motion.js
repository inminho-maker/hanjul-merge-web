import {KO} from './strings.ko.js';
// 화면 전용 동작. 게임 난수·저장·규칙에는 접근하지 않는다.
import {ANIMALS} from './animal-catalog.js';

export const ANIMAL_ART='assets/animals-v5/';
export const sleepAnchors=Object.fromEntries(ANIMALS.map(a=>[a.level,a.anchor]));
export function animalTile(level,name,{variant=0,quiet=false}={}){
 const root=document.createElement('span');root.className='tile-image animal';root.dataset.level=level;
 root.setAttribute('role','img');root.setAttribute('aria-label',`${name} ${level}${KO.문구43}`);
 const seed=level*1.71+variant*2.37,now=performance.now()/1000,duration=3.6+(seed%1.3),idle=14+(seed%7);
 root.style.setProperty('--animal-scale',String(.82+(level-1)*.18/15));
 root.style.setProperty('--breath-duration',duration+'s');root.style.setProperty('--breath-phase',-((now+seed)%duration)+'s');
 root.style.setProperty('--idle-duration',idle+'s');root.style.setProperty('--idle-phase',-((now+seed*3)%idle)+'s');
 root.style.setProperty('--z-phase',-((now+seed)%7)+'s');
 const visual=document.createElement('span');visual.className='animal-visual';
 const image=()=>{const im=new Image();im.src=ANIMAL_ART+level+'.webp';im.alt='';im.width=384;im.height=384;im.draggable=false;return im;};
 const base=image();base.className='animal-pillow';
 
 const face=document.createElement('span');face.className='animal-face-effects';
 const anchor=sleepAnchors[level],kind=anchor.mouth?'drool':'bubble',p=anchor.mouth||anchor.nose;
 visual.style.setProperty('--face-x',p[0]+'%');visual.style.setProperty('--face-y',p[1]+'%');
 const effect=document.createElement('i');effect.className='nap-effect nap-'+kind;face.append(effect);
 if(kind==='drool'){const drop=document.createElement('i');drop.className='nap-effect nap-drop';face.append(drop);}
 if(kind==='drool'){const wet=document.createElement('i');wet.className='nap-effect nap-wet';visual.append(wet);}
 visual.append(base,face);
 const z=document.createElement('span');z.className='nap-z';for(const word of ['z','zz','zzz']){const s=document.createElement('span');s.textContent=word;z.append(s);}visual.append(z);
 // 원화 한 장만 그려 방향 전환 때 이전 몸이 남지 않게 한다.
 if(level===16){const breath=document.createElement('span');breath.className='dragon-breath';breath.textContent=KO.문구183;visual.append(breath);}
 const number=document.createElement('span');number.className='always-number';number.textContent=String(level);number.setAttribute('aria-hidden','true');root.append(visual,number);root.classList.toggle('quiet',quiet);return root;
}
