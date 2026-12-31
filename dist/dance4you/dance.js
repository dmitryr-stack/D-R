'use strict';
(()=>{
const $=id=>document.getElementById(id);
const {days:weekdays,courses,berlinDay,clock,match,nextRegular,nextScheduled}=DanceData;
const days=[...weekdays,'Samstag','Sonntag'];let managed=null;const timeOf=c=>c.id==='pilot-managed'?c.time:clock(c);
const format=c=>c.name+' · '+days[c.day]+' '+timeOf(c);
const language=$('dance-language'),i18n=DanceI18n,applyLocale=i18n.bind(document);
// Auf dem Gerät bleiben Sprache und Kurskennung, nie der Name.
const languageKey='dr.dance.lang',galleryLanguage='dr.gallery.language',courseKey='dr.dance.course';
function initialLanguage(){
const candidates=[new URLSearchParams(location.search).get('lang')];
try{candidates.push(sessionStorage.getItem(galleryLanguage))}catch{}
try{candidates.push(localStorage.getItem(languageKey))}catch{}
return candidates.find(v=>['de','en','ru'].includes(v))||'de';
}
let lang=initialLanguage();
const independentApp=typeof document==='object'&&document.documentElement?.dataset?.compactCase==='dance4you';
 const tr=key=>i18n.tr(lang,key),localDay=d=>tr(days[d]),localName=c=>c.id==='pilot-managed'?c.name:tr(c.name);
const localFormat=c=>(c.id==='pilot-managed'?tr('Demo ·')+' ':'')+localName(c)+' · '+localDay(c.day)+' '+timeOf(c);
const slotsText=n=>n?(lang==='en'?n+' available places':lang==='ru'?'Свободных мест: '+n:n+' freie Plätze'):tr('Ausgebucht');
const form=$('trial-form'),course=$('trial-course'),draft=$('draft'),out=$('draft-text'),status=$('form-status'),mail=$('open-mail');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const motion=node=>{if(node&&!media.matches&&!matchMedia('(forced-colors:active)').matches)node.animate?.([{opacity:.8,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});};
const timed=()=>{
const day=berlinDay();
const announce=day>='2026-12-21'&&day<'2027-01-11';
$('holiday').hidden=!announce;
$('regular-schedule-note').hidden=!announce;renderHome();
};
const el=(tag,text,klass)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(klass)e.className=klass;return e};
function renderOptions(){
const selected=course.value;
for(const opt of [...course.options].slice(1))opt.remove();
for(const c of courses)course.append(new Option(localFormat(c),c.id));
if(isManagedAvailable())course.append(new Option(localFormat(managed),managed.id));
course.value=selected;
if(course.selectedIndex<0)course.selectedIndex=0;
}
function isManagedAvailable(){return !!managed&&managed.running==='Findet statt'&&managed.slots>0;}
$('course-selection-next')?.addEventListener('click',()=>{location.hash='#probe'});
const selectedCourse=()=>course.value==='pilot-managed'?managed:courses.find(c=>c.id===course.value);
const calendar=$('trial-calendar');
let shownNext=null;
calendar?.addEventListener('click',()=>{
const now=new Date(),previous=shownNext;
if(!refreshNext(now))return;
if(shownNext!==previous){
status.textContent=({de:'Termin hat sich geändert. Prüfen und erneut tippen.',en:'Date changed. Check and tap again.',ru:'Дата изменилась. Проверь и нажми снова.'})[lang];
return;
}
const text=DanceData.calendarEvent(course.value,lang,now);
if(!text)return;
const link=document.createElement('a');
link.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
link.download='DANCE4YOU-'+course.value+'.ics';
document.body.append(link);link.click();link.remove();
setTimeout(()=>URL.revokeObjectURL(link.href),30000);
status.textContent=({de:'Kalenderdatei erstellt. Teilnahme unbestätigt.',en:'Calendar file created. Attendance unconfirmed.',ru:'Файл календаря готов. Участие не подтверждено.'})[lang];
});
function showNext(now){
const c=selectedCourse(),next=$('trial-next');
const iso=c&&c.id!=='pilot-managed'?nextRegular(c,now):null;
shownNext=iso;
next.hidden=!iso;
if(calendar){
calendar.hidden=!iso;
calendar.querySelector('span').textContent=({de:'Zum Kalender hinzufügen (.ics)',en:'Add to calendar (.ics)',ru:'В календарь (.ics)'})[lang];
}
next.textContent=iso?tr('Nächster regulärer Termin (unverbindlich):')+' '+i18n.date(lang,iso)+' · '+timeOf(c)+'. '+tr('Bitte die Teilnahme mit der Schule bestätigen.'):'';
}
renderOptions();
try{course.value=localStorage.getItem(courseKey)||''}catch{}if(course.selectedIndex<0)course.value='';
course.disabled=false;$('prepare').disabled=false;$('filters').hidden=false;
let selectedDay=0,todayMode=false;
const todayButton=$('today-schedule'),homeToday=$('home-today');
if(todayButton){todayButton.hidden=false;todayButton.onclick=()=>{todayMode=!todayMode;selectedDay=0;render(true)}}
if(homeToday){homeToday.onclick=()=>{todayMode=false;selectedDay=0;afterWork=false;for(const id of ['style','audience'])$(id).value='';render();location.hash='#kurse'}}
const weekRail=$('week-rail');
const weekButtons=[0,1,2,3,4,5,6,7].map(i=>{
const b=el('button','','week-day');b.type='button';
b.dataset.weekDay=String(i);
b.append(el('span',''),el('small',''));
b.onclick=()=>{todayMode=false;selectedDay=i;render(true)};
return b;
});
weekRail.replaceChildren(...weekButtons);weekRail.hidden=false;
let draftRevision=0,draftNext=null,selectionVisible=false;
function syncCourseChoice(){if(!independentApp)return;const value=course.value;selectionVisible=false;for(const b of document.querySelectorAll('[data-select-course]')){const on=b.dataset.selectCourse===value;selectionVisible||=on;b.setAttribute('aria-pressed',String(on));b.textContent=tr(on?'Vorgemerkt':'Vormerken');b.setAttribute('aria-label',b.textContent+' · '+b.dataset.courseLabel);}const notice=$('course-selection'),chosen=selectedCourse();if(notice){notice.hidden=!chosen;notice.textContent=chosen?tr('Kurs für die Anfrage vorgemerkt.')+' '+localFormat(chosen)+(selectionVisible?'':' · '+({de:'Nicht im Filter',en:'Outside filter',ru:'Вне фильтра'})[lang]):'';$('course-selection-next').hidden=!chosen;}}
function resetDraft(){try{localStorage.setItem(courseKey,course.value)}catch{}draftNext=null;draftRevision++;draft.hidden=true;out.value='';mail.removeAttribute('href');status.textContent='';showNext();syncCourseChoice();renderMatch()}
function refreshNext(now){const c=selectedCourse(),next=c&&c.id!=='pilot-managed'?nextRegular(c,now):null;if(!draft.hidden&&draftNext!==next){resetDraft();status.textContent=({de:'Termin geändert. Entwurf neu erstellen.',en:'Suggested date has changed. Recreate draft.',ru:'Дата изменилась. Создай черновик заново.'})[lang];return false}showNext(now);return true}
const ageText=c=>{
const sourceAge=c.age||'',age=lang==='en'?sourceAge.replace('ab ','ages ').replace(/\s*Jahren/,'+').replace('Jahre','years'):lang==='ru'?sourceAge.replace('ab ','от ').replace(/Jahre[n]?/,'лет'):sourceAge;
return age};
const home=$('home-next'),pick=$('home-pick');let active=null;
// Die drei folgenden veröffentlichten Kurse, ein Tipp bis zur Anfrage.
function renderMore(next){const now=new Date();$('home-more')?.replaceChildren(...courses.filter(c=>c.id!==next.course.id).map(c=>({c,date:nextRegular(c,now)})).filter(x=>x.date).sort((a,b)=>(a.date+timeOf(a.c)).localeCompare(b.date+timeOf(b.c))).slice(0,3).map(({c,date})=>{const b=el('button','','home-row');b.type='button';b.append(el('time',timeOf(c)),el('span',localName(c)),el('small',date===next.date?ageText(c):localDay(c.day).slice(0,2)));b.onclick=()=>{course.value=c.id;resetDraft();location.hash='#probe'};return b}))}
function renderHome(next=home&&nextScheduled()){if(homeToday){homeToday.hidden=!!next;homeToday.textContent=tr('Kurs finden')}if(!home)return;active=next;home.hidden=!next;if(!next)return;$('home-next-title').textContent=localName(next.course);$('home-date').textContent=i18n.date(lang,next.date)+', '+timeOf(next.course)+(next.course.age?' · '+ageText(next.course):'');renderMore(next)}
pick?.addEventListener('click',event=>{const next=nextScheduled();if(!active||!next||active.date!==next.date||active.course.id!==next.course.id){event.preventDefault();renderHome(next);return}course.value=next.course.id;resetDraft();location.hash="#probe"});
addEventListener('hashchange',()=>{if(!location.hash||location.hash==='#start')renderHome()});
const evening=$('evening');
let afterWork=false;
if(evening)evening.onclick=()=>{afterWork=!afterWork;render(true)};
const clearFilters=$('clear-filters');
clearFilters.onclick=()=>{
selectedDay=0;afterWork=false;todayMode=false;
for(const id of ['style','audience'])$(id).value='';
render(true);weekButtons[0].focus({preventScroll:true});
};
const matchCard=$('matching-next'),matchingPick=$('matching-pick');let shownMatch=null;
function nextMatch(){return DanceData.nextMatching({day:selectedDay,style:$('style').value,audience:$('audience').value,evening:afterWork,today:todayMode},new Date());}
function renderMatch(next=nextMatch()){
if(!matchCard)return;
shownMatch=next;matchCard.hidden=!next||selectionVisible;if(!next)return;
$('matching-detail').textContent=localName(next.course)+' · '+i18n.date(lang,next.date)+', '+timeOf(next.course);
}
matchingPick?.addEventListener('click',event=>{const next=nextMatch();if(!shownMatch||!next||shownMatch.date!==next.date||shownMatch.course.id!==next.course.id){event.preventDefault();renderMatch(next);return}course.value=next.course.id;resetDraft();location.hash="#probe"});
function render(animate=false){
const filters={style:$('style').value,audience:$('audience').value};
let all=match(filters);if(managed&&!filters.style&&!filters.audience)all.push(managed);
if(evening){
evening.textContent=({de:'Ab 18 Uhr',en:'From 6 pm',ru:'С 18:00'})[lang];
evening.setAttribute('aria-pressed',String(afterWork));
if(afterWork)all=all.filter(c=>timeOf(c)>='18:00');
}
if(selectedDay>5&&managed?.day!==selectedDay)selectedDay=0;
clearFilters.hidden=!(afterWork||selectedDay||todayMode||filters.style||filters.audience);
if(todayButton)todayButton.setAttribute('aria-pressed',String(todayMode));
all.sort((a,b)=>a.day-b.day||timeOf(a).localeCompare(timeOf(b)));
const data=todayMode?DanceData.todayClasses({...filters,evening:afterWork},new Date()):selectedDay?all.filter(c=>c.day===selectedDay):all;
weekButtons.forEach((b,i)=>{
b.hidden=i>5&&managed?.day!==i;
const count=i?all.filter(c=>c.day===i).length:all.length;
b.firstElementChild.textContent=i?(lang==='ru'?['','Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]:localDay(i).slice(0,2)):tr('Alle');
b.lastElementChild.textContent=' '+count;
b.setAttribute('aria-label',b.firstElementChild.textContent+' '+count+' · '+(i?localDay(i):tr('Alle Tage'))+', '+i18n.count(lang,count));
b.setAttribute('aria-pressed',String(!todayMode&&i===selectedDay));
});
$('course-count').textContent=i18n.count(lang,data.length);
const list=[];
for(const d of [1,2,3,4,5,6,7]){
const today=data.filter(c=>c.day===d);if(!today.length)continue;
const box=el('section','','day-group');box.append(el('h3',localDay(d),'day-title'));
for(const c of today){
const row=el('article','','course'),time=el('time',timeOf(c),'time'),body=el('div','','course-copy');
time.dateTime=timeOf(c);
const custom=c.id==='pilot-managed';
const age=ageText(c);
body.append(el('h4',localName(c)),el('p',custom?tr('Pilotkurs')+(c.effectiveDate?' · '+i18n.date(lang,c.effectiveDate):'')+' · '+(c.running==='Fällt aus'?tr('Fällt aus'):slotsText(c.slots)):[c.teacher,age].filter(Boolean).join(' · ')));
if(custom&&(c.running==='Fällt aus'||!c.slots)){row.append(time,body);box.append(row);continue;}
const link=el(independentApp?'button':'a',tr(independentApp?'Vormerken':'Probetraining'),'small-action');
if(independentApp){link.type='button';link.dataset.selectCourse=c.id;link.dataset.courseLabel=localFormat(c);link.setAttribute('aria-pressed',String(course.value===c.id));}else link.href='#probe';
link.setAttribute('aria-label',link.textContent+' · '+localFormat(c));
link.addEventListener('click',()=>{course.value=c.id;resetDraft();motion($('course-selection'));});
row.append(time,body,link);box.append(row);
}
list.push(box);
}
if(!list.length)list.push(el('p',tr(todayMode?'Keine weiteren Kurse heute. Schau in den Wochenplan.':'Keine passenden Kurse. Wähle einen anderen Tag oder ändere die Filter.'),'empty'));
$('course-list').replaceChildren(...list);syncCourseChoice();if(matchCard)renderMatch();if(animate)motion($('course-list'));
}
for(const id of ['style','audience'])$(id).addEventListener('change',()=>render(true));
form.addEventListener('input',resetDraft);
form.addEventListener('submit',e=>{
e.preventDefault();
const c=selectedCourse(),custom=c?.id==='pilot-managed';
if(course.value==='pilot-managed'&&!isManagedAvailable()){renderOptions();resetDraft();status.textContent=tr('Der Demokurs ist nicht mehr verfügbar. Bitte wähle einen anderen Kurs.');return;}
const next=c&&!custom?nextRegular(c):null;
const name=form.elements.name.value.trim().replace(/[\r\n]/g,' ');
const message=['Hallo DANCE4YOU-Team,','','ich interessiere mich für ein Probetraining.',c?'Wunschkurs: '+format(c)+(c.effectiveDate?' · '+c.effectiveDate.split('-').reverse().join('.'):''):'Ich freue mich über eine Kursempfehlung.',...(next?['Möglicher regulärer Termin (unverbindlich): '+i18n.date('de',next)]:[]),'Erfahrung: '+form.elements.level.value,'Könnt ihr mir bitte sagen, wann ein Platz frei ist und was das Probetraining kostet?','','Vielen Dank!'+(name?'\n'+name:'')].join('\n');
out.value=custom?'D | R · Demo – nicht versenden\n'+message:message;mail.hidden=custom;if(custom)mail.removeAttribute('href');else mail.href='mailto:D4Y-konstanz@yogaforall.eu?subject='+encodeURIComponent('Anfrage zum Probetraining')+'&body='+encodeURIComponent(message);
draftNext=next;draftRevision++;draft.hidden=false;status.textContent=tr('Entwurf bereit. Es wurde nichts versendet.');
$('copy-draft').focus({preventScroll:true});
draft.scrollIntoView({block:'nearest',behavior:media.matches?'instant':'smooth'});
});
$('copy-draft').addEventListener('click',async()=>{
if(draft.hidden||!refreshNext())return;
const revision=draftRevision;
try{await navigator.clipboard.writeText(out.value);if(revision===draftRevision)status.textContent=tr('Entwurf kopiert.')}catch{if(revision!==draftRevision)return;out.focus();out.select();status.textContent=tr('Text markiert. Du kannst ihn jetzt kopieren.')}
});
mail.addEventListener('click',ev=>{if(!refreshNext()||draft.hidden)ev.preventDefault()});
const guest=$('guest-sessions');
function renderGuestPrice(){if(!guest)return;const total=DanceData.guestTotal(Number(guest.value));if(total===null)return;$('guest-total').textContent=guest.value+' × 15 € = '+total+' €'}
guest?.addEventListener('input',renderGuestPrice);
renderGuestPrice();
function updateLanguage(){
try{sessionStorage.setItem(galleryLanguage,lang)}catch{}try{localStorage.setItem(languageKey,lang)}catch{}
applyLocale(lang);
for(const tab of document.querySelectorAll('[data-project-tabs] a[href="#probe"]')){
tab.setAttribute('aria-label',lang==='de'?'Probe · Probetraining':tr('Probetraining'));
}
language.value=lang;language.hidden=false;language.disabled=false;$('language-label').hidden=false;
for(const link of document.querySelectorAll('.footer a.web-only,.footer a.app-only')){
const url=new URL(link.href,location.href);url.searchParams.set('lang',lang);link.href=url.pathname+url.search+url.hash;
}
renderOptions();if(draft.hidden)resetDraft();else{status.textContent=tr('Entwurf bereit. Es wurde nichts versendet.');refreshNext();}timed();render();
}
language.addEventListener('change',()=>{
lang=i18n.normalize(language.value);const url=new URL(location.href);url.searchParams.set('lang',lang);
try{history.replaceState(history.state,'',url)}catch{}updateLanguage();
});
updateLanguage();addEventListener('pageshow',()=>{timed();render();refreshNext()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){timed();refreshNext();render();}});
document.addEventListener('DOMContentLoaded',()=>window.drWatchProject?.(x=>{
const selected=course.value==='pilot-managed';
const d=days.indexOf(x?.day);
if(!managed&&!x)return;
managed=x&&d>0&&typeof x.course==='string'&&Number.isInteger(x.slots)&&x.slots>=0&&typeof x.time==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time)&&['Findet statt','Fällt aus'].includes(x.running)?{id:'pilot-managed',name:x.course,day:d,time:x.time,slots:x.slots,running:x.running,effectiveDate:x.effectiveDate}:null;
renderOptions();
if(selected){resetDraft();if(!isManagedAvailable())status.textContent=tr('Der Demokurs ist nicht mehr verfügbar. Bitte wähle einen anderen Kurs.');}
render();
}),{once:true});

if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/dance4you/sw.js',{scope:'/dance4you/'}).catch(()=>{});
})();
