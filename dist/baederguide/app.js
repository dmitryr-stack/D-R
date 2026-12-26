const verticalUI=()=>window.matchMedia('(max-width:860px),(pointer:coarse)')
const $=q=>document.querySelector(q),app=$('#app')
const paths={
home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
times:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 6v6l4 2',
price:'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6z M15 5v2m0 4v2m0 4v2',
classes:'M2 16q2.5 2 5 0t5 0t5 0t5 0M2 20q2.5 2 5 0t5 0t5 0t5 0M4 13l7-6-4-3-4 2m4 5 5 4m6-10a3 3 0 1 1-.01 0',
plan:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0'}
paths.route=paths.pin
paths.wave='M2 7q2.5 2 5 0t5 0t5 0t5 0M2 12q2.5 2 5 0t5 0t5 0t5 0M2 17q2.5 2 5 0t5 0t5 0t5 0'
paths.phone='M6 3H4Q2 3 3 8Q6 19 17 21Q21 22 21 19V16L16 14L14 16Q10 14 8 10L10 8L8 3Z'
paths.bus='M5 18V5Q5 3 8 3H16Q19 3 19 5V18ZM5 12H19M8 15H9M15 15H16M7 18V21M17 18V21'
paths.car='M4 13l1.5-5A2 2 0 0 1 7.5 6h9a2 2 0 0 1 2 2L20 13M4 13h16v6H4zM6 19v2m12-2v2M7.5 16h1m7 0h1'
paths.locate='M12 2v3m0 14v3M2 12h3m14 0h3m-10 7a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm0-4a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
paths.familyPass='M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-3 4v-1a3 3 0 0 1 6 0v1m4-4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm2 4v-1a2 2 0 0 0-3-1.6'
paths.mail='M3 5H21V19H3ZM3 6L12 13L21 6'
const icon=k=>'<svg data-symbol="'+k+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
// Hand-drawn line pictograms for the visitor dock. Text labels stay visible.
Object.assign(paths,{
 dockSchwak:'M3 19q2 1.5 4 0t4 0 4 0 4 0 3 0M5 15V4h5c0 5 4 8 10 8v3M5 8h4m-4 4h3',
 dockTherme:'M3 17q2 1.7 4 0t4 0 4 0 4 0 3 0M3 21q2 1.7 4 0t4 0 4 0 4 0 3 0M8 13c-3-3 3-4 0-7m4 7c-3-4 3-5 0-10m4 10c-3-3 3-4 0-7',
 dockRhein:'M3 17q2 1.7 4 0t4 0 4 0 4 0 3 0M3 21q2 1.7 4 0t4 0 4 0 4 0 3 0M7 13a5 5 0 0 1 10 0M12 3v2M4.6 6.6 6 8m12 0 1.4-1.4',
 dockTimes:'M4 6q0-2 2-2h12q2 0 2 2v13q0 2-2 2H6q-2 0-2-2zm4-4v4m8-4v4M4 9h16m-12 5h2m4 0h2m-8 3h2',
 dockPrice:'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zm11 0v2m0 2v2m0 2v2',
 dockClasses:'M3 16q2 1.5 4 0t4 0 4 0 4 0 3 0M3 20q2 1.5 4 0t4 0 4 0 4 0 3 0M6 13l4-4 5 3m-5-3-2-2m10-1a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 dockProfile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-8 9v-1a8 8 0 0 1 16 0v1z',
 dockRoute:'M5 19h8a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h5M5 21a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm13-6s-3-4-3-6a3 3 0 1 1 6 0c0 2-3 6-3 6zm0-6h.01'
})
const dockItem=(venue,tab,label)=>'<span class="dock-icon">'+icon(tab==='home'?({schwak:'dockSchwak',therme:'dockTherme',rhein:'dockRhein'})[venue]:({times:'dockTimes',price:'dockPrice',classes:'dockClasses',route:'dockRoute',profile:'dockProfile',contact:'phone'})[tab])+'</span><span class="dock-label">'+label+'</span>'
const official='https://www.schwaketenbad.de/',shop='https://shop.konstanzer-baeder.de/de/',tickets=shop+'online-tickets-2',courses=shop+'kurse-und-events-schwaketenbad'
const read=k=>{try{return JSON.parse(localStorage.getItem('swk.'+k))}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem('swk.'+k,JSON.stringify(v));return true}catch{return false}}
const languageOptions=[['de','Deutsch'],['en','English'],['ru','Русский']]
const supportedLanguage=value=>languageOptions.some(([code])=>code===value)
const isOverview=p=>['venues','home','therme','rhein'].includes(p)
function initialLanguage(saved,legacyRussian){
 return supportedLanguage(saved)?saved:saved==null&&legacyRussian===true?'ru':'de'
}
const linkLang=typeof location==='undefined'?null:new URLSearchParams(location.search).get('lang')
let language=supportedLanguage(linkLang)?linkLang:initialLanguage(read('language'),read('ru'))
const t=(de,ru,en)=>language==='en'?en:language==='ru'?ru:de
const link=(url,txt,cls='link')=>'<a class="'+cls+'" href="'+url+'" target="_blank" rel="noopener noreferrer">'+txt+'</a>'
const buy=(cls='')=>link(tickets,icon('price')+t('Tickets kaufen','Купить билет',"Buy tickets"),'btn '+cls)
const go=(page,str,cls='btn light')=>'<a class="'+cls+'" href="#'+page+'">'+str+'</a>'
const localTime=new Intl.DateTimeFormat('sv-SE',{
 timeZone:'Europe/Berlin',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'
})
function berlin(moment=new Date()){
 const d=Object.fromEntries(localTime.formatToParts(moment).map(p=>[p.type,p.value]))
 return {day:d.year+'-'+d.month+'-'+d.day,m:Number(d.hour)*60+Number(d.minute),seconds:Number(d.second)}
}
// Opening and closing hours in Konstanz always fall after the 02:00/03:00 DST switch.
function localInstant(day,minutes){
 const utc=Date.parse(day+'T00:00:00Z')+minutes*60000
 const local=berlin(new Date(utc))
 const offset=(Date.parse(local.day+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/60000+local.m-minutes
 return utc-offset*60000
}
const plus=(day,n)=>new Date(Date.parse(day+'T12:00Z')+86400000*n).toISOString().slice(0,10)
const fmt=(day,long=false)=>new Date(day+'T12:00Z').toLocaleDateString(language==='en'?'en-GB':language,{timeZone:'Europe/Berlin',weekday:long?'long':'short',day:'numeric',month:long?'long':'short'})
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const special={'2026-12-14':[9,17],'2026-12-24':[9,14],'2026-12-25':[0,0],'2026-12-26':[10,18],'2026-12-31':[9,14],'2027-01-01':[10,18]}
function hours(day){
 let y=+day.slice(0,4),dw=new Date(day+'T12:00Z').getUTCDay()
 let a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451)
 let easter=plus(y+'-03-01',21+h+l-7*m)
 let holiday=['01-01','01-06','05-01','10-03','11-01','12-25','12-26'].includes(day.slice(5))||[-2,1,39,50,60].some(n=>plus(easter,n)===day)
 let weekend=holiday||dw===0||dw===6
 let [start,end]=special[day]||((holiday||!dw)?[9,20]:[dw>=2&&dw<=4?7:9,21])
 const managed=venues.managedHours('schwak',day);
 const [opens,closes]=managed??[start*60,end*60];
 return {open:opens,end:closes,last:closes-60,water:closes-20,weekend,holiday,exception:day in special||!!managed,day}
}
const range=h=>h.end?clock(h.open)+' – '+clock(h.end):t('Geschlossen','Закрыто',"Closed")
const cutoffs=h=>h.end?t('Letzter Einlass ','Вход до ',"Last entry ")+clock(h.last)+'<i></i>'+t('Badeschluss ','В воде до ',"Leave the water by ")+clock(h.water):t('Heute kein Badebetrieb','Сегодня бассейн закрыт',"Closed today")
const navData=()=>({home:t('Übersicht','Обзор',"Overview"),times:t('Zeiten','Часы',"Hours"),price:t('Preise','Цены',"Prices"),classes:t('Kurse','Курсы','Courses'),route:t('Anfahrt','Проезд',"Directions"),profile:t('Profil','Профиль','Profile'),contact:t("Kontakt","Контакты","Contact")})
const mainNav=()=>Object.entries(navData()).filter(([k])=>k!=='contact')
const navTarget=p=>p==='contact'?'route':p==='plan'||p==='wallet'?'profile':p==='pass'?'price':['family','pool','food','history'].includes(p)?'home':p?.replace(/-contact$/,'-route').replace(/^(therme|rhein)-(?:food|history)$/,'$1')
const dockShort=(id,label)=>['home','therme','rhein'].includes(id)?t('Start','Обзор','Home'):id==='route'||id.endsWith('-route')?t('Anfahrt','Путь','Route'):label
const specialLabel=()=>t('Sonderöffnungszeiten','Особые часы работы','Special opening hours')
const closedLabel=()=>t('Geschlossen','Закрыто','Closed')
const dateButton=(d,selected,status,attr)=>{
 const weekday=new Date(d+'T12:00Z').toLocaleDateString(language,{weekday:'short',timeZone:'Europe/Berlin'}).replace('.','')
 const label=fmt(d,true)+(status==='closed'?' · '+closedLabel():status==='special'?' · '+specialLabel():'')
 return '<button '+attr+'="'+d+'" data-hours-status="'+status+'" aria-label="'+label+'" aria-pressed="'+(d===selected)+'"><small>'+weekday+'</small><b>'+d.slice(-2)+'</b></button>'
}
const hoursLegend=states=>states.some(s=>s!=='regular')?'<p class="hours-legend">'+(states.includes('special')?'<span data-hours-status="special">'+specialLabel()+'</span>':'')+(states.includes('closed')?'<span data-hours-status="closed">'+closedLabel()+'</span>':'')+'</p>':''
const titles=()=>({profile:navData().profile,contact:navData().contact,food:venues.foodTitle(t),times:t('Öffnungszeiten','Часы работы',"Opening hours"),price:t('Preisrechner','Расчёт цены',"Ticket calculator"),classes:t('Kurse & Anmeldung','Запись на курсы',"Courses & booking"),plan:t('Besuch planen','План визита',"Plan a visit"),pool:t('Das Bad entdecken','Что есть в бассейне',"Explore the pools"),family:t('Für Familien','С детьми',"For families"),route:t('Anfahrt','Как добраться',"Directions"),wallet:t('Tickets','Билеты',"Tickets"),pass:t('Familienbäderpass','Семейный абонемент',"Family season pass")})
const page=()=>(location.hash==='#compare'||location.hash.startsWith('#compare/'))?'venues':location.hash.slice(1)||'venues'
function dailyClock(moment){
 const now=berlin(moment),today=hours(now.day)
 const open=now.m>=today.open && now.m<today.end
 let targetDay=now.day, targetMinute=today.end
 if(!open){
  let next=today
  if(!next.end||now.m>=next.open){
   do{targetDay=plus(targetDay,1);next=hours(targetDay)}while(!next.end)
  }
  targetMinute=next.open
 }
 const left=Math.max(0,Math.ceil((localInstant(targetDay,targetMinute)-moment.getTime())/1000))
 const remaining=clock(Math.floor(left/60))+':'+String(left%60).padStart(2,'0')
 return {now,today,open,targetDay,targetMinute,remaining}
}
// Overview screens always start with tomorrow in Konstanz, even when today's
// pool is still open. Skip a whole closed date and honor local DST.
function upcomingOpening(moment,lookup){
 const today=berlin(moment).day
 for(let days=1;days<=365;days++){
  const day=plus(today,days),[start,end]=lookup(day)
  if(end>start)return {day,days,start,end,left:Math.max(0,Math.ceil((localInstant(day,start)-moment.getTime())/1000))}
 }
 return null
}
const schwakSchedule=day=>{const h=hours(day);return [h.open,h.end]}
function openingLabel(opening){
 if(!opening)return t('Termin noch offen','Дата пока не объявлена','Date pending')
 const day=opening.days===1?t('Morgen','Завтра','Tomorrow'):fmt(opening.day)
 return day+' · '+clock(opening.start)
}
function home(){
 return '<section class="today pool-entry"><div class="face">'+venues.overviewCopy('schwak',t)+
 overviewBrief(openingPanel(),venues.noteMarkup('schwak',berlin().day))+'</div></section>'
}
function overviewBrief(status,note=''){
 return '<div class="overview-stack"><section class="overview-brief" aria-label="'+t('Heute im Überblick','Сегодня','Today at a glance')+'">'+status+note+overviewFacts()+'</section><button id="compareOpen" class="overview-compare" type="button" aria-haspopup="dialog">'+icon('price')+'<span>'+t('Bäder vergleichen','Сравнить бассейны','Compare pools')+'</span><span class="overview-arrow" aria-hidden="true">›</span></button></div>'
}
function overviewFacts(){
 return '<div class="overview-facts"><div><span>'+t('Öffnungszeiten heute','Часы работы сегодня','Opening hours today')+'</span><strong data-facility-hours></strong></div><div><span data-facility-rate-label></span><strong data-facility-rate></strong></div></div>'
}
function openingPanel(){
 return '<div class="deadline venue-deadline next-opening" id="next-opening"><div><div class="timerCaption">'+icon('times')+'<span id="next-caption"></span>'+'</div><div id="next-open-target"></div><div id="next-open-hours" hidden></div></div><time id="next-open-remain" aria-live="off"></time></div>'
}
function liveState(moment,key){
 const now=berlin(moment),lookup=key==='therme'?venues.thermeHours:key==='rhein'?venues.rheinHours:schwakSchedule
 const [start,end]=lookup(now.day)
 const open=now.m>=start&&now.m<end
 const rheinDay=key==='rhein'?venues.rheinDates().find(d=>d>now.day&&lookup(d)[1]>lookup(d)[0]):null
 const rheinNext=rheinDay?{day:rheinDay,start:lookup(rheinDay)[0],end:lookup(rheinDay)[1],days:Math.round((Date.parse(rheinDay+'T12:00Z')-Date.parse(now.day+'T12:00Z'))/86400000)}:null
 const next=end>now.m?{day:now.day,start,end,days:0}:key==='rhein'?rheinNext:upcomingOpening(moment,lookup)
 if(!next)return null
 const target=open?end:next.start
 const left=Math.max(0,Math.ceil((localInstant(next.day,target)-moment.getTime())/1000))
 const when=open?t('Laut Plan bis','По расписанию до','Scheduled until'):!next.days?t('Heute ab','Сегодня с','Today from'):next.days===1?t('Morgen','Завтра','Tomorrow'):fmt(next.day)
 return {open,label:when+' '+clock(target),hours:clock(next.start)+'–'+clock(next.end),late:open&&key!=='rhein'&&now.m>=end-60,left:clock(Math.floor(left/60))+':'+String(left%60).padStart(2,'0')}
}
let lastHubMinute,lastOverviewFacts
function paintClock(moment=new Date(),forceFacts=true){
 const hub=document.body.dataset.view==='venues'
 if(!hub&&!visitorClockPolicy(flow?.key,flow?.active||page(),phoneSections.matches).overview)return
 const now=berlin(moment)
 const put=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value}
 if(hub){
  const minute=now.day+':'+now.m
  if(lastHubMinute===minute)return
  lastHubMinute=minute
  for(const key of ['schwak','therme','rhein']){
   const state=liveState(moment,key),badge=$('[data-hub-opening="'+key+'"]')
   if(!badge)continue
   badge.dataset.active=state?.open&&!state.late?'yes':'no'
   badge.textContent=state?(state.late?t('Einlass laut Plan beendet','Вход по расписанию закрыт','Scheduled entry closed'):state.label):key==='rhein'?t('Sommer 2027','Лето 2027','Summer 2027'):openingLabel(null)
   const schedule=key==='therme'?venues.thermeHours(now.day):key==='rhein'?venues.rheinHours(now.day):schwakSchedule(now.day);
   const hoursText=schedule[1]>schedule[0]?schedule.map(clock).join('–'):key==='rhein'&&!venues.rheinKnown(now.day)?t('Saisonöffnung noch offen','Дата начала сезона уточняется','Season opening pending'):t('Geschlossen','Закрыто','Closed');
   const todayHours=$('[data-hub-hours="'+key+'"]');if(todayHours)todayHours.textContent=t('Heute','Сегодня','Today')+' · '+hoursText;
   const todayRate=$('[data-hub-price="'+key+'"]');if(todayRate){const [adult]=venues.rates(key,hours(now.day).weekend,false,now.day);todayRate.textContent=(venues.hasRates(key)||venues.changes(key,now.day)?.prices?t('Demo-Richtpreis Erw.','Демо-цена, взрослый','Demo indicative adult price'):t('Richtpreis Erw.','Ориентир, взрослый','Indicative adult price'))+' · '+(key==='rhein'?t('Tag','День','Day'):t('3 Std.','3 часа','3 h'))+' '+euro(adult);}

  }
  return
 }
 const key=document.body.dataset.venue,overviewHours=$('[data-facility-hours]'),factsStamp=key+':'+now.day+':'+language
 if(overviewHours&&(forceFacts||lastOverviewFacts!==factsStamp)){
  lastOverviewFacts=factsStamp;
  const schedule=key==='therme'?venues.thermeHours(now.day):key==='rhein'?venues.rheinHours(now.day):schwakSchedule(now.day);
  const hh=schedule[1]>schedule[0]?schedule.map(clock).join('–'):key==='rhein'&&!venues.rheinKnown(now.day)?t('Termin offen','Дата уточняется','Date pending'):t('Geschlossen','Закрыто','Closed');
  if(overviewHours.textContent!==hh)overviewHours.textContent=hh;
  const rate=$('[data-facility-rate]'),label=$('[data-facility-rate-label]');
  const [adult]=venues.rates(key,hours(now.day).weekend,false,now.day),value=euro(adult);
  if(rate.textContent!==value)rate.textContent=value;
  const rateLabel=(venues.hasRates(key)||venues.changes(key,now.day)?.prices?t('Demo-Richtpreis Erw.','Демо-цена, взрослый','Demo indicative adult price'):t('Richtpreis Erw.','Ориентир, взрослый','Indicative adult price'))+' · '+(key==='rhein'?t('Tag','День','Day'):t('3 Std.','3 часа','3 h'));
  if(label.textContent!==rateLabel)label.textContent=rateLabel;
 }
 if(!$('#next-opening'))return
 const state=liveState(moment,document.body.dataset.venue)
 if(!state){
  put('#next-caption',t('Nächste Öffnung','Следующее открытие','Next opening'))
  put('#next-open-target',openingLabel(null))
  put('#next-open-remain','')
  const note=$('#next-open-hours');if(note)note.hidden=true
  return
 }
 put('#next-caption',state.open?t('Schließung laut Plan','Закрытие по расписанию','Scheduled closing'):t('Öffnung laut Plan','Открытие по расписанию','Scheduled opening'))
 put('#next-open-target',state.label)
 const entryNotice=$('#next-open-hours')
 if(entryNotice)entryNotice.hidden=!state.late
 if(state.late)put('#next-open-hours',t('Einlass laut Plan beendet','Вход по расписанию закрыт','Scheduled entry closed'))
 put('#next-open-remain',state.left)
 for(const copy of document.querySelectorAll('#sideMenu [data-clock]')){
  const node=document.getElementById(copy.dataset.clock)
  if(!node)continue
  if(node.textContent!==copy.textContent)copy.textContent=node.textContent
  copy.hidden=node.hidden
 }
}
function validSavedVisit(v){
 if(!v||typeof v!=='object'||typeof v.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||!Number.isFinite(Date.parse(v.date))||plus(v.date,0)!==v.date)return null
 const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
 if(!bounded(v.arrival,0,1439)||!bounded(v.end,v.arrival+1,1440)||!bounded(v.duration,0,2)||!bounded(v.adults,0,20)||!bounded(v.discount,0,20)||v.adults+v.discount<1||!Number.isFinite(v.price)||v.price<0)return null
 return {date:v.date,arrival:v.arrival,end:v.end,duration:v.duration,adults:v.adults,discount:v.discount,price:v.price}
}
let date=berlin().day,duration=1,adults=1,discount=0,family=false,group=1,lastCourseGroup=1,arrival=null,stored=validSavedVisit(read('plan')),notice=''
function dayPick(label=t('Besuchstag','Дата визита',"Visit date"),id='day'){
 return '<label class="line"><b>'+label+'</b><input type="date" id="'+id+'" min="'+berlin().day+'" max="'+plus(berlin().day,365)+'" value="'+date+'"></label>'
}
let guide
const fold=(title,body)=>'<details class="fold"><summary>'+title+'</summary><div>'+body+'</div></details>'
const metric=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>'
function nextDay(day){
 do{day=plus(day,1)}while(!hours(day).end)
 return day
}
let spaDate=berlin().day,riverDate=berlin().day
function riverSchedule(compact=false){
 const today=berlin().day;
 if(riverDate<today)riverDate=today;
 const day=compact?(venues.rheinDates().find(d=>d>=today&&venues.rheinHours(d)[1])??today):riverDate;
 const [start,end]=venues.rheinHours(day);
 const hint=t('Genaues Datum noch nicht veröffentlicht.','Точная дата пока не объявлена.','Exact date not yet published.');
 const picker=compact?'':'<label>'+t('Besuchstag','Дата визита','Visit date')+'<input id="riverDate" type="date" min="'+today+'" max="'+plus(today,365)+'" value="'+day+'"></label>';
 const status=end?clock(start)+'–'+clock(end):venues.rheinKnown(day)?closedLabel():compact?t('Sommer 2027','Лето 2027','Summer 2027'):hint;
 return '<section class="panel venue-panel season-panel">'+picker+(!compact||venues.rheinKnown(day)?'<p>'+fmt(day,true)+'</p>':'')+'<strong>'+status+'</strong>'+venues.noteMarkup('rhein',day)+'</section>';
}
function priceForDate(key){
 const d=key==='therme'?spaDate:riverDate;
 const selected='<p class="selected-day"><strong>'+t('Besuchstag','Дата визита','Visit date')+' · '+fmt(d,true)+'</strong>'+go(key+'-times',t('Datum ändern','Изменить дату','Change date'),'btn light')+'</p>';
 const source='<p class="hint">'+link(venues.locations[key].hours,t('Offizielle Zeiten & Preise prüfen','Проверить официальные часы и цены','Check official hours & prices'),'visitor-note-link')+'</p>';
 const span=key==='therme'?venues.thermeHours(d):venues.rheinHours(d);
 const note=venues.noteMarkup(key,d);
 if(span[1]<=span[0])return '<section class="panel venue-panel">'+selected+'<p class="hint">'+(key==='rhein'&&!venues.rheinKnown(d)?t('Für dieses Datum ist noch keine Öffnung bestätigt.','Открытие на эту дату ещё не подтверждено.','Opening is not yet confirmed for this date.'):t('Laut Plan geschlossen.','По расписанию закрыто.','Scheduled closed.'))+'</p>'+note+source+'</section>';
 const [adult,child]=venues.rates(key,hours(d).weekend,false,d),[onlineAdult,onlineChild]=venues.rates(key,false,true,d);
 const wording=key==='rhein'?t('Tageskarte · Kasse','Дневной билет · касса','Day pass · gate'):t('3 Std.','3 часа','3 h');
 const demo=venues.hasRates(key)||venues.changes(key,d)?.prices;
 return '<section class="panel venue-panel">'+selected+'<h2>'+(demo?t('Demo-Richtpreis','Ориентировочная демо-цена','Demo indicative price'):t('Richtpreis','Ориентировочная цена','Indicative price'))+' · '+wording+'</h2><p>'+t('Erwachsene','Взрослые','Adults')+' '+euro(adult)+' · '+t('Ermäßigt','Льготный','Reduced')+' '+euro(child)+'</p>'+(key==='rhein'?'<p>Online · '+euro(onlineAdult)+' / '+euro(onlineChild)+'</p>':'')+note+source+'</section>';

}
function thermalSchedule(){
 const today=berlin().day
 if(spaDate<today)spaDate=today
 const bath=venues.thermeHours(spaDate),sauna=venues.thermeHours(spaDate,true)
 const spaStatus=d=>venues.thermeHours(d)[0]!==540||venues.thermeHours(d)[1]!==1320||venues.thermeHours(d,true)[0]!==600||venues.thermeHours(d,true)[1]!==1320?'special':'regular'
 const specialDay=spaStatus(spaDate)==='special'
 const start=spaDate>plus(today,6)?(spaDate>plus(today,359)?plus(today,359):spaDate):today
 const week=Array.from({length:7},(_,i)=>plus(start,i))
 const slot=(title,range)=>!range[1]?'<div><h3>'+title+'</h3><strong>'+closedLabel()+'</strong></div>':'<div><h3>'+title+'</h3><strong>'+range.map(clock).join('–')+'</strong><p>'+t('Einlass bis','Вход до','Last entry')+' <b>'+clock(range[1]-60)+'</b></p><p>'+t('Verlassen bis','Выйти до','Leave by')+' <b>'+clock(range[1]-20)+'</b></p></div>'
 const rule=venues.saunaDay(spaDate,hours(spaDate).holiday)
 const saunaNotice=rule==='exception'?t('An diesem Dienstag keine Damensauna-Regel: Schulferien oder Feiertag.','На выбранную дату правило женской сауны не действует: каникулы или праздник.','The women-only rule does not apply on this school holiday or public holiday.'):rule==='women'?t('An diesem Dienstag ist Damensauna.','В этот вторник сауна только для женщин.','This Tuesday is women-only in the sauna.'):t('Dienstags Damensauna, ausgenommen Feiertage und Schulferien in Baden-Württemberg.','По вторникам сауна только для женщин, кроме праздников и школьных каникул в Баден-Вюртемберге.','Tuesday is women-only in the sauna, except public holidays and Baden-Württemberg school holidays.')
 return '<section class="spa-calendar"><label>'+t('Besuchstag','Дата визита','Visit date')+'<input id="spaDate" type="date" min="'+today+'" max="'+plus(today,365)+'" value="'+spaDate+'"></label>'+
 '<div class="spa-days week" aria-label="'+t('Wochenübersicht','Часы на неделю','Weekly hours')+'">'+week.map(d=>dateButton(d,spaDate,spaStatus(d),'data-spa')).join('')+'</div>'+hoursLegend(week.map(spaStatus))+
 '<div class="spa-note">'+fmt(spaDate,true)+(specialDay?' · '+t('Sonderzeiten','Особые часы','Special hours'):'')+'</div>'+
 '<div class="spa-slots">'+slot(t('Thermalbad','Термы','Thermal baths'),bath)+slot(t('Sauna','Сауна','Sauna'),sauna)+'</div>'+
 venues.noteMarkup('therme',spaDate)+'<p class="sauna-note" data-tuesday="'+(rule==='women')+'">'+saunaNotice+'</p>'+
 '<p>'+t('Freibad bis Frühjahr 2027 geschlossen.','Открытый бассейн закрыт до весны 2027 года.','The outdoor lido is closed until spring 2027.')+'</p></section>'
}
function times(){
 const h=hours(date),today=berlin().day
 const start=date>plus(today,6)?(date>plus(today,359)?plus(today,359):date):today
 const week=Array.from({length:7},(_,i)=>plus(start,i))
 const status=d=>{const time=hours(d);return !time.end?'closed':time.exception?'special':'regular'}
 const entry=h.end&&(date!==today||berlin().m<h.last)
 const next=nextDay(date)
 return '<section class="panel timetable">'+dayPick(t('Wochenübersicht','Часы на неделю',"Weekly hours"))+'<div class="week">'+week.map(d=>dateButton(d,date,status(d),'data-date')).join('')+'</div>'+hoursLegend(week.map(status))+
 '<div class="hoursLine"><span>'+fmt(date)+(h.exception&&h.end?' · '+t('Sonderzeiten','Особый график',"Special hours"):'')+'</span><b>'+range(h)+'</b></div>'+
 (h.end?'<div class="metrics">'+metric(t('Letzter Einlass','Вход до',"Last entry"),clock(h.last))+metric(t('Badeschluss','В воде до',"Leave the water by"),clock(h.water))+'</div>':'')+
 venues.noteMarkup('schwak',date)+(entry?'':'<button class="btn nextDate" data-date="'+next+'">'+t('Nächster Einlass','Ближайший вход',"Next entry")+' · '+fmt(next)+' '+clock(hours(next).open)+'</button>')+'</section>'
}
const rowActions=html=>'<div class="actions">'+html+'</div>'
function ticketUrl(d,a,c,isFamily){
 if(isFamily&&a&&a<=2&&c&&d)return shop+(d===1?'schwaketenbad-3-std-familie':'schwaketenbad-tageseintritt-familie')
 if(a&&c)return tickets
 return shop+['15-std-','3-std-','tageskarte-'][d]+(a?'erwachsene':'erm%C3%A4%C3%9Figte')
}
function adultPassOffer(day){
 if(day<'2026-12-14'||day>'2026-12-31')return ''
 return '<section class="panel adult-pass-offer" aria-labelledby="annual-offer-title"><div class="adult-pass-head"><span class="adult-pass-icon">'+icon('familyPass')+'</span><div><h2 id="annual-offer-title">'+t('Jahrespass für Erwachsene','Годовой абонемент для взрослых','Adult annual pass')+'</h2><p>'+t('Weihnachtsaktion bis 31.12.2026','Рождественская акция до 31.12.2026','Christmas offer through 31 Dec 2026')+'</p></div></div>'+
 '<div class="adult-pass-amount"><strong>349 €</strong><s>435 €</s></div><p class="visitor-note adult-pass-terms">'+t('Das Angebot gilt für den Erwachsenen-Bäderpass, nicht als Familienpreis. Gutschein innerhalb eines Jahres an der Kasse einlösen.','Это цена взрослого абонемента, не семейного. Ваучер можно обменять на абонемент в кассе в течение года.','This is the adult pass offer, not the family rate. Redeem the voucher at the counter within one year.')+'</p>'+
 '<button type="button" class="copyDeal" id="copyDeal">WEIHNACHTEN26 · '+t('Kopieren','Копировать','Copy')+'</button></section>'
}
function paymentInfo(){
 return '<p class="visitor-note payment-note"><b>'+t('Rabatte & Bezahlung','Скидки и оплата','Discounts & payment')+':</b> '+t('Unter 6 frei. Freier Eintritt am Geburtstag mit Ausweis; Konstanzer Sozialpass −50 % auf Einzeleintritte (aufgerundet). An der Kasse bar oder mit Karte. Zeitkarten: +1 € je angefangene 30 Min.','До 6 лет бесплатно. В день рождения вход бесплатный по документу, с Konstanzer Sozialpass скидка 50 % на разовый вход (с округлением). В кассе наличные или карта. Сверх времени: +1 € за каждые начатые 30 мин.','Free for under 6s. Free on your birthday with ID; 50% off single admissions with a Konstanz social pass (rounded up). Pay by cash or card. Timed tickets: €1 per additional half hour or part thereof.')+'</p>'
}
function price(h,d=duration,useFamily=family, adultsCount=adults,childrenCount=discount){return calcAdmission(h,d,useFamily,adultsCount,childrenCount)}
function calcAdmission(h,d,useFamily,adults,discount){
 if(d===1&&(!useFamily||!adults||adults>2||!discount)){
  const [a,c]=venues.rates('schwak',h.weekend,false,h.day);
  return (Math.round(a*100)*adults+Math.round(c*100)*discount)/100;
 }
 let fee=h.weekend?1:0
 if(useFamily&&adults>=1&&adults<=2&&discount&&d){
 let n=(adults-1)*2+Math.min(discount,2)-1
 return [[13.2,19.2,20.4,26.4],[16.4,24,25.2,32.8]][d-1][n]+fee*(adults+Math.min(discount,2))}
 return adults*([6.5,9,11][d]+fee)+discount*([5,7.5,9.5][d]+fee)
}
const euro=x=>language==='en'?'€'+x.toFixed(2):x.toFixed(2).replace('.',',')+' €'
const labels=()=>[t('1,5 Stunden','1,5 часа',"90 min"),t('3 Stunden','3 часа',"3 hours"),t('Tageskarte','Весь день',"Full day")]
function step(key,val,name){
 return '<div class="line row"><b>'+name+'</b><div class="steps">'+[-1,0,1].map(n=>n?'<button aria-label="'+name+(n>0?' +':' −')+'" data-key="'+key+'" data-step="'+n+'" '+((n===-1&&(!val||adults+discount<=1))||(val>=20&&n===1)?'disabled':'')+'>'+(n===1?'+':'−')+'</button>':'<b>'+val+'</b>').join('')+'</div></div>'
}
const seg=(key,values,i)=>'<div class="seg">'+values.map((name,j)=>'<button data-'+key+'="'+j+'" class="'+(j===i?'chosen':'')+'" aria-pressed="'+(j===i)+'">'+name+'</button>').join('')+'</div>'
function familyPassTile(){
 const name=t('Familienbäderpass','Семейный абонемент','Family season pass')
 return go('pass','<span class="family-pass-icon">'+icon('familyPass')+'</span><span><b>'+name+'</b><small>'+t('Jahrespass für Familien vergleichen','Сравнить годовой абонемент с разовыми визитами','Compare a family annual pass with single visits')+'</small></span>','family-pass-tile')
}
function calculator(plan){
 const featured=plan?'':familyPassTile(),pay=plan?'':paymentInfo()
 let h=hours(date),first=h.open
 if(date===berlin().day)first=Math.max(first,Math.ceil(berlin().m/5)*5)
 let can=first<h.last, familyOK=adults>0&&adults<=2&&discount&&duration
 if(arrival===null||arrival<first||arrival>=h.last)arrival=first
 let out='<div class="panel calculator">'+(plan?dayPick(undefined,'day'):'<p class="selected-day"><strong>'+t('Besuchstag','Дата визита','Visit date')+' · '+fmt(date,true)+'</strong>'+go('times',t('Datum ändern','Изменить дату','Change date'),'btn light')+'</p>')+'<p class="hint">'+fmt(date,true)+' · '+range(h)+'</p>'+venues.noteMarkup('schwak',date)+'<p class="hint">'+t('Unverbindliche Demo-Berechnung. Aktuelle Preise und Zeiten beim Bad prüfen.','Демонстрационный расчёт. Актуальные цены и время уточняйте в бассейне.','Illustrative demo estimate. Check current prices and hours with the pool.')+' '+link(official+'zeiten-preise',t('Offizielle Zeiten & Preise','Официальные часы и цены','Official hours & prices'),'visitor-note-link')+'</p>'
 if(!h.end)return featured+out+'<button class="btn nextDate" data-date="'+nextDay(date)+'">'+t('Weiter · ','Выбрать · ',"Next · ")+fmt(nextDay(date))+'</button></div>'+pay
 if(plan&&!can)return out+'<p class="notice">'+t('Der Einlass ist für heute beendet.','Сегодня вход уже закрыт.',"Entry has closed for today.")+'</p><button class="btn" data-date="'+nextDay(date)+'">'+t('Weiter · ','Выбрать · ',"Next · ")+fmt(nextDay(date))+'</button></div>'
 if(plan)out+='<label class="line row"><b>'+t('Ankunft','Приход',"Arrival")+'</b><select id="arrival">'+Array.from({length:Math.ceil((h.last-first)/5)},(_,n)=>first+n*5).map(v=>'<option value="'+v+'" '+(v===arrival?'selected':'')+'>'+clock(v)+'</option>').join('')+'</select></label>'
 out+='<div class="fares">'+labels().map((label,i)=>'<button data-duration="'+i+'" aria-pressed="'+(duration===i)+'"><small>'+label+'</small><b>'+euro(price(h,i))+'</b></button>').join('')+'</div>'+step('adult',adults,t('Erwachsene','Взрослые',"Adults"))+step('discount',discount,t('Ermäßigte','Льготники',"Reduced"))
 if(familyOK)out+='<label class="check"><input type="checkbox" id="family" '+(family?'checked':'')+'>'+t('Familientarif für Eltern mit eigenen ermäßigungsberechtigten Kindern','Семейный тариф для родителей и своих детей с льготой',"Family rate for parents with their own eligible children")+'</label>'
 if(familyOK){
 out+='<p class="hint">'+t('Familienpreis: höchstens zwei ermäßigte Kinder werden berechnet.','В семейном тарифе оплачиваются максимум два ребёнка с льготой.','The family rate charges for at most two eligible children.')+'</p>'
 const saving=price(h,duration,false)-price(h,duration,true)
 if(saving>0)out+='<p class="benefit">'+(family?t('Ersparnis ','Экономия ',"You save "):t('Mit Familientarif sparen · ','Семейный тариф дешевле на ',"Family rate saves · "))+euro(saving)+'</p>'
 }
 let end=Math.min(h.end,arrival+[90,180,1440][duration])
 out+='<div class="total"><div class="line"><b>'+((familyOK&&family)?t('Familientarif','Семейный тариф',"Family rate"):t('Gesamtpreis','Итого',"Total"))+'</b><strong>'+euro(price(h))+'</strong></div><div class="muted">'+(h.weekend?t('Wochenende / Feiertag','Выходной или праздник',"Weekend or public holiday"):t('Montag bis Freitag','Будний день',"Weekday"))+'</div>'+(plan?'<p>'+t('Im Bad bis ','В комплексе до ',"Leave by ")+clock(end)+' · '+t('Becken bis spätestens ','В воде до ',"Leave the water by ")+clock(Math.min(end,h.water))+'</p>':'')+'</div>'
 if(plan&&duration<2&&end-arrival<[90,180][duration])out+='<p class="hint">'+t('Das Bad schließt vor Ende dieser Tarifdauer.','Бассейн закроется до окончания срока билета.',"The pool closes before this ticket expires.")+'</p>'
 const product=ticketUrl(duration,adults,discount,family)
 if(plan){
  out+=rowActions('<button class="btn" id="save">'+icon('plan')+t('Plan speichern','Сохранить план',"Save plan")+'</button>'+link(product,icon('price')+t('Zum Shop','К билетам',"Ticket shop"),'btn light'))
  out+='<p class="hint">'+(h.weekend?t('Aufpreis im Gesamtpreis enthalten. Im Shop gilt der Werktagspreis, die Differenz zahlst du vor Ort.','Доплата уже учтена. В магазине действует будний тариф, разницу оплачиваешь в кассе.',"The total includes the surcharge. Pay the weekday price online and the difference at the counter."):t('Unter 6 Jahren ohne Ticket. Menge im Shop wählen.','До 6 лет билет не нужен. Количество выбери в магазине.',"Under 6s need no ticket. Choose quantities in the shop."))+'</p>'
 }else{
  out+='<div class="checkout-line">'+link(tickets,icon('price')+t('Zum Ticketshop','К билетам','Ticket shop') ,'btn shop-link')+'</div>'
 }
 if(discount>0)out+='<p class="visitor-note">'+ t('Ermäßigt für Kinder von 6 bis 17 Jahren, Schüler, Vollzeitstudierende, Azubis, FSJ, BFD und Personen mit GdB ab 80.','Льготный тариф для детей 6–17 лет, школьников, студентов очной формы, учащихся Ausbildung, участников FSJ и BFD и людей с GdB от 80.',"Ages 6–17, school pupils, full-time students, apprentices, FSJ and BFD volunteers and people with a disability rating of 80 or above.")+'</p>'
 return featured+out+'</div>'+pay
}
function isPastVisit(v,now=berlin()){return v.date<now.day||v.date===now.day&&v.end<=now.m}
function visit(){
 let v=stored,past=v&&isPastVisit(v)
 return (notice?'<p role="status" class="notice">'+notice+'</p>':'')+(v?'<div class="panel"><h3>'+(past?t('Vergangener Besuch','Прошедший визит','Past visit'):t('Gespeicherter Besuch','Сохранённый визит',"Saved visit"))+'</h3><div class="line"><strong>'+fmt(v.date,true)+' '+v.date.slice(0,4)+'</strong><b>'+clock(v.arrival)+' – '+clock(v.end)+'</b></div><p>'+labels()[v.duration]+' · '+v.adults+' '+t('Erw.','взр.',"adult(s)")+' + '+v.discount+' '+t('erm.','льгот.',"reduced")+' · '+euro(v.price)+'</p><p class="hint">'+t('Nur auf diesem Gerät gespeichert. Keine Reservierung.','Сохранено только на этом устройстве. Это не бронь.',"Saved on this device only. No reservation.")+'</p><div class="actions">'+(past?'':'<button id="ics" class="btn light">'+t('Zum Kalender','В календарь',"Add to calendar")+'</button>'+go('route',icon('pin')+t('Anfahrt','Маршрут',"Directions")))+'<button id="delete" class="btn danger">'+t('Löschen','Удалить',"Delete")+'</button></div></div>':'')+(v?'<details class="panel"><summary>'+t('Neu planen','Новый план',"New plan")+'</summary>'+calculator(true)+'</details>':calculator(true))
}
function exportPlan(){
 const v=stored
 if(!v||isPastVisit(v))return
 function stamp(m){return new Date(localInstant(v.date,m)).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'}
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bad Guide//Konstanz//DE','BEGIN:VEVENT','UID:'+v.date+'-'+v.arrival+'@badguide.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+stamp(v.arrival),'DTEND:'+stamp(v.end),'SUMMARY:Schwaketenbad Konstanz','LOCATION:Schwaketenstraße 35\\, 78467 Konstanz','DESCRIPTION:'+guide.calendarEscape(t('Persönlicher Plan. Keine Reservierung.','Личный план. Это не бронь.',"Personal plan only. No booking.")),'BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:'+guide.calendarEscape(t('Dein Besuch im Schwaketenbad','Твой визит в Schwaketenbad',"Your visit to Schwaketenbad")),'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar;charset=utf-8'}));a.download='Schwaketenbad.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

const panel=(title,text,actions='')=>'<section class="panel"><h3>'+title+'</h3><p>'+text+'</p>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</section>'
const programs=()=>[
 [1,t('Babyschwimmkurs','Плавание с малышом',"Baby swimming"),t('3 Monate bis 2 Jahre · mit Elternteil','3 мес. – 2 года · с родителем',"3 months to 2 years · with a parent"),'baby',100,'baby-kleinkinderkurs-mit-eltern-teil','0115-1600 0116-1000 0423-1600 0424-1000'],
 [1,t('Wassergewöhnung','Знакомство с водой',"Water confidence"),t('2,5 bis 4 Jahre · mit Elternteil','2,5–4 года · с родителем',"Ages 2½–4 · with a parent"),'water-confidence',100,'wassergew%C3%B6hnung-mit-eltern-teil','0115-1700 0116-1100 0423-1700 0424-1100'],
 [1,t('Schwimmen ab 5','Плавание с 5 лет',"Swimming from age 5"),t('Anfänger · Di und Do','Для начинающих · вт и чт',"Beginners · Tue and Thu"),'kids-swimming',100,'anf%C3%A4ngerschwimmkurs-schwaketenbad','0112-1430 0112-1530 0112-1630 0302-1430 0302-1530 0302-1630 0420-1430 0420-1530 0420-1630 0615-1430 0615-1530 0615-1630'],
 [2,t('Anfängerkurs','Плавание с нуля',"Beginner swimming"),t('Erwachsene · Grundlagen','Взрослые · основы',"Adults · basics"),'adult-beginner',100,'anf%C3%A4ngerkurs-erwachsene','0115-1800 0116-0900 0423-1800 0424-0900'],
 [2,t('Kraultechnik','Кроль',"Front crawl"),t('Für sichere Schwimmer','Для уверенных пловцов',"For confident swimmers"),'front-crawl',100,'aufbauschwimmkurs-f%C3%BCr-erwachsene','0115-1900 0116-1200 0423-1900 0424-1200'],
 [3,'Aqua-Fitness',t('Kraft und Ausdauer','Сила и выносливость',"Strength and endurance"),'aqua-fitness',90,'aqua-fitness-5-std','0112-1000 0112-1730 0114-1730 0115-1000 0420-1000 0420-1730 0422-1730 0413-1000'],
 [3,'Aqua-Jogging',t('Laufen im Wasser','Бег в воде',"Running in water"),'aqua-jogging',90,'aqua-jogging-5-std','0111-1830 0111-1930 0113-1830 0113-1930 0419-1830 0419-1930 0421-1830 0421-1930'],
 [3,'Aqua-Cycling',t('Training auf dem Wasserfahrrad','Велотренажёр в воде',"Underwater cycling"),'aqua-cycling',100,'aqua-cycling-5-std','0111-0900 0112-1830 0112-1930 0114-1830 0419-0900 0420-1830 0420-1930 0422-1830'],
 [3,'Aqua-Mix',t('Kombiniertes Training','Смешанная тренировка',"Mixed workout"),'aqua-mix',100,'aqua-mix','0114-1930 0422-1930']
].map(([cat,name,about,img,fee,path,slots],id)=>({cat,name,about,img,fee,url:shop+path,id,slots:slots.split(' ')}))
const favs=read('wishes')||{}
for(const p of programs())if(!p.slots.includes(favs[p.id]))delete favs[p.id]
let selected=0,slot=''
const courseChoices=new Map();
const sheet=$('#registration')
const fullDate=s=>'2027-'+s.slice(0,2)+'-'+s.slice(2,4)
const timeOf=s=>s.slice(5,7)+':'+s.slice(7)
const spring=s=>s.slice(0,2)>='04'
const unknown=s=>s==='0413-1000'
function slotText(s){
 return unknown(s)?t('Fr 10:00 · Datum prüfen','Пт 10:00 · Уточнить дату',"Fri 10:00 · check date"):fmt(fullDate(s))+' · '+timeOf(s)
}
const registrationDay=course=>course.cat===3?'2027-03-10':'2027-03-11'
function courseRegistration(course,now=berlin()){
 const day=registrationDay(course)
 return now.day<day||now.day===day&&now.m<750?t('Anmeldung ab ','Запись с ',"Booking opens ")+fmt(day)+' · 12:30':''
}
function courseContent(){
 const all=programs(),mine=all.filter(p=>favs[p.id]),now=berlin()
 const filters=[[1,t('Kinder','Детям',"Kids")],[2,t('Erwachsene','Взрослым',"Adults")],[3,'Aqua']]
 const list=group===4?mine:all.filter(p=>p.cat===group)
 const tabs='<div class="seg course-seg">'+filters.map(([id,label])=>'<button type="button" data-group="'+id+'" class="'+(id===group?'chosen':'')+'" aria-pressed="'+(id===group)+'">'+label+'</button>').join('')+'</div>'
 const rows=list.map(p=>{
  const reg=favs[p.id]&&!spring(favs[p.id])?t('Archiv · Termin prüfen','Архив · уточни дату','Archive · check date'):courseRegistration(p,now)
  return '<button type="button" aria-haspopup="dialog" class="course" data-course="'+p.id+'"><img srcset="course-photos/thumb-'+p.img+'.webp 160w, course-photos/'+p.img+'.webp 800w" sizes="(max-width:640px) 95px, 200px" src="course-photos/'+p.img+'.webp" width="800" height="394" loading="lazy" decoding="async" alt=""><span class="course-text"><b>'+p.name+'</b><small>'+(favs[p.id]?slotText(favs[p.id]):p.about)+'</small>'+(reg?'<small class="course-register">'+reg+'</small>':'')+'</span><strong class="course-book">'+t('Details','Подробнее','Details')+' · '+p.fee+' €</strong></button>'
 }).join('')
 return '<div class="line intro"><span>'+t('Kurse 2027','Курсы 2027',"Courses 2027")+'</span><button type="button" data-group="'+(group===4?lastCourseGroup:4)+'" class="link">'+(group===4?t('Zurück zu den Kursen','К списку курсов','Back to courses'):t('Gemerkt','Мои курсы',"Saved")+' ('+mine.length+')')+'</button></div>'+tabs+(rows?'<div class="programs">'+rows+'</div>':'<p class="notice">'+t('Wähle einen Kurs und merke dir deinen Starttermin.','Выбери курс и сохрани подходящую дату.',"Choose a course and save a start date.")+'</p>')+'<p class="hint">'+t('Preise und Termine beim Betreiber prüfen.','Цены и даты уточняйте у бассейна.','Confirm prices and dates with the operator.')+' '+link(official+'kurse',t('Termine beim Betreiber','Расписание бассейна',"Official schedule"))+' · '+link(courses,t('Kurs-Shop','Магазин курсов',"Course shop"))+'</p>'
}
function classes(){return '<div data-course-content>'+courseContent()+'</div>'}
function refreshCourses(focusGroup=null){
 const panel=app.querySelector('[data-course-content]');
 if(!panel){render();return;}
 panel.innerHTML=courseContent();
 if(focusGroup!==null)panel.querySelector('[data-group="'+focusGroup+'"]')?.focus({preventScroll:true});
}
function showCourse(id){
 const p=programs()[id];selected=id
 const options=p.slots.filter(s=>spring(s)||s===favs[id])
 const remembered=courseChoices.get(id);
 slot=options.includes(remembered)?remembered:favs[id]||options.find(s=>!unknown(s)&&fullDate(s)>=berlin().day)||options.at(-1)
 sheet.innerHTML='<div class="banner"><img src="course-photos/'+p.img+'.webp" alt=""><button id="close" aria-label="'+t('Schließen','Закрыть',"Close")+'">×</button></div><div class="inside"><div class="line"><h2 id="courseName">'+p.name+'</h2><b>'+p.fee+' €</b></div><p>'+p.about+'</p><p class="muted">10 × 45 '+t('Min.','мин.',"min")+' · '+(p.cat===1?t('90 Min. Eintritt inkl.','90 мин. входа включены',"90 min admission included"):t('Eintritt extra','Вход отдельно',"Admission extra"))+'</p><label class="picker">'+t('Starttermin 2027','Начало курса в 2027',"Start date in 2027")+'<select id="slot">'+[true,false].filter(flag=>options.some(s=>spring(s)===flag)).map(flag=>'<optgroup label="'+(flag?t('Frühjahr & Sommer','Весна и лето',"Spring & summer"):t('Winter','Зима',"Winter"))+'">'+options.filter(s=>spring(s)===flag).map(s=>'<option value="'+s+'" '+(slot===s?'selected':'')+'>'+slotText(s)+'</option>').join('')+'</optgroup>').join('')+'</select></label><div id="state" aria-live="polite"></div></div>'
 updateBooking()
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function updateBooking(){
 const p=programs()[selected],now=berlin(),rday=registrationDay(p)
 const upcoming=!unknown(slot)&&spring(slot)&&(now.day<rday||now.day===rday&&now.m<750)
 const past=!unknown(slot)&&(fullDate(slot)<now.day||fullDate(slot)===now.day&&timeOf(slot)<=clock(now.m))
 const sold=!spring(slot)
 const msg=unknown(slot)?t('Für Freitag nennt das Bad den 13.04., einen Dienstag. Bitte Datum prüfen.','На сайте указана пятница 13.04, но это вторник. Уточни дату у бассейна.',"The pool lists Friday 13 April, which is a Tuesday. Check the date with the pool."):past?t('Kurs bereits gestartet.','Курс уже начался.',"Course already started."):upcoming?t('Anmeldung ab ','Запись с ',"Booking opens ")+fmt(rday)+' 2027 · 12:30':sold?t('Archiv · Termin prüfen','Архив · уточни дату','Archive · check date'):t('Aktuelle Plätze im Shop prüfen.','Наличие мест уточняй в магазине.',"Check availability in the shop.")
 const selectedAlready=favs[selected]===slot
 $('#state').innerHTML='<div class="notice">'+msg+'</div><div class="booktools"><button id="wish" class="btn light" aria-pressed="'+selectedAlready+'">'+(selectedAlready?t('Entfernen','Убрать',"Remove"):t('Termin merken','Сохранить',"Save date"))+'</button>'+(upcoming?'<button id="alarm" class="btn light">'+icon('plan')+t('Erinnern','Напомнить',"Remind me")+'</button>':!sold&&!past&&!unknown(slot)?'<button id="sessionDate" class="btn light">'+icon('plan')+t('Kalender','Календарь',"Calendar")+'</button>':'')+'</div>'+(unknown(slot)?go:link)(unknown(slot)?'contact':upcoming?official+'kurse':p.url,icon('classes')+(unknown(slot)?t('Kursbüro','Отдел курсов',"Course office"):upcoming?t('Offizielle Kurstermine','Официальное расписание',"Official course dates"):sold||past?t('Kurs im Shop ansehen','Открыть курс в магазине',"View course in shop"):t('Im Shop anmelden','Записаться в магазине',"Book in shop")),'btn enroll')+'<p class="muted fine">'+(upcoming||unknown(slot)?t('Keine Reservierung. Die Anmeldung erfolgt über den ','Сохранение не бронирует место. Запись через ',"No reservation yet. Book through the ")+link(courses,t('Kurs-Shop','магазин курсов',"Course shop")):t('Merken reserviert keinen Platz. Wähle den Termin im Shop der Konstanzer Bäder erneut und schließe dort die Anmeldung ab.','Сохранение не бронирует место. В магазине Konstanzer Bäder повторно выбери время и заверши запись.',"Saving a date does not reserve a place. Select the time again in the Konstanzer Bäder shop to finish booking."))+'</p><div id="feedback" role="status"></div>'
}
function exportSession(){
 const p=programs()[selected],start=localInstant(fullDate(slot),Number(slot.slice(5,7))*60+Number(slot.slice(7)))
 const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bad Guide//Course//EN','BEGIN:VEVENT','UID:session-'+selected+'-'+slot+'@badguide.local','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+2700000),'SUMMARY:'+guide.calendarEscape(p.name+' · '+t('Kursstart (unbestätigt)','Первое занятие (без брони)','First session (unconfirmed)')),'LOCATION:Schwaketenbad Konstanz','URL:'+p.url,'END:VEVENT','END:VCALENDAR','']
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}));a.download='Schwaketenbad.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 $('#feedback').textContent=t('Ersten Termin im Kalender öffnen. Keine Buchung.','Добавь первое занятие в календарь. Это не бронь.','Add the first session to your calendar. This does not book a place.')
}
function exportAlarm(){
 const p=programs()[selected],d=registrationDay(p).replaceAll('-','')
 const summary=t('Kursanmeldung','Открытие записи',"Course registration")+' · '+p.name
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bad Guide//Kurse//DE','BEGIN:VEVENT','UID:swk-'+selected+'-'+slot+'@badguide.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+d+'T113000Z','DTEND:'+d+'T114500Z','SUMMARY:'+summary,'DESCRIPTION:'+slotText(slot).replace(/,/g,'\\,')+' 2027','URL:'+p.url,'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:'+summary,'END:VALARM','END:VEVENT','END:VCALENDAR','']
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/calendar;charset=utf-8'}));a.download='Kursanmeldung.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 $('#feedback').textContent=t('Kalenderdatei öffnen und Termin hinzufügen. Erinnerung 15 Minuten vor Anmeldestart.','Открой файл и добавь событие в календарь. Напоминание за 15 минут до открытия записи.',"Open the calendar file and add the event. Reminder 15 minutes before booking opens.")
}
sheet.addEventListener('click',ev=>{
 const b=ev.target.closest('button')
 if(!b){if(ev.target===sheet&&ev.clientY<sheet.getBoundingClientRect().top)sheet.close();return}
 ev.stopPropagation()
 if(b.id==='close')sheet.close()
 if(b.id==='alarm')exportAlarm()
 if(b.id==='sessionDate')exportSession()
 if(b.id==='wish'){
 const removed=favs[selected]===slot
 if(removed)delete favs[selected];else favs[selected]=slot
 const written=save('wishes',favs)
 refreshCourses();updateBooking();$('#wish')?.focus({preventScroll:true});
 $('#feedback').textContent=!written?t('Nur für diese Sitzung.','Только для текущего сеанса.',"For this session only."):removed?t('Termin entfernt.','Дата удалена.',"Date removed."):t('Unter „Gemerkt“ gespeichert.','Сохранено в «Мои курсы».',"Added to Saved.")
 }
})
sheet.addEventListener('change',ev=>{if(ev.target.id==='slot'){slot=ev.target.value;courseChoices.set(selected,slot);updateBooking();ev.stopPropagation()}})
sheet.addEventListener('close',()=>{if(page()!=='classes')return;const target=app.querySelector('[data-course="'+selected+'"]')||app.querySelector('[data-group="'+(group===4?lastCourseGroup:group)+'"]');target?.focus({preventScroll:true});});
window.addEventListener('hashchange',()=>sheet.close())
function pool(){
 const list=[
 ['adult',t('Sportbecken','Спортивные',"Lap pools"),'2 × 25 '+t('m · je 6 Bahnen · 2 m tief','м · по 6 дорожек · 2 м',"m · 6 lanes each · 2 m deep"),26],
 ['baby',t('Planschbecken','Для малышей',"Splash pool"),t('30–45 cm · Wasserspiele','30–45 см · водные игры',"30–45 cm · water play"),30],
 ['learn',t('Nichtschwimmer','Для начинающих',"Learner pool"),t('60–130 cm · kleine Rutsche','60–130 см · детская горка',"60–130 cm · small slide"),29],
 ['water',t('Warmwasser','Тёплый бассейн',"Warm pool"),t('1 m tief · Ruhepause','Глубина 1 м · отдых',"1 m deep · relaxation"),32],
 ['swim',t('Sprungbecken','Для прыжков',"Diving pool"),t('1, 3 und 5 m','Вышки 1, 3 и 5 м',"1, 3 and 5 m"),26],
 ['aqua',t('Kursbecken','Для занятий',"Training pool"),t('Variabler Boden bis 2 m','Регулируемая глубина до 2 м',"Adjustable depth up to 2 m"),29]]
 return '<section class="panel waterList">'+list.map(([img,title,desc,temp])=>'<div class="waterRow"><img src="'+img+'.webp" alt="" loading="lazy" decoding="async"><span><b>'+title+'</b><small>'+desc+'</small></span><strong>'+temp+'°C</strong></div>').join('')+'</section>'+
 '<section class="panel folds">'+fold(t('Rutschen · Uris & Ried','Горки Uris и Ried',"Slides · Uris & Ried"),slides())+fold(t('Erholung & Restaurant Tabor','Отдых и ресторан Tabor',"Relaxation & Restaurant Tabor"),'<p>'+t('Dampfbad, Infrarotkabine und Ruheraum. Im Tabor gibt es warme Küche, Kaffee und Kuchen.','Паровая баня, инфракрасная кабина и тихая зона. В Tabor есть горячие блюда, кофе и десерты.',"Steam room, infrared cabin and quiet area. Tabor serves hot meals, coffee and cake.")+'</p>'+go('food',t('Speisekarte','Открыть меню',"View menu"),'link') )+'</section><p class="visitor-note">'+t('Beckenlift und Badrollstühle: an der Kasse nachfragen.','О подъёмнике и колясках для бассейна можно спросить на кассе.','Ask at the ticket desk about the pool lift and pool wheelchairs.')+'</p>'+
 '<div class="plan-links">'+go('family',titles().family)+'</div>'
}
function slides(){
 return '<p><b>Uris · 123 '+t('m','м',"m")+'</b><br>'+t('Reifenrutsche ab 8 Jahren, ab 6 mit erwachsener Begleitung.','Горка на круге с 8 лет, с 6 лет в сопровождении взрослого.',"Tube slide from age 8, or from age 6 with an adult.")+'</p><p><b>Ried · 100 '+t('m','м',"m")+'</b><br>'+t('Ab 8 Jahren. Bis zu drei Personen nebeneinander.','С 8 лет. Можно кататься втроём рядом.',"Ages 8 and up. Up to three people side by side.")+'</p>'+link(official+'wasserrutschen',t('Hinweise des Bads','Правила бассейна',"Pool rules"),'visitor-note-link')
}
function families(){
 return '<section class="panel"><h2>'+t('Rutschen & Alter','Горки и возраст','Slides & age rules')+'</h2>'+slides()+'</section>'+panel(t('Kinder unter 6 · kostenlos','До 6 лет · бесплатно',"Under 6 · free"),t('Kein Ticket nötig. Für die Kleinsten gibt es 30 °C warmes Wasser und 30–45 cm Tiefe.','Билет не нужен. В бассейне для малышей вода 30 °C и глубина 30–45 см.',"No ticket required. The splash pool is 30 °C and 30–45 cm deep."),'<button class="btn light" id="kids">'+t('Kinderkurse','Детские курсы',"Children’s courses")+'</button>')+
 panel(t('Familientarif','Семейный тариф',"Family rate"),t('Für Eltern mit eigenen ermäßigungsberechtigten Kindern. Bei 3 Stunden oder Tageskarte zahlen höchstens zwei Kinder.','Для родителей со своими детьми льготной категории. В тарифах на 3 часа и на день оплачиваются максимум двое детей.',"For parents with their own eligible children. Three-hour and day tickets charge for up to two children."),'<button id="fam" class="btn">'+t('Familienpreis berechnen','Рассчитать цену семьи',"Calculate family price")+'</button>')+
 '<p class="visitor-note">'+t('Am Geburtstag mit gültigem Ausweis kostenlos.','В день рождения вход бесплатный по действующему документу.',"Free admission on your birthday with valid ID.")+'</p>'
}
const transit=(()=>{
 const pdf='https://www.stadtwerke-konstanz.de/public/uploads/bus/doc/fahrplan/2026-roterarnold-linie-'
 const service='https://www.stadtwerke-konstanz.de/bus/'
 let back=false,chosen='',minute=null,stamp='',expanded=false
 // Stadtwerke Konstanz 12 and 12/3, regular timetable from 7 April 2026.
 function trips(kind,reverse){
  const sun=kind===0,sat=kind===6,rows=[]
  const add=(line,depart,from,to,duration)=>rows.push({line,depart,from,to,arrive:depart+duration})
  if(reverse){
   for(let m=sun?472:sat?396:376;m<=(sun?1192:1176);m+=sun?60:20)add('12',m,'Gutenbergweg','Bahnhof',19)
   if(!sun)add('12',1216,'Gutenbergweg','Bahnhof',19)
  }else{
   for(let m=sun?491:sat?429:409;m<=(sun?1211:1209);m+=sun?60:20)add('12',m,'Bahnhof','Schwaketenbad',18)
  }
  for(let m=1230;m<=1380;m+=30){
   if(!reverse)add('12/3',m,'Bahnhof','Schwaketenbad',18)
   // Final trip does not reach Bahnhof.
   else if(m<1380)add('12/3',m+18,'Schwaketenbad','Bahnhof',22)
  }
  return rows
 }
 function state(){
  const now=berlin(),day=chosen||now.day
  const weekday=new Date(day+'T12:00Z').getUTCDay()
  const kind=hours(day).weekend&&hours(day).holiday?0:weekday
  const after=minute??(day===now.day?now.m:0)
  return {day,now,kind,after,rows:trips(kind,back)}
 }
 function serviceRow(row,first=false){
  const {line,depart,arrive,from,to}=row
  const stop='https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent('Bushaltestelle '+from+', Konstanz')
  return '<div class="busTrip'+(first?' focusTrip':'')+'"><b>'+line+'</b><span><strong>'+clock(depart)+'</strong>'+link(stop,from,'stopLink')+'</span><span class="tripSpan">'+(arrive-depart)+' '+t('Min.','мин','min')+'</span><span><strong>'+clock(arrive)+'</strong><small>'+to+'</small></span></div>'
 }
 function mount(){
  const box=document.getElementById('busBox');if(!box)return
  const {day,now,kind,after,rows}=state()
  stamp=now.day+':'+now.m
  const hits=rows.filter(r=>r.depart>=after)
  const dayName=kind===0?t('So / Feiertag','Вс / праздник','Sun / holiday'):kind===6?t('Sa','Сб','Sat'):t('Mo–Fr','Пн–Пт','Mon–Fri')
  const special=['2026-12-24','2026-12-31'].includes(day)
  const next=plus(day,1)
  box.innerHTML='<div class="line"><h2>'+icon('bus')+t('Fahrplan','Расписание','Timetable')+'</h2><b class="serviceName">12 · 12/3</b></div><div class="busOperatorMark">'+icon('bus')+'<span>Stadtwerke Konstanz</span></div>'+
  '<div class="tripDirection">'+[t('Zum Bad','К бассейну','To the pool'),t('Zum Bahnhof','На вокзал','To the station')].map((s,i)=>'<button data-trip="'+i+'" aria-pressed="'+(!!i===back)+'">'+s+'</button>').join('')+'</div>'+
  '<div class="tripOptions"><label>'+t('Datum','Дата','Date')+'<input id="busDate" type="date" min="'+now.day+'" value="'+day+'"></label><label>'+t('Ab','С','From')+'<input type="time" id="busTime" value="'+clock(after)+'"></label><button data-now>'+t('Jetzt','Сейчас','Now')+'</button></div>'+
  (special?'<p class="notice">'+t('Samstagsfahrplan. Am 24. Dezember fahren keine Nachtschwärmer-Busse.','Действует субботнее расписание. 24 декабря ночных автобусов нет.','Saturday timetable applies. No night buses on December 24.')+'</p><div class="operator">'+link(service+'fahrplan/',t('Offizieller Busfahrplan','Официальное расписание','Official bus timetable'),'btn')+link('https://www.stadtwerke-konstanz.de/unternehmen/aktuelles/geaenderte-fahr-und-oeffnungszeiten-in-der-weihnachtszeit/',t('Hinweis der Stadtwerke','Объявление перевозчика','Operator notice'))+'</div>':
  '<div class="serviceDay">'+dayName+' · '+t('Planzeiten · keine Echtzeit','Без учёта задержек','Scheduled times · no live updates')+'</div>'+
  (hits.length?hits.slice(0,3).map((r,i)=>serviceRow(r,i===0)).join(''):'<p class="hint">'+t('Keine weiteren Fahrten.','Больше рейсов нет.','No later departures.')+'</p><button class="btn nextDate" data-next>'+t('Nächster Tag','Следующий день','Next day')+' · '+fmt(next)+'</button>')+
  '<p class="busHelp">'+t('Rückfahrt: tagsüber ab Gutenbergweg. Abends fährt 12/3 direkt am Bad.','Обратно: днём с Gutenbergweg, вечером 12/3 от бассейна.','Return trip: from Gutenbergweg during the day; evening 12/3 buses leave from the pool.')+'</p>'+
  '<details class="fold allTrips" '+(expanded?'open':'')+'><summary>'+t('Alle Fahrten','Все рейсы','All departures')+' · '+fmt(day)+'</summary><div>'+rows.map(r=>serviceRow(r)).join('')+'</div></details>'+
  '<div class="operator">'+link(pdf+'12.pdf#page='+(kind===0?5:kind===6?4:3),'12 · PDF')+link(pdf+'12-3.pdf#page='+(kind===0?5:kind===6?4:3),'12/3 · PDF')+link(service+'verkehrsmeldungen/',t('Störungen','Изменения','Disruptions'))+'</div>')
  const allTrips=box.querySelector('details')
  if(allTrips)allTrips.ontoggle=e=>{expanded=e.target.open}
 }
 function tick(){
  const n=berlin()
  if(stamp!==n.day+':'+n.m&&!document.activeElement?.matches('#busBox input')){
   if(chosen&&chosen<n.day){chosen='';minute=null}
   if(minute===null&&!expanded)mount()
  }
 }
 if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{
  const b=e.target.closest('#busBox button');if(!b)return
  if(b.hasAttribute('data-now')){chosen='';minute=null}
  else if(b.hasAttribute('data-next')){chosen=plus(chosen||berlin().day,1);minute=0}
  else if(b.dataset.trip!==undefined)back=!!Number(b.dataset.trip)
  expanded=false;mount()
 })
 document.addEventListener('change',e=>{
  const input=e.target
  if(input.id!=='busDate'&&input.id!=='busTime')return
  if(!input.value||!input.validity.valid)return
  if(input.id==='busDate'){chosen=input.value;if(minute===null&&chosen!==berlin().day)minute=0}
  else minute=input.valueAsNumber/60000
  expanded=false;mount()
 })
 }
 return {trips,mount,tick,setDay(day){chosen=day;minute=null;back=false;expanded=false;stamp=''}}
})()

function directionsPanel(key){
 const v=venues.locations[key]
 const bus=key==='schwak'?'<section class="panel busBox" id="busBox"></section>':'<section class="panel venue-panel busBox cityBusBox" data-citybus="'+key+'"></section>'
 const parking=key==='schwak'?t('Kostenloser Parkplatz am Eingang.','Бесплатная парковка у входа.',"Free parking at the entrance."):key==='rhein'?t('Parkhaus Benediktinerplatz gegenüber.','Паркинг Benediktinerplatz напротив.',"Benediktinerplatz car park opposite."):''
 return directions.render(t,icon,v,bus,parking)
}
function route(){return directionsPanel('schwak')}
function mountDirections(key){
 directions.mount($('.travel'),{t,v:venues.locations[key],geo:navigator.geolocation,
  mountBus:()=>key==='schwak'?transit.mount():cityBus.mount(key,{t,clock,berlin,plus,icon,read,save}),
  tickBus:()=>key==='schwak'?transit.tick():cityBus.tick()
 })
}
function mountRail(){
 $('#sideMenu')?.remove()

 const nav=$('nav')
 if(nav.hidden)return
 const rail=document.createElement('div')
 rail.id='sideMenu'
 rail.setAttribute('role','navigation')
 rail.setAttribute('aria-label',nav.getAttribute('aria-label'))
 const group=document.createElement('div')
 group.className='railTabs'
 rail.append(group)
 const items=[...nav.querySelectorAll('a')]
 function add(href,graphic,label,active=false){
  const a=document.createElement('a')
  a.href=href
  a.innerHTML=graphic
  const span=document.createElement('span')
  span.textContent=dockShort(href.slice(1),label)
  a.setAttribute('aria-label',label)
  a.append(span)
  if(active)a.setAttribute('aria-current','page')
  group.append(a)
  return a
 }
 for(const a of items){
  add(a.hash,a.querySelector('svg').outerHTML,a.textContent.trim(),a.classList.contains('active'))
 }
 document.body.append(rail)
}
function renderLanguagePicker(){
 const label=t('Sprache','Язык','Language')
 return '<details class="language-picker"><summary aria-label="'+label+': '+languageOptions.find(([code])=>code===language)[1]+'">'+icon('globe')+'<span>'+language.toUpperCase()+'</span></summary>'+
  '<div class="language-options" role="group" aria-label="'+label+'">'+languageOptions.map(([code,name])=>
   '<button type="button" data-choice-language="'+code+'" lang="'+code+'" aria-pressed="'+(code===language)+'">'+name+'</button>').join('')+'</div></details>'
}
function renderQuickTools(){
 return '<div class="quick-tools"><a href="#venues" aria-label="'+t('Alle Bäder','Все бассейны','All pools')+'">'+icon('home')+'</a>'+renderLanguagePicker()+'</div>'
}
function closeLanguagePicker(picker,focus=false){
 picker.open=false
 if(focus)picker.querySelector('summary')?.focus({preventScroll:true})
}
document.addEventListener('keydown',ev=>{
 if(ev.key!=='Escape')return
 const picker=document.querySelector('.language-picker[open]')
 if(picker){ev.preventDefault();closeLanguagePicker(picker,true)}
})
document.addEventListener('click',ev=>{
 const picker=ev.target.closest('.language-picker'),profilePicker=ev.target.closest('.profile-languages')
 for(const open of document.querySelectorAll('.language-picker[open]')){
  if(open!==picker)closeLanguagePicker(open)
 }
 const choice=ev.target.closest('button[data-choice-language]')
 if((!picker&&!profilePicker)||!choice||!supportedLanguage(choice.dataset.choiceLanguage))return
 const container=picker?.parentElement.id==='languages'?'#languages':'#screen-title .quick-tools'
 const next=choice.dataset.choiceLanguage
 if(picker)closeLanguagePicker(picker)
 if(language!==next){
  language=next
  save('language',language)
  if(linkLang){const u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(null,'',u)}
  render()
 }
 if(profilePicker)document.querySelector('.profile-languages [data-choice-language="'+next+'"]')?.focus({preventScroll:true});else document.querySelector(container+' .language-picker summary')?.focus({preventScroll:true})
})
function mountScreenTitle(){
 mountRail()
 const band=$('#screen-title');
 if(!band)return;
 const title=app.querySelector('.scene-title,.venue-intro');
 band.replaceChildren(...(title?[title]:[]));
 band.hidden=!title;
 const venue=venues.locations[document.body.dataset.venue]
 document.title=[title?.classList.contains('scene-title')?title.querySelector('h1')?.textContent:'',venue?.name,'BGK · BäderGuide Konstanz'].filter(Boolean).join(' · ')
 if(venue&&title){
  title.insertAdjacentHTML('beforeend',renderQuickTools())
 }
 if(title?.querySelector('h1')){
  title.querySelector('h1').id='screen-heading';
  app.setAttribute('aria-labelledby','screen-heading');
 }else app.removeAttribute('aria-labelledby');
}
function resetScreenScroll(){app.scrollTop=0;window.scrollTo(0,0)}
let hubEntered=false, contentMotion=null
const motionAllowed=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches
function routeMotion(){
 const old=document.querySelector('.scene-crossfade');
 old?.remove()
 if(phoneSections.matches||!motionAllowed()||!app.animate)return null
 const previous=getComputedStyle(document.body,'::before').background
 if(!previous||previous==='none')return null
 const layer=document.createElement('div')
 layer.className='scene-crossfade';layer.style.background=previous
 document.body.prepend(layer)
 return layer
}
const tabDirection=(from,to,sameVenue)=>sameVenue&&from>=0&&to>=0?Math.sign(to-from):0
const activeTabIndex=()=>Array.from(document.querySelectorAll('nav:not([hidden]) a')).findIndex(a=>a.hasAttribute('aria-current'))
function revealRoute(layer,direction){
 contentMotion?.cancel()
 if(phoneSections.matches||!motionAllowed()||!app.animate){delete app.dataset.transitionFrom;layer?.remove();return}
 const distance=Math.min(62,Math.max(28,window.innerWidth*.09))
 const from=direction?(verticalUI().matches?'translateY(':'translateX(')+direction*distance+'px)':'translateY(4px)'
 app.dataset.transitionFrom=direction?(verticalUI().matches?(direction>0?'bottom':'top'):(direction>0?'right':'left')):'center'
 const motion=app.animate([{opacity:direction ? .18 : .58,transform:from},{opacity:1,transform:'none'}],{duration:direction?430:350,easing:'cubic-bezier(.2,.72,.24,1)'})
 contentMotion=motion
 motion.finished.then(()=>{if(contentMotion===motion)delete app.dataset.transitionFrom},()=>{})
 if(layer){
  const fade=layer.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-out'})
  fade.finished.then(()=>layer.remove(),()=>layer.remove())
 }
}
function profileMarkup(key){
 const prefix=key==='schwak'?'':key+'-',languageLabel=t('Sprache','Язык','Language')
 const settingRows=languageOptions.map(([code,name])=>'<button type="button" data-choice-language="'+code+'" lang="'+code+'" aria-pressed="'+(code===language)+'">'+name+'</button>').join('');
 const rows=(entries)=>entries.map(([path,label,detail])=>'<a class="profile-row" href="#'+path+'"><span>'+label+(detail?'<small>'+detail+'</small>':'')+'</span><span aria-hidden="true">›</span></a>').join('')
 const setting='<section class="profile-group"><h2>'+t('Einstellungen','Настройки','Settings')+'</h2><p>'+languageLabel+'</p><div class="profile-languages" role="group" aria-label="'+languageLabel+'">'+settingRows+'</div></section>';
 const saved='<section class="profile-group"><h2>'+t('Meine Besuche','Мои визиты','My visits')+'</h2>'+rows([['plan',t('Besuch planen','План визита','Plan a visit'),'Schwaketenbad'],['wallet',t('Meine Tickets','Мои билеты','My tickets'),t('Lokale Dateien','Локальные файлы','Local files')]])+'<button type="button" class="profile-row" data-profile-saved><span>'+t('Gemerkte Kurse','Сохранённые курсы','Saved courses')+'<small>Schwaketenbad</small></span><span aria-hidden="true">›</span></button>'+rows([['pass',t('Familienbäderpass','Семейный абонемент','Family season pass'),'']])+'<p class="profile-note">'+t('Einträge bleiben auf diesem Gerät. Kein Konto, keine Reservierung.','Данные остаются на устройстве. Нет аккаунта или бронирования.','Entries stay on this device. No account or reservation.')+'</p></section>';
 const help='<section class="profile-group"><h2>'+t('Hilfe & Informationen','Помощь и информация','Help & information')+'</h2>'+rows([[prefix+'contact',t('Weitere Kontakte','Другие контакты','Other contacts'),venues.locations[key].name]])+'<button type="button" id="rocketOpen" class="profile-row" aria-haspopup="dialog"><span>'+t('Fragen zu den Bädern','Вопросы о бассейнах','Questions about pools')+'</span><span aria-hidden="true">›</span></button>'+rows([['venues',t('Alle Bäder','Все бассейны','All pools'),'']])+'<p class="profile-note">'+t('Unabhängiger BäderGuide · Planzeiten und Richtpreise, keine Live-Auslastung.','Независимый путеводитель · расписание и ориентировочные цены, нет данных о загрузке.','Independent pool guide · scheduled hours and indicative prices, no live occupancy.')+'</p></section>';
 return '<article class="profile-screen"><header class="scene-title"><h1>'+navData().profile+'</h1></header>'+setting+saved+venues.moreLinks(key,t,go)+help+'</article>'
}
function pageFunctions(){return {home,times,profile:()=>profileMarkup('schwak'),contact:()=>venues.contacts("schwak",t,link),history:()=>venues.historyPage('schwak',t,go),food:()=>venues.dining('schwak',t,link),price:()=>calculator(false),wallet:guide.walletPage,pass:()=>guide.passes(adultPassOffer(berlin().day)),plan:()=>visit()+'<div class="plan-links">'+go('pool',titles().pool)+go('family',titles().family)+'</div>',classes,pool,family:families,route}}
function schwakMarkup(p,pages){return p==='home'?home():p==='profile'?profileMarkup('schwak'):p==='history'?pages.history():'<div class="page '+p+'"><header class="scene-title schwak-section-title"><p>'+venues.locations.schwak.name+'</p><h1>'+(p==='price'?navData().price:titles()[p])+'</h1></header>'+pages[p]()+'</div>'}
const flowTabs=['home','times','price','classes','route','contact','profile'];
const phoneSections=matchMedia('(max-width:860px) and (orientation:portrait)');
const flowPageVisible=(id,target)=>navTarget(id)===navTarget(target);
const venueFor=p=>flowTabs.includes(p)?'schwak':/^(therme|rhein)(?:-(?:times|price|classes|route|contact|profile))?$/.exec(p)?.[1];
const flowPaths=key=>key==='schwak'?flowTabs:flowTabs.map(x=>x==='home'?key:key+'-'+x);
const visibleTab=(bounds,top,bottom,current)=>{
 // A short overview still owns the reading position at the top. Do not select
 // the next longer section just because more of it fits on the same display.
 const readingLine=top+Math.min(96,Math.max(28,(bottom-top)*.14));
 let best=bounds[0]?.id||current;
 for(const {id,top:start} of bounds)if(start<=readingLine)best=id;
 return best;
};
let flow=null,flowFrame=0
const getFlowSection=id=>flow?.sections.get(id)
function selectFlowTab(visible){
 if(!flow||!visible||visible===flow.active)return;
 flow.active=visible;
 for(const el of document.querySelectorAll('#sideMenu .railTabs a,header nav a')){
  const on=el.hash==='#'+navTarget(visible);
  el.classList.toggle('active',on);
  if(on)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current');
 }
}
function updateFlowSelection(){
 if(!flow||phoneSections.matches)return
 const {top,bottom}=app.getBoundingClientRect()
 const bounds=[...flow.sections].map(([id,node])=>{const r=node.getBoundingClientRect();return {id,top:r.top,bottom:r.bottom}})
 const atEnd=app.scrollHeight>app.clientHeight+3&&app.scrollTop+app.clientHeight>=app.scrollHeight-3
 const visible=atEnd?bounds.at(-1)?.id:visibleTab(bounds,top,bottom,flow.active)
 selectFlowTab(visible)
}
function queueFlowSelection(){
 if(flow&&!phoneSections.matches&&!flowFrame)flowFrame=requestAnimationFrame(()=>{flowFrame=0;updateFlowSelection()})
}
let glideFrame=0
function stopGlide(){
 cancelAnimationFrame(glideFrame)
 glideFrame=0
}
function glideTo(top,smooth){
 stopGlide()
 const start=app.scrollTop, distance=top-start, owner=flow
 if(!smooth||!motionAllowed()||Math.abs(distance)<2){app.scrollTop=top;return}
 const duration=Math.min(760,280+265*Math.sqrt(Math.abs(distance)/app.clientHeight))
 const begin=performance.now()
 function tick(now){
  if(flow!==owner){stopGlide();return}
  const x=Math.min(1,Math.max(0,(now-begin)/duration))
  app.scrollTop=start+distance*x*x*x*(10+x*(6*x-15))
  glideFrame=x<1?requestAnimationFrame(tick):0
 }
 glideFrame=requestAnimationFrame(tick)
}
// Keep native momentum on swipe. Only explicit section buttons animate.
for(const type of ['touchstart','wheel'])app.addEventListener(type,stopGlide,{passive:true})
function scrollToFlow(id,smooth){
 const section=getFlowSection(id)
 if(!section)return
 if(section.dataset.flowKind==='contact')section.querySelector('.facility-secondary')?.setAttribute('open','');
 const previous=flow.active;
 if(phoneSections.matches&&previous&&navTarget(previous)!==navTarget(id)&&getFlowSection(navTarget(previous))?.querySelector('.travel'))directions.cancelPending(app.querySelector('.travel'));
 // Keep the DOM and state, but remove other tasks from visual/accessibility layout.
 for(const [key,node] of flow.sections)node.hidden=phoneSections.matches&&!flowPageVisible(key,id);
 if(phoneSections.matches){
  stopGlide();app.scrollTop=0;
  if(section.dataset.flowKind==='contact')app.scrollTop=section.getBoundingClientRect().top-app.getBoundingClientRect().top;
  selectFlowTab(id);
  if(previous&&navTarget(previous)!==navTarget(id)){
   getFlowSection(navTarget(id))?.querySelector('.travel')?.dispatchEvent(new Event('bgk:location'));
   refresh(true); // entering Overview paints immediately; leaving switches to minute work.
  }
  return;
 }
 const top=app.scrollTop+section.getBoundingClientRect().top-app.getBoundingClientRect().top
 glideTo(top,smooth)
 queueFlowSelection()
}
function flowMarkup(key,id){
 if(id===(key==='schwak'?'profile':key+'-profile'))return profileMarkup(key)
 const content=key==='schwak'?schwakMarkup(id,pageFunctions()):venues.render(id,{t,clock,berlin,link,go,icon,openingPanel,directionsPanel,thermalSchedule,riverSchedule,priceForDate,overviewFacts,overviewBrief})
 if(id===(key==='schwak'?'contact':key+'-contact'))return '<details class="facility-secondary"><summary>'+t('Weitere Kontakte','Другие контакты','Other contacts')+'</summary>'+content+'</details>';
 return content
}
function updateFlowSection(id){
 const section=getFlowSection(id)
 if(!section)return
 const oldTop=app.scrollTop
 const anchor=getFlowSection(flow.active)
 const before=anchor?.getBoundingClientRect().top
 const focus=document.activeElement
 const focusIndex=section.contains(focus)?[...section.querySelectorAll('input,button,select,a,summary')].indexOf(focus):-1
 const details=[...section.querySelectorAll('details')].map(e=>e.open)
 section.innerHTML=flowMarkup(flow.key,id)
 section.querySelectorAll('details').forEach((el,i)=>{if(i<details.length)el.open=details[i]})
 if(focusIndex>=0)section.querySelectorAll('input,button,select,a,summary')[focusIndex]?.focus({preventScroll:true})
 if(anchor&&anchor!==section)app.scrollTop+=anchor.getBoundingClientRect().top-before
 else app.scrollTop=oldTop
 queueFlowSelection()
}
function mountFlow(key,p){
 const old=flow?.key===key?flow:null
 const appTop=app.getBoundingClientRect().top
 const oldEntry=old&&[...old.sections].find(([,node])=>node.getBoundingClientRect().bottom>appTop+.5)
 const oldSection=oldEntry?.[1]
 const oldOffset=oldSection?appTop-oldSection.getBoundingClientRect().top:0
 directions.reset()
 const ids=flowPaths(key)
 flow={key,lang:language,active:null,sections:new Map()}
 document.body.dataset.flow=key
 const ov=ids[0]
 $('nav').innerHTML=key==='schwak'?mainNav().map(([k,v])=>go(k,dockItem('schwak',k,v),k===navTarget(p)?'active':'')).join(''):venues.navigation(key,t,dockItem,p)
 const story=$('#history-spot')
 story.hidden=true
 story.innerHTML=''
 app.innerHTML=ids.map((id,i)=>'<section class="flow-section" data-flow-section="'+id+'" data-flow-kind="'+flowTabs[i]+'">'+flowMarkup(key,id)+'</section>').join('')
 app.querySelectorAll('[data-flow-section]').forEach(el=>flow.sections.set(el.dataset.flowSection,el))
 const band=$('#screen-title'),name=venues.locations[key].name
 band.innerHTML='<div class="flow-bar"><strong id="screen-heading">'+name+'</strong>'+renderQuickTools()+'</div>'
 band.hidden=false
 app.setAttribute('aria-labelledby','screen-heading')
 document.title=name+' · BGK · BäderGuide Konstanz'
 mountRail()
 mountDirections(key)
 guide.after(p)
 paintClock()
 if(oldSection){
  scrollToFlow(phoneSections.matches?(p||ov):oldEntry[0],false)
  if(!phoneSections.matches||flowPageVisible(oldEntry[0],p||ov))app.scrollTop+=oldOffset
 }else scrollToFlow(p||ov,false)
 updateFlowSelection()
}
function refreshVenueSections(){
 if(!flow)return render()
 const keys=flowPaths(flow.key)
 render(keys.filter((id,i)=>i<=2))
}
function render(changed=null){
 const planningOpen=!!document.querySelector(".plan > details[open]")
 document.documentElement.lang=language
 let p=page(),pages=pageFunctions()
 const area=venues.kind(p),landing=p==='venues'
 if(!area&&!landing&&!Object.hasOwn(pages,p)){p='venues';history.replaceState(null,'','#venues')}
 const key=venueFor(p)
 if(key&&flow?.key===key&&flow.lang===language){
  if(changed)for(const id of changed)updateFlowSection(id)
  else for(const [id,el] of flow.sections)if(['times','price'].includes(el.dataset.flowKind))updateFlowSection(id)
  paintClock()
  return
 }
 if(!key){flow=null;delete document.body.dataset.flow}
 lastHubMinute=null
 document.body.dataset.view=p
 document.body.dataset.hubEntrance=String(p==='venues'&&!hubEntered)
 if(p==='venues')hubEntered=true

 document.body.dataset.mobileView=isOverview(p)?'overview':'detail'
 document.body.dataset.venue=area||(p==='venues'?'hub':'schwak')
 const skin={hub:'#0c192a',schwak:'#07344d',therme:'#0c3234',rhein:'#1d372a'}[document.body.dataset.venue]
 $('meta[name="theme-color"]')?.setAttribute('content',skin)
 // Paint the document canvas too, for WebKit areas outside the layout viewport.
 const rootStyle=document.documentElement.style
 if(window.matchMedia("(pointer:coarse), (max-width:860px)").matches){
  rootStyle.background=landing?skin:getComputedStyle(document.body,"::before").background
 }else rootStyle.removeProperty("background")

 const storySpot=$('#history-spot')
 const storyVenue=({home:'schwak',therme:'therme',rhein:'rhein'})[p]
 storySpot.hidden=!storyVenue
 storySpot.innerHTML=storyVenue?venues.historyCard(storyVenue,t,go):''

 $('nav').hidden=landing||p==='venues'
 $('#languages').innerHTML=key?'':renderLanguagePicker()
 $('nav').setAttribute('aria-label',t('Hauptnavigation','Основная навигация',"Main navigation"))
 if(key){
  // Keep the venue photograph and fixed shell stable while sections scroll.
  document.body.dataset.view=flowPaths(key)[0]
  document.body.dataset.mobileView='detail'
  rootStyle.background=getComputedStyle(document.body,'::before').background
  mountFlow(key,p)
  return
 }
 if(area||p==='venues'){
  $('nav').innerHTML=area?venues.navigation(area,t,dockItem,p):''
  app.innerHTML=(area?venues.render(p,{t,clock,berlin,link,go,icon,openingPanel,directionsPanel,thermalSchedule,riverSchedule,priceForDate,overviewFacts,overviewBrief}):venues.hub(t,berlin().day))
  mountScreenTitle()
  paintClock()
  if(area&&p.endsWith('-route'))mountDirections(area)
  return
 }
 $('nav').innerHTML=mainNav().map(([k,v])=>go(k,dockItem('schwak',k,v),(navTarget(p)===k)?'active':'')).join('')
 app.innerHTML=schwakMarkup(p,pages)
 mountScreenTitle()
 if(p==='home')paintClock()
 $('nav .active')?.setAttribute('aria-current','page')
 if(planningOpen&&p==='plan'&&stored&&!notice)document.querySelector('.plan > details').open=true
 guide.after(p)
 if(p==='route')mountDirections('schwak')
}
document.addEventListener('click',ev=>{
 let b=ev.target.closest('button');if(!b)return
 let o=b.dataset
 if(page()==='plan')notice=''
 if(o.profileSaved!==undefined){group=4;if(flow?.key==='schwak')refreshCourses();location.hash='classes';return}
 if(o.course!==undefined){showCourse(+o.course);return}
 else if(b.id==='copyDeal'){
 if(!navigator.clipboard){prompt(t('Code kopieren','Скопируй код','Copy code'),'WEIHNACHTEN26');return}
 navigator.clipboard.writeText('WEIHNACHTEN26').then(()=>b.textContent='WEIHNACHTEN26 · '+t('Kopiert','Скопировано',"Copied")).catch(()=>prompt(t('Code kopieren','Скопируй код','Copy code'),'WEIHNACHTEN26'))
 return
 }
 else if(o.spa){spaDate=o.spa}
 else if(o.date){date=o.date;arrival=null;if(!flow)resetScreenScroll()}
 else if(o.key){if(o.key==='adult')adults+=+o.step;else discount+=+o.step;if(!discount||adults>2||!adults)family=false}
 else if(o.duration!==undefined)duration=+o.duration
 else if(o.group!==undefined){const next=+o.group;if(group===next)return;group=next;if(group!==4)lastCourseGroup=group;if(page()==='classes'){refreshCourses(group===4?lastCourseGroup:group);return;}}
 else if(b.id==='fam'){adults=2;discount=1;family=true;duration=1;location.hash='price';return}
 else if(b.id==='kids'){group=1;location.hash='classes';return}
 else if(b.id==='ics'){exportPlan();return}
 else if(b.id==='delete'){if(save('plan',null)){stored=null;notice=t('Besuch gelöscht.','Визит удалён.','Visit deleted.')}else notice=t('Speicherung nicht verfügbar. Der Besuch wurde nicht gelöscht.','Хранилище недоступно. Визит не удалён.','Storage is unavailable. The visit was not deleted.');}
 else if(b.id==='save'){
 let h=hours(date),now=berlin()
 if(!h.end||!Number.isInteger(arrival)||arrival<h.open||arrival>=h.last||date<now.day||date===now.day&&arrival<now.m){date=now.day;arrival=null;notice=t('Bitte eine neue Ankunftszeit auswählen.','Выбери новое время прихода.',"Please choose a new arrival time.")}
 else{const editing=document.querySelector(".plan > details");if(editing)editing.open=false;stored={date,arrival,end:Math.min(h.end,arrival+[90,180,1440][duration]),adults,discount,duration,price:price(h)}
 notice=save('plan',stored)?t('Dein Besuch ist gespeichert.','План сохранён.',"Visit saved."):t('Nur in dieser Sitzung verfügbar.','Доступно только до закрытия страницы.',"Only available for this session.")}
 resetScreenScroll()
 }else return
 render(flow?(o.date?['times','price']:o.spa?['therme-times','therme-price']:o.key||o.duration!==undefined?['price']:null):null)
})
document.addEventListener('change',ev=>{
 let el=ev.target
 if(page()==='plan')notice=''
 if(el.id==='riverDate'||el.id==='riverPriceDate'){if(el.validity.valid&&el.value)riverDate=el.value}
 else if(el.id==='spaDate'||el.id==='spaPriceDate'){if(el.validity.valid&&el.value)spaDate=el.value}
 else if(el.id==='day'||el.id==='priceDay'){if(el.validity.valid&&el.value){date=el.value;arrival=null}}
 else if(el.id==='arrival')arrival=+el.value
 else if(el.id==='family')family=el.checked
 else return
 render(flow?(el.id==='day'||el.id==='priceDay'?['times','price']:['spaDate','spaPriceDate'].includes(el.id)?['therme-times','therme-price']:['riverDate','riverPriceDate'].includes(el.id)?['rhein-times','rhein-price']:el.id==='family'?['price']:null):null)
})
// Native scrolling within a phone screen; desktop keeps the full continuous document.
app.addEventListener('scroll',queueFlowSelection,{passive:true})
app.addEventListener('toggle',queueFlowSelection,true)
window.addEventListener('resize',queueFlowSelection,{passive:true})
phoneSections.addEventListener('change',()=>{
 if(!flow)return;
 const target=flow.active||page();
 if(getFlowSection(target)){if(target!==page())history.replaceState(null,'','#'+target);scrollToFlow(target,false);refresh()}
});
verticalUI().addEventListener('change',()=>{
 const target=flow?.active||page()
 if(venueFor(target)&&target!==page())history.replaceState(null,'','#'+target)
 render()
})
document.addEventListener('click',e=>{
 if(!flow||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
 const a=e.target.closest('a[href^="#"]')
 const id=a?.hash.slice(1)
 if(!getFlowSection(id))return
 e.preventDefault()
 if(a.hash===location.hash)return;
 try{history.pushState(null,'',a.hash)}catch{location.hash=a.hash;return;}
 scrollToFlow(id,true)
})
window.addEventListener('hashchange',()=>{
 const p=page()
 if(flow?.sections.has(p)){scrollToFlow(p,true);return}
 const start=activeTabIndex(),venue=document.body.dataset.venue
 const layer=routeMotion()
 directions.reset();notice='';render();refresh();app.focus({preventScroll:true})
 if(!flow)resetScreenScroll()
 revealRoute(layer,flow?0:page()==="venues"&&start===0?-1:tabDirection(start,activeTabIndex(),venue===document.body.dataset.venue))
})
let ticker,shownDay=berlin().day,lastCompareMinute=''
function visitorClockPolicy(venue,active,phone){
 // Desktop retains its continuous scroll view; phone only paints mounted
 // Overview if visible. Minute tasks stay independent of the countdown.
 const overview=venue?(!phone||active===(venue==='schwak'?'home':venue)):['venues','home','therme','rhein'].includes(active)
 const second=overview&&(venue?['schwak','therme'].includes(venue):['home','therme'].includes(active))
 return {overview,interval:second?1000:60000}
}
function refresh(forceFacts=false){
 clearTimeout(ticker)
 if(document.hidden)return
 const now=new Date(),local=berlin(now),today=local.day
 if(today!==shownDay){shownDay=today;if(date<today){date=today;arrival=null}if(spaDate<today)spaDate=today;if(riverDate<today)riverDate=today;refreshVenueSections()}
 const visibleBus=$('#travel-bus:not([hidden])');
 if(visibleBus&&!visibleBus.closest('[hidden]')){
  if((flow?.key==='schwak')||page()==='route')transit.tick()
  if((flow&&flow.key!=='schwak')||['therme-route','rhein-route'].includes(page()))cityBus.tick()
 }
 if(sheet.open&&page()==='classes'&&$('#alarm')&&!courseRegistration(programs()[selected],berlin(now)))updateBooking()
 if((page()==='times'||flow?.key==='schwak'&&(!phoneSections.matches||flow.active==='times'))&&date===today&&local.m>=hours(today).last&&hours(today).end&&!$('.timetable .nextDate'))render(['times'])
 if($('#compare')?.open){
  const minute=today+':'+local.m
  if(lastCompareMinute!==minute){
   lastCompareMinute=minute
   if(compareDate<today){compareDate=today;at=null;$('#visitTime').value='';$('#tripDate').value=today}
   $('#tripDate').min=today;$('#tripDate').max=plus(today,365);updateCompare()
  }
 }else lastCompareMinute=''
 const policy=visitorClockPolicy(flow?.key,flow?.active||page(),phoneSections.matches)
 if(policy.overview)paintClock(now,!!forceFacts)
 const interval=policy.interval
 ticker=setTimeout(refresh,interval-Date.now()%interval+5)
}
document.addEventListener('visibilitychange',refresh)
window.addEventListener('pageshow',refresh)
guide=makeGuide({t,icon,go,link,read,save,official,shop,tickets,euro,fmt,clock,berlin,visitInfo:()=>stored,exportPlan,getCourseCount:()=>programs().filter(p=>favs[p.id]).length})
guide.mount(render)
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="https:"]')
 if(!a||navigator.onLine)return
 e.preventDefault()
 const root=document.querySelector('dialog[open]')||document.body
 root.querySelector('.netNote')?.remove()
 const note=document.createElement('div')
 note.className='netNote';note.setAttribute('role','status')
 note.textContent=t('Offline · Externe Links benötigen Internet.','Нет сети. Для внешней ссылки нужен интернет.','Offline. External links require internet.')
 root.append(note);setTimeout(()=>note.remove(),4000)
},true)

render()
refresh()

// Compare like-for-like adult admission, without sauna or add-ons.
function compareRows(day,n,full,now){
 const h=hours(day)
 return Object.entries(venues.locations).map(([key,v])=>{
  const river=key==='rhein',hot=key==='therme'
  const [a,b]=river?venues.rheinHours(day):hot?venues.thermeHours(day):schwakSchedule(day)
  const unit=river?venues.rates('rhein',false,false,day)[0]:hot?(full?19.5+(h.weekend?2.5:0):venues.rates('therme',h.weekend,false,day)[0]):calcAdmission(h,full?2:1,false,1,0);
  const shut=day===now.day&&now.m>=b-(river?0:60);
  const label=!b?(river&&!venues.rheinKnown(day)?t('Sommer 2027 · Termin offen','Лето 2027 · дата уточняется','Summer 2027 · date pending'):closedLabel()):shut?t('Einlass beendet','Вход закрыт','Entry closed'):clock(a)+'–'+clock(b)+(river?'':' · '+t('Einlass bis ','вход до ','entry until ')+clock(b-60));
  return {key,v,label,total:!b||shut?'':euro(unit*n),prefix:key==='schwak'?'':key+'-'}
 })
}
const compare=$('#compare')
const compareGroup=read('compare-group')
const savedCount=(key,min,fallback)=>Number.isInteger(compareGroup?.[key])&&compareGroup[key]>=min&&compareGroup[key]<=10?compareGroup[key]:fallback
let compareDate='',party=savedCount('adults',1,2),fullDay=false,older=savedCount('older',0,0),younger=savedCount('younger',0,0),ownKids=false,at=null
const cmpPresets={solo:[1,0,0],pair:[2,0,0],kids:[1,2,0]}
const validFamilyGroup=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isInteger)&&value[0]>=1&&value[0]<=10&&value[1]>=0&&value[1]<=10&&value[2]>=0&&value[2]<=10&&(value[1]+value[2]>0)
let familyGroup=older||younger?[party,older,younger]:validFamilyGroup(compareGroup?.family)?compareGroup.family.slice():cmpPresets.kids.slice(),familyParents=false
const activeComparePreset=()=>older||younger?'kids':party===1?'solo':party===2?'pair':null
const rememberGroup=()=>{
 if(older||younger){familyGroup=[party,older,younger];familyParents=ownKids&&older>0&&party<=2}
 save('compare-group',{adults:party,older,younger,family:familyGroup})
}
function selectComparePreset(preset){
 if(!Object.hasOwn(cmpPresets,preset)||activeComparePreset()===preset)return false
 if(older||younger){familyGroup=[party,older,younger];familyParents=ownKids&&older>0&&party<=2}
 ;[party,older,younger]=preset==='kids'?familyGroup:cmpPresets[preset]
 ownKids=preset==='kids'&&familyParents&&older>0&&party<=2
 return true
}
const cmpChips=()=>'<div class="cmp-presets" role="group" aria-label="'+t('Gruppenauswahl','Состав группы','Group size')+'">'+
 Object.entries({solo:t('Allein','Один','Solo'),pair:t('Zu zweit','Вдвоём','Two'),kids:t('Mit Kindern','С детьми','With kids')}).map(([id,label])=>'<button type="button" data-cmp-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')+'</div>'
const cmpWords=()=>({
 children:t('Kinder','Дети','Children'),arrive:t('Ankunft','Приезд','Arrival'),
 auto:t('Flexibel','Любое время','Flexible'),parents:t('Eltern mit eigenen Kindern','Родители со своими детьми','Parents with their own children'),
 info:t('Bis 2 Jahre frei. Kinder von 3 bis 5 zahlen nur in der Therme.','До 2 лет включительно бесплатно. С 3 до 5 лет платный вход только в термы.','Ages 0–2 are free. Ages 3–5 pay only at the thermal baths.'),
 last:t('Einlass bis','Вход до','Last entry'),family:t('Familientarif','Семейный тариф','Family rate'),
 short:t('Weniger als 3 Stunden bis zur Schließung','До закрытия меньше 3 часов','Less than 3 hours until closing'),
 early:t('Noch nicht geöffnet','Ещё закрыто','Before opening'),past:t('Uhrzeit vorbei','Время уже прошло','Time has passed'),
 calendar:t('Kalender','Календарь','Calendar'),leave:t('Becken bis','В воде до','Leave pools by'),
 note:t('Plan ohne Reservierung.','План без бронирования.','Plan only. No booking.'),
 basis:t('Reguläre Tarife ohne Sauna und Extras. Ortszeit Konstanz.','Обычные тарифы без сауны и доплат. Время Констанца.','Standard admission without sauna or extras. Konstanz local time.'),
 arrivalHint:t('Wähle eine Ankunftszeit für den Kalendereintrag.','Выбери время приезда, чтобы добавить визит в календарь.','Choose an arrival time to add a visit to your calendar.'),
 sources:t('Originaltarife','Официальные цены','Official rates')
})
function compareVisit(day,now,options){
 const {n,kids,small,parents,full,minutes}=options
 const h=hours(day),words=cmpWords()
 return compareRows(day,n,full,now).map(row=>{
  if(!row.total)return row
  const river=row.key==='rhein';
  const spa=row.key==='therme',[start,end]=spa?venues.thermeHours(day):river?venues.rheinHours(day):[h.open,h.end]
  const problem=minutes===null?'':day===now.day&&minutes<now.m?words.past:minutes<start?words.early:minutes>=end-(river?0:60)?t('Einlass beendet','Вход закрыт','Entry closed'):''
  if(problem)return {...row,label:problem+' · '+row.label,total:''}
  const rate=!spa&&!river&&parents&&kids>0&&n<=2
  const [adult,child]=river?venues.rates('rhein',false,false,day):venues.rates('therme',h.weekend,false,day);
  const cost=river?n*adult+kids*child:spa?(full?n*(19.5+(h.weekend?2.5:0))+(kids+small)*(16+(h.weekend?2.5:0)):n*adult+(kids+small)*child):calcAdmission(h,full?2:1,rate,n,kids)
  const finish=minutes===null?null:Math.min(end,minutes+(full||river?1440:180))
  const parts=[row.label]
  if(rate)parts.push(words.family)
  if(finish!==null&&!river){
   parts.push(words.leave+' '+clock(Math.min(finish,end-20)))
   if(!full&&!river&&finish-minutes<180)parts.push(words.short)
  }
  return {...row,cost,total:euro(cost),label:parts.join(' · '),finish}
 })
}
function weekOptions(start,now,options){
 const last=plus(now.day,365),days=[]
 for(let i=0;i<7;i++){
  const day=plus(start,i)
  if(day>last)break
  const rows=compareVisit(day,now,options)
  const prices=['schwak','therme'].map(key=>{
   const r=rows.find(x=>x.key===key)
   if(!r?.total||(!options.full&&options.minutes!==null&&r.finish-options.minutes<180))return null
   return r
  })
  days.push({day,prices})
 }
 return days
}
function currentRows(){
 return compareVisit(compareDate,berlin(),{n:party,kids:older,small:younger,parents:ownKids,full:fullDay,minutes:at})
}
function updateWeek(){
 const list=$('#weekRows')
 if(!list||!$('#weekPicker').open)return
 const days=weekOptions(compareDate,berlin(),{n:party,kids:older,small:younger,parents:ownKids,full:fullDay,minutes:at})
 const lows=[0,1].map(i=>{
  const values=days.map(x=>x.prices[i]?.cost).filter(Number.isFinite)
  return new Set(values).size>1?Math.min(...values):null
 })
 const html='<div class="weekHead"><span>'+t('Tag','День','Day')+'</span><span>Schwaketenbad</span><span>Therme</span></div>'+
 days.map(({day,prices})=>'<button type="button" aria-pressed="'+(day===compareDate)+'" data-pickday="'+day+'"><span>'+fmt(day)+'</span>'+prices.map((r,i)=>r?'<span>'+(r.cost===lows[i]?'<strong>★ '+r.total+'</strong>':r.total)+'</span>':'<span>—</span>').join('')+'</button>').join('')+
 '<small>'+t('★ Niedrigster Preis je Bad bei Preisunterschieden. Strich = Besuch nicht wie geplant möglich.','★ Минимум для бассейна, если цены различаются. Прочерк — выбранный визит недоступен.','★ Lowest price per pool when rates vary. A dash means the planned visit is unavailable.')+'</small>'
 if(list.dataset.last!==html){list.innerHTML=html;list.dataset.last=html}
}
function updateCompare(){
 updateWeek()
 const rows=currentRows(),w=cmpWords()
 $('#partySize').textContent=party
 for(const b of compare.querySelectorAll('[data-cmp-preset]')){
  b.setAttribute('aria-pressed',String(activeComparePreset()===b.dataset.cmpPreset))
 }
 $('#fewer').disabled=party<=1
 $('#more').disabled=party>=10
 if(!older||party>2)ownKids=false
 $('#ownKids').checked=ownKids
 $('#parents').hidden=!older||party>2
 $('#timeTip').textContent=at===null?w.arrivalHint:w.note
 const priced=rows.filter(x=>x.total&&Number.isFinite(x.cost))
 const minimum=priced.length>1?Math.min(...priced.map(x=>x.cost)):null
 const best=priced.filter(x=>x.cost===minimum)
 const markup=rows.map(({key,v,label,total,prefix,finish})=>{
  const lowest=best.length===1&&best[0].key===key
  return '<section class="cmp-result" data-venue-price="'+key+'" data-lowest="'+lowest+'"><div class="cmp-result-top"><strong>'+v.name+'</strong><b>'+(total||'—')+'</b></div>'+
   (lowest?'<small class="cmp-low">'+t('Niedrigster verfügbarer Preis','Самая низкая доступная цена','Lowest available price')+'</small>':'')+
   '<p>'+label+'</p><div class="cmp-result-actions">'+go(prefix+(total?'price':'times'),total?t('Preise','Цены','Prices'):t('Zeiten','Часы работы','Hours'),'')+
   (finish?'<button class="calendarVisit" data-calendar="'+key+'" aria-label="'+w.calendar+' · '+v.name+'">'+w.calendar+'</button>':'')+go(prefix+'route',icon('pin')+t('Anfahrt','Проезд','Directions'),'')+'</div></section>'
 }).join('')
 const result=$('#results')
 if(result.dataset.last!==markup){result.innerHTML=markup;result.dataset.last=markup}
}
function showCompare(){
 if(compare.open)return
 const today=berlin(),w=cmpWords()
 if(compareDate<today.day){compareDate=plus(today.day,today.m>=Math.max(hours(today.day).end,venues.thermeHours(today.day)[1])-60?1:0);at=null}
 const options=(size,selected,label)=>Array.from({length:size},(_,i)=>'<option value="'+i+'" '+(selected===i?'selected':'')+'>'+label(i)+'</option>').join('')
 const ages=(id,age,count)=>'<label>'+w.children+' '+age+'<select id="'+id+'">'+options(11,count,i=>i)+'</select></label>'
 compare.innerHTML='<div class="cmpTitle"><h2 id="compareTitle">'+t('Bäder vergleichen','Сравнить бассейны','Compare pools')+'</h2><button id="dismiss" aria-label="'+t('Schließen','Закрыть','Close')+'">×</button></div>'+
 cmpChips()+
 '<div class="picks cmp-visit"><label>'+t('Datum','Дата','Date')+'<input type="date" id="tripDate" min="'+today.day+'" max="'+plus(today.day,365)+'" value="'+compareDate+'"></label><label>'+w.arrive+'<select id="visitTime"><option value="">'+w.auto+'</option>'+options(57,at===null?-1:(at-420)/15,i=>clock(420+15*i))+'</select></label></div>'+
 '<div class="picks cmp-visit"><label>'+t('Dauer','Время визита','Duration')+'<select id="lengthPick"><option>'+labels()[1]+'</option><option '+(fullDay?'selected':'')+'>'+labels()[2]+'</option></select></label><div class="cmp-adults"><span id="cmpAdultLabel">'+t('Erwachsene','Взрослые','Adults')+'</span><div class="party" role="group" aria-labelledby="cmpAdultLabel"><button id="fewer" type="button" aria-label="'+t('Weniger','Уменьшить','Fewer')+'">−</button><output id="partySize"></output><button id="more" type="button" aria-label="'+t('Mehr','Увеличить','More')+'">+</button></div></div></div>'+
 '<details id="cmpAdvanced"'+(older||younger||ownKids?' open':'')+'><summary>'+t('Kinder & Familienoptionen','Дети и семейные условия','Children & family options')+'</summary><div class="picks">'+ages('smallKids','3–5',younger)+ages('olderKids','6–17',older)+'</div><label id="parents"><input type="checkbox" id="ownKids">'+w.parents+'</label><small>'+w.info+'</small></details>'+
 '<h3 class="cmp-results-heading" id="cmp-results-heading">'+t('Gesamtpreis für die Gruppe','Цена за всю группу','Total for the group')+'</h3><small class="cmp-basis">'+w.basis+'</small><div id="results" role="region" aria-labelledby="cmp-results-heading" aria-live="polite"></div>'+
 '<details id="weekPicker"><summary>'+t('7 Tage vergleichen','Сравнить 7 дней','Compare 7 days')+'</summary><div id="weekRows"></div></details>'+
 '<small id="timeTip"></small><button id="sendPlan">'+t('Vergleich teilen','Поделиться сравнением','Share comparison')+'</button><small>'+w.sources+' · '+link(official+'zeiten-preise','Schwaketenbad')+' · '+link(venues.locations.therme.hours,'Therme')+' · '+link(venues.locations.rhein.hours,'Rheinstrandbad')+'</small>'
 updateCompare()
 $('#weekPicker').addEventListener('toggle',updateWeek)
 compare.showModal()
 compare.scrollTop=0
}
function downloadVisit(key){
 const row=currentRows().find(r=>r.key===key)
 if(!row?.finish){updateCompare();return}
 const stamp=value=>new Date(value).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const values=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BGK//Visit//EN','BEGIN:VEVENT','UID:'+key+'-'+compareDate+'-'+at+'@bgk.local','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(localInstant(compareDate,at)),'DTEND:'+stamp(localInstant(compareDate,row.finish)),'SUMMARY:'+row.v.name,'LOCATION:'+guide.calendarEscape(row.v.address),'DESCRIPTION:'+guide.calendarEscape(row.total+' · '+cmpWords().note),'END:VEVENT','END:VCALENDAR','']
 const file=document.createElement('a')
 file.href=URL.createObjectURL(new Blob([values.join('\r\n')],{type:'text/calendar;charset=utf-8'}))
 file.download=key+'-'+compareDate+'.ics';compare.append(file);file.click();file.remove()
 setTimeout(()=>URL.revokeObjectURL(file.href),30000)
}
document.addEventListener('click',e=>{if(e.target.closest('#compareOpen'))showCompare()})
compare.addEventListener('change',e=>{
 const field=e.target
 if(field.id==='tripDate'){
  if(!field.value||!field.validity.valid){field.value=compareDate;return}
  compareDate=field.value
 }else if(field.id==='lengthPick')fullDay=field.selectedIndex===1
 else if(field.id==='olderKids')older=Number(field.value)
 else if(field.id==='smallKids')younger=Number(field.value)
 else if(field.id==='ownKids')ownKids=field.checked
 else if(field.id==='visitTime')at=field.value===''?null:420+15*Number(field.value)
 if(['olderKids','smallKids','ownKids'].includes(field.id))rememberGroup()
 updateCompare()
})
function applyCompareDestination(destination){
 if(destination==='therme-times'||destination==='therme-price'){spaDate=compareDate;return ['therme-times','therme-price']}
 if(destination==='rhein-times'||destination==='rhein-price'){riverDate=compareDate;return ['rhein-times','rhein-price']}
 if(destination==='route'){transit.setDay(compareDate);transit.tick()}
 if(destination==='therme-route'||destination==='rhein-route')cityBus.setDay(destination.slice(0,-6),compareDate)
 if(destination==='times'){date=compareDate;arrival=null;return ['times','price']}
 if(destination==='price'){date=compareDate;adults=party;discount=older;duration=fullDay?2:1;family=ownKids;arrival=at;return ['times','price']}
 return []
}
compare.addEventListener('click',async e=>{
 const preset=e.target.closest('[data-cmp-preset]')
 if(preset){
  if(!selectComparePreset(preset.dataset.cmpPreset))return
  $('#cmpAdvanced').open=Boolean(older||younger)
  $('#olderKids').value=older
  $('#smallKids').value=younger
  rememberGroup();updateCompare();return
 }
 const target=e.target.closest('button,a')
 if(!target||target.download)return
 if(target.dataset.pickday){
  compareDate=$('#tripDate').value=target.dataset.pickday
  $('#weekPicker').open=false
  updateCompare()
  $('#weekPicker summary').focus()
  return
 }
 if(target.dataset.calendar){downloadVisit(target.dataset.calendar);return}
 if(target.id==='dismiss'||target.tagName==='A'){
  const destination=target.hash?.slice(1)
  const affected=applyCompareDestination(destination)
  if(target.id==='dismiss'||target.hash)compare.close()
  // All sections of a pool are already mounted. Following a comparison link
  // within the same pool only scrolls, so update the content before navigation.
  if(affected.length&&getFlowSection(destination))render(affected)
 }else if(target.id==='sendPlan'){
  const extra=older||younger||at!==null?'/'+[older,younger,+ownKids,at??'x'].join('/'):''
  const url=location.href.split('#')[0]+'#compare/'+compareDate+'/'+party+'/'+(fullDay?'day':'3h')+extra
  const text=['BGK · BäderGuide Konstanz',fmt(compareDate,true)+(at===null?'':' · '+clock(at))+' · '+labels()[fullDay?2:1],t('Erwachsene','Взрослые','Adults')+' × '+party+' · '+cmpWords().children+' 3–5 × '+younger+' · 6–17 × '+older,...currentRows().map(r=>[r.v.name,r.label,r.total].filter(Boolean).join(' · '))].join('\n')
  try{if(navigator.share){await navigator.share({text,url});return}}catch(err){if(err.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+'\n'+url);target.textContent=t('Kopiert','Скопировано','Copied');setTimeout(()=>target.textContent=t('Vergleich teilen','Поделиться сравнением','Share comparison'),1800)}
  catch{prompt(t('Kopieren','Скопировать','Copy'),text+'\n'+url)}
 }else if(['fewer','more'].includes(target.id)){party+=target.id==='more'?1:-1;rememberGroup();updateCompare()}
})
function parseQuote(hash,today){
 const match=/^#compare\/(\d{4}-\d{2}-\d{2})\/([1-9]|10)\/(day|3h)(?:\/([0-9]|10)\/([0-9]|10)\/([01])\/(x|\d{3,4}))?$/.exec(hash)
 if(!match||match[1]<today||match[1]>plus(today,365)||!Number.isFinite(Date.parse(match[1]))||plus(match[1],0)!==match[1])return null
 const base={day:match[1],count:Number(match[2]),full:match[3]==='day'}
 if(!match[4])return base
 const minutes=match[7]==='x'?null:Number(match[7])
 if(minutes!==null&&(minutes<420||minutes>1260||minutes%15))return null
 if(match[6]==='1'&&(!Number(match[4])||base.count>2))return null
 return {...base,kids:+match[4],small:+match[5],parents:match[6]==='1',minutes}
}
function openQuote(){
 if(compare.open)compare.close()
 if(!location.hash.startsWith('#compare/')&&location.hash!=='#compare')return
 const parsed=parseQuote(location.hash,berlin().day)
 const simple=location.hash==='#compare'
 history.replaceState(null,'','#venues')
 if(simple){showCompare();return}
 if(!parsed){compareDate='';at=null;showCompare();const notice=document.createElement('p');notice.className='notice';notice.setAttribute('role','status');notice.textContent=t('Der geteilte Vergleich ist nicht mehr aktuell oder ungültig. Bitte wähle ein neues Datum.','Общий расчёт устарел или недействителен. Выбери новую дату.','The shared comparison is expired or invalid. Please choose a new date.');compare.prepend(notice);return}
 compareDate=parsed.day;party=parsed.count;fullDay=parsed.full
 older=parsed.kids||0;younger=parsed.small||0;ownKids=!!parsed.parents;at=parsed.minutes??null
 showCompare()
}
window.addEventListener('hashchange',openQuote)
openQuote()

app.addEventListener('toggle',event=>{
 const panel=event.target
 if(!panel.matches('details.contact-block[open]'))return
 for(const other of app.querySelectorAll('details.contact-block[open]')){
  if(other!==panel)other.open=false
 }
 requestAnimationFrame(()=>{
  if(!panel.open||!panel.isConnected)return
  const box=panel.getBoundingClientRect(),area=app.getBoundingClientRect()
  if(!flow&&(box.top<area.top||box.bottom>area.bottom)){
   app.scrollTo({top:app.scrollTop+box.top-area.top,behavior:motionAllowed()?'smooth':'instant'})
  }
 })
},true)

window.drWatchProject?.(data=>{
 if(!data&&!document.body.dataset.drManagedGuide)return;
 document.body.dataset.drManagedGuide='yes';
 venues.setManaged(data);lastHubMinute=null;refreshVenueSections();refresh();if(compare.open)updateCompare();
});
