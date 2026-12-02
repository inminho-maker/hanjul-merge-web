// 화면 연출만 2px 격자에 맞춘다. 움직임 자체는 부드럽게 보간한다(끊김이 렉처럼 보여 2026-12-02 변경). 게임 입력·규칙 시간은 바꾸지 않는다.
export const PIXEL_STEP=2;
export const PIXEL_FRAME_MS=100;
export const snapPixel=value=>Math.round(value/PIXEL_STEP)*PIXEL_STEP;
export function pixelFrames(frames){
 return frames.map((frame,index)=>({...frame,offset:frame.offset??index/Math.max(1,frames.length-1),easing:'ease-in-out'}));
}
export function pixelAnimate(element,frames,options={}){
 const timing=typeof options==='number'?{duration:options}:options;
 const root=document.documentElement;
 const reduced=root.dataset.reduced==='true'||root.dataset.performance==='low'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 return element.animate(pixelFrames(frames),{...timing,duration:reduced?0:timing.duration??600,easing:'ease-out'});
}
export function particleFrame(p,now){
 const frame=Math.floor(Math.max(0,now-p.start)/PIXEL_FRAME_MS),t=frame/6;
 return {x:snapPixel(p.x+p.dx*t),y:snapPixel(p.y+p.dy*t+24*t*t),size:Math.max(2,snapPixel(p.size*(1-.5*t))),alpha:frame<4?1:.5};
}
