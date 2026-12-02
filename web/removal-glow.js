// 선택 가능한 실루엣을 합친 뒤 전체 동물이 차지한 픽셀을 빼서 내부 겹침에는 빛을 그리지 않는다.
export function paintOuterGlow(ctx,eligible,occupied){
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.imageSmoothingEnabled=false;ctx.save();ctx.shadowBlur=0;
 // 흐린 광채 대신 2px 격자 방향의 실루엣 테두리만 그린다.
 for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2],[-2,-2],[2,-2],[-2,2],[2,2]])ctx.drawImage(eligible,x,y);
 ctx.globalCompositeOperation='destination-out';ctx.drawImage(occupied,0,0);ctx.restore();
}
let revision=0;
export async function updateRemovalGlow(row,enabled){
 const version=++revision;document.getElementById('removalGlow')?.remove();row.classList.toggle('removing-mode',enabled);if(!enabled)return;
 const images=[...row.querySelectorAll('.animal-pillow')];await Promise.all(images.map(i=>i.decode().catch(()=>{})));
 if(version!==revision||!row.classList.contains('removing-mode'))return;
 const board=row.parentElement,rect=board.getBoundingClientRect(),r=row.getBoundingClientRect(),pad=18;
 const canvas=document.createElement('canvas');canvas.id='removalGlow';canvas.setAttribute('aria-hidden','true');canvas.width=Math.ceil(rect.width+pad*2);canvas.height=Math.ceil(r.height+70);canvas.style.cssText=`position:absolute;pointer-events:none;left:${-pad}px;top:${r.top-rect.top-35}px;width:${canvas.width}px;height:${canvas.height}px;z-index:0;opacity:1`;
 const occupied=document.createElement('canvas'),eligible=document.createElement('canvas');for(const c of [occupied,eligible]){c.width=canvas.width;c.height=canvas.height;c.getContext('2d').imageSmoothingEnabled=false;}
 for(const im of images){if(!im.naturalWidth)continue;const v=im.closest('.animal-visual').getBoundingClientRect(),x=v.left-rect.left+pad,y=v.top-r.top+35;occupied.getContext('2d').drawImage(im,x,y,v.width,v.height);if(im.closest('.removable'))eligible.getContext('2d').drawImage(im,x,y,v.width,v.height);}
 const ctx=eligible.getContext('2d');ctx.globalCompositeOperation='source-in';ctx.fillStyle='#fff';ctx.fillRect(0,0,eligible.width,eligible.height);
 paintOuterGlow(canvas.getContext('2d'),eligible,occupied);board.prepend(canvas);
}
addEventListener('resize',()=>{const row=document.getElementById('row');if(row?.classList.contains('removing-mode'))updateRemovalGlow(row,true);});
