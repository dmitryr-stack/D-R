'use strict';
const CACHE='dr-baederguide-v188-interaction-2';
const ASSETS=['/assets/project-admin.css?v=13','/assets/project-admin.js?v=21','/assets/return-swipe.js?v=3','/assets/app-scale.css?v=3','/assets/app-scale.js?v=3','./dr-return.css?v=waterlight-2','./profile.css?v=87','./bgk-mobile-guide.css?v=5','./type/manrope-latin.8c2def024c.woff2','./type/manrope-extended.2f73351190.woff2','./type/space-latin.0640890476.woff2','./type/manrope-cyrillic.447c49583b.woff2','./desktop.js?v=79','./desktop.css?v=80','./side73.css?v=82','./scenes/bus.webp','./scenes/car.webp','./scenes/reception.webp','./scenes/office.webp','./scenes/dining.webp','./scenes/wellness.webp','./scenes/ticket.webp','./scenes/hours.webp','./','./club.js?v=8','./app.js?v=119','./rocket-intent.js?v=3','./rocket.js?v=103-live','./rocket.css?v=95','./citybus.js?v=81','./directions.js?v=62','./venues.js?v=101','./guide.js?v=38r2','./kompass-v67.css?v=78','./manifest.webmanifest?v=2','./icon.svg','./icon.png','./bgk-mark.svg','./bgk-icon.png','./bgk-icon-192.png','./clock.webp','./band.webp','./locker.webp','./chair.webp','./water.webp','./swim.webp','./slide.webp','./lake.webp','./type/caveat.woff','./type/marckscript.woff','./type/badscript.woff','./konstanz-waterlines.svg','./baby.webp','./learn.webp','./adult.webp','./aqua.webp','./cycle.webp','./schwak-hero.webp','./therme-hero.webp','./rhein-hero.webp','./photos/rhein-card.webp','./photos/rhein-classes.webp','./photos/rhein-hero.webp','./photos/rhein-price.webp','./photos/rhein-route.webp','./photos/rhein-times.webp','./photos/therme-card.webp','./photos/therme-classes.webp','./photos/therme-hero.webp','./photos/therme-price.webp','./photos/therme-route.webp','./photos/therme-times.webp','./compact/adult.webp','./compact/aqua.webp','./compact/baby.webp','./compact/band.webp','./compact/clock.webp','./compact/lake.webp','./compact/learn.webp','./compact/locker.webp','./compact/photos/rhein-card.webp','./compact/photos/rhein-classes.webp','./compact/photos/rhein-hero.webp','./compact/photos/rhein-price.webp','./compact/photos/rhein-route.webp','./compact/photos/rhein-times.webp','./compact/photos/therme-card.webp','./compact/photos/therme-classes.webp','./compact/photos/therme-hero.webp','./compact/photos/therme-price.webp','./compact/photos/therme-route.webp','./compact/photos/therme-times.webp','./compact/rhein-hero.webp','./compact/schwak-card.webp','./compact/schwak-hero.webp','./compact/slide.webp','./compact/therme-hero.webp','./compact/water.webp','./course-photos/adult-beginner.webp','./course-photos/aqua-cycling.webp','./course-photos/aqua-fitness.webp','./course-photos/aqua-jogging.webp','./course-photos/aqua-mix.webp','./course-photos/baby.webp','./course-photos/front-crawl.webp','./course-photos/kids-swimming.webp','./course-photos/thumb-adult-beginner.webp','./course-photos/thumb-aqua-cycling.webp','./course-photos/thumb-aqua-fitness.webp','./course-photos/thumb-aqua-jogging.webp','./course-photos/thumb-aqua-mix.webp','./course-photos/thumb-baby.webp','./course-photos/thumb-front-crawl.webp','./course-photos/thumb-kids-swimming.webp','./course-photos/thumb-water-confidence.webp','./course-photos/water-confidence.webp'];
const CORE=ASSETS.filter(url=>!url.endsWith('.webp')||['./compact/lake.webp','./compact/schwak-card.webp','./compact/photos/rhein-card.webp','./compact/photos/therme-card.webp'].includes(url));
const smallImage=url=>url.pathname.endsWith('.webp')&&!url.pathname.includes('/compact/')?new URL('./compact/'+url.pathname.slice(new URL(self.registration.scope).pathname.length),self.registration.scope).href:null;
const MATCH=new Set(ASSETS.map(value=>new URL(value,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE.map(url=>new Request(url,{cache:'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('dr-baederguide-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request, url=new URL(req.url), scope=new URL(self.registration.scope);
 if(req.method!=='GET'||url.origin!==scope.origin)return;
 if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html')){
  event.respondWith(fetch(req,{cache:'no-store'}).then(response=>response.status<500?response:caches.open(CACHE).then(cache=>cache.match('./')).then(value=>value||response)).catch(()=>caches.open(CACHE).then(cache=>cache.match('./')).then(value=>value||Response.error())));
  return;
 }
 if(MATCH.has(url.href))event.respondWith(caches.open(CACHE).then(async cache=>{
  const saved=await cache.match(req);if(saved)return saved;
  try{const response=await fetch(req);if(response.ok){await cache.put(req,response.clone()).catch(()=>{});return response;}
   const compact=smallImage(url);return compact?(await cache.match(compact))||response:response;
  }catch{const compact=smallImage(url);return compact?(await cache.match(compact))||Response.error():Response.error();}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
  const match=clients.find(client=>client.url.startsWith(self.registration.scope));
  return match?match.focus():self.clients.openWindow(new URL('./#times',self.registration.scope).href);
 }));
});
