// 검수한 실제 음원만 등록한다. 빈 목록은 요청 중이며 합성음으로 즉시 복귀한다.
export const AUDIO_FILES=Object.fromEntries([
 ...Array.from({length:16},(_,i)=>'animal-'+String(i+1).padStart(2,'0')),
 ...['grass','wood','stone','water'].map(name=>'touch-'+name)
].map(name=>[name,[]]));

// 공개 동물 음원 11종은 CC0, 햄스터는 사용자 승인한 Casper 상업 게임 이용조건을 따른다.
for(const level of [1,2,3,4,5,6,8,9,11,12,15,16]){
 const key='animal-'+String(level).padStart(2,'0');AUDIO_FILES[key]=['ogg','m4a'].map(ext=>'assets/audio/'+key+'.'+ext);
}

for(const name of ['grass','wood','stone','water']){
 const key='touch-'+name;AUDIO_FILES[key]=['ogg','m4a'].map(ext=>'assets/audio/'+key+'.'+ext);
}

for(const name of ['place','undo','remove','reroll','stash','take','pick','offer','refresh','button']){
 const key='effect-'+name;AUDIO_FILES[key]=['ogg','m4a'].map(ext=>'assets/audio/'+key+'.'+ext);
}

export function createAudioFiles({files=AUDIO_FILES,fetcher=(...args)=>fetch(...args)}={}){
 const cache=new Map(),pending=new Map();
 async function load(key,context){
  if(cache.has(key))return cache.get(key);
  if(pending.has(key))return pending.get(key);
  const job=(async()=>{
   for(const url of files[key]||[])try{
    const response=await fetcher(url,{signal:AbortSignal.timeout(2000)});
    if(!response.ok)continue;
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    cache.set(key,buffer);return buffer;
   }catch{}
   cache.set(key,null);return null;
  })();
  pending.set(key,job);try{return await job;}finally{pending.delete(key);}
 }
 return {load,get:key=>cache.get(key),get ready(){return [...cache.values()].filter(Boolean).length;},preload:context=>Promise.all(Object.keys(files).filter(key=>files[key].length).map(key=>load(key,context)))};
}
