'use strict';
const key=document.body.className, gym=key==='happyfit', spa=key==='sukanya', farm=key==='hofliebe';
const fileKey='dr.demo.'+key+'.1', root=document.getElementById('app');
const opts=new URL(location.href);
function read(k){try{return localStorage.getItem(k)}catch{return null}}
const language=opts.searchParams.get('lang')||read(fileKey+'.lang')||read('dr.lang')||navigator.language.slice(0,2);
let lang=['de','en','ru'].includes(language)?language:'de';
const t=(de,en,ru)=>({de,en,ru})[lang];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const currency=cents=>new Intl.NumberFormat(lang,{style:'currency',currency:'EUR',minimumFractionDigits:cents%100?2:0}).format(cents/100);
const num=v=>currency(v*100);
const nameTag=gym?'Happy Fit':spa?'Sukanya':'Hofliebe';
const source=gym?'https://happy-fit-studios.de/fitnessstudio-in-konstanz/':spa?'https://thaimassage-in-konstanz.de/Preise-Gutscheine/':'https://www.hofliebe.eu/';
const address=gym?'Bruder-Klaus-Straße 8, Konstanz':spa?'Otto-Raggenbass-Str. 5, Konstanz':'';
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
const days=Array.from({length:10},(_,i)=>new Date(Date.parse(today+'T12:00Z')+(i+1)*86400000).toISOString().slice(0,10)).filter(v=>!spa||new Date(v+'T12:00Z').getUTCDay()!==0).slice(0,5);
const date=(v,short=false)=>new Intl.DateTimeFormat(lang,{weekday:'short',day:'numeric',month:short?undefined:'short',timeZone:'UTC'}).format(new Date(v+'T12:00Z'));
const minutes=v=>v+t(' Min.',' min',' мин');
const tabFromHash=()=>['#1','#2'].includes(location.hash)?Number(location.hash[1]):0;
let tab=tabFromHash(),day=0,selected=0,duration=0,time=0,discount=false,recipient='',note='';
let saved={sessions:{},sets:{},items:[0,0,0,0,0,0,0,0],place:0,booking:null};
let timeout;
function announce(text){
 const n=document.getElementById('notice');n.textContent=text;
 clearTimeout(timeout);timeout=setTimeout(()=>n.textContent='',2600);
}
function save(){
 try{localStorage.setItem(fileKey,JSON.stringify(saved))}
 catch{announce(t('Nur für diese Sitzung gespeichert','Saved for this session only','Сохранено только на время сеанса'))}
}
const button=(id,label,cls='',active=null,attrs='')=>`<button type="button" class="${cls}" data-do="${id}" ${active===null?'':'aria-pressed="'+active+'"'} ${attrs}>${label}</button>`;
const route=place=>`<a class="route" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place+', Deutschland')}">${t('Route öffnen','Directions','Маршрут')}</a>`;
const panel=(title,body)=>`<section><h2>${title}</h2>${body}</section>`;
const aside=(title,body)=>`<aside><h3>${title}</h3>${body}</aside>`;
const row=(text,right='',cls='')=>`<div class="row ${cls}"><div>${text}</div>${right}</div>`;
const dates=()=>'<div class="dates">'+days.map((v,i)=>button('day:'+i,`<span>${date(v,true).replace(/[0-9.,]/g,'').trim()}</span><strong>${v.slice(-2)}.${v.slice(5,7)}</strong>`,'',day===i)).join('')+'</div>';
const actions=(a)=>'<div class="options">'+a.join('')+'</div>';
function sections(){
 return gym?[t('Kursplan','Classes','Занятия'),t('Training','Workout','Тренировка'),t('Tarife','Memberships','Тарифы')]:
 spa?[t('Massagen','Massages','Массажи'),t('Termine','Appointments','Запись'),t('Gutschein','Gift voucher','Сертификат')]:
 [t('Produkte','Products','Продукты'),t('Einkaufsliste','List','Список')+' ('+count()+')',t('Standorte','Locations','Адреса')];
}
const classes=[['Functional Fit','09:00',45],['Core & Balance','12:30',30],['Body Pump','16:00',50],['Mobility','17:00',45]];
function fitness(){
 if(tab===0){
  const courses=classes.map(([name,at,len],i)=>{
   const booked=saved.sessions[days[day]+i];
   return row(`<b>${name}</b><small>${at} · ${minutes(len)}</small>`,button('book:'+i,booked?t('Stornieren','Cancel','Отменить'):t('Buchen','Book','Записаться'),booked?'':'accent',!!booked));
  }).join('');
  const chosen=days.flatMap((v,d)=>classes.map(([n,at],i)=>saved.sessions[v+i]?row(`<b>${n}</b><small>${date(v)} · ${at}</small>`,button('day:'+d,t('Ansehen','View','Открыть'))):'')).join('');
  return panel(t('Kurs auswählen','Pick a class','Выбери занятие'),dates()+courses)+aside(t('Meine Kurse','My classes','Мои занятия'),chosen||'<p>'+t('Wähle einen Kurs für deine Woche.','Pick a class to add it to your week.','Здесь появятся выбранные занятия.')+'</p>');
 }
 if(tab===1){
  const routine=[[t('Rudern','Rows','Тяга'),10],[t('Beinpresse','Leg press','Жим ногами'),12],[t('Brustpresse','Chest press','Жим от груди'),10],[t('Latzug','Lat pulldown','Верхняя тяга'),12]];
  const completed=saved.sets[today]||[];
  const items=routine.map(([name,reps],i)=>row(`<b>${name}</b><small>3 × ${reps}</small>`,actions([0,1,2].map(n=>button('set:'+(i*3+n),completed.includes(i*3+n)?'✓':n+1,'set',completed.includes(i*3+n),'aria-label="'+name+' · '+t('Satz','Set','Подход')+' '+(n+1)+'"'))))).join('');
  return panel(t('Ganzkörpertraining','Full body workout','Тренировка всего тела'),items)+aside(date(today),`<strong class="metric">${completed.length} / 12</strong><progress value="${completed.length}" max="12"></progress><p>${completed.length===12?t('Training abgeschlossen.','Workout complete.','Тренировка завершена.'):t('Tippe auf jeden fertigen Satz.','Tap a set when you finish it.','Нажми на номер выполненного подхода.')}</p>`+timerWidget());
 }
 const annual=discount?40:55,flex=annual+5;
 const fee=t('Startgebühr','Joining fee','Вступительный взнос');
 return panel(t('Kosten im ersten Jahr','First-year costs','Стоимость за первый год'),actions([button('rate:0','Standard','',!discount),button('rate:1',t('Ermäßigt','Reduced','Льготный'),'',discount)])+
 [annual,flex].map((v,i)=>row(`<b>${i?'Flex':t('12 Monate','12 months','12 месяцев')}</b><small>${num(v)} × 12 + ${num(65)}</small>`,`<strong>${num(v*12+65)}</strong>`)).join('')+
 `<p>${fee} · ${num(65)}. ${discount?t('Ermäßigung nur mit Nachweis.','Proof required for reduced rates.','Для скидки нужно подтверждение.') :''}</p>`)+
 aside(t('Ersparnis mit Jahresabo','Annual plan savings','Экономия с годовым тарифом'),`<strong class="metric">${num(60)}</strong><p>${t('Bei 12 Monaten Nutzung. Flex ist monatlich kündbar.','Over 12 months. Flex can be cancelled monthly.','За 12 месяцев. Flex можно отменять ежемесячно.')}</p>`+row(t('Tageskarte','Day pass','Разовый вход'),'<b>'+num(15)+'</b>')+row(t('Wochenkarte','Week pass','Вход на неделю'),'<b>'+num(35)+'</b>')+serviceLink());
}
const treatments=()=>[t('Traditionelle Thai-Massage','Traditional Thai massage','Тайский массаж'),t('Aromaöl-Massage','Aroma oil massage','Аромамассаж'),t('Thai & Aromaöl','Thai & aroma oil','Тайский с аромамаслами'),t('Rücken, Nacken & Schultern','Back, neck & shoulders','Спина, шея и плечи'),t('Fußmassage','Foot massage','Массаж стоп')];
const durations=[60,90,120],costs=[80,110,150],times=['10:00','12:30','15:00','17:00'];
const endTime=(start,d)=>{const [h,m]=start.split(':').map(Number),end=h*60+m+durations[d];return String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')};
function wellness(){
 const title=treatments()[selected],price=num(costs[duration]);
 const choice=`<b>${title}</b><p>${minutes(durations[duration])} · ${price}</p>`;
 const durationsBar=actions(durations.slice(0,selected===4?1:3).map((v,i)=>button('len:'+i,minutes(v),'',duration===i)));
 const select=`<select aria-label="${sections()[0]}" id="massage">${treatments().map((v,i)=>`<option value="${i}" ${i===selected?'selected':''}>${v}</option>`).join('')}</select>`;
 if(tab===0)return panel(t('Deine Auszeit','Your time out','Время для себя'),treatments().map((v,i)=>button('service:'+i,`<b>${v}</b><small>${i===4?minutes(60):minutes(60+'–120')}</small>`,'service',selected===i)).join(''))+
 aside(t('Dauer & Preis','Time and price','Время и цена'),`<b>${title}</b><p>${treatmentInfo()}</p>${durationsBar}<strong class="metric">${price}</strong>`+button('tab:1',t('Termin auswählen','Pick a time','Выбрать время'),'accent full'));
 if(tab===1){
  const a=saved.booking;
  const summary=a?`<b>${treatments()[a.type]}</b><p>${date(a.date)} · ${times[a.time]}–${endTime(times[a.time],a.len)} · ${num(costs[a.len])}</p>`+button('cancel',t('Termin entfernen','Cancel appointment','Отменить запись'),'full'):'';
  return panel(t('Wunschtermin','Choose a time','Выбор времени'),select+durationsBar+dates()+actions(times.map((v,i)=>button('time:'+i,v,'',time===i,endTime(v,duration)>'18:00'?'disabled':''))))+
   aside(t('Deine Auswahl','Your selection','Твой выбор'),choice+`<p>${date(days[day])} · ${times[time]}–${endTime(times[time],duration)}</p>`+button('reserve',a?t('Demo-Termin ändern','Update demo booking','Изменить демозапись'):t('Demo-Termin speichern','Save demo booking','Сохранить демозапись'),'accent full')+(a?'<hr><h3>'+t('Gespeicherter Termin','Saved booking','Запись сохранена')+'</h3>'+summary:'')+serviceLink());
 }
 return panel(t('Gutschein gestalten','Design a voucher','Создай сертификат'),select+durationsBar+
 `<label>${t('Für','For','Для кого')}<input maxlength="40" id="recipient" value="${esc(recipient)}" placeholder="Alex"></label><label>${t('Gruß','Message','Пожелание')}<textarea id="note" rows="2" maxlength="160">${esc(note)}</textarea></label>`)+
 aside(t('Vorschau','Preview','Предпросмотр'),`<div class="voucher"><small>SUKANYA · DEMO</small><h2 id="who">${esc(recipient)||sections()[2]}</h2>${choice}<p id="greeting">${esc(note)}</p><small>${t('Muster · Nicht einlösbar','Sample · Not redeemable','Образец · Недействителен')}</small></div>`+button('print',t('Vorschau drucken','Print preview','Распечатать макет'),'full'));
}
const machines=[
 ['Altstadt','Wiesenstraße 1','Konstanz'],['Paradies','Brauneggerstraße 64','Konstanz'],['Petershausen','Bruder-Klaus-Straße 10a','Konstanz'],
 ['Industriegebiet','Reichenaustraße 208','Konstanz'],['Allmannsdorf','Mainaustraße 152','Konstanz'],['Litzelstetten','Martin-Schleyer-Str. 9','Konstanz'],
 ['Waldsiedlung','Kindlebildstraße 87','Reichenau'],['Radolfzell','Eisenbahnstraße 6','Radolfzell'],['Radolfzell','Konstanzerstraße 39','Radolfzell'],
 ['Allensbach','Prof.-Maier-Leibnitz-Straße 7','Allensbach'],['Markelfingen','Radolfzeller Str. 6','Radolfzell']];
const products=()=>[
 [t('Bodensee-Äpfel','Lake Constance apples','Яблоки Боденского озера'),'1 kg',320],
 [t('Freilandeier','Free-range eggs','Фермерские яйца'),'6 ×',350],
 [t('Bergkäse','Mountain cheese','Горный сыр'),'200 g',490],
 [t('Apfelsaft','Apple juice','Яблочный сок'),'1 l',290],
 [t('Blütenhonig','Blossom honey','Цветочный мёд'),'250 g',640],
 [t('Naturjoghurt','Plain yoghurt','Натуральный йогурт'),'500 g',260],
 [t('Bauernbrot','Farmhouse bread','Деревенский хлеб'),'500 g',420],
 [t('Walnüsse','Walnuts','Грецкие орехи'),'200 g',480]];
const count=()=>saved.items.reduce((a,b)=>a+b,0);
const total=()=>products().reduce((sum,p,i)=>sum+p[2]*saved.items[i],0);
const stock=(m,i)=>((m+2)*7+i*4+m*i*3)%10;
const match=m=>saved.items.reduce((sum,n,i)=>sum+Math.min(n,stock(m,i)),0);
const ranked=()=>machines.map((_,i)=>i).sort((a,b)=>match(b)-match(a)||a-b);
const where=i=>machines[i][1]+', '+machines[i][2];
function productRows(){
 return products().map(([name,size,price],i)=>{
  const amount=saved.items[i],qty=stock(saved.place,i);
  if(tab===1&&!amount)return '';
  const balance=t('Bestand','In stock','Остаток')+' '+qty;
  const info=tab===0?currency(price)+' · '+balance:currency(price*amount)+(amount>qty?' · '+balance:'');
  const controls=actions([button('minus:'+i,'−','',null,'aria-label="− '+name+'" '+(!amount?'disabled':'')),`<b>${amount}</b>`,button('plus:'+i,'+','',null,'aria-label="+ '+name+'" '+(amount>=9?'disabled':''))]);
  return row(`<b>${name}</b><small>${size} · ${info}</small>`,controls,amount>qty?'low':'');
 }).join('');
}
function locations(){
 return ranked().map(i=>{
  const [name,street,city]=machines[i];
  const info=count()?match(i)+' / '+count():'24 / 7';
  return button('place:'+i,`<span><b>${name}</b><small>${street}, ${city}</small></span><strong>${info}</strong>`,'service',saved.place===i);
 }).join('');
}
function shop(){
 const m=saved.place;
 const choose=`<select id="station" aria-label="${sections()[2]}">${machines.map(([name,street],i)=>`<option value="${i}" ${m===i?'selected':''}>${name} · ${street}</option>`).join('')}</select>`;
 const best=ranked()[0];
 const summary=aside(tab===1?t('Verfügbarkeit','Availability','Наличие'):sections()[1],`<strong class="metric">${currency(total())}</strong><p>${machines[m][0]} · ${t('verfügbar','available','в наличии')} ${match(m)} / ${count()}</p>${route(where(m))}`+
 (count()?`<h3>${t('Beste Übereinstimmung','Best match','Лучшее совпадение')}</h3><b>${machines[best][0]} · ${match(best)} / ${count()}</b><small>${where(best)}</small>`+(best===m?'':route(where(best))):'')+
 button('tab:'+(tab===0&&count()?1:2),tab===0&&count()?t('Liste prüfen','Review list','Проверить список'):t('Automaten vergleichen','Compare machines','Сравнить автоматы'),'accent full'));
 if(tab===2)return panel(t('11 Automaten','11 locations','11 автоматов'),`<p>${count()?t('Verfügbare Stückzahl deiner Liste','Available units on your list','Доступное количество из списка'):t('Konstanz und Umgebung','Konstanz and surroundings','Констанц и окрестности')}</p>`+filterBox(true)+locations())+
 aside(machines[m][0],`<b>${where(m)}</b>${route(where(m))}${products().map(([name],i)=>row(name,'<b>'+stock(m,i)+'</b>','compact')).join('')}`+button('tab:0',sections()[0],'accent full'));
 if(tab===1)return panel(sections()[1],count()?productRows()+row('<b>'+t('Gesamt','Total','Итого')+'</b>','<strong>'+currency(total())+'</strong>')+button('copylist',t('Liste kopieren','Copy list','Скопировать список'),'full')+button('tab:0',t('Produkte hinzufügen','Add products','Добавить продукты')):'<p>'+t('Deine Liste ist noch leer.','Your list is empty.','Список пока пуст.')+'</p>'+button('tab:0',sections()[0],'accent'))+summary;
 return panel(t('Am Automaten','At the machine','В автомате'),choose+filterBox(false)+'<div class="products">'+productRows()+'</div>')+summary;
}
const contact=gym?['+49 7531 8049606','konstanz@happy-fit-studios.de']:spa?['+49 7531 7170273','']:['+49 7531 2825498','info@hofliebe.eu'];
const official=gym?'https://proxy.clubkonzepte24.de/booking/88a4ad32-de15-498e-81ca-11232f21ca6c/335a8fd2-2b3c-469a-a144-25d888349b52':spa?'https://thaimassage-in-konstanz.de/Massage-buchen/':source;
function external(href,text,cls=''){return `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`}
function serviceLink(){
 return external(official,gym?t('Probetraining bei Happy Fit','Trial at Happy Fit','Пробная тренировка в Happy Fit'):spa?t('Bei Sukanya anfragen','Contact Sukanya to book','Запись на сайте Sukanya'):t('Bestand bei Hofliebe prüfen','Check stock at Hofliebe','Проверить наличие на Hofliebe'),'contact-link');
}
const paths=[
 'M5 3v4m14-4v4M3 10h18M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 14h2m4 0h3m-9 3h2',
 'M2 9v6m4-9v12m12-12v12m4-9v6M6 12h12',
 'M3 6h18v13H3zM3 10h18M7 15h3',
 'M12 20C3 20 2 11 2 9q10 1 10 11Zm0 0c9 0 10-9 10-11q-10 1-10 11ZM7 10q0-2 5-8 5 6 5 8',
 'M4 10v11h16V10M2 7h20v4H2zM12 7v14M12 7c-8 0-7-5-5-5q3 0 5 5c8 0 7-5 5-5q-3 0-5 5',
 'M2 9h20l-3 12H5zM7 9l4-6m6 6-4-6M9 13v4m6-4v4',
 'M3 6l2 2 3-4m3 2h10M3 13l2 2 3-4m3 2h10M3 20h5m3 0h10',
 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
 'M4 4h4l2 5-3 2q2 4 6 6l2-3 5 2v4C11 22 2 13 4 4Z'
];
const svg=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
function mainCover(){
 const hero=gym?[
  t('Fitnessstudio · Konstanz','Gym · Konstanz','Фитнес-клуб · Констанц'),
  t('Dein Studio.','Your gym.','Твой зал.'),t('Dein Tempo.','Your pace.','Твой темп.'),
  t('Vom ersten Kurs bis zum letzten Satz. Plane dein Training in Petershausen.','From the first class to the final set. Plan your workout in Petershausen.','От первого занятия до последнего подхода. Спланируй тренировку в Петерсхаузене.'),
  t('Kurs finden','Find a class','Выбрать занятие'),t('Tarife vergleichen','Compare plans','Сравнить тарифы'),
  t('Täglich','Daily','Ежедневно')+' &nbsp; 06:00 – 24:00'
 ]:spa?[
  t('Thaimassage · Konstanz','Thai massage · Konstanz','Тайский массаж · Констанц'),
  t('Ein Moment','A moment','Время'),t('für dich.','for you.','для себя.'),
  t('Traditionelle Thaimassage und duftende Öle, nur wenige Schritte vom See. Wähle deine Auszeit bei Sukanya.','Traditional Thai massage and fragrant oils near the lake. Take time for yourself at Sukanya.','Традиционный тайский массаж и ароматические масла в центре Констанца. Выбери свой сеанс в Sukanya.'),
  t('Massagen entdecken','Explore massages','Выбрать массаж'),t('Gutschein gestalten','Create a voucher','Создать сертификат'),
  t('Mo – Sa','Mon – Sat','Пн – Сб')+' &nbsp; · &nbsp; 60 – 120 '+t('Min.','min','мин')
 ]:[
  t('Konstanz und Umgebung','Konstanz and surroundings','Констанц и окрестности'),
  t('Frisch vom Hof.','Farm fresh.','С фермы.'),t('Jederzeit.','Anytime.','В любое время.'),
  t('Stell deinen Einkauf zusammen und finde den passenden Automaten am Bodensee.','Build your shopping list and find a farm vending machine around Lake Constance.','Собери список покупок и найди подходящий фермерский автомат у Боденского озера.'),
  t('Automat finden','Find a machine','Найти автомат'),t('Sortiment ansehen','Browse products','Продукты'),
  t('11 Standorte','11 locations','11 адресов')+' &nbsp; · &nbsp; 24 / 7'
 ];
 return `<div class="cover">
 <div class="cover-copy"><div class="overline">${hero[0]}</div><h1>${hero[1]} <em>${hero[2]}</em></h1>
 <p>${hero[3]}</p><div class="cover-actions">${button('tab:'+(farm?2:0),hero[4],'accent')}${button('tab:'+(farm?0:2),hero[5],'quiet')}</div>
 <div class="hours">${svg(8)}${hero[6]}</div></div>
 <div class="scene"><img src="hero.webp" alt="" fetchpriority="high" width="1122" height="1402">${farm?'<div class="farm-mark">Bodensee<strong>24/7</strong>Konstanz</div>':spa?'<div class="bloom">'+svg(3)+'</div>':''}</div>
 </div>`;
}
function intro(){
 const home=t('Startseite','Home','Главная'),contactTitle=t('Kontakt','Contact','Контакты');
 return `<header><a class="brand" href="#home" aria-label="${home}"><img width="40" height="40" src="icon.svg" alt="">${nameTag}</a>
 <div class="head-links"><a href="#visit">${contactTitle}</a><a href="#faq">FAQ</a></div>
 <div class="lang">${['de','en','ru'].map(v=>button('lang:'+v,v.toUpperCase(),'',lang===v)).join('')}</div></header>
 ${mainCover()}`;
}
function extra(){
 const list=gym?[
  [t('Wann ist das Team da?','When are trainers available?','Когда работают тренеры?'),t('Trainer und Sauna stehen montags bis freitags von 8 bis 22 Uhr zur Verfügung. Am Wochenende und an Feiertagen gilt 8 bis 18 Uhr.','Trainers and sauna are available from 8 am to 10 pm on weekdays and 8 am to 6 pm on weekends and holidays.','Тренеры и сауна доступны по будням с 08:00 до 22:00, в выходные и праздники с 08:00 до 18:00.')],
  [t('Wie funktioniert das Probetraining?','How do trials work?','Как попасть на пробную тренировку?'),t('Für Erwachsene aus der Region ist ein Probetraining kostenlos. Vereinbare vorher einen Termin während der Trainerzeiten.','Adults from the area can book a free trial. Arrange an appointment during staffed hours.','Для местных жителей от 18 лет пробная тренировка бесплатна. Запишись заранее на время работы тренеров.')],
  [t('Wo finde ich aktuelle Kurse?','Where is the live timetable?','Где смотреть актуальное расписание?'),t('Hier kannst du eine Beispielwoche planen. Den aktuellen Kursplan findest du bei Happy Fit.','This planner uses sample classes. Check Happy Fit for the current schedule.','В планировщике показаны примеры занятий. Актуальное расписание доступно у Happy Fit.')+' '+external('https://mccff61e24ade5d.clubkonzepte24.de/booking/',t('Kursplan öffnen','Live schedule','Открыть расписание'))]
 ]:spa?[
  [t('Wie vereinbare ich einen Termin?','How do I book?','Как записаться?'),t('Termine sind montags bis samstags möglich. Nutze für den ersten Besuch das Formular der Praxis.','Appointments are available Monday to Saturday. Use the studio’s form for your first visit.','Салон принимает с понедельника по субботу. Для первого визита заполни форму на сайте салона.')+' '+serviceLink()],
  [t('Kann ich mit Karte zahlen?','Can I pay by card?','Можно оплатить картой?'),t('Die Praxis akzeptiert derzeit nur Bargeld. Gutscheine gibt es ab einer Stunde Massage.','The studio currently takes cash only. Gift vouchers start at one hour.','Салон пока принимает только наличные. Сертификаты доступны на массаж от одного часа.')],
  [t('Wo kann ich parken?','Where can I park?','Где оставить машину?'),t('Die Praxis empfiehlt das Parkhaus im LAGO. Der Innenhof ist privat.','The studio recommends parking at LAGO. The courtyard is private.','Салон рекомендует парковку в LAGO. Во внутреннем дворе парковаться нельзя.')]
 ]:[
  [t('Wann sind die Automaten geöffnet?','When are the machines open?','Когда работают автоматы?'),t('Alle elf Standorte sind rund um die Uhr zugänglich. Das Büro erreichst du werktags von Montag bis Freitag zwischen 9 und 18 Uhr.','All eleven machines are open day and night. Office hours are Monday to Friday, 9 am to 6 pm.','Все 11 автоматов работают круглосуточно. Офис открыт с понедельника по пятницу с 09:00 до 18:00.')],
  [t('Wie finde ich den passenden Automaten?','How do I find the best match?','Как выбрать автомат?'),t('Füge Produkte hinzu. Die Standortliste zeigt zuerst die Automaten mit den meisten passenden Artikeln, inklusive Stückzahl.','Add products to your list. The locations with the most matching units appear first.','Добавь товары в список. Наверху окажутся автоматы, где хватает больше всего выбранных товаров с учётом количества.')],
  [t('Sind die Bestände aktuell?','Is stock live?','Остатки актуальны?'),t('Diese Vorschau rechnet mit Beispieldaten. Hofliebe zeigt für ausgewählte Standorte den Livebestand auf der eigenen Website.','This preview uses sample data. Hofliebe publishes live stock for selected locations.','В демо используются примеры. У Hofliebe на сайте есть актуальные остатки для части автоматов.')+' '+serviceLink()]
 ];
 const phone=contact[0],mail=contact[1],place=farm?where(saved.place):address;
 return `<div class="visit-block"><section id="visit">
 <div class="overline">${farm?machines[saved.place][0]:nameTag}</div>
 <h2>${t('Kontakt & Anfahrt','Plan your visit','Контакты и маршрут')}</h2>
 <p>${place}</p><div class="destinations">${route(place)}${serviceLink()}</div>
 <div class="channels"><a href="tel:${phone.replaceAll(' ','')}">${svg(9)}${phone}</a>${mail?'<a href="mailto:'+mail+'">'+mail+'</a>':''}</div>
 </section><section id="faq"><h2>${t('Häufige Fragen','Common questions','Частые вопросы')}</h2>
 ${list.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section></div>`;
}
function treatmentInfo(){
 return [
 t('Druck und sanfte Dehnungen ohne Öl.','Pressure and gentle stretches without oil.','Массаж с надавливанием и мягкой растяжкой без масла.'),
 t('Ruhige, fließende Bewegungen mit duftendem Öl.','Flowing strokes with aromatic oil.','Плавные движения с ароматическим маслом.'),
 t('Kombiniert traditionelle Griffe mit einer Ölmassage.','Traditional techniques combined with oil massage.','Тайские техники в сочетании с масляным массажем.'),
 t('Konzentriert sich auf den oberen Rücken, Nacken und die Schultern.','Focused on the upper back, neck and shoulders.','Акцент на верхней части спины, шее и плечах.'),
 t('Eine Stunde für deine Füße.','An hour dedicated to your feet.','Часовой массаж стоп.')
 ][selected];
}
let restEnd=0, restTimer, search='', district='';
function timerText(){
 const seconds=Math.max(0,Math.ceil((restEnd-Date.now())/1000));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function timerWidget(){
 return `<hr><h3>${t('Satzpause','Rest timer','Перерыв')}</h3><div id="clock" role="timer">${timerText()}</div>${actions([60,90,120].map(v=>button('pause:'+v,v+t(' Sek.',' sec',' сек'))))}${button('stop',t('Zurücksetzen','Reset','Сбросить'),'full')}`;
}
function timerStart(n){
 clearInterval(restTimer);restEnd=n?Date.now()+n*1000:0;
 if(n)restTimer=setInterval(()=>{
  const clock=document.getElementById('clock');if(clock)clock.textContent=timerText();
  if(Date.now()>=restEnd){clearInterval(restTimer);restEnd=0;announce(t('Pause vorbei','Break over','Перерыв окончен'))}
 },250);
}
function filterBox(station){
 const title=station?t('Ort, Straße oder Stadtteil','Town, street or district','Город, улица или район'):t('Produkte suchen','Search products','Поиск продуктов');
 return `<input type="search" autocomplete="off" id="find" aria-label="${title}" placeholder="${title}" value="${esc(station?district:search)}"><p id="empty" hidden>${t('Keine Treffer','No matches','Ничего не найдено')}</p>`;
}
function filterRows(){
 const input=root.querySelector('#find');
 if(!input)return;
 const needle=input.value.trim().toLowerCase();
 const rows=[...root.querySelectorAll(tab===2?'section .service':'.products .row')];
 rows.forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(needle));
 root.querySelector('#empty').hidden=rows.some(el=>!el.hidden);
}
async function copyList(){
 const lines=products().flatMap(([name,size,price],i)=>saved.items[i]?[saved.items[i]+' × '+name+' ('+size+') · '+currency(price*saved.items[i])]:[]);
 const value=['Hofliebe · Demo',where(saved.place),...lines,currency(total())].join('\n');
 try{await navigator.clipboard.writeText(value);announce(t('Liste kopiert','List copied','Список скопирован'))}
 catch{root.querySelector('#copyFallback')?.remove();const box=document.createElement('textarea');box.id='copyFallback';box.setAttribute('aria-label',sections()[1]);box.readOnly=true;box.value=value;box.rows=6;root.querySelector('section').append(box);box.select()}
}
function restore(){
 let data;
 try{data=JSON.parse(read(fileKey))}catch{return}
 if(!data || typeof data!=='object')return;
 const index=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
 if(index(data.place,machines))saved.place=data.place;
 if(Array.isArray(data.items))saved.items=saved.items.map((_,i)=>{
  const n=data.items[i];
  return Number.isInteger(n)&&n>=0&&n<=9?n:0;
 });
 const sets=data.sets?.[today];
 if(Array.isArray(sets))saved.sets[today]=[...new Set(sets.filter(n=>Number.isInteger(n)&&n>=0&&n<12))];
 for(const d of days)classes.forEach((_,i)=>{
  if(data.sessions?.[d+i]===true)saved.sessions[d+i]=true;
 });
 const b=data.booking;
 if(b && typeof b.date==='string' && (b.date===today||days.includes(b.date))
    &&index(b.type,treatments())&&index(b.len,durations)&&index(b.time,times)
    &&(b.type!==4||b.len===0)&&endTime(times[b.time],b.len)<='18:00')saved.booking=b;
}
restore();
function render(){
 document.documentElement.lang=lang;
 const tabs=sections(),icons=gym?[0,1,2]:spa?[3,0,4]:[5,6,7];
 const warning=farm?t('Beispielpreise und simulierte Bestände','Sample prices and simulated stock','Цены и остатки тестовые'):gym?t('Beispielkurse · Reservierungen bleiben auf diesem Gerät','Sample classes · Reservations stay on this device','Пример занятий · Записи сохраняются только на устройстве'):t('Beispieltermine · Keine Buchung bei der Praxis','Sample dates · No booking is sent to the studio','Тестовое время · Запись в салон не отправляется');
 const label=t('Eigenständiges Webdesign-Konzept','Independent design concept','Независимый дизайн-концепт');

 const homeLink=window===top?`<a href="../?lang=${lang}#projekt">D | R · ${t('Portfolio','Portfolio','Портфолио')}</a>`:'';
 root.innerHTML=`<div id="home"></div>${intro()}
 <nav id="desk">${tabs.map((txt,i)=>button('tab:'+i,svg(icons[i])+'<span>'+txt+'</span>','',tab===i)).join('')}</nav>
 <p class="warning"><b>Demo</b>${warning}</p>
 <div class="layout">${gym?fitness():spa?wellness():shop()}</div>
 ${extra()}
 <footer>${homeLink}${external(source,t('Offizielle Website','Official website','Официальный сайт')+' · '+nameTag)}
 ${window===top?`<details><summary>${t('Als App speichern','Add to Home Screen','Добавить на экран')}</summary><p>iPhone · Safari · ${t('Teilen und „Zum Home-Bildschirm“ wählen','Share, then Add to Home Screen','«Поделиться», затем «На экран Домой»')}</p><p>Android · Chrome · ${t('Menü und „App installieren“ wählen','Menu, then Install app','Меню, затем «Установить приложение»')}</p></details>`:''}
 <small>${label} · D | R · ${t('Illustrative Bilder','Illustrative images','Изображения для демонстрации')}</small></footer>`;
 if(farm&&(tab===2?district:tab===0?search:''))filterRows();
}
function toTools(){
 root.querySelector('#desk')?.scrollIntoView({block:'start'});
}
function changeTab(i){
 tab=i;try{history.replaceState(null,'','#'+i)}catch{location.hash=String(i)}
}
root.addEventListener('click',event=>{
 const btn=event.target.closest('button[data-do]');if(!btn)return;
 const [action,value]=btn.dataset.do.split(':'),i=Number(value);
 let message='';
 switch(action){
 case 'pause':timerStart(i);break;
 case 'stop':timerStart(0);break;
 case 'copylist':copyList();return;
 case 'lang':
  lang=value;
  try{localStorage.setItem(fileKey+'.lang',lang)}catch{}
  const dest=new URL(location.href);dest.searchParams.set('lang',lang);try{history.replaceState(null,'',dest)}catch{}break;
 case 'tab':changeTab(i);break;
 case 'day':day=i;break;
 case 'book':{
  const k=days[day]+i;
  if(saved.sessions[k])delete saved.sessions[k];else saved.sessions[k]=true;
  message=saved.sessions[k]?t('Demo-Platz reserviert','Demo spot saved','Демозапись сохранена'):t('Reservierung entfernt','Booking cancelled','Запись отменена');save();break;
 }
 case 'set':{
  const done=new Set(saved.sets[today]||[]);
  done.has(i)?done.delete(i):done.add(i);
  saved.sets={[today]:Array.from(done)};save();break;
 }
 case 'rate':discount=i===1;break;
 case 'service':selected=i;if(i===4)duration=0;break;
 case 'len':duration=i;if(endTime(times[time],duration)>'18:00')time=0;break;
 case 'time':time=i;break;
 case 'reserve':
  saved.booking={date:days[day],type:selected,len:duration,time};save();message=t('Demo-Termin gespeichert','Demo booking saved','Демозапись сохранена');break;
 case 'cancel':saved.booking=null;save();break;
 case 'print':window.print();return;
 case 'plus':case 'minus':saved.items[i]=Math.max(0,Math.min(9,saved.items[i]+(action==='plus'?1:-1)));save();break;
 case 'place':search='';saved.place=i;save();changeTab(0);break;
 }
 render();
 if(message)announce(message);
 if(action==='tab'||action==='place'){
  toTools();
 }
 else if(action==='service'&&matchMedia('(max-width:760px)').matches)root.querySelector('aside').scrollIntoView({block:'nearest'});
 else root.querySelector('[data-do="'+btn.dataset.do+'"]')?.focus({preventScroll:true});
});
root.addEventListener('input',e=>{
 if(e.target.id==='find'){if(tab===2)district=e.target.value;else search=e.target.value;filterRows()}
 if(e.target.id==='recipient'){recipient=e.target.value;document.getElementById('who').textContent=recipient||sections()[2]}
 if(e.target.id==='note'){note=e.target.value;document.getElementById('greeting').textContent=note}
});
root.addEventListener('change',e=>{
 if(e.target.id==='station'){saved.place=Number(e.target.value);save();render()}
 if(e.target.id==='massage'){selected=Number(e.target.value);if(selected===4)duration=0;if(endTime(times[time],duration)>'18:00')time=0;render()}
});
if(window!==top)document.addEventListener('keydown',e=>{if(e.key==='Escape')window.parent.postMessage('close-plan',location.origin)});
render();
if(typeof window!=='undefined'&&window){
 const jump=()=>{if(/^#[012]$/.test(location.hash)){tab=tabFromHash();render();toTools()}};
 window.addEventListener('hashchange',jump);
 if(/^#[012]$/.test(location.hash)||window.matchMedia('(display-mode: standalone)').matches)requestAnimationFrame(toTools);
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
