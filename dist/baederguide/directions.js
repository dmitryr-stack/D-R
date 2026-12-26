'use strict';
const directions=(()=>{
 const origin=coords=>Number.isFinite(coords?.latitude)&&Math.abs(coords.latitude)<=90&&Number.isFinite(coords?.longitude)&&Math.abs(coords.longitude)<=180
  ?[coords.latitude,coords.longitude].map(v=>v.toFixed(5)).join(','):'';
 function mapURL(provider,address,from='',navigate=true){
  if(provider==='apple'){
   const q=new URLSearchParams({daddr:address,dirflg:'d'});
   if(from)q.set('saddr',from);
   return 'https://maps.apple.com/?'+q;
  }
  const q=new URLSearchParams({api:'1',destination:address,travelmode:'driving'});
  if(from)q.set('origin',from);
  if(navigate)q.set('dir_action','navigate');
  return 'https://www.google.com/maps/dir/?'+q;
 }
 function providerFor(device={}){
  return /iPhone|iPad|iPod/i.test(device.userAgent||'') ||
    (/MacIntel/i.test(device.platform||'')&&Number(device.maxTouchPoints)>1) ? 'apple' : 'google';
 }
 function locate(geo,succeed,fail){
  if(!geo){fail('unavailable');return;}
  try{geo.getCurrentPosition(({coords})=>{
   const from=origin(coords);if(from)succeed(from);else fail('unavailable');
  },error=>fail(error?.code===1?'denied':error?.code===3?'timeout':'unavailable'),{maximumAge:20000,timeout:8500,enableHighAccuracy:false});}
  catch{fail('unavailable');}
 }
 let selected='',from='',status='idle',serial=0;
 function reset(){selected='';from='';status='idle';serial++;}
 // Leaving a task must never launch Maps from a late geolocation callback.
 function cancelPending(root){if(status!=='pending')return false;reset();root?.dispatchEvent(new Event('bgk:location'));return true;}
 function render(t,icon,v,bus,parking=''){
  const option=(mode,i,label,caption)=>'<button type="button" class="travel-choice" data-travel="'+mode+'" aria-controls="travel-'+mode+'" aria-expanded="false">'+icon(i)+'<span><b>'+label+'</b><small>'+caption+'</small></span></button>';
  return '<section class="travel" aria-label="'+t('Verkehrsmittel','Транспорт','Travel mode')+'"><div class="travel-destination panel"><strong>'+v.address+'</strong>'+(v.phone?'<a class="travel-phone" href="tel:'+v.phone+'">'+t('Telefon','Телефон','Phone')+' · '+v.phone+'</a>':'')+(parking?'<small>'+parking+'</small>':'')+'<div class="travel-direct"><a class="btn" href="'+mapURL('google',v.address,'',false).replace(/&/g,'&amp;')+'">Google Maps</a><a class="btn light" href="'+mapURL('apple',v.address,'',false).replace(/&/g,'&amp;')+'">Apple Maps</a></div></div><div class="travel-options">'+
   option('bus','bus',t('Mit Bus','На автобусе','By bus'),t('Fahrplan','Расписание','Timetable'))+
   option('car','car',t('Mit Auto','На машине','By car'),t('Ab meinem Standort','От моего местоположения','From my location'))+
   '</div><div id="travel-bus" hidden>'+bus+'</div><div id="travel-car" hidden><div class="travel-feedback">'+
   '<small data-location-status role="status" aria-atomic="true"></small>'+
   '<div class="actions travel-links" data-travel-fallback hidden><a class="btn" data-travel-map="google" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Google Maps</a>'+
   '<a class="btn light" data-travel-map="apple" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Apple Maps</a>'+
   '<button class="btn light travel-retry" type="button" data-travel-retry>'+t('Erneut versuchen','Повторить','Try again')+'</button></div></div></div></section>';

 }
 function mount(root,{t,v,mountBus,tickBus,geo,device=typeof navigator==="undefined"?{}:navigator,navigate=url=>location.assign(url)}){
  if(!root)return;
  const bus=root.querySelector('#travel-bus'),car=root.querySelector('#travel-car');
  const msg=root.querySelector('[data-location-status]'),fallback=root.querySelector('[data-travel-fallback]');
  const choices=[...root.querySelectorAll('[data-travel]')];
  let busMounted=false;
  const copy=()=>({
   idle:t('Für die Route den Standort freigeben.','Разреши доступ к геопозиции для построения маршрута.','Allow location access to route from here.'),
   pending:t('Standort wird ermittelt …','Определяю местоположение…','Finding your location…'),
   ready:'',
   handoff:t('Route in der Karten-App öffnen.','Открой маршрут в картах.','Open the route in your maps app.'),
   denied:t('Kein Standortzugriff. Startpunkt in der Karten-App eingeben.','Нет доступа к геопозиции. Укажи точку старта в приложении карт.','Location access denied. Enter your starting point in the maps app.'),
   unavailable:t('Kein Standort verfügbar. Startpunkt in der Karten-App eingeben.','Геопозиция недоступна. Укажи точку старта в приложении карт.','Location unavailable. Enter your starting point in the maps app.'),
   timeout:t('Standort nicht rechtzeitig gefunden. Startpunkt in der Karten-App eingeben.','Не удалось быстро определить геопозицию. Укажи точку старта в приложении карт.','Location took too long. Enter your starting point in the maps app.')
  })[status];
  function paint(){
   bus.hidden=selected!=='bus';car.hidden=selected!=='car'||status==='ready';
   for(const b of choices)b.setAttribute('aria-expanded',String(b.dataset.travel===selected&&(selected!=='car'||!car.hidden)));
   if(selected==='bus'){
    if(!busMounted){mountBus();busMounted=true;}else tickBus?.();
   }
   if(selected!=='car')return;
   const content=copy();if(msg.textContent!==content)msg.textContent=content;
   if(fallback)fallback.hidden=status==='pending'||status==='ready'||status==='idle';
   for(const a of car.querySelectorAll('[data-travel-map]')){
    a.href=mapURL(a.dataset.travelMap,v.address,from,status==='ready'||status==='handoff');
   }
  }
  function request(){
   if(status==='pending')return;
   const key=++serial;
   from='';status='pending';paint();
   const done=(next,value='')=>{
    if(key!==serial||selected!=='car')return;
    status=next;from=value;
    if(root.isConnected){
     paint();
     if(next==='ready'){
      if(root.closest?.('[hidden]')){status='handoff';paint();return;}
      try{navigate(mapURL(providerFor(device),v.address,value));}
      catch{status='handoff';paint();}
     }
    }else if(typeof document!=='undefined')document.querySelector('.travel')?.dispatchEvent(new Event('bgk:location'));
   };
   locate(geo,value=>done('ready',value),kind=>done(kind));
  }
  root.addEventListener('bgk:location',paint);
  root.addEventListener('click',ev=>{
   if(ev.target.closest('[data-travel-retry]')){request();return;}
   const b=ev.target.closest('[data-travel]');
   if(!b)return;
   if(selected==='car'&&b.dataset.travel!=='car'){
    ++serial;from='';status='idle';
   }
   selected=b.dataset.travel;
   if(selected==='car')request();
   else paint();
  });
  paint();
 }
 return {mapURL,providerFor,locate,render,mount,reset,cancelPending};
})();
if(typeof module==='object'&&module.exports)module.exports=directions;
