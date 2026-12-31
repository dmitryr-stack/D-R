'use strict';
const cacheName='dr-freshbites-draft-pilot-11-price198-flow202-a11y201-rc210-route-ux3-img1-ui213';
const items=['/freshbites/assets/bowl-relief.svg','/assets/app-scale.css?v=3','/assets/dr-native-foundation.css?v=5-rc210-ui213','/freshbites/pilot.css?v=9-visual196-2-concept197-ui213','/assets/dr-inter-400.woff2','/assets/dr-inter-700.woff2','/assets/dr-case-immersive.js?v=15-compact210','/assets/dr-finish-fresh.css?v=foundation-1-ux2','/assets/app-scale.js?v=3','/assets/project-admin.css?v=13','/assets/project-admin.js?v=23-ux3','/assets/return-swipe.js?v=6-rc201','/assets/visitor-freshbites.css?v=2-ui213','/assets/visitor-picker.js?v=master-1','/freshbites/assets/icon-512.png','/project-scroll.js?v=10','/freshbites/dr-return.css?v=6','/freshbites/app/','/freshbites/fresh.css?v=master-1-price198-flow202-rc210-route-ux2-ui213','/freshbites/fresh.js?v=pilot-4-price198-flow202-rc210-route-ui213','/freshbites/assets/hero-m.webp','/freshbites/assets/mark.svg','/freshbites/assets/icon-192.png','/freshbites/app/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(items)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dr-freshbites-draft-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),key=u.pathname+u.search;
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(e.request.mode==='navigate'&&u.pathname.replace(/\/index\.html$/,'/')==='/freshbites/app/'){const fallback=async()=>await (await caches.open(cacheName)).match('/freshbites/app/')||Response.error();e.respondWith(fetch(e.request).then(r=>r.status>=500?fallback():r).catch(fallback));return;}
 if(items.includes(key))e.respondWith(caches.open(cacheName).then(c=>c.match(key)).then(r=>r||fetch(e.request)));
});
