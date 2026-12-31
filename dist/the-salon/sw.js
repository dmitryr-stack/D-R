'use strict';
// Only public static files. No API responses, accounts or submitted forms.
const prefix='dr-the-salon-public-', version=prefix+'rc202-price-10-visual196-2-concept197-mobile-only197-editorial200-a11y201-rc210-route-ux3-img1-ui213';
const pages=["/the-salon/", "/the-salon/app/"];
const files=['/the-salon/media/scissor-relief.svg',
  "/assets/app-scale.css?v=3","/assets/dr-native-foundation.css?v=5-rc210-ui213","/the-salon/pilot.css?v=9-visual196-2-concept197-ui213","/assets/dr-inter-400.woff2","/assets/dr-inter-700.woff2","/assets/dr-case-immersive.js?v=15-compact210","/assets/dr-finish-salon.css?v=foundation-1-ux2",
  "/assets/app-scale.js?v=3",
  "/assets/task-ui.css?v=2","/assets/project-admin.css?v=13",
  "/assets/project-admin.js?v=23-ux3",
  "/assets/return-swipe.js?v=6-rc201","/assets/visitor-the-salon.css?v=2-ui213","/assets/visitor-picker.js?v=master-1",
  "/project-scroll.js?v=10",
  "/the-salon/app/app.css?v=master-1-estimate199-ui213",
  "/the-salon/app/app.js?v=price-7-concept202-rc208-ui213",
  "/the-salon/app/app.webmanifest",
  "/the-salon/locale.js?v=5-concept202-route210-ui213",
  "/the-salon/app/icon-192.png",
  "/the-salon/app/icon-512.png",
  "/the-salon/app/icon.svg",
  "/the-salon/dr-return.css?v=6-ui213",
  "/the-salon/media/editorial.css?v=12-editorial202-rc210-route-ux2-ui213",
  "/the-salon/media/mark.svg",
  "/the-salon/media/balayage-m.webp",
  "/the-salon/media/monochrome.css?v=5-ui213",
  "/the-salon/media/salon-team-1440.webp",
  "/the-salon/media/salon-team-720.webp",
  "/the-salon/media/silver-form.svg"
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
