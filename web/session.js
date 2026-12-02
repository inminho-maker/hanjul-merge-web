// 진행 중인 판의 기기 저장. 코어 상태와 난수 위치를 함께 보존한다.
import {MERGE_FINAL,MERGE_BAG_MAX,MERGE_REFILL_KINDS} from '../core/merge.mjs';
export function validSession(s){
 const g=s?.g;
 const validTile=n=>Number.isInteger(n)&&n>=2&&n<=MERGE_FINAL&&(n&(n-1))===0;
 const validBag=x=>x===undefined||(Array.isArray(x)&&x.length<=MERGE_BAG_MAX&&x.every(n=>validTile(n)&&n<MERGE_FINAL));
 const pockets=x=>['stashes','takes'].every(k=>x?.[k]===undefined||(Number.isInteger(x[k])&&x[k]>=0));
 if(!validBag(g?.bag)||!validBag(g?.prev?.bag)||!pockets(g)||!pockets(g?.prev))return false;
 if(g?.rewardChoices!==undefined&&(!Array.isArray(g.rewardChoices)||g.rewardChoices.some(c=>!Array.isArray(c)||c.length!==3||new Set(c).size!==3||c.some(k=>!MERGE_REFILL_KINDS.includes(k)))))return false;
 return s?.version===1&&typeof s.gameId==='string'&&['free','daily'].includes(s.mode)&&Number.isFinite(s.rngState)&&Number.isFinite(s.elapsedMs)&&s.elapsedMs>=0&&g&&Array.isArray(g.row)&&g.row.length<=12&&g.row.every(n=>Number.isInteger(n)&&n>=2&&(n&(n-1))===0)&&[g.next,g.after].every(n=>[2,4,8,16].includes(n))&&['score','moves','undos','removes','rerolls','offers'].every(k=>Number.isFinite(g[k])&&g[k]>=0);
}
export function formatTime(ms){const seconds=Math.floor(ms/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
