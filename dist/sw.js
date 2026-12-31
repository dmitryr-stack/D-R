// Cache only this portfolio. Never cache requests to external services or form data.
const VERSION='dr-portfolio-campaign-31-rc210-ux3-fix211-img1-dusk1--ui213' + self.registration.scope;
const base=self.registration.scope;
const planner=new URL('belegungsplan/',base).href;
const pages=[base,planner];
const paths=['assets/title-plan.woff2','assets/title-schwak.woff2','assets/title-therme.woff2','assets/title-salon.woff2','assets/title-fresh.woff2','assets/title-dance.woff2','assets/dr-plan-depth.svg','assets/project-admin.css?v=13','assets/project-admin.js?v=23-ux3','assets/return-swipe.js?v=6-rc201','assets/compact-case.css?v=6','./','assets/app-scale.css?v=3','assets/dr-native-foundation.css?v=5-rc210-ui213','belegungsplan/pilot.css?v=9-visual196-2-workspace197-ui213','assets/dr-inter-400.woff2','assets/dr-inter-700.woff2','assets/dr-case-immersive.js?v=15-compact210','assets/dr-finish-plan.css?v=foundation-1-native200-1-day202-rc210-ux2-ui213','assets/app-scale.js?v=3','assets/dr-layers.js?v=1-ui213',
 'belegungsplan/','belegungsplan/manifest.webmanifest','belegungsplan/logic.js?v=31-operator199','belegungsplan/app.js?v=immersive-2-safety-workspace197-mobileonly-operator199-1-native200-a11y201-day202-rc208-fix211-ui213','belegungsplan/locale.js?v=35-safety-workspace197-operator199','belegungsplan/style.css?v=waterlight-64-operator199-rc207','dr-return.css?v=7','belegungsplan/water.webp','portfolio.js?v=classic-1-mobile197-showcase206-dusk1-ui213','assets/universal.css?v=2-showcase204-dusk1-ui213','manifest.webmanifest?v=dr-icon5','assets/studio.css?v=classic-1-mobile197-showcase206-fix211','assets/dr-axis.svg','assets/dr-axis-ink.svg','assets/flow.svg','assets/rewired-ink.svg',
 'favicon.ico','apple-touch-icon-preview-v5.png','assets/dr-preview-home.svg','assets/bgk-mark.svg','assets/dr-preview-home-192.png','assets/dr-preview-home-512.png',
 'assets/manrope-latin.8c2def024c.woff2','assets/manrope-extended.2f73351190.woff2',
 'assets/manrope-cyrillic.447c49583b.woff2','assets/space-latin.0640890476.woff2','assets/caveat.woff',
 'assets/the-salon-original.png','assets/planner-desktop-preview.webp','assets/fresh-bowl-mark.svg','assets/salon-cover.webp','assets/dance-cover.webp','assets/fresh-cover.webp','dance4you/mark.svg','dance4you/stage.svg','assets/schwaketenbad-official.svg','assets/bodensee-therme-official.svg','pools/schwimmbad.webp','pools/therme.webp','assets/campaign/schwak.webp?v=213','assets/campaign/therme.webp?v=213','assets/campaign/plan.webp?v=213','assets/campaign/salon.webp?v=213','assets/campaign/fresh.webp?v=213','assets/campaign/dance.webp?v=213','assets/qr/schwak.svg','assets/qr/therme.svg','assets/qr/plan.svg','assets/qr/salon.svg','assets/qr/fresh.svg','assets/qr/dance.svg'];
const allowed=new Set(paths.map(p=>new URL(p,base).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 const pending=allowed.values();
 async function download(){
 for(const url of pending){
  const response=await fetch(url,{cache:'no-cache',redirect:'error'});
  const html=response.headers.get('content-type')?.includes('text/html');
  if(!response.ok||Boolean(html)!==pages.includes(url))throw Error('Asset not available: '+url);
  if(html && !(await response.clone().text()).includes(url===base?'id="schwakProject"':url===planner?'id="calendar"':'id="app"'))throw Error('Unexpected page');
  await cache.put(url,response);
 }
 }
 await Promise.all(Array.from({length:4},download));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('dr-baederguide-')||((key.startsWith('dr-portfolio-')&&key.endsWith(base))||key==='dr-portfolio-v22-3'||key==='dr-portfolio-v23-1')&&key!==VERSION)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);
 if(u.origin!==self.location.origin)return;
 u.hash='';
 const page=event.request.mode==='navigate'&&pages.find(page=>[new URL(page).pathname,new URL('index.html',page).pathname].includes(u.pathname));
 const key=page||u.href;
 if(!allowed.has(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  if(page){
   try{const response=await fetch(event.request);return response.status>=500?(await cache.match(key)||response):response}catch{
    return await cache.match(key)||Response.error();
   }
  }
  return await cache.match(key)||fetch(event.request);
 })());
});
