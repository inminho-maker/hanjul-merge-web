export const HAPTIC_PATTERNS={place:[8],merge:[14],chain:[10,30,10,30,16],item:[8,25,18],error:[30,40,30]};
export function haptic(kind,enabled){
 if(!enabled)return;
 const pattern=HAPTIC_PATTERNS[kind]??HAPTIC_PATTERNS.item;
 try{if(window.hanjulHaptic)window.hanjulHaptic(kind).catch(()=>{});else navigator.vibrate?.(pattern);}catch{}
}
