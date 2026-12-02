import {KO} from './strings.ko.js';
import {mergeActions,mergeIsFinal,mergeLevel,MERGE_BAG_MAX,mergeItemCount,MERGE_ITEM_MAX} from '../core/merge.mjs';
import {ANIMALS} from './animal-catalog.js';
import {animalTile} from './animal-motion.js';
import {updateRemovalGlow} from './removal-glow.js';
import {itemIcon} from './item-icons.js';
export const $=id=>document.getElementById(id);
export const fmt=n=>Number(n).toLocaleString('ko-KR');
export const animalNames=Object.fromEntries(ANIMALS.map(a=>[2**a.level,a.name]));
export function tile(n,options={}){
 // 아직 승인되지 않은 이미지나 알 수 없는 값도 숫자는 정확하게 표시한다.
 if(!animalNames[n]){const label=document.createElement('span');label.className='tile-image';label.textContent=n;label.style.cssText='display:grid;place-items:center;font-weight:900;font-size:clamp(9px,3vw,18px)';return label;}
 return animalTile(mergeLevel(n),animalNames[n],options);
}
export function renderGame(g,{best,removing,hint},event){
 const actions=mergeActions(g);document.getElementById('ground').dataset.hint=String(g.moves<3);
 $('score').textContent=fmt(g.score);$('bestScore').textContent=fmt(Math.max(best,g.score));$('moves').textContent=fmt(g.moves);
 for(const [id,n,variant] of [['next',g.next,100],['after',g.after,101]]){const target=$(id);if(target.dataset.value!==String(n)){target.replaceChildren(tile(n,{variant}));target.dataset.value=String(n);}}
 $('undos').textContent=g.undos;$('removes').textContent=g.removes;$('rerolls').textContent=g.rerolls;
 $('stashes').textContent=g.stashes??1;$('takes').textContent=g.takes??1;
 $('stashBtn').disabled=!actions.stash;$('takeBtn').disabled=!actions.take;
 $('bagCount').textContent=(g.bag??[]).length+'/'+MERGE_BAG_MAX;
 $('bagAnchor').classList.toggle('bag-full',(g.bag??[]).length>=MERGE_BAG_MAX);
 $('undoBtn').title=actions.undo?[KO.문구68]:KO.문구69;
 const labels={undo:['↶',KO.문구70],remove:[KO.문구71,KO.문구71],reroll:['⇄',KO.문구72],stash:['↓',KO.문구73],take:['↑',KO.문구74]};
 document.querySelectorAll('#offer [data-pick]').forEach((button,i)=>{const kind=actions.pick[i];button.hidden=!kind;if(kind){button.dataset.pick=kind;button.replaceChildren();const icon=itemIcon(kind),name=document.createElement('strong'),gain=document.createElement('b'),note=document.createElement('small');name.textContent=labels[kind][1];gain.className='reward-gain';gain.textContent='+1 · '+mergeItemCount(g,kind)+'/'+MERGE_ITEM_MAX;note.textContent=kind==='stash'?[KO.문구75]:kind==='take'?[KO.문구76]:KO.문구77;button.append(icon,name,gain);button.setAttribute('aria-label',labels[kind][1]+KO.문구78);button.title=kind==='take'?[KO.문구79]:kind==='stash'?[KO.문구80]:KO.문구81;}});
 $('offerCount').textContent=g.offers>1?'×'+g.offers:'';
 $('undoBtn').disabled=!actions.undo;$('removeBtn').disabled=!actions.removable.length;$('rerollBtn').disabled=!actions.reroll;
 $('removeBtn').classList.toggle('active',removing==='remove');$('removeBtn').setAttribute('aria-pressed',String(removing==='remove'));$('stashBtn').classList.toggle('active',removing==='stash');$('stashBtn').setAttribute('aria-pressed',String(removing==='stash'));document.body.classList.toggle('stash-mode',removing==='stash');$('next').classList.toggle('stash-target',removing==='stash'&&actions.stashTargets.next);$('after').classList.toggle('stash-target',removing==='stash'&&actions.stashTargets.after);
 $('leftBtn').disabled=$('rightBtn').disabled=!actions.place||removing;
 $('cancelRemove').hidden=!removing;document.querySelector('.helper').classList.toggle('helper-hidden',!removing);document.querySelector('.helper').hidden=!removing;
 $('helperText').textContent=removing==='stash'?[KO.문구443]:removing?[KO.문구82]:actions.pick.length?[KO.문구83]:'';
 const left=g.max-g.row.length;
 $('cap').textContent=g.row.length+'/'+g.max+(left<=1&&left>=0?' · '+left+[KO.문구84]:left<0?[KO.문구85]:'');
 $('cap').classList.toggle('warn',left<=1);$('row').classList.toggle('restless',left<=1);$('row').classList.toggle('dragon-near',g.row.some(mergeIsFinal));
 $('hint').textContent=removing==='stash'?[KO.문구443]:removing?[KO.문구86]:hint;
 const slots=Math.max(g.max,g.row.length);$('row').style.gridTemplateColumns=`repeat(${Math.max(1,g.row.length)},minmax(0,1fr))`;
 $('row').dataset.count=String(g.row.length);
 const fragment=document.createDocumentFragment(),oldSlots=[...$('row').children];
 for(let i=0;i<slots;i++){
  const offset=Math.floor((slots-g.row.length)/2),index=i-offset;const filled=index>=0&&index<g.row.length,el=oldSlots[i]?.tagName===(filled?'BUTTON':'DIV')?oldSlots[i]:document.createElement(filled?'button':'div');el.className='slot';el.hidden=!filled;
  if(filled){el.classList.add('filled');el.dataset.index=index;if(el.dataset.value!==String(g.row[index])){el.replaceChildren(tile(g.row[index],{variant:index}));el.dataset.value=String(g.row[index]);}el.setAttribute('aria-label',`${index+1}${KO.문구87}${animalNames[g.row[index]]} ${mergeLevel(g.row[index])}${KO.문구43}${mergeIsFinal(g.row[index])?' · 최종 단계, 제거 불가':''}`);
   el.classList.toggle('locked',mergeIsFinal(g.row[index]));if(index===0)el.classList.add('front-animal');el.classList.toggle('removable',removing==='stash'?actions.stashTargets.row.includes(index):Boolean(removing)&&actions.removable.includes(index));
   if(index>=g.max)el.classList.add('overflow');
   if(event?.index===index){el.classList.add(document.documentElement.dataset.reduced==='true'?'fade':'pop');el.classList.toggle('merging',Boolean(event.chain));el.addEventListener('animationend',()=>el.classList.remove('pop','merging'),{once:true});}
  }else el.setAttribute('aria-hidden','true');fragment.append(el);
 }
 $('row').replaceChildren(fragment);const ends=[...$('row').querySelectorAll('.filled')];const same=g.row.length>1&&g.row[0]===g.row.at(-1);for(const e of [ends[0],ends.at(-1)])e?.classList.toggle('glance-end',same);$('next').dataset.looking=String(g.row.length>0);updateRemovalGlow($('row'),removing);
 return actions;
}
