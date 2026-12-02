import {KO} from './strings.ko.js';
import {CONFIG} from './config.js';
// 끝점이 비어 있으면 요청을 만들지 않는다. 판별 요약과 익명 식별자만 포함한다.
export async function uploadLogs(logs,anonymousId,send=globalThis.fetch){
 if(!CONFIG.SYNC_URL)return {sent:false,reason:'disabled'};
 const entries=logs.map(x=>Object.fromEntries(['gameId','mode','score','moves','best','elapsedMs','reason'].map(k=>[k,x[k]])));
 const response=await send(CONFIG.SYNC_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({anonymousId,entries}),credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw new Error(KO.문구442);return {sent:true};
}
