;(()=>{
const box=document.createElement('dialog')
box.id='rocket'
box.setAttribute('aria-label','BäderGuide Chat')
box.innerHTML='<div class="rbHead"><div><strong>BäderGuide Chat</strong><small></small></div><button type="button" autofocus>×</button></div><div class="rbLog" role="log" aria-live="polite"></div><div class="rbVoiceStatus" role="status" hidden></div><form><input maxlength="240" autocomplete="off" enterkeyhint="send" required><button>↑</button></form>'
document.body.append(box)
const log=box.querySelector('.rbLog'),input=box.querySelector('input'),voiceStatus=box.querySelector('.rbVoiceStatus')
const tr=s=>s.split('|')[['de','ru','en','tr','sr-Latn'].indexOf(language)]
const tags={
 plan:'Besuch planen|План визита|Plan a visit|Ziyaret planla|Plan posete',
 now:'Jetzt offen?|Что открыто?|Open now?|Şimdi açık mı?|Otvoreno sada?',
 geo:'Mein Standort|Моё местоположение|My location|Konumum|Moja lokacija',
 bus:'Bus|Автобус|Bus|Otobüs|Autobus',
 weather:'Wetter|Погода|Weather|Hava|Vreme danas',
 ai:'KI · Qwen|ИИ · Qwen|AI · Qwen|YZ · Qwen|AI · Qwen',
 load:'Laden|Загрузить|Download|İndir|Preuzmi',
 disable:'Qwen aus|Выключить Qwen|Stop Qwen|Qwen kapat|Isključi Qwen',
 cancel:'Zurück|Назад|Back|Geri|Nazad',
 times:'Öffnungszeiten|Часы работы|Opening hours|Saatler|Radno vreme',
 price:'Preise|Цены|Prices|Fiyatlar|Cene',
 route:'Anfahrt|Проезд|Directions|Ulaşım|Prevoz',
 classes:'Schwimmkurse|Курсы плавания|Swimming lessons|Yüzme kursları|Kursevi plivanja',
 contact:'Kontakt|Контакты|Contact|İletişim|Kontakt',
 sauna:'Sauna|Сауна|Sauna|Sauna|Sauna',
 nearest:'In meiner Nähe|Что ближе|What’s nearby|Yakınımda|U blizini',
 family:'Mit Kindern|С детьми|With kids|Çocuklarla|Sa decom',
 tomorrow:'Morgen|Завтра|Tomorrow|Yarın|Sutra',
 today:'Heute|Сегодня|Today|Bugün|Danas',
 free:'Freier Eintritt|Бесплатный вход|Free admission|Ücretsiz giriş|Besplatan ulaz',
 choose:'Bad wechseln|Сменить место|Change venue|Yer değiştir|Promeni mesto'
}
let selected,offset,pending
function bubble(text,mine=false){
 const p=document.createElement('p');p.textContent=text
 if(mine){turn++;p.className='mine';log.querySelectorAll('div').forEach(el=>el.remove())}
 log.append(p);return p
}
function chips(keys,callback){
 const group=document.createElement('div')
 for(const k of keys){
  const b=document.createElement('button')
  b.textContent=venues.locations[k]?.name||tr(tags[k])
  b.onclick=()=>{bubble(b.textContent,true);group.remove();callback(k);bottom()}
  group.append(b)
 }
 log.append(group)
}
function bottom(){log.scrollTop=log.scrollHeight}
function select(intent){
 pending=intent
 const p=bubble(tr('Für welches Bad?|Какое место тебя интересует?|Which venue?|Hangi tesis?|Koje kupalište?'))
 say(p.textContent);
 chips(Object.keys(venues.locations),key=>{selected=key;respond(intent)})
}
function respond(intent,visit){
 if(intent==='disable')return aiMode()
 if(intent==='now')return overview()
 if(intent==='nearest'){last=intent;return nearest()}
 if(intent==='sauna'){last=intent;return saunaAnswer(visit)}
 if(intent==='family'){last=intent;return familyAnswer()}
 if(intent==='weather')return pulse(intent)
 last=intent
 if(intent==='choose'){selected=null;return select('home')}
 if(intent==='classes'&&!selected)selected='schwak'
 if(intent==='free')intent='price'
 if(!selected)return select(intent)
 pending=null
 const k=selected,v=venues.locations[k],day=plus(berlin().day,offset),h=hours(day)
 if(intent==='plan')return plan()
 if(intent==='bus')return pulse(intent,k)
 if(intent==='geo')return geo(v)
 const poolTimes=(key,date,sauna=false)=>{const span=key==='therme'?venues.thermeHours(date,sauna):venues.rheinHours(date);return span[1]?span.map(clock).join('–'):closedLabel();};
 const qty=party?.adults??1, adultLabel=qty+tr(' Erw.| взросл.| adult(s)| yetişkin| odraslih');
 let msg=v.name,tab=intent
 if(intent==='times'){
  if(k==='schwak')msg+='\n'+fmt(day)+' · '+range(h)
  else if(k==='therme')msg+='\n'+fmt(day)+'\n'+['Thermalbad','Sauna'].map((s,i)=>s+' · '+poolTimes('therme',day,!!i)).join('\n')
  else if(venues.rheinKnown(day))msg+='\n'+fmt(day)+' · '+poolTimes('rhein',day);
  else msg+='\n'+tr('Nächste Saison: Sommer 2027|Следующий сезон — лето 2027|Next season · summer 2027|Yeni sezon · yaz 2027|Sledeća sezona · leto 2027')
 }else if(intent==='price'&&k==='schwak'){
  msg+='\n'+fmt(day)+' · '+adultLabel+'\n'+(h.end?labels().map((s,i)=>s+' · '+euro(price(h,i,false,qty,0))).join('\n'):range(h))
 }else if(intent==='price'&&k==='therme'){
  msg+='\n'+fmt(day)+' · '+tr('3 Std. · |3 ч · |3 h · |3 saat · |3 sata · ')+adultLabel+'\nThermalbad · '+euro(qty*venues.rates('therme',h.weekend,false,day)[0])+'\nSauna + Thermalbad · '+euro(qty*(h.weekend?30.5:27.5))
 }else if(intent==='price'&&k==='rhein'){
  msg+='\n'+tr('Erwachsene · Tageskarte|Взрослый · на день|Adult day pass|Yetişkin günlük bilet|Dnevna karta za odrasle')+'\nOnline · '+euro(venues.rates('rhein',false,true,day)[0])+' / '+tr('Kasse|Касса|Gate|Gişe|Blagajna')+' · '+euro(venues.rates('rhein',false,false,day)[0])
 }else if(intent==='route')msg+='\n'+v.address
 else if(intent==='classes')msg+='\n'+tr(tags.classes)
 else if(intent==='contact'&&v.phone)msg+='\n'+v.phone
 else if(intent==='home'){
  msg+='\n'+v.address
 }
 if(['times','price'].includes(intent)&&venues.notes(k,day))msg+='\n'+venues.notes(k,day);
 say(msg)
 const p=bubble(msg),a=document.createElement('a')
 a.href='#'+(k==='schwak'?tab:tab==='home'?k:k+'-'+tab)
 a.textContent=(tab==='home'?tr('Guide öffnen|Открыть гид|Open guide|Rehberi aç|Otvori vodič'):tr(tags[tab]))
 a.onclick=()=>{
  if(tab==='price'||tab==='times'){
   if(k==='schwak'){date=day;arrival=null}
   if(k==='therme')spaDate=day
  }
  box.close()
 }
 p.append(a)
 if(intent==='route'){maps(p,v);chips(['geo','bus'],respond)}
 if(['times','price','family'].includes(intent)&&['schwak','therme'].includes(k))chips([offset?'today':'tomorrow'],key=>{offset=+(key==='tomorrow');respond(intent)})

}
let party=null
function familyAnswer(){
 const now=berlin(),day=plus(now.day,offset),h=hours(day),thermal=venues.thermeHours(day,false);
 const stillFits=(end,last)=>offset!==0||now.m<last&&end-now.m>=45;
 const preferred=selected;
 const canSchwak=!!h.end&&stillFits(h.end,h.last);
 const canTherme=thermal[1]>thermal[0]&&stillFits(thermal[1],thermal[1]-60);
 const k=preferred|| (canSchwak?'schwak':canTherme?'therme':'schwak');
 selected=k;
 const v=venues.locations[k], rows=[tr('Meine Empfehlung: |Я бы предложил: |My pick: |Önerim: |Moj izbor: ')+v.name,fmt(day,true)];
 const adultsCount=party?.adults??1,childrenCount=party?.children??2;
 const group=tr((party?.adults!=null&&party?.children!=null?'Gruppe':'Preisbeispiel')+'|'+
 (party?.adults!=null&&party?.children!=null?'Ваша группа':'Пример расчёта')+'|'+
 (party?.adults!=null&&party?.children!=null?'Your group':'Example price')+'|Fiyat örneği|Primer cene');
 const groupText=group+': '+adultsCount+tr(' Erw. + | взросл. + | adult(s) + | yetişkin + | odraslih + ')+childrenCount+tr(' Kinder| дет. билета| child ticket(s)| çocuk| dečje karte');
 pending=null;
 let tab='price';
 if(k==='schwak'){
  rows.push(tr('Hallenbad mit Rutschen und Bereichen für Familien.|Крытый бассейн с горками и семейными зонами.|Indoor pool with slides and family areas.|Kaydıraklı kapalı havuz.|Zatvoreni bazen sa toboganima.'));
  if(h.end){
   rows.push(range(h)+' · '+tr('Letzter Einlass |Последний вход в |Last entry at |Son giriş |Poslednji ulaz ')+clock(h.last));
   if(!canSchwak)rows.push(tr('Heute ist der Einlass vorbei oder es bleibt wenig Zeit. Wähle einen anderen Tag.|На сегодня вход уже закрыт или времени для плавания мало. Лучше выбрать другой день.|Entry has ended or there is little swimming time left today. Choose another day.|Yeterli zaman kalmadı.|Nema dovoljno vremena.'));
   const normal=price(h,1,false,adultsCount,childrenCount);
   rows.push(groupText+' · '+tr('3 Std. |3 часа: |3 hours: |3 saat: |3 sata: ')+euro(normal));
   rows.push(tr('Unter 6 Jahren frei. Hier ist kein Familienrabatt eingerechnet; den passenden Tarif bitte prüfen.|До 6 лет бесплатно. В примере все детские билеты платные; семейный тариф действует для родителей со своими детьми 6–17 лет; проверь условия в тарифах.|Under 6s are free. This estimate does not include a family discount; check the right ticket.|6 yaş altı ücretsiz; tarifeyi kontrol edin.|Deca mlađa od 6 godina besplatno.'));
  }else{
   tab='times';
   rows.push(tr('An diesem Tag geschlossen. Nächster Öffnungstag: |В этот день закрыт. Следующий день работы: |Closed that day. Next opening day: |Kapalı. Sonraki açılış: |Zatvoreno. Sledeće otvaranje: ')+fmt(nextDay(day)));
  }
 }else if(k==='therme'){
  rows.push(tr('Warmes Thermalwasser; für einen ruhigeren Besuch.|Тёплая вода, если хочется более спокойного отдыха.|Warm thermal water for a calmer visit.|Sakin bir ziyaret için termal su.|Topla termalna voda.'));
  rows.push(thermal[1]>thermal[0]?thermal.map(clock).join(' – ')+' · '+tr('Letzter Einlass |Последний вход в |Last entry at |Son giriş |Poslednji ulaz ')+clock(thermal[1]-60):tr('Geschlossen|Закрыто|Closed|Kapalı|Zatvoreno'));
  if(!canTherme)rows.push(tr('Wähle einen anderen Tag.|На сегодня вход уже закрыт или времени мало. Выбери другой день.|Choose a later day; entry has ended or time is short.|Başka bir gün seçin.|Izaberite drugi dan.'));
  if(thermal[1]>thermal[0]){
   rows.push(groupText+' · '+tr('3 Std. |3 часа: |3 hours: |3 saat: |3 sata: ')+euro(venues.rates('therme',h.weekend,false,day)[0]*adultsCount+venues.rates('therme',h.weekend,false,day)[1]*childrenCount));
   rows.push(tr('Unter 3 Jahren frei. Alle Kinder im Beispiel als zahlend gerechnet.|До 3 лет бесплатно. В примере все детские билеты платные.|Under 3s are free; all children in the example are counted as paying.|3 yaş altı ücretsiz.|Ispod 3 godine besplatno.'));
  }
 }else{
  if(venues.rheinKnown(day)){const span=venues.rheinHours(day);rows.push(span[1]?span.map(clock).join('–'):closedLabel());}
  else rows.push(tr('Freibad am Rhein mit Kinderplanschbecken. Nächste Saison: Sommer 2027, Öffnungstag noch nicht veröffentlicht.|Открытый бассейн у Рейна с детской зоной. Следующий сезон — лето 2027, дата открытия ещё не объявлена.|Open-air Rhine lido with a kids’ splash pool. Next season: summer 2027, opening day not yet published.|Ren havuzu; sonraki sezon 2027 yazı.|Otvoreni bazen, sezona leto 2027.'));
  rows.push(groupText+' · '+tr('Tageskarte online |Дневной билет онлайн: |Online day entry: |Çevrimiçi günlük: |Dnevna onlajn: ')+euro(venues.rates('rhein',false,true,day)[0]*adultsCount+venues.rates('rhein',false,true,day)[1]*childrenCount));
 }
 const msg=rows.join('\n'),p=bubble(msg),a=document.createElement('a');
 a.href='#'+(k==='schwak'?tab:k+'-'+tab);a.textContent=tr('Öffnungszeiten und Tarife prüfen|Проверить часы и тарифы|Check hours and rates|Saatleri ve fiyatları kontrol et|Proveri vreme i cene');
 a.onclick=()=>{if(k==='schwak'){date=day;arrival=null}if(k==='therme')spaDate=day;box.close()};p.append(a);
 say(msg);
}
const saunaSource='https://www.therme-konstanz.de/sauna/preise-zeiten';
const rulesSource='https://www.schwaketenbad.de/sites/default/files/2025-04/2025-04_badeordnung_a2.pdf';
function external(p,href,label){
 const a=document.createElement('a');a.href=href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';p.append(a)
}

function saunaAnswer(visit={}){
 selected='therme';
 pending=null;
 const today=berlin().day;
 const day=visit.date?RocketIntent.resolveVisitDate(visit.date,today):plus(today,offset);
 if(!day){const p=bubble(tr('Das Datum ist ungültig. Bitte nenne es erneut, z. B. 29.12.2026.|Дата не распознана. Укажи её, например, так: 29.12.2026.|That date is invalid. Please try 29 December 2026, for example.|Tarih geçersiz. Örneğin 29.12.2026 yaz.|Datum nije važeći. Na primer, upiši 29.12.2026.'));say(p.textContent);return}
 const {age=null,father=false,family=false}=visit;
 const slot=venues.thermeHours(day,true),h=hours(day),{rule,access}=venues.saunaEligibility(day,h.holiday,age,father);
 const ageRule=tr('Unter 6 kein Zutritt, von 6 bis 15 nur mit erwachsener Aufsicht, ab 16 ohne Begleitung.|До 6 лет в сауну не пускают; 6–15 лет — только под присмотром взрослого; с 16 — без сопровождения.|Under 6s cannot enter; ages 6–15 need adult supervision; ages 16+ can enter unaccompanied.|6 yaş altı giremez; 6–15 yaş için yetişkin gözetimi gerekir.|Mlađi od 6 ne ulaze; od 6 do 15 uz nadzor odraslog.');
 const verdict={
  'too-young':tr('Nein, ein Kind unter 6 darf nicht in die Sauna. Das Thermalbad ist ein eigener Bereich.|Нет, с ребёнком младше 6 лет в сауну не пустят. Термальные бассейны — отдельная зона.|No, a child under 6 cannot enter the sauna. The thermal pools are separate.|6 yaş altı saunaya giremez. Termal havuz ayrıdır.|Mlađi od 6 ne mogu u saunu. Termalni bazeni su odvojeni.'),
  'father-restricted':tr('Nein, an diesem Dienstag kannst du als Vater nicht mit in die Damensauna. Das Thermalbad ist ein eigener Bereich.|Нет, в этот вторник отец не может войти в женскую сауну. Термальные бассейны — отдельная зона.|No, fathers cannot accompany children into the sauna on this women-only Tuesday. The thermal pools are separate.|Bu salı kadınlara özel; baba saunaya giremez.|Ovog utorka sauna je samo za žene; otac ne može ući.'),
  'adult-supervision':tr('Mit '+age+' Jahren ist der Saunabesuch nur mit ständiger Aufsicht eines Erwachsenen erlaubt.|В '+age+' лет в сауну можно только под постоянным присмотром взрослого.|At age '+age+', the child can enter only with continuous adult supervision.|Bu yaşta sürekli yetişkin gözetimi gerekir.|U ovom uzrastu potreban je stalan nadzor odraslog.'),
  'unaccompanied':tr('Ab 16 ist keine erwachsene Begleitung nötig.|С 16 лет сопровождение не требуется.|From 16, an accompanying adult is not required.|16 yaşından itibaren refakat gerekmez.|Od 16 godina pratnja nije potrebna.'),
  'unconfirmed':ageRule,
  'general':ageRule
 }[access];
 const policy={
  women:tr('An diesem Dienstag ist Damensauna.|В этот вторник сауна только для женщин.|This Tuesday is women-only in the sauna.|Bu salı sauna kadınlara özel.|Ovog utorka sauna je samo za žene.'),
  exception:tr('An diesem Dienstag gilt wegen Schulferien oder Feiertag keine Damensauna-Regel.|В этот вторник правило женской сауны не действует: школьные каникулы или праздник.|The Tuesday women-only rule does not apply on this holiday or school break.|Bu salı tatil nedeniyle kadınlara özel kuralı yok.|Ovog utorka pravilo samo za žene ne važi zbog praznika ili raspusta.'),
  unconfirmed:tr('Für diesen Dienstag ist keine Ausnahme bestätigt. Bitte vor dem Besuch bei der Therme prüfen.|На этот вторник исключение не подтверждено. Уточни у терм перед визитом.|No exception is confirmed for this Tuesday. Check with the Therme before visiting.|Bu salı için istisna doğrulanmadı.|Za ovaj utorak izuzetak nije potvrđen.'),
  regular:''
 }[rule];
 const title='Bodensee-Therme · Sauna · '+fmt(day,true);
 const extra=(access==='too-young'||access==='father-restricted')?'':slot.map(clock).join('–')+' · '+tr('Letzter Einlass |Последний вход в |Last entry at |Son giriş |Poslednji ulaz ')+clock(slot[1]-60)+'\n'+tr('3 Std. pro Person: |3 часа на человека: |3 hours per person: |3 saat: |3 sata: ')+euro(h.weekend?30.5:27.5);
 const text=[title,verdict,policy,extra].filter(Boolean).join('\n');
 const p=bubble(text);say(text);
 external(p,saunaSource,tr('Saunazeiten und Preise|Часы и цены сауны|Sauna hours and prices|Saatler ve fiyatlar|Radno vreme i cene'));
 external(p,rulesSource,tr('Haus- und Badeordnung|Правила посещения|Admission rules|Kurallar|Kućni red'));
 if(family||access==='too-young'||access==='father-restricted')external(p,'https://www.therme-konstanz.de/therme',tr('Thermalbad und Eltern-Kind-Bereich|Термы и зона для родителей с детьми|Thermal baths and family area|Termal havuz ve aile alanı|Termalni bazen i porodična zona'));
}

const venuePins={schwak:[47.68990,9.15928],therme:[47.66430,9.21040],rhein:[47.66770,9.17570]};
function nearest(){
 bubble(tr('Ich kann die vier Orte nach Luftlinie sortieren. Dein Standort wird nur für die Berechnung verwendet.|Могу найти ближайшее из четырёх мест по прямой. Геопозиция используется только для расчёта.|I can rank the four venues by straight-line distance. Your location is only used for the calculation.|Konumla en yakın tesisi bul.|Uporedi udaljenost prema lokaciji.'));
 chips(['geo'],()=>{
  const id=turn,p=bubble(tr('Standort wird ermittelt …|Определяю местоположение…|Finding your location…|Konum bulunuyor…|Tražim lokaciju…'));
  const failed=()=>{if(id!==turn||!box.open)return;p.textContent=tr('Kein Standort. Nenne ein Bad, dann öffne ich die Anfahrt.|Нет геопозиции. Назови бассейн, и я покажу, как доехать.|Location unavailable. Name a venue for directions.|Konum yok. Tesis seç.|Nema lokacije. Izaberi kupalište.');chips(Object.keys(venuePins),key=>{selected=key;respond('route')});bottom()};
  directions.locate(navigator.geolocation,from=>{
   if(id!==turn||!box.open)return;
   const [lat,lon]=from.split(',').map(Number), scale=Math.cos(lat*Math.PI/180);
   const ranked=Object.entries(venuePins).map(([k,[y,x]])=>[k,111.2*Math.hypot(y-lat,(x-lon)*scale)]).sort((a,b)=>a[1]-b[1]);
   const outside=date=>{const m=Number(date.slice(5,7));return m<5||m>9};
   const distance=d=>new Intl.NumberFormat(loc(),{maximumFractionDigits:1}).format(d)+' km';
   const day=plus(berlin().day,offset);
   p.textContent=tr('Nach Luftlinie, nicht Fahrzeit:|По прямой, не по времени в пути:|By straight-line distance, not travel time:|Kuş uçuşu mesafesi:|Vazdušna udaljenost:')+'\n'+ranked.map(([k,d])=>venues.locations[k].name+' · '+distance(d)+((k==='rhein')?tr(' · saisonal| · сезонное место| · seasonal| · sezonluk| · sezonski'):'')).join('\n');
   selected=outside(day)?ranked.find(([k])=>k==='schwak'||k==='therme')[0]:ranked[0][0];
   const place=venues.locations[selected];
   p.append(document.createElement('br'));
   external(p,directions.mapURL('google',place.address,from,false),tr('Route zu |Маршрут до |Directions to |Yol tarifi: |Put do ')+place.name);
   say(p.firstChild.textContent);bottom();
  },failed)
 });
}
function ask(raw){
 const q=RocketIntent.parse(raw),visit=RocketIntent.visitDetails(raw)
 if(!q.venue&&RocketIntent.outsideGuide(raw)){
  selected=null;
  const p=bubble(tr('Dazu habe ich keine Daten. Der Guide umfasst Schwaketenbad, Bodensee-Therme und Rheinstrandbad.|По этому месту данных нет. В гиде только Schwaketenbad, Bodensee-Therme и Rheinstrandbad.|I don’t have data for that place. This guide covers Schwaketenbad, Bodensee-Therme and Rheinstrandbad.|Bu yer için veri yok. Rehber üç havuzu kapsar.|Nema podataka za to mesto. Vodič obuhvata tri kupališta.'));
  say(p.textContent);return;
 }
 const dateIntent=q.intent||(visit.date?(['times','price','family','sauna'].includes(pending||last)?(pending||last):'times'):null)
 if(visit.date&&['times','price','family','now'].includes(dateIntent)){
  const today=berlin().day,day=RocketIntent.resolveVisitDate(visit.date,today)
  if(!day||day<today||day>plus(today,365)){
   const p=bubble(tr('Bitte wähle ein gültiges Datum ab heute innerhalb der nächsten zwölf Monate.|Укажи дату от сегодня до года вперёд.|Choose a valid date from today through the next 12 months.|Bugünden itibaren 12 ay içinde bir tarih seç.|Izaberi datum od danas u narednih 12 meseci.'));
   say(p.textContent);return;
  }
  offset=(Date.parse(day)-Date.parse(today))/86400000
 }else if(q.offset!==null)offset=q.offset
 if(q.party)party={...party,...Object.fromEntries(Object.entries(q.party).filter(([,n])=>n!==null))}
 if(q.ambiguous)return select(q.intent||pending||last||'times')
 if(q.venue)selected=q.venue
 else if(q.intent==='family'&&q.recommend)selected=null
 let intent=q.intent||(visit.date?dateIntent:null)
 if(!intent&&(q.offset!==null||q.party))intent=last||(q.party?.children?'family':'times')
 if(!intent&&q.venue)intent=pending||'home'
 if(intent==='now'&&selected&&q.venue)intent='times'
 if(intent==='price'&&last==='family'&&party?.children>0&&(!q.venue||q.venue===selected))intent='family'
 if(intent)return respond(intent,intent==='sauna'?RocketIntent.visitDetails(raw):undefined)
 const p=bubble(tr('Ich kenne Öffnungszeiten, Tarife, Familienbesuche, Sauna, Kurse und Wege. Nenne ein Bad oder beschreibe deinen Besuch.|Могу подсказать часы работы, цены, семейный визит, сауну, курсы и дорогу. Назови бассейн или расскажи, как хочешь провести день.|I can help with hours, prices, families, sauna, lessons and routes. Name a venue or describe your visit.|Saat, fiyat, aile, sauna ve ulaşım hakkında yardımcı olabilirim.|Mogu pomoći sa satima, cenama, porodicama, saunom i prevozom.'))
 say(p.textContent)
}
let turn=0,last='',recognizer,voice=false,voiceChoice=null,ai,aiReady=false,aiBusy=false
const loc=()=>({'sr-Latn':'sr-RS',ru:'ru-RU',de:'de-DE',en:'en-GB',tr:'tr-TR'})[language]
const softVoiceNames={ru:/milena|katya|katja|varvara|милена|катя|варвара|svetlana|dariya/,de:/anna|petra|helena|marlene|vicki|katja|louisa/,en:/samantha|serena|karen|moira|tessa|ava|victoria|susan|jenny|siri voice (?:2|4)/};
function chooseSoftVoice(){
 const li=loc().toLowerCase(),base=li.slice(0,2),names=softVoiceNames[base];
 const list=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().split('-')[0]===base);
 const score=v=> (names?.test(v.name.toLowerCase())?20:0)+(v.lang.toLowerCase()===li?4:0)+(/premium|enhanced|compact.+enhanced|premiumklasse/i.test(v.name)?2:0)+(v.localService?1:0);
 return list.sort((a,b)=>score(b)-score(a))[0]
}
const say=text=>{
 if(!voice||!window.speechSynthesis||conversation&&keepInputOpen)return
 if(conversation)pauseListening()
 const speechId=++spokenTurn;
 speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(text);u.lang=loc();
 const spoken=chooseSoftVoice();if(spoken)u.voice=spoken;
 u.rate=.90;u.pitch=1.04;u.volume=.86;
 if(conversation){
  speaking=true;voiceState(tr('Antwort läuft …|Отвечаю…|Answering…|Yanıtlıyor…|Odgovaram…'));
  const ready=()=>{if(speechId!==spokenTurn)return;clearTimeout(speechTimer);speaking=false;rearm()};
  u.onend=u.onerror=ready;
  clearTimeout(speechTimer);
  speechTimer=setTimeout(()=>{if(speechId!==spokenTurn)return;speechSynthesis.cancel();ready()},Math.min(65000,Math.max(7000,text.length*95)));
 }
 try{speechSynthesis.speak(u)}catch{u.onerror?.()}
}
const icons={
 stop:'M7 7h10v10H7z',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 clear:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 send:'M3 3l18 9-18 9 3-9zM6 12h14'
}
const svg=k=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
const closeBtn=box.querySelector('.rbHead button'),send=box.querySelector('form button')
send.innerHTML=svg('send')
function control(id,before){
 const b=document.createElement('button');b.type='button';b.className=id;b.innerHTML=svg(id);before.before(b);return b
}
const clear=control('clear',closeBtn),sound=control('sound',closeBtn),mic=control('mic',input)
const speech=window.SpeechRecognition||window.webkitSpeechRecognition
function stop(){turn++;endConversation()}
function start(){
 stop();if(aiReady)ai.postMessage({reset:true});selected=null;pending=null;party=null;last='';offset=0;log.replaceChildren();input.value=''
 const title=tr('BäderGuide Chat|Чат BäderGuide|BäderGuide Chat|BäderGuide Sohbet|BäderGuide razgovor');
 box.querySelector('.rbHead strong').textContent=title;box.setAttribute('aria-label',title);
 clear.ariaLabel=tr('Neuer Chat|Новый чат|New chat|Yeni sohbet|Novi razgovor')
 sound.ariaLabel=tr('Vorlesen|Читать вслух|Read aloud|Sesli oku|Čitaj naglas')
 updateMic()
 for(const b of [clear,sound,mic])b.title=b.ariaLabel
 sound.hidden=!window.speechSynthesis;sound.setAttribute('aria-pressed',String(voice))
 box.querySelector('small').textContent='BGK · 2.0 · '+(aiReady?'Qwen':tr('Guide|Гид|Guide|Rehber|Vodič'))
 bubble(tr('Frag mich zu den Bädern. Schreib oder tippe links aufs Mikrofon.|Спроси меня о бассейнах. Напиши или нажми на микрофон слева.|Ask me about the pools. Type or tap the mic on the left.|Havuzları sor. Yaz veya soldaki mikrofona dokun.|Pitaj o kupalištima. Kucaj ili dodirni mikrofon levo.'))

}
clear.onclick=start
box.addEventListener('close',stop)
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&conversation)endConversation()});
const keepInputOpen=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
sound.onclick=()=>{
 if(conversation&&keepInputOpen){
  voiceState(tr('Zum Vorlesen zuerst das Mikrofon stoppen.|Чтобы озвучить ответ, сначала останови микрофон.|Stop the microphone before reading aloud.|Sesli okumak için önce mikrofonu durdur.|Za čitanje prvo zaustavi mikrofon.'));
  return;
 }
 voice=!voice;voiceChoice=voice;sound.setAttribute('aria-pressed',String(voice));
 if(voice)say(log.querySelector('p:not(.mine):last-of-type')?.textContent||'BäderGuide');
 else{++spokenTurn;speaking=false;clearTimeout(speechTimer);window.speechSynthesis?.cancel();rearm()}
};
let conversation=false,speaking=false,spokenTurn=0,restartTimer=0,speechTimer=0,failures=0,cancelListen;
function voiceState(text=''){
 voiceStatus.textContent=text;voiceStatus.hidden=!text;
}
const idleLabel=()=>tr('Gespräch starten|Начать разговор|Start conversation|Sohbeti başlat|Pokreni razgovor');
const fallback=()=>tr('Spracheingabe nicht verfügbar. Verwende das Tastaturmikrofon oder tippe.|Голосовой ввод недоступен. Попробуй диктовку на клавиатуре или набери вопрос.|Voice input unavailable. Use keyboard dictation or type.|Klavye mikrofonunu kullan veya yaz.|Koristi mikrofon na tastaturi ili kucaj.');
function updateMic(){
 mic.setAttribute('aria-pressed',String(conversation));
 mic.ariaLabel=conversation?tr('Gespräch beenden|Остановить разговор|Stop conversation|Sohbeti durdur|Zaustavi razgovor'):idleLabel();
 mic.title=mic.ariaLabel;
 mic.innerHTML=svg(conversation?'stop':'mic');
}
const listening=()=>keepInputOpen?tr('Ich höre zu · Antworten als Text|Слушаю · ответы текстом|Listening · text replies|Dinliyorum · yazılı yanıt|Slušam · tekstualni odgovori'):tr('Ich höre zu …|Слушаю…|Listening…|Dinliyorum…|Slušam…');
const restoring=()=>tr('Mikrofon wird neu verbunden …|Восстанавливаю микрофон…|Reconnecting the microphone…|Mikrofon yeniden bağlanıyor…|Ponovo povezujem mikrofon…');
function pauseListening(){
 clearTimeout(restartTimer);
 const r=recognizer;recognizer=null;
 cancelListen?.();cancelListen=null;
 if(r)try{r.abort()}catch{}
}
function endConversation(message=''){
 conversation=false;speaking=false;spokenTurn++;
 clearTimeout(speechTimer);pauseListening();
 if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
 updateMic();voiceState(message);
}
function rearm(delay=380){
 clearTimeout(restartTimer);
 if(conversation&&box.open&&!speaking&&!recognizer)restartTimer=setTimeout(listen,delay);
}
function retryMic(){
 if(!conversation||!box.open)return;
 if(++failures>4){endConversation(tr('Mikrofon unterbrochen. Tippe erneut oder schreibe.|Микрофон прервался. Нажми ещё раз или напиши.|Microphone interrupted. Tap again or type.|Mikrofon kesildi. Tekrar dokun veya yaz.|Mikrofon je prekinut. Dodirni ponovo ili kucaj.'));return}
 voiceState(restoring());rearm(Math.min(1800,failures*500));
}
function listen(){
 if(!conversation||!box.open||speaking||recognizer)return;
 let r;
 try{r=new speech()}catch{endConversation(fallback());return}
 recognizer=r;r.lang=loc();r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
 let consumed=0,next=0,final='',heard='',settle=0,starting=0,audioGone=0,readySince=0;
 const current=()=>conversation&&r===recognizer&&box.open;
 cancelListen=()=>{clearTimeout(settle);clearTimeout(starting);clearTimeout(audioGone)};
 const finish=(ended=false)=>{
  clearTimeout(settle);
  if(!current())return;
  const question=final;
  if(question){consumed=next;final='';heard='';failures=0}
  if(ended||!keepInputOpen&&question)pauseListening();
  if(question){
   submitQuestion(question);
   if(keepInputOpen&&!ended)voiceState(listening());
   else if(!speaking){voiceState(restoring());rearm()}
  }else if(ended){
   if(heard&&!input.value)input.value=heard;
   if(readySince&&Date.now()-readySince>12000)failures=0;
   retryMic();
  }
 };
 const ready=()=>{
  if(!current())return;
  clearTimeout(starting);clearTimeout(audioGone);
  if(!readySince)readySince=Date.now();
  voiceState(listening());
 };
 r.onstart=ready;r.onaudiostart=ready;
 r.onaudioend=()=>{if(current()){clearTimeout(audioGone);audioGone=setTimeout(()=>finish(true),1100)}};
 r.onresult=e=>{
  if(!current())return;
  clearTimeout(starting);clearTimeout(audioGone);
  const finals=[],interim=[];
  next=consumed;
  for(let i=consumed;i<e.results.length;i++){
   const result=e.results[i],option=RocketIntent.best(Array.from(result));
   if(result.isFinal){next=i+1;if(option)finals.push(option)}
   else if(option)interim.push(option);
  }
  final=finals.join(' ').trim().slice(0,240);
  heard=[...finals,...interim].join(' ').trim().slice(0,240);
  clearTimeout(settle);
  if(heard)voiceState(heard);
  if(final)settle=setTimeout(()=>finish(),interim.length?1400:620);
 };
 r.onerror=e=>{
  if(!current())return;
  if(['no-speech','network','aborted'].includes(e.error)){finish(true);return}
  const denied=e.error==='not-allowed'||e.error==='service-not-allowed';
  endConversation(denied?tr('Mikrofon nicht erlaubt. Erlaube es in den Browser-Einstellungen oder tippe.|Микрофон не разрешён. Разреши доступ в браузере или напиши вопрос.|Microphone blocked. Allow it in your browser or type.|Mikrofona izin ver veya yaz.|Dozvoli mikrofon ili kucaj.'):fallback());
 };
 r.onend=()=>finish(true);
 starting=setTimeout(()=>{if(current()){pauseListening();retryMic()}},15000);
 try{r.start()}catch{pauseListening();retryMic()}
}
mic.onclick=()=>{
 if(conversation){endConversation();return}
 input.blur();
 if(!speech){voiceState(fallback());return}
 if(!keepInputOpen&&voiceChoice!==false){voice=true;sound.setAttribute('aria-pressed','true')}
 if(keepInputOpen&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
 conversation=true;failures=0;updateMic();
 voiceState(tr('Mikrofon wird geöffnet …|Включаю микрофон…|Starting microphone…|Mikrofon açılıyor…|Pokrećem mikrofon…'));
 listen();
};
function maps(p,v,from=''){
 for(const [label,mode] of [['Apple Maps','apple'],['Google Maps','driving'],[tr(tags.bus),'transit'],[tr('Zu Fuß|Пешком|Walk|Yürü|Peške'),'walking']]){
  const a=document.createElement('a')
  a.href=mode==='apple'?directions.mapURL('apple',v.address,from):directions.mapURL('google',v.address,from,false).replace('driving',mode)
  a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;p.append(a)
 }
}
function geo(v){
 const p=bubble(tr('Standort wird ermittelt …|Определяю местоположение…|Locating …|Konum bulunuyor …|Tražim lokaciju …')),id=turn
 const done=from=>{
  if(id!==turn)return
  p.textContent=(from?tr('Ab meinem Standort|От меня|From my location|Konumumdan|Od moje lokacije'):tr('Start in Maps wählen|Укажи старт на карте|Choose start in Maps|Haritada başlangıç seç|Izaberi polazak na mapi'))+' · '+v.name
  maps(p,v,from);bottom()
 }
 directions.locate(navigator.geolocation,done,()=>done(''))
}
async function pulse(kind,k){
 const id=turn,n=berlin(),day=plus(n.day,offset),at=offset?0:n.m
 if(kind==='bus'&&['2026-12-24','2026-12-31'].includes(day)){
  const msg=fmt(day)+' · '+tr('Samstagsfahrplan. Am 24. Dezember keine Nachtschwärmer.|Субботнее расписание. 24 декабря ночных автобусов нет.|Saturday timetable. No night buses on December 24.|Cumartesi seferleri. 24 Aralık gecesi gece otobüsü yok.|Subotnji red vožnje. Nema noćnih autobusa 24. decembra.');
  const p=bubble(msg);
  external(p,'https://www.stadtwerke-konstanz.de/bus/fahrplan/',tr('Offizieller Busfahrplan|Официальное расписание|Official bus timetable|Resmî otobüs tarifesi|Zvanični red vožnje'));
  say(msg);bottom();return;
 }
 const p=bubble('…'),r=cityBus.routeFor(k)
 try{
  let text=''
  if(kind==='weather'){
   const res=new Response('{}',{status:503})
   const w=await res.json(),dt=new Date(w.timestamp)
   if(!res.ok||!Number.isFinite(w.temperature)||!(Math.abs(Date.now()-dt.getTime())<5400000))throw Error()
   text='Konstanz · '+clock(berlin(dt).m)+'\n'+tr('Luft|Воздух|Air|Hava|Vazduh')+' · '+w.temperature+' °C\nDWD · Bright Sky'
  }else if(!r){
   const rows=transit.trips(hours(day).holiday?0:new Date(day+'T12:00Z').getUTCDay(),false).filter(x=>x.depart>=at).slice(0,3)
   if(!rows.length)throw Error()
   text=fmt(day)+' · Bahnhof → Schwaketenbad\n'+tr('Regelfahrplan, keine Live-Daten|Базовое расписание без учёта задержек|Timetable only, no live data|Normal tarife, canlı değil|Red vožnje bez podataka uživo')+'\n'+rows.map(x=>x.line+' · '+clock(x.depart)+' – '+clock(x.arrive)).join('\n')
  }else{
   const res=new Response('{}',{status:503})
   const trips=cityBus.parseTrips(await res.json(),r,day,at,berlin).slice(0,3)
   if(!trips.length)throw Error()
   text='EFA · '+fmt(day)+' · '+r.line+'\n'+r.from[1]+' → '+r.to[1]+'\n'+trips.map(x=>clock(x.depart)+' – '+clock(x.arrive)+(x.delay?' ('+(x.delay>0?'+':'')+x.delay+' min)':'')).join('\n')
  }
  p.textContent=text
 }catch{
  p.textContent=tr('Keine aktuellen Daten verfügbar.|Свежие данные недоступны.|No current data available.|Güncel veri yok.|Nema aktuelnih podataka.')
 }
 if(id!==turn||!p.isConnected)return
 if(kind==='bus'){maps(p,venues.locations[k]);selected=k}
 say(p.firstChild.textContent);chips([kind],respond);bottom()
}
let aiNote,timer
function off(){
 clearTimeout(timer);ai?.terminate();ai=null;aiReady=aiBusy=false
 box.querySelector('small').textContent='BGK · 2.0'
}
function aiMode(){off();start()}
function generate(question){
 if(aiBusy)return
 aiBusy=true
 const day=plus(berlin().day,offset)
 const context=Object.entries(venues.locations).map(([k,v])=>v.name+' '+v.address+' '+(k==='rhein'?'seasonal river beach':k==='schwak'?'indoor slides families '+range(hours(day)):'spa sauna '+venues.thermeHours(day).map(clock).join('-'))).join('; ')
 aiNote=bubble('Qwen …')
 ai.postMessage({question,lang:loc(),context:day+' '+context+' selected: '+(selected||'-'),id:turn})
 timer=setTimeout(()=>{off();aiNote.textContent='Qwen · timeout';bottom()},100000)
 chips(['disable'],aiMode)
}
function overview(){
 const text=tr('Laut BGK-Zeitplan|По расписанию BGK|BGK schedule|BGK programı|BGK raspored')+' · '+clock(berlin().m)+'\n'+['schwak','therme'].map(k=>venues.locations[k].name+' · '+(liveState(new Date(),k)?.label??openingLabel(null))).join('\n')
 bubble(text);say(text)
}
function plan(){
 const d=plus(berlin().day,offset),v=venues.locations[selected],h=hours(d)
 const rows=[v.name,fmt(d),v.address]
 if(selected==='schwak'){
  rows.push(range(h))
  if(h.end)rows.push(tr('Letzter Einlass|Последний вход|Last admission|Son giriş|Poslednji ulaz')+' '+clock(h.last),tr('3 Std. · 1 Erwachsener|3 ч · 1 взрослый|3 h · 1 adult|3 saat · 1 yetişkin|3 sata · 1 odrasla osoba')+' · '+euro(price(h,1,false,1,0)))
 }else if(selected==='therme')rows.push('Thermalbad · '+venues.thermeHours(d).map(clock).join('–'),'Sauna · '+venues.thermeHours(d,true).map(clock).join('–'))
 else if(venues.rheinKnown(d)){const span=venues.rheinHours(d);rows.push(span[1]?span.map(clock).join('–'):closedLabel());}
 else rows.push(tr('Saisonbad|Сезонный пляж|Seasonal beach|Mevsimlik plaj|Sezonska plaža'))
 const p=bubble(rows.join('\n'));say(p.textContent)
 chips([offset?'today':'tomorrow','geo','bus','price','choose'],k=>{
  if(k==='today'||k==='tomorrow'){offset=+(k==='tomorrow');return plan()}
  respond(k)
 })
 maps(p,v)
}

function resize(){
 const vv=window.visualViewport
 if(!vv||!box.open)return
 const height=Math.min(640,vv.height*.92);
 box.style.height=height+'px';
 box.style.top=vv.offsetTop+(vv.height-height)/2+'px'
 box.style.bottom='auto'
 box.style.marginBlock='0'
 bottom()
}
let viewportFrame=0;
function queueResize(){if(!viewportFrame)viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;resize()})}
window.visualViewport?.addEventListener('resize',queueResize,{passive:true});
window.visualViewport?.addEventListener('scroll',queueResize,{passive:true});
function submitQuestion(q){bubble(q,true);ask(q);bottom()}
box.querySelector('form').onsubmit=e=>{
 e.preventDefault();const q=input.value.trim();if(!q)return
 input.value='';submitQuestion(q)
}
closeBtn.onclick=()=>box.close()
document.addEventListener('click',e=>{
 if(!e.target.closest('#rocketOpen'))return
 start()
 closeBtn.ariaLabel=tr('Schließen|Закрыть|Close|Kapat|Zatvori')
 send.ariaLabel=tr('Senden|Отправить|Send|Gönder|Pošalji')
 input.placeholder=tr('Frage zu den Bädern …|Вопрос о бассейнах…|Ask about a pool …|Bir soru sor …|Postavi pitanje …')
 input.setAttribute('aria-label',input.placeholder)
 box.showModal();resize();log.scrollTop=0
})
})()
