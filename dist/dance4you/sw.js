'use strict';
const version='dr-dance4you-pilot-10-concept197-mobile-only197-price198-discovery199-stage200-day202-a11y201-rc210-label-ux3-fix211-img1-ui213',base='/dance4you/';
const files=['/assets/dr-dance-depth.svg','/assets/app-scale.css?v=3','/assets/dr-native-foundation.css?v=5-rc210-ui213','/dance4you/pilot.css?v=9-concept197-rc208-ui213','/assets/dr-inter-400.woff2','/assets/dr-inter-700.woff2','/assets/dr-case-immersive.js?v=15-compact210','/assets/dr-finish-dance.css?v=foundation-1-stage200-day202-rc210-label-ux2-ui213','/assets/app-scale.js?v=3','/assets/project-admin.css?v=13','/assets/project-admin.js?v=23-ux3','/assets/return-swipe.js?v=6-rc201','/assets/visitor-dance4you.css?v=2','/assets/visitor-picker.js?v=master-1',base,base+'app/',base+'dance.css?v=master-1-price198-discovery199-day202-rc207-fix211-ui213',base+'dance-data.js?v=master-1-price198-discovery199-day202-rc208',base+'dance-i18n.js?v=5-price198-discovery199-day202-rc210-label-ui213',base+'dance.js?v=master-2-safe1-price198-discovery199-day202-rc210-ui213',base+'mark.svg',base+'studio.webp',base+'manifest.webmanifest',base+'icon-192.png',base+'icon-512.png','/project-scroll.js?v=10'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dr-dance4you-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const path=u.pathname.replace(/\/index\.html$/,'/');
 if(e.request.mode==='navigate'&&[base,base+'app/'].includes(path)){
  const fallback=async()=>await (await caches.open(version)).match(path)||Response.error();
  e.respondWith(fetch(e.request).then(r=>r.status>=500?fallback():r).catch(fallback));return;
 }
 if(files.includes(u.pathname+u.search))e.respondWith(caches.open(version).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request))));
});
