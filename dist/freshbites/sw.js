'use strict';
// Only public static files. No API responses, accounts or submitted forms.
const prefix='dr-freshbites-public-', version=prefix+'reference-1-dusk';
const pages=["/freshbites/"];
const files=[
  "/assets/app-scale.css?v=3","/assets/dr-native-foundation.css?v=2","/assets/dr-finish-fresh.css?v=foundation-1","/assets/dr-dusk-case.css?v=1","/assets/dusk-lake.svg",
  "/assets/app-scale.js?v=3",
  "/assets/task-ui.css?v=2","/assets/project-admin.css?v=13",
  "/assets/project-admin.js?v=23",
  "/assets/return-swipe.js?v=5","/assets/visitor-freshbites.css?v=2","/assets/visitor-picker.js?v=master-1",
  "/freshbites/assets/hero.webp",
  "/freshbites/assets/icon-192.png",
  "/freshbites/assets/mark.svg",
  "/freshbites/fresh.css?v=master-1",
  "/freshbites/fresh.js?v=master-1"
];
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
