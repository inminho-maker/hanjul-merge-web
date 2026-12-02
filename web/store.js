import {KO} from './strings.ko.js';
import {MERGE_DAILY_TRIES,mergeAchievements,mergeLevel} from '../core/merge.mjs';
import {validSession} from './session.js';
import {cleanPreferences} from './preferences.js';
const defaults={sound:true,vibration:true,reducedMotion:false,theme:'light',preview:2,drag:false};
const number=v=>Number.isFinite(v)&&v>=0?v:0;
export function createStore(storage,key='hanjul.v2'){
 let unavailable=false;
 const read=k=>{try{return JSON.parse(storage?.getItem(k)||'null');}catch{return null;}};
 const raw=read(key)||(key==='hanjul.v2'?read('hanjul.v1'):null)||{};
 const uuid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
 const discovered=Array.isArray(raw.discovered)?raw.discovered.filter(n=>Number.isInteger(n)&&n>=1&&n<=16):[];
 const data={schema:3,newsSeen:typeof raw.newsSeen==='string'?raw.newsSeen:'',bestChain:number(raw.bestChain),dailyAttempts:raw.dailyAttempts&&typeof raw.dailyAttempts==='object'?raw.dailyAttempts:{},discovered,home:raw.home===true,session:validSession(raw.session)?raw.session:null,id:typeof raw.id==='string'?raw.id:uuid(),best:{free:number(raw.best?.free),daily:number(raw.best?.daily),'free-hard':number(raw.best?.['free-hard']),'daily-hard':number(raw.best?.['daily-hard'])},
 daily:raw.daily&&typeof raw.daily==='object'&&!Array.isArray(raw.daily)?raw.daily:{},
 logs:Array.isArray(raw.logs)?raw.logs.filter(x=>x&&x.gameId).slice(-1000):[],
 events:Array.isArray(raw.events)?raw.events.filter(x=>x&&x.event).slice(-1000):[],settings:{...defaults},hintSeen:raw.hintSeen===true};
 data.errors=Array.isArray(raw.errors)?raw.errors.slice(-50):[];data.miniBest=raw.miniBest&&typeof raw.miniBest==='object'&&!Array.isArray(raw.miniBest)?Object.fromEntries(Object.entries(raw.miniBest).map(([k,v])=>[k,number(v)])):{};data.hintsSeen=raw.hintsSeen&&typeof raw.hintsSeen==='object'?raw.hintsSeen:{};data.animals=raw.animals&&typeof raw.animals==='object'?raw.animals:{};data.achievements=Array.isArray(raw.achievements)?raw.achievements:[];data.weekSeen=typeof raw.weekSeen==='string'?raw.weekSeen:'';
 Object.assign(data.settings,cleanPreferences(raw.settings));
 for(const k of ['sound','vibration','reducedMotion','drag'])if(typeof raw.settings?.[k]==='boolean')data.settings[k]=raw.settings[k];
 if(['light','dark'].includes(raw.settings?.theme))data.settings.theme=raw.settings.theme;
 if(raw.settings?.preview===1)data.settings.preview=1;
 function save(){try{if(!storage)throw new Error(KO.문구282);storage.setItem(key,JSON.stringify(data));unavailable=false;}catch{unavailable=true;}}
 save();
 return {data,uuid,get unavailable(){return unavailable;},save,best:mode=>data.best[mode]||0,miniBest:id=>data.miniBest[id]||0,setMiniBest(id,score){data.miniBest[id]=Math.max(number(score),data.miniBest[id]||0);save();},
 observe(g,event){const counts={};for(const value of [...g.row,...(g.bag??[])]){const level=mergeLevel(value);counts[level]=(counts[level]??0)+1;const a=data.animals[level]??={firstAt:Date.now(),merges:0,maxOwned:0,nickname:''};a.maxOwned=Math.max(a.maxOwned,counts[level]);}for(const effect of event?.effects??[]){const level=mergeLevel(effect.made),a=data.animals[level]??={firstAt:Date.now(),merges:0,maxOwned:0,nickname:''};a.merges++;}},
 award(g={},hour=new Date().getHours()){const keys=mergeAchievements({games:data.logs.length,moves:Math.max(g.moves||0,...data.logs.map(x=>x.moves||0)),discovered:data.discovered,bestChain:data.bestChain,hour});const fresh=keys.filter(k=>!data.achievements.includes(k));data.achievements.push(...fresh);if(fresh.length)save();return fresh;},
 importData(value){if(!storage)throw new Error(KO.문구282);if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(KO.문구439);const clean=createStore({getItem:()=>JSON.stringify(value),setItem:()=>{}},key).data;storage.setItem(key,JSON.stringify(clean));},
 dailyRemaining(date){return Math.max(0,MERGE_DAILY_TRIES-number(data.dailyAttempts[date]));},
 startDaily(date){if(this.dailyRemaining(date)===0)return false;data.dailyAttempts[date]=number(data.dailyAttempts[date])+1;save();return true;},
 setChain(chain){data.bestChain=Math.max(data.bestChain,number(chain));save();},
 setBest(mode,score){data.best[mode]=Math.max(number(score),data.best[mode]||0);save();},
 setDaily(no,result){if(!data.daily[no]||result.score>data.daily[no].score)data.daily[no]=result;save();},
 log(entry){const i=data.logs.findIndex(x=>x.gameId===entry.gameId);if(i>=0)data.logs[i]=entry;else data.logs.push(entry);data.logs=data.logs.slice(-1000);save();},
 event(event,details={}){data.events.push({...details,event,at:Date.now()});data.events=data.events.slice(-1000);save();},
 setting(name,value){data.settings[name]=value;this.event('setting',{name,value});}};
}
