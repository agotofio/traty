// Версия кэша: поднимать при каждом обновлении, чтобы оно дошло до телефона
const C='traty-v3';
const F=['./','index.html','manifest.json','icon-180.png','icon-192.png','css/app.css',
 'js/app.js','js/util.js','js/icons.js','js/cats.js','js/store.js','js/mono.js','js/ctx.js','js/ui.js','js/sheets.js','js/views.js','js/more.js','js/demo.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
