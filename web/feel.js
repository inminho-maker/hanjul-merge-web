// 손맛 연출: 달려와 부딪치는 입장, 이웃 밀림, 합체 등급별 찌그러짐·흔들림·번쩍·전원 환호.
// 규칙·점수는 건드리지 않고 코어 결과(r)에 표시만 붙인다. 모든 연출은 0.4초 안에 끝나고 입력을 막지 않는다.
import {mergeLevel} from '../core/merge.mjs';
export const feelTier=level=>level<=4?1:level<=8?2:3;   // 1 작은 합체(병아리~토끼) · 2 중간(고양이~강아지) · 3 큰 합체(펭귄 이상)
export function createFeel(reduced){
 const $=id=>document.getElementById(id);
 const restart=(el,cls)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);};
 const visual=slot=>slot?.querySelector('.tile-image')||slot;
 function play(r,{entered=true}={}){
  if(!r||reduced())return;
  const row=$('row');if(!row)return;const slots=[...row.querySelectorAll('.slot.filled')];
  const target=slots.find(s=>Number(s.dataset.index)===r.index);if(!target)return;
  // 1) 입장: 화면 밖에서 달려와 줄에 쿵. 이웃들이 그 방향으로 밀렸다 돌아온다.
  if(entered&&(r.side==='L'||r.side==='R')){restart(visual(target),'feel-enter-'+r.side);const dir=r.side==='L'?1:-1;
   for(const s of slots){const d=Math.abs(Number(s.dataset.index)-r.index);if(d>0&&d<=4){const v=visual(s);v.style.setProperty('--feel-delay',(50+d*35)+'ms');v.style.setProperty('--feel-dir',String(dir));restart(v,'feel-nudge');}}}
  if(!r.chain)return;
  // 2) 합체 등급: 찌그러졌다 튀어 오름 → 중간부터 화면 흔들림 → 큰 합체는 번쩍 + 전원 환호 + 쿵
  const level=mergeLevel(r.made),tier=feelTier(level),chain=Math.min(4,r.chain||1);
  const tv=visual(target);tv.classList.remove('feel-enter-L','feel-enter-R');restart(tv,'feel-squash-'+tier);
  if(tier>=2||chain>=3){const board=$('board');board.style.setProperty('--feel-amp',(3+chain*2+(tier-1)*3)+'px');restart(board,'feel-shake');}
  if(tier>=3){const flash=document.createElement('div');flash.className='feel-flash';document.body.append(flash);setTimeout(()=>flash.remove(),400);
   for(const s of slots){if(s===target)continue;const v=visual(s);v.style.setProperty('--feel-delay',(Math.abs(Number(s.dataset.index)-r.index)*30)+'ms');restart(v,'feel-cheer');}
   restart($('app'),'feel-thump');}
  return {tier,chain};
 }
 return {play};
}
