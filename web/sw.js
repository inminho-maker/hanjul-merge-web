// 앱 파일만 보관한다. 다른 사이트·사용자 저장소는 건드리지 않는다.
const CACHE='hanjul-offline-0.14.7-itemcap';
const FILES=['feel.js','feel.css','defense.js','../core/defense.mjs','minigames.js','minigames.ko.js','minigames.css','pixel-motion.js','pixel-creatures.js','assets/fonts/Galmuri11.woff2','assets/fonts/OFL-Galmuri.txt','./','index.html','manifest.webmanifest','assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/apple-touch-icon.png','pixel-art.css','approved-art.css','assets/art/approved/forest-background.webp','assets/art/approved/wood-button.webp','assets/art/approved/ground-path.webp','assets/art/approved/landmark-stump.webp','assets/art/approved/landmark-stone.webp','assets/art/approved/chick-annoyed.webp','assets/art/approved/chick-glance.webp','assets/art/approved/chick-back.webp','style.css','nap.css','wood.css','pause.css','haven.css','bag-flow.css','item-icons.js','animal-motion.js','animal-catalog.js','animal-warp.js','collection.js','removal-glow.js','polish.css','assets/fonts/Jua-Regular.woff2','assets/fonts/OFL-Jua.txt','animal-motion.css','motion-preview.html','animal-gallery.js','assets/animals-v5/4-ear.webp','assets/animals-v5/6-caress.webp','assets/animals-v5/7-tail.webp','assets/animals-v5/15-scratch.webp','session.js','assets/forest-nap-haven.webp','assets/wood-plank.svg','assets/wood-card.svg','app.js','josa.js','config.js','store.js','sync.js','render.js','fx.js','audio.js','../core/merge.mjs',...Array.from({length:16},(_,i)=>'assets/animals-v5/'+(i+1)+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==location.origin||(!url.pathname.includes('/web/')&&!url.pathname.endsWith('/core/merge.mjs')&&!url.pathname.endsWith('/core/defense.mjs')))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(e.request,{ignoreSearch:true});if(cached)return cached;
  if(e.request.mode==='navigate')return cache.match(new URL('./',location).href);
  return new Response('',{status:503});
 }));
});
