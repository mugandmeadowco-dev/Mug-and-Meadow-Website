const CACHE='meadow-sanctuary-v8-'+self.registration.scope;
const ASSETS=['./','./index.html','./musings.html','./musings-content.js','./sound-library.js','./mug-and-meadow-logo.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./sanctuary.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('meadow-sanctuary-')&&k.endsWith('-'+self.registration.scope)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!ASSETS.some(a=>new URL(a,self.registration.scope).href===u.href))return;e.respondWith((async()=>{const c=await caches.open(CACHE);const saved=await c.match(e.request);if(saved)return saved;try{return await fetch(e.request)}catch{return Response.error()}})())});
