/* Independent, device-local extensions. No operator data, credentials or uploads. */
(function(root){
'use strict';
const tariffs={1:45300,2:64500,3:71400,4:90600};
const single={1:[1320,1920,2040,2640],2:[1640,2400,2520,3280]};
const annualKey=(adult,child)=> (adult-1)*2+child;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,Number.isInteger(+x)?+x:lo));
function familyQuote(a,c,d,w,n){
 const adults=clamp(a,1,2),children=clamp(c,1,2),index=annualKey(adults,children), visits=clamp(n,1,366), year=tariffs[index];
 const one=single[+d===2?2:1][index-1]+(w?100*(adults+children):0);
 return {one,year,total:one*visits,breakEven:Math.ceil(year/one)};
}
function identify(bytes){
 const match=(offset,data)=>data.every((c,i)=>bytes[offset+i]===c);
 if(match(0,[37,80,68,70,45]))return 'application/pdf';
 if(match(0,[137,80,78,71,13,10,26,10]))return 'image/png';
 if(match(0,[255,216,255]))return 'image/jpeg';
 if(match(0,[82,73,70,70])&&match(8,[87,69,66,80]))return 'image/webp';
 return null;
}
function countResult(cap,qty){
 const safeCap=clamp(cap,1,2000),count=clamp(qty,0,safeCap);
 return {count,cap:safeCap,free:safeCap-count,percent:Math.round(count*100/safeCap)};
}
function calendarEscape(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[;,]/g,'\\$&');}
const utilities={familyQuote,identify,countResult,calendarEscape};
if(typeof module==='object'&&module.exports)module.exports=utilities;
if(!root.document)return;
root.makeGuide=({t,icon,go,link,read,save,official,shop,tickets,euro,fmt,clock,berlin,visitInfo,exportPlan,getCourseCount})=>{
 const d=root.document, by=id=>d.getElementById(id);
 const money=cents=>euro(cents/100);
 let edit={a:2,c:1,d:1,w:false,n:24};
 const stored=read('pass-comparison');
 if(stored&&typeof stored==='object')edit={a:clamp(stored.a,1,2),c:clamp(stored.c,1,2),d:clamp(stored.d,1,2),w:stored.w===true,n:clamp(stored.n,1,366)};
 let wallet=[],currentID='',loadOK=false,initialized=false,dbPromise,objectURL='',renderPage,active=false;
 const liveNote=()=>'<aside class="notice live-note"><b data-meter></b><p>'+t('Manuelle Testwerte. Keine Verbindung zum Einlasssystem.','Тестовые данные сотрудников. Подключения к турникетам нет.',"Manual test data. Not connected to the entry system.")+'</p>'+link(official+'kontakt-schwaketenbad',t('Beim Bad nachfragen','Уточнить у бассейна',"Contact the pool"))+'</aside>';
 function walletPage(){
  const status='<p id="guide-status" class="guide-status" role="status"></p>';
  const list=wallet.map((file,i)=>'<div class="wallet-row"><span><b>'+t('Ticket','Билет',"Ticket")+' '+(i+1)+'</b><small>'+file.kind+' · '+fmt(berlin(new Date(file.added)).day)+'</small></span><button class="btn light" type="button" data-guide-action="ticket-open" data-ticket-index="'+i+'">'+t('Anzeigen','Открыть',"View")+'</button></div>').join('');
  return '<section class="panel wallet-panel" id="wallet-panel"><div class="section-top">'+icon('price')+'<h2>'+t('Meine QR-Tickets','Мои билеты с QR',"My QR tickets")+'</h2></div>'+
   '<p>'+t('Kaufe beim offiziellen Bäder-Shop. Lege danach das Originalticket als PDF oder Bild hier ab und zeige den unveränderten QR-Code an der Kasse.','Купи билет в официальном магазине. Затем добавь сюда оригинал в PDF или фото и покажи исходный QR-код на кассе.',"Buy a ticket from the official shop. Add the original PDF or image here and show the original QR code at the counter.")+'</p>'+
   '<div class="actions">'+link(tickets,t('Zum offiziellen Ticketshop','В официальный магазин',"Official shop"),'btn')+'<button class="btn light" id="guide-add-ticket" data-guide-action="ticket-add">'+t('Datei hinzufügen','Добавить файл',"Add file")+'</button>'+'</div>'+
   '<input id="guide-file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" hidden>'+
   '<p class="hint">'+t('PDF, PNG, JPG oder WebP · bis 8 MB pro Datei · 6 Dateien. Der Guide stellt keine Tickets aus.','PDF, PNG, JPG, WebP · до 8 МБ на файл · 6 файлов. Гид не выпускает билеты.',"PDF, PNG, JPG or WebP · 8 MB each · 6 files. This guide does not issue tickets.")+'</p>'+
   '<div id="wallet-list">'+(list||'<p class="wallet-empty">'+(initialized&&!loadOK?t('Lokaler Speicher ist nicht verfügbar.','Хранилище на этом устройстве недоступно.',"Local storage unavailable."):t('Noch keine Tickets gespeichert.','Сохранённых билетов пока нет.',"No tickets saved yet."))+'</p>')+'</div>'+status+'</section>'+go('price',t('Preise','Цены',"Prices"));
 }
 function passes(offer=''){
  const options=(id,title,labels,value)=>'<label>'+title+'<select id="'+id+'" data-pass="'+id+'">'+labels.map(([v,l])=>'<option value="'+v+'"'+(String(v)===String(value)?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  return '<div class="pass-banner"><span class="guide-kicker">'+t('EIN JAHR BADESPASS','ГОД ПЛАВАНИЯ',"A YEAR OF SWIMMING")+'</span><h2>'+t('Für Familien, die öfter kommen','Для семей, которые часто плавают',"For frequent family visits")+'</h2></div>'+offer+
   '<section class="panel"><div class="section-top">'+icon('price')+'<h2>'+t('Lohnt sich der Jahrespass?','Когда окупится абонемент?',"Is the annual pass worth it?")+'</h2></div><div class="pass-form">'+
   options('a',t('Eltern','Родители',"Parents"),[[1,'1'],[2,'2']],edit.a)+options('c',t('Ermäßigte Kinder','Дети по льготному тарифу',"Eligible children"),[[1,'1'],[2,'2+']],edit.c)+
   options('d',t('Einzelbesuch','Разовое посещение',"Single visit"),[[1,t('3 Stunden','3 часа',"3 hours")],[2,t('Tageskarte','Весь день',"Full day")]],edit.d)+
   options('w',t('Tarif pro Besuch','Тариф посещения',"Price per visit"),[[0,t('Werktags','Будни',"Weekdays")],[1,t('Wochenende / Feiertage','Выходные / праздники',"Weekends / holidays")]],+edit.w)+
   '<label>'+t('Besuche pro Jahr','Посещений в год',"Visits per year")+'<input type="number" id="n" data-pass="n" min="1" max="366" inputmode="numeric" value="'+edit.n+'"></label></div>'+
   '<div id="pass-quote" class="pass-quote" aria-live="polite"></div><p class="hint">'+t('Vergleich ohne Zusatzrabatte. Für eigene Kinder mit Ermäßigungsanspruch; ab dem dritten Ermäßigungsberechtigten steigt der Familientarif nicht.','Расчёт без дополнительных скидок. Для родителей со своими детьми по льготному тарифу; начиная с третьего ребёнка семейная цена не растёт.',"No additional discounts included. Only your own eligible children count. From the third child the family price stays the same.")+'</p>'+
   '<button class="btn light" data-guide-action="pass-save">'+t('Vergleich merken','Сохранить сравнение',"Save comparison")+'</button><p class="guide-status" id="pass-status" role="status"></p></section>'+
   '<p class="pass-footnote">'+ t('Antrag vor Ort. Gültig im Schwaketenbad, im Freibad der Bodensee-Therme und im Rheinstrandbad.','Оформляется на месте. Действует в Schwaketenbad, открытом бассейне Bodensee-Therme и Rheinstrandbad.',"Apply in person. Valid at Schwaketenbad, the outdoor pool at Bodensee-Therme and Rheinstrandbad.")+'</p>';
 }
 function updateQuote(){
  const box=by('pass-quote'); if(!box)return;
  const q=familyQuote(edit.a,edit.c,edit.d,edit.w,edit.n), savings=q.total-q.year;
  box.innerHTML='<div><span>'+t('Bäderpass / Jahr','Абонемент / год',"Annual pass")+'</span><strong>'+money(q.year)+'</strong></div><div><span>'+t('Einzelbesuche / Jahr','Разовые визиты / год',"Single visits per year")+'</span><strong>'+money(q.total)+'</strong></div><p><b>'+t('Der Pass lohnt sich ab {n} Besuchen.','Абонемент окупается с {n} посещений.','The pass pays off after {n} visits.').replace('{n}',q.breakEven)+'</b> '+(savings>0?t('Ersparnis: ','Экономия: ',"Savings · ")+money(savings)+'.':savings<0?t('Einzeltickets sind aktuell günstiger.','Для такого числа визитов выгоднее разовые билеты.',"Single tickets cost less."):t('Beide Optionen kosten gleich viel.','Оба варианта стоят одинаково.',"Both options cost the same."))+'</p>';
 }
 function team(){return '<div id="member"></div>'}
 function database(){
  if(!dbPromise)dbPromise=new Promise((res,rej)=>{
   if(!root.indexedDB){rej(new Error('IDB'));return}
   const req=root.indexedDB.open('schwaketenbad-wallet',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('tickets',{keyPath:'id'});
   req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null};res(req.result);};
   req.onerror=req.onblocked=()=>rej(new Error('IDB'));
  }).catch(err=>{dbPromise=null;throw err;});
  return dbPromise;
 }
 const listFiles=async()=>new Promise((resolve,reject)=>{
  database().then(db=>{
   const req=db.transaction('tickets').objectStore('tickets').getAll();
   req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.added-a.added).map(({id,kind,added})=>({id,kind,added})));
   req.onerror=()=>reject(req.error);
  }).catch(reject);
 });
 const record=async(id)=>new Promise((resolve,reject)=>{
  database().then(db=>{
   const req=db.transaction('tickets').objectStore('tickets').get(id);
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  }).catch(reject);
 });
 async function writeFile(file,id){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('tickets','readwrite'), store=tx.objectStore('tickets');
   tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(new Error('write'));
   if(!file){store.delete(id);return;}
   const req=store.count();
   req.onsuccess=()=>{if(req.result>=6)tx.abort();else store.add(file)};
  });
 }
 let updateID=0;
 async function hydrate(silent=false){
  const token=++updateID;
  let next=[];
  try{next=await listFiles(); if(token!==updateID)return;loadOK=true;}
  catch{if(token!==updateID)return;loadOK=false;}
  initialized=true;
  const changed=JSON.stringify(wallet)!==JSON.stringify(next)||!loadOK;
  wallet=next;
  if((changed||!silent)&&root.location.hash==='#wallet')renderPage();
 }
 function notify(id,value){const el=by(id);if(el)el.textContent=value}
 async function receive(file){
  if(!file)return;
  if(active)return;
  active=true;
  if(by('guide-add-ticket'))by('guide-add-ticket').disabled=true;
  try{
   if(file.size>8*1024*1024||file.size<10){notify('guide-status',t('Bitte eine Datei bis 8 MB wählen.','Выбери файл до 8 МБ.',"Choose a file up to 8 MB."));return;}
   const kind=identify(new Uint8Array(await file.slice(0,12).arrayBuffer()));
   if(!kind){notify('guide-status',t('Nicht unterstützt. Wähle PDF, PNG, JPG oder WebP.','Формат не поддерживается. Выбери PDF, PNG, JPG или WebP.',"Choose PDF, PNG, JPG or WebP."));return;}
   if(wallet.length>=6){notify('guide-status',t('Maximal 6 Dateien. Entferne zuerst ein altes Ticket.','Можно хранить до 6 файлов. Сначала удали старый билет.',"Six files maximum. Remove an old ticket first."));return;}
   await writeFile({id:root.crypto.randomUUID(),kind:kind==='application/pdf'?'PDF':kind.slice(6).toUpperCase(),added:Date.now(),blob:new Blob([file],{type:kind})});
   await hydrate();
   notify('guide-status',t('Originaldatei lokal gespeichert.','Оригинал сохранён на устройстве.',"Original saved locally."));
  }catch{notify('guide-status',t('Speichern fehlgeschlagen: Gerätespeicher oder Dateilimit prüfen.','Не удалось сохранить: проверь память устройства и лимит файлов.',"Could not save. Check storage and file limits."));}
  finally{active=false;if(by('guide-add-ticket'))by('guide-add-ticket').disabled=false;if(by('guide-file'))by('guide-file').value='';}
 }
 const ticketBox=()=>by('ticket-view');
 async function showFile(i){
  const item=wallet[+i]; if(!item||active)return;
  try{
   const data=await record(item.id);
   if(!data||root.location.hash!=='#wallet')return;
   clearFile();currentID=item.id;objectURL=URL.createObjectURL(data.blob);
   ticketBox().innerHTML='<div class="inside ticket-detail"><div class="line"><h2 id="ticket-title">'+t('Gespeichertes Original','Сохранённый оригинал',"Saved original")+'</h2><button class="btn light" data-guide-action="ticket-close">'+t('Schließen','Закрыть',"Close")+'</button></div>'+
    (data.kind==='PDF'?'<p class="notice">'+t('Öffne das Original-PDF, um den QR-Code zu zeigen.','Открой исходный PDF, чтобы показать QR-код.',"Open the original PDF to show the QR code.")+'</p>':'<img class="ticket-image" alt="'+t('Gespeichertes Originalticket','Сохранённый оригинал билета',"Original ticket")+'">')+
    '<div class="actions"><a class="btn" id="ticket-open-original" target="_blank" rel="noopener noreferrer">'+t('Original öffnen','Открыть оригинал',"Open original")+'</a><button class="btn danger" data-guide-action="ticket-remove">'+t('Lokal löschen','Удалить с устройства',"Delete local copy")+'</button></div><p class="hint">'+t('Nur dir in dieser Installation sichtbar. An der Kasse nur den Originalcode zeigen.','Виден только в этом приложении на устройстве. На кассе предъявляй исходный код.',"Stored in this browser on this device. Show only the original code at the counter.")+'</p></div>';
   const image=ticketBox().querySelector('img');if(image)image.src=objectURL;
   by('ticket-open-original').href=objectURL;ticketBox().showModal();
  }catch{notify('guide-status',t('Datei konnte nicht geöffnet werden.','Не удалось открыть файл.',"Could not open file."))}
 }
 function clearFile(){if(objectURL){URL.revokeObjectURL(objectURL);objectURL='';}currentID='';}
 function guideClick(e){
  const b=e.target.closest('button[data-guide-action]');
  if(!b)return;
  const a=b.dataset.guideAction;
  if(a==='ticket-add'){by('guide-file').click();return;}
  if(a==='ticket-open'){showFile(b.dataset.ticketIndex);return;}
  if(a==='ticket-close'){ticketBox().close();return;}
  if(a==='ticket-remove'){
   const id=currentID;
   if(id&&root.confirm(t('Diese Kopie von diesem Gerät löschen?','Удалить эту копию с устройства?',"Delete this copy from this device?")))writeFile(null,id).then(()=>{ticketBox().close();return hydrate();}).then(()=>notify('guide-status',t('Lokale Kopie gelöscht.','Копия удалена с устройства.',"Local copy deleted."))).catch(()=>notify('guide-status',t('Löschen fehlgeschlagen.','Не удалось удалить файл.',"Could not delete.")));
   return;
  }
  if(a==='pass-save'){notify('pass-status',save('pass-comparison',edit)?t('Vergleich auf diesem Gerät gespeichert.','Сравнение сохранено на устройстве.',"Comparison saved on this device."):t('Lokaler Speicher nicht verfügbar.','Хранилище на устройстве недоступно.',"Local storage unavailable."));return;}
 }
 function inputs(e){
  const el=e.target;
  if(el.id==='guide-file'){receive(el.files[0]);return;}
  if(root.location.hash!=='#pass'||!el.dataset.pass)return;
  const key=el.dataset.pass;
  if(key==='n'&&!el.value)return;
  edit[key]=key==='w'?el.value==='1':key==='n'?clamp(el.value,1,366):clamp(el.value,1,2);
  if(e.type==='change'&&key==='n')el.value=edit.n;
  updateQuote();
  notify('pass-status','');
 }
 function mount(render){
  renderPage=render;d.addEventListener('click',guideClick);d.addEventListener('change',inputs);
  d.addEventListener('input',e=>{if(e.target.id==='n')inputs(e);});
  ticketBox().addEventListener('close',clearFile);
  root.addEventListener('hashchange',()=>{if(ticketBox().open)ticketBox().close();});
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }
 let wasWallet=false;
 function after(page){
  if(page==='pass')updateQuote();
  if(page==='wallet'&&!wasWallet)hydrate(true);
  window.members.show(page);
  wasWallet=page==='wallet';
 }
 return {walletPage,passes,team,liveNote,mount,after,calendarEscape};
};
})(typeof window==='object'?window:globalThis);
