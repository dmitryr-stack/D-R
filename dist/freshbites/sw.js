'use strict';
// Only public static files. No API responses, accounts or submitted forms.
const prefix='dr-freshbites-public-', version=prefix+'reference-5-mobile-only197-price198-flow202-a11y201-rc210-route-ux3-img1-ui213';
const pages=["/freshbites/", "/freshbites/app/"];
const files=['/freshbites/assets/bowl-relief.svg','/assets/app-scale.css?v=3','/assets/dr-native-foundation.css?v=5-rc210-ui213','/freshbites/pilot.css?v=9-visual196-2-concept197-ui213','/assets/dr-inter-400.woff2','/assets/dr-inter-700.woff2','/assets/dr-case-immersive.js?v=15-compact210','/assets/dr-finish-fresh.css?v=foundation-1-ux2','/assets/app-scale.js?v=3','/assets/project-admin.css?v=13','/assets/project-admin.js?v=23-ux3','/assets/return-swipe.js?v=6-rc201','/assets/visitor-freshbites.css?v=2-ui213','/assets/visitor-picker.js?v=master-1','/freshbites/assets/icon-512.png','/project-scroll.js?v=10','/freshbites/dr-return.css?v=6','/freshbites/fresh.css?v=master-1-price198-flow202-rc210-route-ux2-ui213','/freshbites/fresh.js?v=pilot-4-price198-flow202-rc210-route-ui213','/freshbites/assets/hero-m.webp','/freshbites/assets/mark.svg','/freshbites/assets/icon-192.png','/freshbites/app/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll([...pages,...files])).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const path=u.pathname.replace(/\/index\.html$/,'/');
 if(req.mode==='navigate'&&pages.includes(path)){
  const fallback=async()=>await (await caches.open(version)).match(path)||Response.error();
  event.respondWith(fetch(req).then(r=>r.status>=500?fallback():r).catch(fallback));
 }else if(files.includes(u.pathname+u.search)){
  event.respondWith(caches.open(version).then(async cache=>await cache.match(req)||fetch(req)));
 }
});
