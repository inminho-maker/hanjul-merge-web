import {snapPixel,PIXEL_FRAME_MS} from './pixel-motion.js';
// 화면 좌표와 입력 순서만 처리한다. 배치 가능 여부와 결과는 앱을 통해 core에 맡긴다.
// 2026-12-01 결정: 버튼을 뺀 화면 어디든 왼쪽/오른쪽을 한 번 누르면 그쪽 끝에 놓고,
// 들어올 동물을 길게 누르면 매달려 따라오다가 뗀 위치의 왼쪽/오른쪽에 놓는다.
export const LONG_PRESS_MS=250;   // 이 시간 이상 누르면 '들고 있기'
export const TAP_SLOP=10;         // 이보다 적게 움직이면 '한 번 누름'
export const DROP_MIN_MOVE=24;    // 들고서 이만큼은 옮겨야 놓는다(그 자리에서 떼면 제자리로)
export function touchZone(x,width){return x<width*.4?'L':x>width*.6?'R':null;}
export function screenSide(x,width){return x<width/2?'L':'R';}
export function dropSide(x,startX,width,minMove=DROP_MIN_MOVE){return Math.abs(x-startX)<minMove?null:screenSide(x,width);}
export function isLongPress(heldMs,movedPx,minMs=LONG_PRESS_MS,slop=TAP_SLOP){return heldMs>=minMs&&movedPx<slop;}
// 재질은 좌우 비율이 아니라 화면에 그려진 소품의 실제 경계로 판정한다.
export function touchSurface(x,y,regions=[]){
 for(const {surface,left,top,right,bottom} of regions)if(x>=left&&x<=right&&y>=top&&y<=bottom)return surface;
 return 'grass';
}
export function createInputBuffer(run,schedule=fn=>requestAnimationFrame(fn),cancel=cancelAnimationFrame){
 let busy=false,pending=null,frame;
 function flush(){const item=pending;pending=null;busy=false;if(item){run(...item);}}
 return {push(...args){if(busy){if(pending)return false;pending=args;return true;}busy=true;run(...args);frame=schedule(flush);return true;},clear(){cancel(frame);busy=false;pending=null;}};
}
// 한 번 누르기가 배치로 이어지면 안 되는 곳: 버튼·입력칸·대화상자·광고 자리·상단 머리글·가방 서랍·보상 패널.
const NO_TAP='button,a,input,select,label,textarea,dialog,[role=dialog],#ad-slot,.top,#bagDrawer,#offer,#pausePanel';
// 2026-12-01: 한 번 누르기 배치는 위쪽 화면(무대·통계·토스트 띠)에서만. 줄(동물 칸)·아이템 줄은 배치 터치를 받지 않는다.
const TAP_AREA='.stage,.stats,#toastArea';
export function tapAllowed(target){return !!target&&!!target.closest(TAP_AREA)&&!target.closest(NO_TAP);}
export function installGroundInput({ground,next,enabled,place,feedback,cancelRemove,width=()=>innerWidth,now=()=>performance.now()}){
 const pointers=new Map();let blocked=false,dragging=false,holdTimer=0;const rejected=new Set();
 const dist=(a,e)=>Math.hypot(e.clientX-a.x,e.clientY-a.y);
 function stopDrag(){clearTimeout(holdTimer);holdTimer=0;dragging=false;next.classList.remove('dragging','held');next.style.translate='';}
 document.addEventListener('pointerdown',e=>{
  rejected.delete(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,target:e.target,at:now(),moved:0});
  if(pointers.size>1){blocked=true;for(const id of pointers.keys())rejected.add(id);stopDrag();return;}
  if(e.target.closest('#next')&&enabled()){
   clearTimeout(holdTimer);next.classList.add('held');
   holdTimer=setTimeout(()=>{const p=pointers.get(e.pointerId);if(p&&!blocked&&isLongPress(now()-p.at,p.moved)){dragging=true;next.classList.add('dragging');}},LONG_PRESS_MS);
  }
 },true);
 document.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p)return;p.moved=Math.max(p.moved,dist(p,e));
  if(dragging&&!blocked){const frame=Math.floor(now()/PIXEL_FRAME_MS);if(frame!==p.visualFrame){p.visualFrame=frame;next.style.translate=snapPixel(e.clientX-p.x)+'px '+snapPixel(e.clientY-p.y)+'px';}}
  else if(holdTimer&&p.moved>=TAP_SLOP){clearTimeout(holdTimer);holdTimer=0;next.classList.remove('held');}
 },true);
 document.addEventListener('pointerup',e=>{
  const start=pointers.get(e.pointerId),wasBlocked=rejected.has(e.pointerId),wasDrag=dragging;
  if(start&&!wasBlocked&&enabled()){
   if(wasDrag){const side=dropSide(e.clientX,start.x,width());if(side)place(side,now());}
   else if(start.target.closest('#next,#after')){/* 들어올 동물·그다음을 짧게 두드림: 배치하지 않는다(보관 선택은 click으로 처리) */}
   else if(dist(start,e)<TAP_SLOP&&tapAllowed(start.target)&&tapAllowed(e.target)){
    const surface=e.target.closest('.stage')?feedback(e):null;
    if(!cancelRemove())place(screenSide(e.clientX,width()),now(),surface);
   }
  }
  pointers.delete(e.pointerId);if(!pointers.size){blocked=false;stopDrag();}
 },true);
 document.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(!pointers.size){blocked=false;stopDrag();}},true);
 // 두 손가락 입력에서 브라우저가 합성하는 클릭도 차단한다.
 document.addEventListener('click',e=>{if(pointers.size>1||rejected.has(e.pointerId)){rejected.delete(e.pointerId);e.preventDefault();e.stopImmediatePropagation();}},true);
}
