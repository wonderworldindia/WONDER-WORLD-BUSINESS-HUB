'use strict';
const PREFIX = 'vansh-cuisine-360-v5-';
const CACHE = PREFIX + '2026-12-02-v5-dev-1';
const CORE = [
 './','./index.html','./style.css','./app.js','./menu-data.json','./manifest.json',
 './icon-192.svg','./icon-512.svg','./icon-192.png','./icon-512.png','./icon-maskable-512.png',
 './apple-touch-icon.png','./hero-feast.webp','./hero-feast-sm.webp','./dining-ambience.webp',
 './dining-ambience-sm.webp','./cat-burger.webp','./cat-burger-sm.webp','./cat-pizza.webp',
 './cat-pizza-sm.webp','./cat-pasta.webp','./cat-pasta-sm.webp','./cat-sandwich.webp',
 './cat-sandwich-sm.webp','./cat-momos.webp','./cat-momos-sm.webp','./cat-milkshakes.webp',
 './cat-milkshakes-sm.webp','./cat-dosa.webp','./cat-dosa-sm.webp','./cat-main-course.webp',
 './cat-main-course-sm.webp','./cat-thali.webp','./cat-thali-sm.webp','./cat-rice-biryani.webp',
 './cat-rice-biryani-sm.webp','./cat-eggless-cakes.webp','./cat-eggless-cakes-sm.webp',
 './cat-mocktails.webp','./cat-mocktails-sm.webp'
];
const SCOPE = new URL(self.registration.scope);
self.addEventListener('install', event => event.waitUntil((async () => {
 const cache = await caches.open(CACHE);
 await Promise.all(CORE.map(async path => {
  try { const url = new URL(path,SCOPE); const res = await fetch(url,{cache:'reload'}); if(res.ok) await cache.put(url,res); } catch(_e) {}
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
 const req=event.request; if(req.method!=='GET') return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin||!url.href.startsWith(SCOPE.href)) return;
 if(req.mode==='navigate') {
  event.respondWith((async()=>{try{const fresh=await fetch(req);if(fresh.ok){const c=await caches.open(CACHE);await c.put(new URL('./index.html',SCOPE),fresh.clone());}return fresh;}catch(_e){return (await caches.match(new URL('./index.html',SCOPE)))||Response.error();}})());return;
 }
 event.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(req);if(cached)return cached;try{const fresh=await fetch(req);if(fresh.ok&&url.origin===self.location.origin)await c.put(req,fresh.clone());return fresh;}catch(_e){return cached||Response.error();}})());
});
