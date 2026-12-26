'use strict';
const venues=(()=>{
const locations={
 schwak:{name:'Schwaketenbad',image:'schwak-hero.webp',href:'home',address:'Schwaketenstraße 35, 78467 Konstanz',phone:'+4975318032600'},
 therme:{name:'Bodensee-Therme',image:'photos/therme-card.webp',href:'therme',site:'https://www.therme-konstanz.de/',hours:'https://www.therme-konstanz.de/sauna/preise-zeiten',shop:'https://shop.konstanzer-baeder.de/de/thermetickets',address:'Zur Therme 2, 78464 Konstanz',phone:'+4975318032700'},
 rhein:{name:'Rheinstrandbad',image:'photos/rhein-card.webp',href:'rhein',site:'https://www.konstanzer-baeder.de/strandbaeder/rheinstrandbad',hours:'https://www.konstanzer-baeder.de/strandbaeder/rheinstrandbad',shop:'https://shop.konstanzer-baeder.de/de/rheinstrandbad-einzeleintritt',address:'Spanierstraße 7, 78467 Konstanz',phone:'+4975319423990'},
}
let managed={};
const setManaged=data=>{managed=data?.pools??(data?.venue?{[data.venue]:{hours:{[data.date]:data}}}:{});};
const minute=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
const changes=(key,day)=>Object.hasOwn(managed[key]?.hours??{},day)?managed[key].hours[day]:null;
function managedHours(key,day){
 const v=changes(key,day);
 if(v?.closed===true)return [0,0];
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
 return time.test(v?.open)&&time.test(v?.close)&&v.open<v.close?[minute(v.open),minute(v.close)]:null;
}
const rheinHours=day=>managedHours('rhein',day)??[0,0];
const rheinKnown=day=>managedHours('rhein',day)!==null;
const rheinDates=()=>Object.keys(managed.rhein?.hours??{}).sort();
const notes=(key,day)=>{const n=changes(key,day)?.note;return typeof n==='string'?n:'';};
const noteMarkup=(key,day)=>{const n=notes(key,day);return n?'<p class="visitor-note managed-visit-note" style="white-space:pre-line">'+n.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</p>':'';};
function rates(key,weekend=false,online=false,day=null){
 const v=managed[key]?.prices,d=day?changes(key,day):null;
 if(key==='rhein')return online?[d?.prices?.onlineAdult??v?.onlineAdult??4,d?.prices?.onlineChild??v?.onlineChild??3.1]:[d?.prices?.adultPrice??v?.adultPrice??4.5,d?.prices?.childPrice??v?.childPrice??3.5];
 const [a,c]=key==='therme'?(weekend?[19,16.5]:[16.5,14]):(weekend?[10,8.5]:[9,7.5]);
 return [d?.prices?.adultPrice??d?.adultPrice??(weekend?v?.weekendAdult:v?.adultPrice)??a,d?.prices?.childPrice??d?.childPrice??(weekend?v?.weekendChild:v?.childPrice)??c];
}
const hasRates=key=>Boolean(managed[key]?.prices);
function thermeHours(day,sauna=false){
 if(!sauna){const h=managedHours('therme',day);if(h)return h}
 if(day==='2026-12-14')return[sauna?600:540,1020]
 if(day==='2026-12-24'||day==='2026-12-31')return[sauna?600:540,840]
 if(day==='2027-01-01')return[720,1320]
 if(!sauna&&day>='2027-01-11'&&day<='2027-01-17')return[540,day==='2027-01-13'?1290:1140]
 return[sauna?600:540,1320]
}

// Source: Baden-Württemberg published statewide school calendar for 2026/27.
// Out-of-range Tuesdays remain unconfirmed rather than guessing school holidays.
const schoolBreaks=[['2026-12-23','2027-01-09'],['2027-03-30','2027-04-03'],['2027-05-18','2027-05-29']];
function saunaDay(day,publicHoliday=false){
 if(new Date(day+'T12:00Z').getUTCDay()!==2)return 'regular';
 if(publicHoliday||schoolBreaks.some(([from,to])=>day>=from&&day<=to))return 'exception';
 return day>='2026-12-01'&&day<='2027-07-28'?'women':'unconfirmed';
}
function saunaEligibility(day,publicHoliday,age,father){
 const rule=saunaDay(day,publicHoliday);
 const access=age!==null&&age<6?'too-young':rule==='women'&&father?'father-restricted':
  rule==='unconfirmed'?'unconfirmed':age!==null&&age<16?'adult-supervision':age!==null?'unaccompanied':'general';
 return {rule,access};
}
const kind=page=>/^(therme|rhein)(?:-(?:times|price|classes|route|contact|food|history))?$/.exec(page)?.[1]||null
const times=(range,clock)=>range.map(clock).join('–')
const desc=(key,t)=>({
 schwak:t('Familienbad mit Rutschen','Семейный бассейн с горками','Family pool with slides'),
 therme:t('34 °C Thermalwasser & Sauna','Термальная вода 34 °C и сауна','34 °C thermal pools & sauna'),
 rhein:t('Flussbad mit Altstadtblick','Пляж на реке с видом на старый город','Riverside swimming with old-town views')
})[key]
function overviewCopy(key,t){
 const [head,line]=({
  schwak:[t('Rutsch runter, tauch auf!','С горки в воду!','Slide, splash, repeat!'),t('Zwei Rutschen zum Austoben, ruhige Bahnen zum Schwimmen.','Две горки для веселья и спокойные дорожки для плавания.','Two slides for thrills, quiet lanes for swimming.')],
  therme:[t('Lass den Alltag treiben.','Пусть заботы уплывут.','Let the day drift away.'),t('Warmes Thermalwasser, Sauna und der Bodensee direkt vor dir.','Тёплая термальная вода, сауна и вид на Боденское озеро.','Warm thermal water, a sauna and Lake Constance right in front of you.')],
  rhein:[t('Rein in den Rhein.','Прямо в Рейн.','Dive into riverside life.'),t('Im Seerhein baden. Auf der Wiese die Altstadt im Blick.','Искупайся в Зеерайне и отдохни на лужайке с видом на старый город.','Swim in the Seerhein, then stretch out with a view of the old town.')],
 })[key]
 return '<div class="timeBlock overview-copy"><p class="overview-place">'+locations[key].name+'</p><h1>'+head+'</h1><p class="pool-slogan">'+line+'</p></div>'
}
function hub(t,today){
 const preview=(key)=>{
  const d=Object.keys(managed[key]?.hours??{}).sort().find(d=>d>=today);
  if(!d)return '';
  const row=changes(key,d),span=managedHours(key,d);
  const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const hours=span?(span[1]?span.map(hh).join('–'):t('Geschlossen','Закрыто','Closed')):'';
  const n=row.prices?.adultPrice??row.adultPrice;
  const price=Number.isFinite(n)?n.toFixed(2).replace('.',',')+' €':'';
  const note=notes(key,d).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return '<small class="hub-date-note">'+t('Demo-Angaben','Демоданные','Demo details')+' · '+d.split('-').reverse().join('.')+([hours,price].some(Boolean)?' · '+[hours,price].filter(Boolean).join(' · '):'')+(note?' · '+note:'')+'</small>';
 };
 return '<section class="venue-hub" aria-labelledby="hub-heading"><h1 id="hub-heading" class="hub-heading">BäderGuide Konstanz</h1><p class="hub-provenance">'+t('Planzeiten und Richtpreise · keine Live-Auslastung','Расписание и ориентировочные цены · нет данных о загрузке','Scheduled hours and indicative prices · no live occupancy')+'</p><div class="venue-grid">'+Object.entries(locations).map(([k,v])=>{
  const opening=k==='rhein'?t('Sommer 2027','Лето 2027','Summer 2027'):'';
  return '<a class="venue-card venue-'+k+'" href="#'+v.href+'" style="--venue-photo:url('+v.image+')"><h2>'+v.name+'</h2><p class="hub-slogan">'+desc(k,t)+'</p><span data-hub-opening="'+k+'">'+opening+'</span><small class="hub-today" data-hub-hours="'+k+'"></small><small class="hub-price" data-hub-price="'+k+'"></small>'+preview(k)+'</a>';
 }).join('')+'</div>'+'<div class="hub-extra"><button id="compareOpen" type="button" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></svg>'+t('Bäder vergleichen','Сравнить бассейны','Compare pools')+'</button><button id="rocketOpen" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 17a9 9 0 1 1 4 3l-5 1z"/><path d="m7 13 3-3 3 3 4-4"/></svg>'+t('Fragen?','Есть вопросы?','Have a question?')+'</button></div></section>'
}
function navigation(key,t,dockItem,view){
 const labels=[['',t('Übersicht','Обзор','Overview'),'home'],['-times',t('Zeiten','Часы','Hours'),'times'],['-price',t('Preise','Цены','Prices'),'price'],['-route',t('Anfahrt','Проезд','Directions'),'route']]
 return labels.map(([suffix,label,i])=>'<a href="#'+key+suffix+'" '+(((view===key+'-contact'?key+'-route':view)===key+suffix||[key+'-food',key+'-classes',key+'-history'].includes(view)&&suffix==='')?'class="active" aria-current="page"':'')+'>'+dockItem(key,i,label)+'</a>').join('')
}
function moreLinks(key,t,go){
 const prefix=key==='schwak'?'':key+'-';
 const routes=key==='schwak'?[
  ['pool',t('Bad entdecken','О бассейне','Explore')],['family',t('Für Familien','С детьми','For families')],['plan',t('Besuch planen','План визита','Plan a visit')],['pass',t('Familienbäderpass','Семейный абонемент','Family season pass')],['wallet',t('Tickets','Билеты','Tickets')]
 ]:[[prefix+'classes',t('Bad entdecken','О бассейне','Explore')]];
 routes.push([prefix+'history',t('Geschichte','История','History')],[prefix+'food',foodTitle(t)],[prefix+'contact',t('Weitere Kontakte','Другие контакты','Other contacts')]);
 return '<details class="facility-more"><summary>'+t('Mehr','Ещё','More')+'</summary><div>'+routes.map(([path,label])=>go(path,label,'btn light')).join('')+'<button type="button" class="btn light" id="rocketOpen" aria-haspopup="dialog">'+t('Fragen?','Есть вопросы?','Have a question?')+'</button></div></details>';
}
function section(title,html){return '<section class="panel venue-panel"><h2>'+title+'</h2>'+html+'</section>'}
const foodInfo={
 schwak:{name:'Restaurant Tabor',menus:[
  ['https://www.restaurant-tabor.de/wp-content/uploads/go-x/u/3a140e3a-651d-4030-ac01-36ca1939eddb/Tabor-Speisekarte.pdf','Speisekarte (PDF)','Полное меню (PDF)','Full menu (PDF)'],
  ['https://www.restaurant-tabor.de/mittagsmenu/','Mittagsmenü','Обеденное меню','Lunch menu']
 ],site:'https://www.restaurant-tabor.de/',tel:'+4975319218808'},
 therme:{name:'Restaurant Seelig',menus:[
  ['https://restaurantseelig.de/speisekarte/','Speisekarte','Меню ресторана','Restaurant menu'],
  ['https://restaurantseelig.de/gutes-vom-see/','Regionales Menü','Региональное меню','Regional menu']
 ],site:'https://restaurantseelig.de/',tel:'+4975318032760'},
 rhein:{name:'Rheinterrasse',menus:[],site:'https://rheinterrasse-kn.de/',tel:'+49753156093'}
}
const foodTitle=t=>t('Essen & Trinken','Еда и напитки','Food & drink')
const foodRoute=key=>key==='schwak'?'food':key+'-food'
function dining(key,t,link){
 const d=foodInfo[key]
 const descriptions={
  schwak:t('Regionale Küche im Schwaketenbad.','Региональная кухня в Schwaketenbad.','Regional cooking at Schwaketenbad.'),
  therme:t('Restaurant mit Seeblick in der Bodensee-Therme.','Ресторан с видом на озеро в Bodensee-Therme.','Lakeside dining at Bodensee-Therme.'),
  rhein:t('Restaurant und Café neben dem Rheinstrandbad. Das Restaurant ist in der Winterpause.','Ресторан и кафе рядом с Rheinstrandbad. Сейчас ресторан закрыт на зиму.','Restaurant and café next to Rheinstrandbad. The restaurant is closed for winter.')
 }
 const links=d.menus.map(([url,de,ru,en],i)=>link(url,t(de,ru,en),i===0?'btn':'btn light')).join('')
 return section(d.name,'<p>'+descriptions[key]+'</p>'+(links?'<div class="actions menu-links">'+links+'</div>':''))
}
function dinerCard(key,t,go){
 return '<p class="visitor-note">'+go(foodRoute(key),foodInfo[key].name+' · '+foodTitle(t),'visitor-note-link')+'</p>'
}
const historyTitle=t=>t('Geschichte','История','History')
function historyCard(key,t,go){
 const href=key==='schwak'?'history':key+'-history'
 const book='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="23" height="23" aria-hidden="true"><path d="M12 6.5c-2.6-2-5.5-2.4-9-1.6v13c3.5-.8 6.4-.4 9 1.6 2.6-2 5.5-2.4 9-1.6v-13c-3.5-.8-6.4-.4-9 1.6v13M6 8.5c1.2-.1 2.2.1 3 .6m-3 3.2c1.2-.1 2.2.1 3 .6m6-3.8c.8-.5 1.8-.7 3-.6m-3 4.4c.8-.5 1.8-.7 3-.6"/></svg>'
 return go(href,book+'<span>'+historyTitle(t)+'</span>','btn history-card')
}
function historyPage(key,t,go){
 // Sources: Schwaketenbad operator's reconstruction chronicle; Bodensee-Therme architecture page;
 // "Konstanzer Bäder und Badeanstalten" (Stadtarchiv, ed. J. Klöckler), Ilse Friedrich and Jürgen Klöckler;
 const content={
  schwak:[['1981–2022',t('Vom alten Hallenbad zum Neubau','От старого бассейна к новому комплексу','From the original pool to the new complex')],[
   ['1981',t('Die erste Eröffnung','Первое открытие','The original opening'),t('Das erste Schwaketenbad öffnet als Hallenbad.','Открывается первый крытый бассейн Schwaketenbad.','The original Schwaketenbad opens as an indoor pool.')],
   ['2015',t('Der Brand','Пожар','The fire'),t('Am 4. Juli zerstört ein Brand das Bad. Besucher und Mitarbeitende bleiben unverletzt.','4 июля пожар уничтожает бассейн. Посетители и сотрудники не пострадали.','A fire destroys the pool on 4 July. Visitors and staff escape unharmed.')],
   ['2016–2017',t('Konstanz baut neu','Констанц строит заново','Konstanz rebuilds'),t('Der Gemeinderat beschließt einen Neubau mit einem zweiten Schwimmerbecken. Im Dezember 2017 beginnt der Bau.','Городской совет утверждает проект со вторым плавательным бассейном. В декабре 2017 года начинается строительство.','The council approves a replacement with a second swimming pool. Construction gets under way in December 2017.')],
   ['2022',t('Wieder ins Wasser','Снова в воду','Back in the water'),t('Im April empfängt das neue Sport- und Familienbad seine ersten Gäste.','В апреле новый спортивно-семейный комплекс принимает первых гостей.','The new sports and family pool welcomes its first visitors in April.')]]],
  therme:[['1890–2007',t('Vom Jaköble zur Bodensee-Therme','От Jaköble до Bodensee-Therme','From Jaköble to Bodensee-Therme')],[
   ['1890',t('Ein Strandbad am See','Купальня на озере','A lakeside bathing place'),t('Ein Strandbad eröffnet am Standort der heutigen Therme.','На месте нынешних терм открывается купальня.','A lakeside bathing place opens on the site of today’s spa.')],
   ['1975',t('Das Freizeitbad Jakob','Комплекс Jakob','The Jakob leisure pool'),t('Das Strandbad wird zum Freizeitbad Jakob umgebaut, in Konstanz auch Jaköble genannt.','Купальню перестраивают в комплекс Jakob, который горожане называют Jaköble.','The bathing place becomes the Jakob leisure pool, known locally as Jaköble.')],
   ['1997–2005',t('Pläne für eine Therme','Проект терм','Plans for a thermal spa'),t('Eine Studie empfiehlt einen neuen Ansatz. Das Büro 4a gewinnt den Architekturwettbewerb; 2005 beginnen die Bauarbeiten.','Исследование предлагает обновить концепцию. Бюро 4a выигрывает архитектурный конкурс, в 2005 году начинаются работы.','A study recommends a new approach. The 4a practice wins the design competition, and construction starts in 2005.')],
   ['2007',t('Eröffnung am Bodensee','Открытие на Боденском озере','Opening on Lake Constance'),t('Am 22. Juli öffnet die Bodensee-Therme. Die Glasfront der Badehalle öffnet den Blick zum See.','22 июля открывается Bodensee-Therme. Из зала бассейнов через стеклянный фасад видно озеро.','Bodensee-Therme opens on 22 July. The glazed facade of the pool hall faces the lake.')]]],
  rhein:[['1937–1938',t('Badegeschichte am Seerhein','История купален на Зеерайне','Bathing history on the Seerhein')],[
   ['1937',t('Das Kur- und Hallenbad','Курортный и крытый бассейн','The original spa and indoor pool'),t('Am Seerhein eröffnet das Kur- und Hallenbad. Friedrich Hübinger entwirft die Anlage am Fluss.','На Зеерайне открывается крытый бассейн с лечебными ваннами. Комплекс у реки спроектировал Фридрих Хюбингер.','The spa and indoor pool opens on the Seerhein. Friedrich Hübinger designs the riverside complex.')],
   ['1938',t('Das Strandbad kommt hinzu','Открывается речная купальня','The riverside lido opens'),t('Im Juni beginnt der Badebetrieb im Rheinstrandbad; kurz darauf öffnet das Café an der Rheinterrasse.','В июне открывается Rheinstrandbad, а вскоре начинает работать кафе на Рейнской террасе.','The Rheinstrandbad starts welcoming bathers in June. The café on the Rheinterrasse opens shortly afterwards.')]]],

 }[key]
 const [[years,headline],events]=content,venue=locations[key]
 return '<article class="page history-page"><header class="scene-title"><p>'+venue.name+'</p><h1>'+historyTitle(t)+'</h1></header>'+
 '<div class="history-hero" style="--history-photo:url('+venue.image+')"><span>'+years+'</span><h2>'+headline+'</h2></div>'+
 '<ol class="history-timeline">'+events.map(([year,title,text])=>'<li><span class="history-year">'+year+'</span><div><h3>'+title+'</h3><p>'+text+'</p></div></li>').join('')+'</ol>'+
 '<div class="actions">'+go(venue.href,t('Zur Übersicht','К обзору','Back to overview'),'btn light')+'</div></article>'
}
function thermePrices(t,link,shopBtn){
 const adult=t('Erwachsene','Взрослый','Adult'),reduced=t('Ermäßigt','Льготный','Reduced')
 const weekday=t('Mo–Fr','Пн–пт','Mon–Fri'),weekend=t('Wochenende & Feiertage','Выходные и праздники','Weekends & holidays')
 const three=t('3 Std.','3 часа','3 h'),day=t('Tageskarte','На день','Day pass')
 const euro=n=>n.toFixed(2).replace('.',',')+'&nbsp;€'
 const unavailable=t('Nicht erhältlich','Нет тарифа','Not available')
 const cell=(n,r)=>n===null?'<td class="tariff-unavailable"><span aria-hidden="true">–</span><span class="sr-only">'+unavailable+'</span></td>':
  '<td><strong>'+euro(n)+'</strong>'+(r===undefined?'':'<small>'+reduced+' <b>'+euro(r)+'</b></small>')+'</td>'
 const table=(title,rows)=>'<table class="therme-tariffs" aria-label="'+title+'"><thead><tr><th scope="col">'+t('Dauer','Время','Duration')+'</th><th scope="col">'+weekday+'</th><th scope="col">'+weekend+'</th></tr></thead><tbody>'+
  rows.map(([time,wd,we])=>'<tr><th scope="row">'+time+'</th>'+cell(...wd)+cell(...we)+'</tr>').join('')+'</tbody></table>'
 const bath=t('Thermalbad','Термы','Thermal baths'),sauna=t('Sauna inkl. Thermalbad','Сауна с термами','Sauna incl. thermal baths')
 const evening=t('Abendkarte · ab 18 Uhr','Вечерний билет · с 18:00','Evening ticket · from 18:00')
 const card=(kind,title,inside)=>'<details class="panel tariff-card tariff-'+kind+'"'+(kind==='bath'?' open':'')+'><summary><strong>'+title+'</strong><span aria-hidden="true"></span></summary><div class="tariff-body">'+inside+'</div></details>'
 return '<div class="therme-price-guide">'+
 card('bath',bath,'<p class="tariff-hint">'+adult+' · '+reduced+'</p>'+table(bath,[[t('1,5 Std.','1,5 часа','1.5 h'),[13.5,11.5],[null]],[three,rates('therme'),rates('therme',true)],[day,[19.5,16],[22,18.5]]])+
 '<p class="tariff-hint">'+t('Bis einschließlich 2 Jahre frei. Für Zeitkarten: +1,50 € je begonnene 30 Min.','До 2 лет включительно бесплатно. Для билетов по времени: +1,50 € за каждые начатые 30 мин.','Free through age 2. Timed tickets: €1.50 per additional started 30 min.')+'</p>')+
 card('sauna',sauna,table(sauna,[[three,[27.5],[30.5]],[day,[36],[39]]])+
 '<p class="tariff-hint">'+t('Ab 6 Jahren. Für die 3-Stunden-Karte: +2,50 € je begonnene 30 Min.','С 6 лет. Для билета на 3 часа: +2,50 € за каждые начатые 30 мин.','Ages 6 and up. Three-hour ticket: €2.50 per additional started 30 min.')+'</p>')+
 card('evening',evening,'<p class="tariff-hint">'+t('So–Do: Thermalbad 16,50 €, Sauna inkl. Thermalbad 27,50 €. An Sonn- und Feiertagen: 19,00 € bzw. 30,50 €.','Вс–чт: термы 16,50 €, сауна с термами 27,50 €. В воскресенье и праздники: 19,00 € и 30,50 € соответственно.','Sun–Thu: thermal baths €16.50, sauna incl. thermal baths €27.50. Sundays and public holidays: €19.00 and €30.50 respectively.')+'</p>')+
 '<details class="panel fold special-hours tariff-extras"><summary><span class="special-text"><b>'+t('Salzraum & Ermäßigung','Соляная комната и льготы','Salt room & concessions')+'</b></span></summary><div>'+
 '<p><strong>'+t('Salzraum','Соляная комната','Salt room')+' · '+euro(9.5)+'</strong><br>'+t('45 Min. zusätzlich zum Thermen- oder Saunaticket.','45 мин. в дополнение к билету в термы или сауну.','45 min, in addition to a thermal bath or sauna ticket.')+'</p>'+
 '<p><strong>'+reduced+'</strong><br>'+t('Kinder und Jugendliche von 3 bis 17 Jahren, Schüler, Vollzeitstudierende, Auszubildende, FSJ/BFD und Menschen mit GdB ab 80.','Дети 3–17 лет, школьники, студенты очной формы, учащиеся профобучения, участники FSJ/BFD и люди с GdB от 80.','Ages 3–17, school pupils, full-time students, apprentices, FSJ/BFD volunteers and people with a disability rating of at least 80.')+'</p></div></details>'+
 '<div class="actions tariff-shop">'+shopBtn+'</div></div>'
}
function contacts(key,t,link){
 const v=locations[key],rhein=key==='rhein'
 const d=foodInfo[key]
 const site=v.site||'https://www.schwaketenbad.de/'
 const bgk='https://www.konstanzer-baeder.de/'
 const form=bgk+'kontaktanfrage'
 const row=(href,label,value)=>'<a class="reach" href="'+href+'"><small>'+label+'</small><strong>'+value+'</strong></a>'
 const call=num=>row('tel:'+num,t('Telefon','Телефон','Phone'),num.replace('+497531','+49 7531 ').replace('803','803 '))
 const email=addr=>row('mailto:'+addr,'E-Mail',addr)
 const address=(value,label=t('Adresse','Адрес','Address'))=>row('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(value),label,value)
 const block=(name,body)=>'<details class="contact-block" name="venue-contacts"><summary>'+name+'</summary><div class="contact-body">'+body+'</div></details>'
 const links=(...items)=>'<div class="contact-links">'+items.join('')+'</div>'
 const formLabel=t('Kontaktformular','Форма связи','Contact form')
 const weekend=t('Sa & So nur telefonisch','Сб и вс — только по телефону','Weekends by phone only')
 const restaurantMail={schwak:'info@restaurant-tabor.de',therme:'info@restaurantseelig.de'}[key]
 const general=email('kontakt@konstanzer-baeder.de')
 const shared=rhein
 const office=block(t('BGK · Zentrale','BGK · Центральная служба','BGK · Main office'),
 '<p>BGK – Bädergesellschaft Konstanz mbH</p>'+call('+4975318032500')+'<p>'+weekend+'</p><p>Fax · +49 7531 803 2509</p>'+
 (shared?general:'')+address('Max-Stromeyer-Str. 21–29, 78467 Konstanz')+links(link(bgk,'BGK'),link(form,formLabel)))
 const venue=block(v.name,call(v.phone)+(rhein?email('rheinstrandbad@konstanzer-baeder.de')+'<p>Fax · +49 7531 942399-22</p>':general)+
 address(v.address)+
 links(link(site,t('Website','Сайт','Website')),shared?'':link(key==='schwak'?'https://www.schwaketenbad.de/kontakt-schwaketenbad':site+'kontakt',formLabel)))
 const service=key==='schwak'?block(t('Kursbüro','Отдел курсов','Course office'),email('kurseschwaketenbad@konstanzer-baeder.de')):
 key==='therme'?block('Massage- und Kosmetikpraxis Christiana',call('+4975314573720')+email('massagekosmetik@hotmail.com')+links(link(site+'wellness','Wellness'))):''
 const restaurant=block(d.name,call(d.tel)+(restaurantMail?email(restaurantMail):'')+links(link(d.site,t('Restaurant-Website','Сайт ресторана','Restaurant website'))))
 const legal=block(t('Weitere Kontakte','Другие контакты','Other contacts'),
 row('mailto:datenschutz@stadtwerke-konstanz.de',t('Datenschutz','Защита данных','Data protection'),'datenschutz@stadtwerke-konstanz.de')+
 row('mailto:info@stadtwerke-konstanz.de',t('Redaktion','Редакция сайта','Editorial team'),'info@stadtwerke-konstanz.de')+
 links(link(bgk+'impressum','Impressum'),link(bgk+'datenschutz',t('Datenschutz','Защита данных','Data protection'))))
 return '<div class="contact-list">'+venue+office+service+restaurant+legal+'</div>'
}
function render(view,{t,clock,link,go,thermalSchedule,riverSchedule,priceForDate=()=>'',openingPanel=()=>'',directionsPanel=key=>'<section class="panel venue-panel busBox cityBusBox" data-citybus="'+key+'"></section>'}){
 const key=kind(view),v=locations[key],hot=key==='therme',part=view.split('-')[1]||'home'
 if(part==='contact')return '<article class="venue-page page scene-page"><header class="scene-title"><p>'+v.name+'</p><h1>'+t('Kontakt','Контакты','Contact')+'</h1></header>'+contacts(key,t,link)+'</article>'
 if(part==='history')return historyPage(key,t,go);
 const shopBtn=link(v.shop,hot?t('Offizieller Ticketshop','Официальные билеты','Official ticket shop'):t('Zum Ticketshop','В магазин билетов','Ticket shop'),'btn')
 let body=''
 if(part==='home'){
  body='<section class="today venue-today pool-entry"><div class="face">'+overviewCopy(key,t)+
  (hot?openingPanel():riverSchedule?riverSchedule(true):'<div class="deadline venue-deadline season-panel"><div><div class="timerCaption">'+t('Nächste Öffnung','Следующее открытие','Next opening')+'</div><p class="season-summary">'+t('Sommer 2027','Лето 2027','Summer 2027')+'</p></div></div>')+
  moreLinks(key,t,go)+'</div></section>'
 }else if(part==='food'){
  body=dining(key,t,link)
 }else if(part==='times'){
  body=hot?(thermalSchedule?thermalSchedule():section(t('Reguläre Öffnungszeiten','Обычные часы работы','Regular opening hours'),'<div class="venue-facts"><p>'+t('Thermalbad · täglich','Термы · ежедневно','Thermal baths · daily')+'<strong>09:00–22:00</strong></p><p>'+t('Sauna · täglich','Сауна · ежедневно','Sauna · daily')+'<strong>10:00–22:00</strong></p></div><p>'+t('Letzter Einlass 1 Stunde vor Schliessung. Becken und Sauna 20 Minuten vorher verlassen. Freibad geschlossen bis Frühjahr 2027.','Последний вход за час до закрытия. Выйти из воды и сауны нужно за 20 минут. Открытый летний бассейн закрыт до весны 2027.','Last entry one hour before closing. Leave pools and sauna 20 minutes before closing. The summer outdoor lido is closed until spring 2027.')+'</p><p class="visitor-note">'+t('Dienstags Damensauna, ausgenommen Feiertage und Schulferien in Baden-Württemberg.','По вторникам сауна только для женщин, кроме праздников и школьных каникул в Баден-Вюртемберге.','Tuesday is women-only in the sauna, except public holidays and Baden-Württemberg school holidays.')+'</p>')):(riverSchedule?riverSchedule():'<div class="scene-highlight scene-season"><p>'+t('Nächste Öffnung','Следующее открытие','Next opening')+'</p><strong>'+t('Sommer 2027','Лето 2027','Summer 2027')+'</strong><p>'+t('Genaues Datum noch nicht veröffentlicht.','Точная дата пока не объявлена.','Exact date not yet published.')+'</p></div>')
 }else if(part==='price'){
  if(hot)body=priceForDate(key)+thermePrices(t,link,shopBtn)
  else{
   const head=t('Online / Kasse','Онлайн / касса','Online / gate')
   const money=n=>n.toFixed(2).replace('.',',')+' €',online=rates('rhein',false,true),gate=rates('rhein');
   const rows=[[t('Erwachsene · Tageskarte','Взрослые · на день','Adult · day pass'),money(online[0])+' / '+money(gate[0])],[t('Ermässigt · Tageskarte','Льготный · на день','Reduced · day pass'),money(online[1])+' / '+money(gate[1])]]
   body=priceForDate(key)+'<div class="scene-highlight scene-fare"><p>'+rows[0][0]+'</p><strong>'+rows[0][1]+'</strong><p>'+head+'</p></div>'+
   section(t('Weitere Preise für 2027','Другие цены на 2027 год','Other published 2027 prices'),'<dl class="venue-list scene-fare-list">'+rows.slice(1).map(([n,v])=>'<div><dt>'+n+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><div class="actions">'+shopBtn+'</div>')
  }

 }else if(part==='classes'){
  const features=hot?[[t('Thermalwasser','Термальная вода','Thermal water'),t('34 °C warmes Aussenbecken und Panoramabecken.','Открытый термальный бассейн 34 °C и панорамный бассейн.','34 °C outdoor thermal pool and a panoramic pool.')],[t('Sauna','Сауна','Sauna'),t('Ruhe und Abkühlung am Bodensee.','Отдых и прохлада у Боденского озера.','Relax and cool down by Lake Constance.')],[t('Salzraum','Соляная комната','Salt room'),t('Separat reservieren. Thermen- oder Saunaeintritt erforderlich.','Отдельная запись. Нужен билет в термы или сауну.','Book separately. Thermal bath or sauna admission required.'),link('https://shop.konstanzer-baeder.de/de/salzraum',t('Salzraum reservieren','Записаться в соляную комнату','Reserve the salt room'),'btn')]]:[[t('Baden im Seerhein','Купание в Зеерайне','Swim in the Seerhein'),t('Naturbad am Fluss mit Liegewiese und Altstadtblick.','Бассейн на реке с лужайкой и видом на старый город.','Riverside swimming with a lawn and views of the old town.')],[t('Für Familien','Семьям','For families'),t('Beschattetes Kinderbecken und Spielplatz.','Детский бассейн с навесом и площадка.','Shaded children’s pool and playground.')],[t('Am Ufer','На берегу','By the water'),t('Tischtennis und die benachbarte Rheinterrasse.','Настольный теннис и ресторан Rheinterrasse рядом.','Table tennis and the nearby Rheinterrasse restaurant.')]]
  body=features.map(([h,b,c])=>section(h,'<p>'+b+'</p>'+(c?'<div class="actions">'+c+'</div>':''))).join('')+dinerCard(key,t,go)
 }else if(part==='route'){
  body=directionsPanel(key)
 }
 return '<article class="venue-page '+(part==='home'?'venue-landing':'page scene-page')+'">'+
 (part==='home'?'':'<header class="scene-title"><p>'+v.name+'</p><h1>'+(part==='food'?foodTitle(t):({times:t('Öffnungszeiten','Часы работы','Opening hours'),price:t('Preise','Цены','Prices'),classes:t('Bad entdecken','О бассейне','Explore'),route:t('Anfahrt','Проезд','Directions')})[part])+'</h1></header>')+body+'</article>'

}
return {setManaged,managedHours,changes,rates,notes,noteMarkup,hasRates,rheinHours,rheinDates,rheinKnown,contacts,locations,historyCard,historyPage,thermeHours,saunaDay,saunaEligibility,kind,hub,overviewCopy,moreLinks,navigation,render,dining,foodTitle,foodRoute}
})()
