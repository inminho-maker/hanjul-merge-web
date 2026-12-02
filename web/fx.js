import {particleFrame} from './pixel-motion.js';
import {KO} from './strings.ko.js';
import {tile} from './render.js';
// 코어가 계산한 결과에 표시 강도만 부여한다.
export function effectStyle(made,gained=made,chain=1){
 const rank=Math.max(1,Math.log2(made||2)),points=Math.max(1,Math.log2(gained||2));
 const colors=['#59cda5','#54c9ed','#b19aff','#f79ac6','#ffd16a'];
 const tier=rank<=5?1:rank<=10?2:3;
 return {rank,tier,color:colors[Math.min(4,Math.floor(points/4))],size:Math.min(58,20+points*1.9+(chain-1)*2),radius:16+tier*20+(chain-1)*5,count:Math.min(80,8+tier*14+chain*3),ring:36+tier*35+(chain-1)*10};
}
export function createFX(reduced){
 const canvas=document.getElementById('particles'),layer=document.getElementById('fx-layer');let ctx=null;
 let particles=[],frame=0;const timers=new Set();
 function later(fn,ms){const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);}
 function resize(){const d=Math.min(devicePixelRatio||1,2);canvas.width=innerWidth*d;canvas.height=innerHeight*d;ctx?.setTransform(d,0,0,d,0,0);if(ctx)ctx.imageSmoothingEnabled=false;}
 resize();addEventListener('resize',resize);
 function clear(){for(const t of timers)clearTimeout(t);timers.clear();particles=[];cancelAnimationFrame(frame);frame=0;ctx?.clearRect(0,0,innerWidth,innerHeight);layer.replaceChildren();}
 function draw(now){
  if(reduced()){clear();return;}
  ctx.clearRect(0,0,innerWidth,innerHeight);particles=particles.filter(p=>now-p.start<600);
  for(const p of particles){const f=particleFrame(p,now);ctx.globalAlpha=f.alpha;ctx.fillStyle=p.color;ctx.fillRect(f.x,f.y,f.size,f.size);}
  ctx.globalAlpha=1;frame=particles.length?requestAnimationFrame(draw):0;
 }
 function transient(el,life=600){layer.append(el);later(()=>el.remove(),life);}
 function burst(x,y,made,chain){
  if(!ctx){ctx=canvas.getContext('2d');resize();}
  const style=effectStyle(made,made,chain);
  for(let i=0;i<style.count;i++){const angle=Math.random()*Math.PI*2;particles.push({x,y,dx:Math.cos(angle)*style.radius,dy:Math.sin(angle)*style.radius,start:performance.now(),size:2+style.rank*.17+Math.random()*2,color:i%3?style.color:'#fff9e5'});}
  particles=particles.slice(document.documentElement.dataset.performance==='low'?-20:-60);if(ctx&&!frame)frame=requestAnimationFrame(draw);
  const ring=document.createElement('span');ring.className='merge-ring';ring.style.cssText=`left:${x}px;top:${y}px;width:${style.ring}px;height:${style.ring}px;--ring-color:${style.color}`;transient(ring);
 }
 function play(r){
  const target=document.querySelector(`[data-index="${r.index}"]`);if(!target)return;
  if(reduced()){clear();target.classList.add('fade');return;}if(!r.chain)return;
  const box=target.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2,style=effectStyle(r.made,r.gained,r.chain);
  const effects=r.effects?.length?r.effects:[{made:r.made,from:r.made/2}];
  effects.forEach((e,i)=>later(()=>burst(x,y,e.made,i+1),i*Math.min(20,60/effects.length)));
  const popup=document.createElement('span');popup.className='score-popup';popup.textContent='+'+r.gained+(r.chain>1?' · '+(['','', KO.문구265,KO.문구266,KO.문구267][r.chain]||r.chain+KO.문구268):'');const board=document.getElementById('board').getBoundingClientRect();popup.style.cssText=`left:${board.left+6}px;top:${board.top}px;font-size:13px;color:#51391f;max-width:${board.width*.55}px`;transient(popup,600);
  for(const dx of [-24,24]){const ghost=tile(effects[0].from||2,{quiet:true});ghost.className='tile-image animal merge-ghost';ghost.style.left=(x-27)+'px';ghost.style.top=(y-28)+'px';ghost.style.setProperty('--dx',dx+'px');transient(ghost,600);}
 }
 return {play,clear,get particleCount(){return particles.length;}};
}
