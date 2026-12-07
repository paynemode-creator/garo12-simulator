const CACHE='garo12-shell-v29-1';
const scope=self.registration.scope;
const core=['./','./index.html','./app.js','./styles.css','./manifest.webmanifest','./pwa-icon.svg','./pwa-icon-192.png','./pwa-icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(core.map(p=>new URL(p,scope).href));})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('garo12-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(scope))return;
e.respondWith((async()=>{const c=await caches.open(CACHE);try{const response=await fetch(r);if(response.ok)await c.put(r,response.clone()).catch(()=>{});return response;}catch(err){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;if(r.mode==='navigate'){const home=await c.match(new URL('./index.html',scope).href);if(home)return home;}return new Response('Offline resource unavailable',{status:503});}})());});