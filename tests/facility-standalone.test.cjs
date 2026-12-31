'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'../dist'),src=fs.readFileSync(path.join(root,'pools/engine.js'),'utf8');
function app(facility,hash='#home',query='?view=app&lang=de',initial={},now='2026-12-25T10:00:00Z',blockWrites=false,withCalendar=false,portrait=true){
 const nodes=new Map(),eventHandlers={},storage=new Map(Object.entries(initial));let scroll=0,timerSequence=0;const timers=new Map(),delays=new Map();const media={matches:portrait,addEventListener(k,f){eventHandlers['media:'+k]=f}};const fixed=new Date(now);class Clock extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return +fixed}};
 const node=(id='')=>({id,hidden:false,innerHTML:'',textContent:'',className:'',append(el){nodes.set(el.id,el)},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},querySelector(){return null},scrollIntoView(){},focus(){},addEventListener(k,f){eventHandlers[id+':'+k]=f},contains(){return false}});
 for(const k of ['tasks','dock','profile-title','status','pool-language','pool-language-wrap','pool-language-code'])nodes.set(k,node(k));
 if(withCalendar){const dialog=node('visit-calendar');dialog.showModal=()=>dialog.open=true;dialog.close=()=>dialog.open=false;nodes.set(dialog.id,dialog)}
 const location={hash,search:query,href:'https://demo.local/'+(facility==='therme'?'bodensee-therme':'schwaketenbad')+'/'+query+hash};
 const ctx={document:{hidden:false,documentElement:{dataset:{facility}},querySelector:s=>nodes.get(s.slice(1))||null,getElementById:id=>nodes.get(id),createElement:()=>node(),scrollingElement:{get scrollTop(){return scroll}},addEventListener(k,f){eventHandlers['doc:'+k]=f}},navigator:{},URL,URLSearchParams,location,history:{replaceState(s,t,h){location.hash=String(h).startsWith('#')?h:new URL(h,location.href).hash;},pushState(s,t,h){location.hash=h}},matchMedia:()=>media,window:{isSecureContext:false,scrollTo(o){scroll=o.top}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>{if(blockWrites)throw Error('Storage unavailable');storage.set(k,v)}},addEventListener(k,f){eventHandlers[k]=f},console,Intl,Date:Clock,setTimeout:(f,ms)=>{timers.set(++timerSequence,f);delays.set(timerSequence,ms);return timerSequence},clearTimeout:id=>{timers.delete(id);delays.delete(id)}};
 vm.runInNewContext(src.replace(/\}\)\(\);\s*$/, "globalThis.fixture={hours,setVisitDate,dateGrid,shiftMonth,sliderPosition,scheduleKind,renderTimes,get rangeStart(){return rangeStart},get day(){return day},planClock,localInstant,holiday,saunaRule,validDate,price,upcoming,programs,renderCourses,quote,chooseCourseSlot,coursePopupPlacement,renderPrices,go,get active(){return active},setValues(v){({day,adults,reduced,duration,family,tariff,group}={day,adults,reduced,duration,family,tariff,group,...v})}};})();"),ctx);
 return {nodes,location,eventHandlers,storage,media,timers,delays,advance(t){fixed.setTime(Date.parse(t))},document:ctx.document,markup:ctx.document.documentElement,fixture:ctx.fixture,get scroll(){return scroll},set scroll(v){scroll=v}};
}
test('Distinct mobile routes expose six correct facility-specific tabs, no old hub or comparison',()=>{
 for(const [id,expected] of [['schwak',['home','times','prices','courses','route','settings']],['therme',['home','times','prices','offers','route','settings']]]){
  const a=app(id);assert.deepEqual([...a.nodes.keys()].slice(7),expected);
  assert.deepEqual(expected.filter(k=>!a.nodes.get(k).hidden),['home']);
  assert.doesNotMatch(a.nodes.get('dock').innerHTML,/rhein|compare|venues/i);
  assert.equal(a.location.hash,'#home');
  for(const k of expected){a.location.hash='#'+k;a.eventHandlers.hashchange();assert.deepEqual(expected.filter(x=>!a.nodes.get(x).hidden),[k]);assert.match(a.nodes.get(k).innerHTML,/<h1 tabindex="-1">/)}
  a.location.hash='#rhein';a.eventHandlers.hashchange();assert.equal(a.location.hash,'#home');
 }
});
test('Legacy web link opens one thermal app panel; thermal offers link only to its own operator and no fake course catalog',()=>{
 const a=app('therme','#offers','?view=web&lang=en');assert.equal(a.markup.dataset.poolApp,'true');assert.deepEqual([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).map(x=>x.id),['offers']);
 const html=a.nodes.get('offers').innerHTML;for(const title of ['Thermal baths','Sauna','Wellness'])assert.match(html,new RegExp(title));assert.doesNotMatch(html,/href="https:\/\//);assert.match(a.nodes.get('settings').innerHTML,/href="https:\/\/www.therme-konstanz.de\//);
 assert.doesNotMatch(html,/Schwaketenbad|Rheinstrandbad|course catalog/i);
 assert.match(a.nodes.get('times').innerHTML,/Sauna/);assert.match(a.nodes.get('prices').innerHTML,/data-tariff/);
});
test('Facility source dates, course slot choices, estimates, maps and offline caches remain available',()=>{
 const a=app('schwak','#classes','?view=app&lang=en');assert.equal(a.location.hash,'#courses');
 assert.match(a.nodes.get('courses').innerHTML,/data-book-course/);assert.match(a.nodes.get('prices').innerHTML,/data-family/);
 assert.match(a.nodes.get('times').innerHTML,/data-day/);
 const route=a.nodes.get('route').innerHTML;assert.match(route,/Google Maps/);assert.match(route,/Apple Maps/);assert.match(route,/mailto:kontakt@konstanzer-baeder.de/);assert.match(route,/stadtwerke-konstanz.de\/bus\/fahrplan/);assert.doesNotMatch(route,/href="https:\/\/www.schwaketenbad.de/i);
 for(const n of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,n,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,n,'sw.js'),'utf8');
  assert.match(page,/\/pools\/engine.js\?v=master-3/);assert.match(sw,/\/pools\/engine.js\?v=master-3/);assert.match(sw,/\/pools\/style.css\?v=master-1/);assert.doesNotMatch(sw,/api\/|rhein|baederguide/i);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,n,'manifest.webmanifest'),'utf8'));assert.match(manifest.start_url,/view=app/);
 }
});

test('Special calendar dates and normal holiday hours are exact and invalid visit dates are rejected',()=>{
 const a=app('schwak').fixture,b=app('therme').fixture;
 for(const [d,open,close] of [['2026-12-24',540,840],['2026-12-25',0,0],['2026-12-26',600,1080],['2026-12-31',540,840],['2027-01-01',600,1080],['2027-01-05',420,1260],['2027-01-06',540,1200]])assert.deepEqual(Array.from(a.hours(d)).slice(0,2),[open,close],d);
 for(const [d,sauna,open,close] of [['2026-12-31',false,540,840],['2026-12-31',true,600,840],['2027-01-01',true,720,1320],['2027-01-13',false,540,1290],['2027-01-12',false,540,1140]])assert.deepEqual(Array.from(b.hours(d,sauna)).slice(0,2),[open,close],d);
 assert.equal(a.validDate('2026-12-24'),false);assert.equal(a.validDate('2027-02-30'),false);assert.equal(a.validDate('2027-12-26'),false);assert.equal(a.validDate('2027-01-01'),true);
});
test('Facility rate calculations preserve weekday, weekend, family, thermal and sauna exceptions',()=>{
 const a=app('schwak').fixture,b=app('therme').fixture;const rate=(f,params)=>{f.setValues(params);return f.price()};
 assert.equal(rate(a,{day:'2027-01-04',adults:2,reduced:1,duration:1,family:false}),25.5);assert.equal(rate(a,{day:'2027-01-02',adults:2,reduced:0,duration:1,family:false}),20);
 assert.equal(rate(a,{day:'2027-01-04',adults:1,reduced:1,duration:1,family:true}),13.2);assert.equal(rate(a,{day:'2027-01-02',adults:1,reduced:1,duration:1,family:true}),15.2);
 assert.equal(rate(a,{adults:0,reduced:0}),null);
 assert.equal(rate(b,{day:'2027-01-04',adults:1,reduced:1,duration:1,tariff:'bath'}),30.5);assert.equal(rate(b,{day:'2027-01-02',adults:1,reduced:0,duration:0,tariff:'bath'}),null);
 assert.equal(rate(b,{day:'2027-01-02',adults:1,reduced:0,duration:1,tariff:'sauna'}),30.5);assert.equal(rate(b,{day:'2027-01-04',duration:2,tariff:'sauna'}),36);assert.equal(rate(b,{duration:99}),null);
 a.setValues({day:'2026-12-25',adults:1,reduced:0,duration:1});assert.match(a.renderPrices(),/Laut Plan geschlossen/);
});
test('Sauna Tuesday rule explicitly distinguishes holidays, women-only schedule and unconfirmed future dates',()=>{
 const f=app('therme').fixture;assert.equal(f.saunaRule('2027-01-05'),'exception');assert.equal(f.saunaRule('2027-01-12'),'women');assert.equal(f.saunaRule('2027-08-03'),'unconfirmed');assert.equal(f.saunaRule('2027-01-13'),'regular');
});
test('Local prior course selection survives reconstruction and no expired or fabricated date can be selected',()=>{
 const storage={'dr.pool.schwak.courses': JSON.stringify({'3':'0115-1800','unknown':'old'})};
 const saved=app('schwak','#courses','?view=app&lang=de',storage);saved.fixture.setValues({group:2});assert.match(saved.fixture.renderCourses(),/15. Januar 2027 · 18:00/);assert.doesNotMatch(saved.fixture.renderCourses(),/Gemerkt|Merken|Vormerken|data-group="4"/);assert.equal(saved.fixture.chooseCourseSlot('3','0115-1800'),true);assert.equal(JSON.parse(saved.storage.get('dr.pool.schwak.courses')).unknown,'old');assert.equal(saved.fixture.chooseCourseSlot('3','0101-0900'),false);assert.equal(saved.fixture.chooseCourseSlot('999','0115-1800'),false);
 const past=app('schwak','#courses','?view=app&lang=de',storage,'2027-02-01T10:00Z');past.fixture.setValues({group:2});assert.match(past.fixture.renderCourses(),/Vergangenheit/);assert.equal(past.fixture.chooseCourseSlot('3','0115-1800'),false);assert.equal(past.fixture.upcoming('0115-1800'),false);
 const other=app('therme','#settings','?view=app&lang=de',storage);assert.doesNotMatch(other.nodes.get('settings').innerHTML,/Gemerkt|Kurse/);
});
test('Facility reselect retains position, explicit task navigation restores stored offsets',()=>{
 const a=app('schwak','#times');a.scroll=410;a.fixture.go('times','navigate');assert.equal(a.scroll,410);a.fixture.go('prices','navigate');assert.equal(a.scroll,0);a.scroll=160;a.fixture.go('times','history');assert.equal(a.scroll,410);a.fixture.go('prices','history');assert.equal(a.scroll,160);
});

test('App header owns language on both pools, changing language keeps the current screen and visit settings on every legacy link',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#settings','?view=app&lang=de',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  const selector=a.nodes.get('pool-language');assert.equal(a.markup.dataset.poolApp,'true');assert.equal(selector.hidden,true);assert.equal(selector.value,'de');assert.equal(a.nodes.get('pool-language-wrap').hidden,false);assert.equal(a.nodes.get('pool-language-code').textContent,'DE');
  assert.doesNotMatch(a.nodes.get('settings').innerHTML,/data-lang=/);assert.match(a.nodes.get('settings').innerHTML,/Nur lokale Einstellungen/);
  selector.value='en';a.eventHandlers['pool-language:change']();assert.equal(a.markup.lang,'en');assert.equal(a.nodes.get('pool-language-code').textContent,'EN');assert.equal(a.location.hash,'#settings');assert.equal(a.storage.get('dr.pool.'+id+'.lang'),'"en"');assert.match(a.nodes.get('settings').innerHTML,/Local settings only/);
  assert.match(a.nodes.get('home').innerHTML,/January 3, 2027|3 January 2027/);assert.doesNotMatch(a.nodes.get('settings').innerHTML,/January 3, 2027|3 January 2027/);assert.doesNotMatch(a.nodes.get('settings').innerHTML,/data-lang=/);
  const legacy=app(id,'#settings','?view=web&lang=en');assert.equal(legacy.markup.dataset.poolApp,'true');assert.equal(legacy.nodes.get('pool-language').hidden,true);assert.equal(legacy.nodes.get('pool-language-wrap').hidden,false);assert.equal(legacy.nodes.get('pool-language').value,'en');assert.doesNotMatch(legacy.nodes.get('settings').innerHTML,/data-lang=/);assert.match(legacy.nodes.get('settings').innerHTML,/Local settings only/);
 }
 const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/data-pool-app=true.*minmax\(44px,1fr\) auto minmax\(0,1fr\)/);assert.match(css,/pool-language\{.*min-height:44px/);
});

test('Mobile pool tabs are self-contained without in-body cross-tab jumps in all viewport and legacy modes',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#home','?view=app&lang=de',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  const body=a.nodes.get('home').innerHTML;
  assert.match(body,/Öffnungszeiten/);assert.doesNotMatch(body,/href="#(?:times|prices|courses|offers)"|Zeiten prüfen|Preis berechnen|Entdecken/);
  const settings=a.nodes.get('settings').innerHTML;assert.match(settings,/Nur lokale Einstellungen/);assert.doesNotMatch(settings,/Mein Besuch|3. Januar 2027|sw-visit-summary/);assert.match(body,/3. Januar 2027/);assert.doesNotMatch(settings,/href="#times"|data-show-saved/);
  assert.match(settings,/Offizielle Website/);assert.match(a.nodes.get('prices').innerHTML,/data-duration|Offizielle Tarife/);assert.match(a.nodes.get('times').innerHTML,/data-day|Offizielle Zeiten/);assert.match(a.nodes.get('route').innerHTML,/Google Maps/);
  for(const key of ['home','times','prices',id==='schwak'?'courses':'offers','route','settings'])assert.doesNotMatch(a.nodes.get(key).innerHTML,/href="#(?:home|times|prices|courses|offers|route|settings)"|data-show-saved/);
  if(id==='schwak'){assert.doesNotMatch(a.nodes.get('courses').innerHTML,/data-group="4"|Gemerkt/);assert.match(a.nodes.get('courses').innerHTML,/data-book-course/);}else {assert.match(a.nodes.get('offers').innerHTML,/Wellness/);assert.doesNotMatch(a.nodes.get('offers').innerHTML,/href="https:\/\//)};
  a.media.matches=false;a.eventHandlers['media:change']?.();assert.equal(a.markup.dataset.poolApp,'true');assert.doesNotMatch(a.nodes.get('home').innerHTML,/href="#times"/);assert.doesNotMatch(a.nodes.get('settings').innerHTML,/href="#times"|data-show-saved/);
  const automatic=app(id,'#home','?lang=de',{},'2026-12-25T10:00:00Z',false,false,false);assert.equal(automatic.media.matches,false);assert.equal(automatic.markup.dataset.poolApp,'true');assert.doesNotMatch(automatic.nodes.get('home').innerHTML,/href="#times"/);assert.doesNotMatch(automatic.nodes.get('settings').innerHTML,/href="#times"/);
  automatic.media.matches=true;automatic.eventHandlers['media:change']?.();assert.equal(automatic.markup.dataset.poolApp,'true');assert.doesNotMatch(automatic.nodes.get('home').innerHTML,/href="#times"/);assert.doesNotMatch(automatic.nodes.get('settings').innerHTML,/href="#times"|data-show-saved/);
  const legacy=app(id,'#home','?view=web&lang=de');assert.equal(legacy.markup.dataset.poolApp,'true');assert.doesNotMatch(legacy.nodes.get('home').innerHTML,/href="#times"|href="#prices"/);assert.doesNotMatch(legacy.nodes.get('settings').innerHTML,/href="#times"/);
 }
});

test('Explicit app survives orientation changes without losing selected tab, scroll, language, rates or visit state; wide app dock is independently scrollable',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#prices','?view=app&lang=en',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  a.fixture.setValues({day:'2027-01-03',adults:2,reduced:1,duration:1});const rate=a.fixture.price();a.scroll=87;
  a.media.matches=false;a.eventHandlers['media:change']?.();assert.equal(a.markup.dataset.poolApp,'true');assert.equal(a.markup.lang,'en');assert.equal(a.fixture.active,'prices');assert.equal(a.scroll,87);assert.equal(a.fixture.price(),rate);assert.equal(a.nodes.get('pool-language').hidden,true);assert.equal([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,1);
  a.media.matches=true;a.eventHandlers['media:change']?.();assert.equal(a.fixture.active,'prices');assert.equal(a.scroll,87);assert.equal(a.fixture.price(),rate);
  const legacy=app(id,'#prices','?view=web&lang=en',{},'2026-12-25T10:00:00Z',false,false,false);assert.equal(legacy.markup.dataset.poolApp,'true');assert.deepEqual([...legacy.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).map(x=>x.id),['prices']);
 }
 const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/@media \(min-width:861px\), \(min-width:568px\) and \(orientation:landscape\)/);assert.match(css,/grid-column:1;grid-row:1\/span 2;position:sticky[^}]*overflow-y:auto/);assert.match(css,/dock a\{flex:0 0 auto;min-height:44px/);assert.match(css,/grid-template-columns:var\(--rail\) minmax\(0,1fr\)/);
});

test('Pool app headers use root serif DR mark and accessible native language control with decorative globe and caret',()=>{
 for(const route of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,route,'index.html'),'utf8');assert.match(page,/<span class="dr-letters" aria-hidden="true">D<i><\/i>R<\/span>/);assert.match(page,/id="pool-language-wrap"[^>]*hidden><svg aria-hidden="true"/);assert.match(page,/id="pool-language-code" aria-hidden="true">DE<\/span><svg aria-hidden="true"/);assert.match(page,/<select id="pool-language"[^>]*aria-label="Sprache auswählen"[^>]*><option value="de" lang="de">Deutsch/);
 }
 const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/dr-letters i\{display:block;width:max\(1px/);assert.match(css,/pool-language-wrap[^}]*min-height:44px/);assert.match(css,/pool-language-wrap .pool-language\{position:absolute;inset:0;opacity:0/);
});

test('Pool logo lockups are app-only authentic cached assets with accessible project names and exact DR header color',()=>{
 for(const [route,name] of [['schwaketenbad','Schwaketenbad Konstanz'],['bodensee-therme','Bodensee-Therme Konstanz']]){
  const page=fs.readFileSync(path.join(root,route,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,route,'sw.js'),'utf8');
  assert.ok(page.includes('class="pool-logo" src="/assets/'+route+'-official.svg" alt="'+name+'"'));assert.ok(page.includes('id="profile-title">'+name));assert.ok(sw.includes('/assets/'+route+'-official.svg'));
 }
 const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');
 assert.match(css,/\.pool-logo\{display:none\}/);assert.match(css,/data-pool-app=true\] \.pool-logo\{display:block[^}]*max-height:38px;max-width:min\(100%,96px\)/);assert.match(css,/pool-language-wrap\{color:#17253b\}/);assert.match(css,/return \.dr-letters\{font-size:21.76px;font-family:Georgia/);
});

test('two visitor apps keep distinct living water materials and a single glass dock',()=>{const css=require('node:fs').readFileSync(require('node:path').join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/data-facility=schwak\]\{--water-wash:#c8edf4/);assert.match(css,/data-facility=therme\]\{--water-wash:#dcece3/);assert.match(css,/prefers-reduced-transparency:reduce/);assert.match(css,/pointer-events:none/)});

test('Berlin countdown handles closure, next opening, midnight and summer DST',()=>{const a=app('schwak').fixture,b=app('therme').fixture;const at=(f,s)=>f.planClock(Date.parse(s));assert.equal(at(a,'2026-12-25T10:00:00Z').opened,false);assert.equal(at(a,'2026-12-25T10:00:00Z').remaining,23*3600);assert.equal(at(a,'2026-12-26T09:00:00Z').opened,true);assert.equal(at(a,'2026-12-26T09:00:00Z').remaining,8*3600);assert.equal(at(a,'2026-12-26T17:00:00Z').opened,false);assert.equal(at(a,'2026-12-26T23:59:59Z').nextDay,'2026-12-27');assert.equal(at(b,'2027-01-01T10:30:00Z').remaining,1800);assert.equal(new Date(b.localInstant('2027-07-01',1320)).toISOString(),'2027-07-01T20:00:00.000Z');assert.equal(new Date(b.localInstant('2026-12-26',1320)).toISOString(),'2026-12-26T21:00:00.000Z');assert.match(app('therme').nodes.get('home').innerHTML,/data-current-clock.*data-countdown/)});

test('current-time timer ticks only on visible app Start; other views schedule local midnight',()=>{for(const name of ['schwak','therme']){const a=app(name);assert.equal(a.timers.size,1);assert.ok([...a.delays.values()][0]<=1000);a.fixture.go('prices','navigate');assert.equal(a.timers.size,1);assert.ok([...a.delays.values()][0]>1000);a.fixture.go('home','navigate');assert.equal(a.timers.size,1);assert.ok([...a.delays.values()][0]<=1000);a.document.hidden=true;a.eventHandlers['doc:visibilitychange']();assert.equal(a.timers.size,0);a.document.hidden=false;a.eventHandlers['doc:visibilitychange']();assert.equal(a.timers.size,1);const legacy=app(name,'#home','?view=web');assert.equal(legacy.timers.size,1);assert.ok([...legacy.delays.values()][0]<=1000)}});
test('Both pool price views roll over at Berlin midnight without a reload, preserving future selections',()=>{for(const name of ['schwak','therme'])for(const view of ['app','web']){const a=app(name,'#prices','?view='+view,{},'2027-01-08T22:59:58Z');assert.equal(a.fixture.day,'2027-01-08');assert.equal(a.fixture.price(),name==='schwak'?9:16.5);assert.equal([...a.delays.values()][0],2025);a.advance('2027-01-08T23:00:01Z');[...a.timers.values()][0]();assert.equal(a.fixture.day,'2027-01-09');assert.equal(a.fixture.price(),name==='schwak'?10:19);assert.equal(a.timers.size,1);assert.ok([...a.delays.values()][0]>1000);a.fixture.setVisitDate('2027-01-11','prices');a.advance('2027-01-09T23:00:01Z');a.fixture.go('settings','navigate');assert.equal(a.fixture.day,'2027-01-11')}});


test('chosen visit range stays fixed after clicking another day, crosses month/year and restores from storage',()=>{for(const id of ['schwak','therme']){const a=app(id,'#times');const change=v=>a.fixture.setVisitDate(v,'times');const click=v=>a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{date:v},hasAttribute:()=>false})}});const dates=()=>Array.from(a.nodes.get('times').innerHTML.matchAll(/data-date="([^"]+)"/g),m=>m[1]);change('2027-01-05');assert.deepEqual(dates(),['2027-01-05','2027-01-06','2027-01-07','2027-01-08','2027-01-09','2027-01-10','2027-01-11']);click('2027-01-07');assert.equal(a.fixture.day,'2027-01-07');assert.equal(a.fixture.rangeStart,'2027-01-05');assert.equal(dates()[0],'2027-01-05');assert.match(a.nodes.get('times').innerHTML,/data-date="2027-01-07" aria-pressed="true"/);assert.match(a.nodes.get('times').innerHTML,/data-day="2027-01-07"/);change('2026-12-29');click('2027-01-02');assert.deepEqual(dates(),['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04']);const b=app(id,'#times','?view=app&lang=de',Object.fromEntries(a.storage));assert.equal(b.fixture.rangeStart,'2026-12-29');assert.equal(b.fixture.day,'2027-01-02')}});
test('range sliders update price on input without replacing controls; only help and bus link operator pages',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices');const original=a.nodes.get('prices').innerHTML;assert.match(original,/type="range" min="0" max="5" step="1" data-count="adult"/);assert.match(original,/data-count-value="reduced"/);const ev=(key,n)=>({target:{dataset:{count:key},value:String(n),matches:s=>s==='[data-count]'}});const before=a.fixture.price();a.eventHandlers['tasks:input'](ev('adult',2));assert.notEqual(a.fixture.price(),before);assert.equal(a.nodes.get('prices').innerHTML,original);a.eventHandlers['tasks:input'](ev('reduced',1));assert.ok(a.fixture.price()>before);for(const k of ['home','times','prices',id==='schwak'?'courses':'offers'])assert.doesNotMatch(a.nodes.get(k).innerHTML,/href="https:\/\//);const route=a.nodes.get('route').innerHTML;assert.match(route,/mailto:kontakt@konstanzer-baeder.de/);assert.match(route,/href="tel:/);assert.match(route,/stadtwerke-konstanz.de\/bus\/fahrplan/);assert.doesNotMatch(route,/href="https:\/\/www\.(schwaketenbad|therme-konstanz)\.de/);assert.match(a.nodes.get('settings').innerHTML,/Offizielle Website/)}});

test('arrival summaries are facility-specific and retain the same bus timetable link',()=>{const a=app('schwak').nodes.get('route').innerHTML,b=app('therme').nodes.get('route').innerHTML;assert.match(a,/Linie 12, Haltestelle Schwaketenbad/);assert.match(a,/Kostenlose Parkplätze/);assert.match(a,/Teilweise überdachte Fahrradstellplätze/);assert.match(b,/Linie 5 bis zum Eingang/);assert.match(b,/Linie 908 bis Sternenplatz/);assert.match(b,/Kostenpflichtiges Parkdeck/);assert.match(b,/E-Bike-Stellplätze/);for(const route of [a,b])assert.match(route,/https:\/\/www.stadtwerke-konstanz.de\/bus\/fahrplan\//)});

test('concept disclosure occurs once in existing help, with price and schedule provenance inline only',()=>{for(const id of ['schwak','therme']){const a=app(id);for(const k of ['home','times','prices',id==='schwak'?'courses':'offers','route'])assert.doesNotMatch(a.nodes.get(k).innerHTML,/Unabhängiges DR-Designkonzept/);const help=a.nodes.get('settings').innerHTML;assert.match(help,/Information und Hilfe.*Unabhängiges DR-Designkonzept/);assert.match(a.nodes.get('prices').innerHTML,/Preis-Richtwert/);assert.match(a.nodes.get('times').innerHTML,/Planstand 25.12.2026/);assert.doesNotMatch(a.nodes.get('home').innerHTML,/Planstand 25.12.2026/)}});

test('each pool has its own instantaneous dock indicator in portrait and landscape',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/data-facility=schwak\] \.dock a\[aria-current\]::after[^}]*bottom:2px/);assert.match(css,/data-facility=therme\] \.dock a\[aria-current\]::after[^}]*top:3px/);assert.match(css,/data-facility=schwak\] \.dock a\[aria-current\]::after\{left:0;top:9px/);assert.match(css,/data-facility=therme\] \.dock a\[aria-current\]::after\{left:auto;right:5px/)});

test('Adult slider caps at 5, reduced at 10, zero allowed and price is immediately exact',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices');const ev=(key,n)=>({target:{dataset:{count:key},value:String(n),matches:s=>s==='[data-count]'}});const original=a.nodes.get('prices').innerHTML;assert.match(original,/max="5" step="1" data-count="adult"/);assert.match(original,/max="10" step="1" data-count="reduced"/);a.eventHandlers['tasks:input'](ev('adult',99));a.eventHandlers['tasks:input'](ev('reduced',99));const end=a.fixture.price();a.fixture.setValues({adults:5,reduced:10});assert.equal(a.fixture.price(),end);a.eventHandlers['tasks:input'](ev('adult',0));a.eventHandlers['tasks:input'](ev('reduced',0));assert.equal(a.fixture.price(),null);assert.match(src,/quoteMotion\?\.cancel\(\).*prefers-reduced-motion: reduce/);assert.match(src,/estimate.textContent=next;flashQuote/)}});

test('price motion is optional and a second move cancels previous animation, never the number',()=>{const a=app('schwak','#prices','?view=app&lang=de',{},'2027-01-04T10:00:00Z');let animations=0,cancels=0;const estimate={textContent:'',animate(){animations++;return {cancel(){cancels++}}}}, readout={textContent:''};a.nodes.get('tasks').querySelector=s=>s.includes('.estimate')?estimate:readout;const input=n=>a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:String(n),matches:s=>s==='[data-count]'}});a.media.matches=true;input(2);assert.equal(animations,0);assert.equal(readout.textContent,'2');assert.equal(estimate.textContent,'18,00 €');a.media.matches=false;input(3);assert.equal(animations,1);input(4);assert.equal(animations,2);assert.equal(cancels,1);assert.equal(estimate.textContent,'36,00 €');assert.equal(readout.textContent,'4');a.media.matches=true;input(5);assert.equal(cancels,2);assert.equal(animations,2);assert.equal(estimate.textContent,'45,00 €')});

test('special opening date colors represent actual schedule changes, not regular nighttime closure',()=>{const a=app('schwak','#times','?view=app&lang=de',{},'2026-12-24T05:00:00Z'),b=app('therme','#times','?view=app&lang=de',{},'2026-12-24T05:00:00Z');assert.equal(a.fixture.scheduleKind('2026-12-24'),'special');assert.equal(a.fixture.scheduleKind('2026-12-25'),'closed');assert.equal(a.fixture.scheduleKind('2026-12-26'),'special');assert.equal(a.fixture.scheduleKind('2026-12-27'),'regular');assert.equal(b.fixture.scheduleKind('2026-12-24'),'special');assert.equal(b.fixture.scheduleKind('2026-12-25'),'regular');assert.equal(b.fixture.scheduleKind('2027-01-01'),'special');assert.equal(b.fixture.scheduleKind('2027-01-13'),'special');assert.equal(b.fixture.scheduleKind('2027-01-13',true),'regular');assert.equal(a.fixture.planClock(Date.parse('2026-12-27T02:00:00Z')).opened,false);assert.equal(a.fixture.scheduleKind('2026-12-27'),'regular');assert.match(a.nodes.get('times').innerHTML,/data-date="2026-12-25" aria-pressed="false" data-schedule="closed"/);assert.match(a.nodes.get('times').innerHTML,/Besondere Öffnungszeiten/);assert.match(b.nodes.get('times').innerHTML,/data-date="2026-12-25" aria-pressed="false" data-schedule="regular"/)});

test('range uses a native input inside an accessible filled capsule, with instant state and reduced motion',()=>{const a=app('therme','#prices');assert.match(a.nodes.get('prices').innerHTML,/class="range-pill" style="--fill:20%"><input type="range"/);let fill;const el={dataset:{count:'adult'},value:'5',parentElement:{style:{setProperty:(name,value)=>{assert.equal(name,'--fill');fill=value}}},matches:s=>s==='[data-count]'};a.eventHandlers['tasks:input']({target:el});assert.equal(fill,'100%');el.value='0';a.eventHandlers['tasks:input']({target:el});assert.equal(fill,'0%');const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/range-pill::before\{[^}]*width:var\(--fill,0%\)/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.quantity \.range-pill::before\{transition:none/);assert.match(css,/range-pill:has\(input:focus-visible\)/)});

test('internal calendar grid spans months, immediate set and reset use Berlin today without confirmation',()=>{for(const id of ['schwak','therme']){const a=app(id,'#times','?view=app&lang=de',{},'2026-12-26T05:30:00Z');assert.equal(a.fixture.shiftMonth('2026-12-01',1),'2027-01-01');assert.equal(a.fixture.dateGrid('2027-01-01').filter(Boolean).length,31);assert.equal(a.fixture.dateGrid('2027-02-01').filter(Boolean).length,28);assert.equal(a.fixture.setVisitDate('2027-01-13','times'),true);assert.equal(a.fixture.rangeStart,'2027-01-13');assert.equal(a.fixture.day,'2027-01-13');assert.equal(a.fixture.setVisitDate('2026-12-25','times'),false);assert.equal(a.fixture.setVisitDate('2026-12-26','times'),true);assert.equal(a.fixture.rangeStart,'2026-12-26');assert.equal(a.fixture.day,'2026-12-26');assert.doesNotMatch(a.nodes.get('times').innerHTML,/type="date"/);assert.match(a.nodes.get('times').innerHTML,/data-day="2026-12-26" aria-haspopup="dialog"/);assert.match(a.nodes.get('prices').innerHTML,/data-day="2026-12-26"/);assert.match(src,/data-calendar-reset.*applyCalendar\(dateNow\(\)\)/);assert.match(src,/calendar-legend/);assert.match(src,/data-calendar-date.*data-schedule/);assert.match(src,/choiceBox\?\.addEventListener\('cancel'/)}});
test('pointer math is continuous and clamps exactly with no jump during drag',()=>{const f=app('schwak').fixture;assert.equal(f.sliderPosition(10,20,100),0);assert.equal(f.sliderPosition(70,20,100),.5);assert.equal(f.sliderPosition(73,20,100),.53);assert.equal(f.sliderPosition(130,20,100),1);assert.match(src,/if\(dragging\?\.el!==el\)/);assert.match(src,/setPointerCapture/);assert.match(src,/lostpointercapture/)});


test('Both pool app Start identities use full venue names, semantic local date and no duplicate target time',()=>{for(const [id,title,logo] of [['schwak','Schwaketenbad','schwaketenbad'],['therme','Bodensee-Therme','bodensee-therme']]){const a=app(id,'#home','?view=app&lang=de',{},'2026-12-26T08:00:00Z'),home=a.nodes.get('home').innerHTML;assert.match(home,new RegExp('class="pool-title-name">'+title+'</span> <span class="pool-title-city">Konstanz'));assert.match(home,/class="home-date" datetime="2026-12-26"><span class="home-date-accessible">Samstag, 26. Dezember 2026/);assert.match(home,/data-current-clock.*data-countdown/);assert.doesNotMatch(home,/data-next-time|Planstand/);assert.match(home,/Öffnungszeiten.*10:00.*18:00|Öffnungszeiten.*09:00.*22:00/);const mast=fs.readFileSync(path.join(root,logo,'index.html'),'utf8');assert.equal((mast.match(/class="pool-logo"/g)||[]).length,1);assert.match(mast,new RegExp(logo+'-official\\.svg'));const legacy=app(id,'#home','?view=web');assert.match(legacy.nodes.get('home').innerHTML,/pool-title-city/);assert.match(legacy.nodes.get('home').innerHTML,/home-date/)}});


test('range pointer focus never paints the keyboard ring; keyboard re-entry and blur restore the normal modality',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices'),attrs=new Set();let fill='';const parent={setAttribute:n=>attrs.add(n),removeAttribute:n=>attrs.delete(n),style:{setProperty:(n,v)=>fill=v}},el={matches:s=>s==='[data-count]',parentElement:parent,dataset:{count:'adult'},value:'1',max:'5',focus(){assert.ok(attrs.has('data-pointer-focus'))},getBoundingClientRect:()=>({left:0,width:100}),setPointerCapture(){},hasPointerCapture:()=>false};const ev={target:el,pointerType:'touch',pointerId:6,clientX:25,preventDefault(){}};a.eventHandlers['tasks:pointerdown'](ev);assert.ok(attrs.has('data-dragging'));assert.ok(attrs.has('data-pointer-focus'));assert.equal(fill,'25%');a.eventHandlers['tasks:pointermove']({...ev,clientX:31});assert.equal(fill,'31%');a.eventHandlers['tasks:pointerup']({...ev,clientX:31});assert.equal(attrs.has('data-dragging'),false);assert.equal(attrs.has('data-pointer-focus'),true);assert.equal(el.value,'2');assert.equal(fill,'40%');a.eventHandlers['tasks:keydown']({target:el,key:'ArrowRight'});assert.equal(attrs.has('data-pointer-focus'),false);assert.ok(attrs.has('data-keyboard-focus'));a.eventHandlers['tasks:focusout']({target:el});assert.equal(attrs.size,0)}const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/range-pill:has\(input:focus-visible\):not\(\[data-pointer-focus\]\).*outline:3px solid var\(--accent\)/);assert.match(css,/range-pill\[data-pointer-focus\]\{outline:none/);assert.match(css,/range-pill input\[type=range\]::-webkit-slider-runnable-track\{[^}]*background:transparent/);assert.match(css,/data-keyboard-focus.*outline-color:Highlight/)});


test('v56 pool apps retain separate visual identities and task surfaces with readable countdown and amount contrast',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/data-facility=schwak\]\{--pool-canvas:radial-gradient\(ellipse at 113%/);assert.match(css,/data-facility=therme\]\{--pool-canvas:radial-gradient\(ellipse at 4% 0%,#fff3d4/);for(const section of ['home','times','prices','courses','offers','route','settings'])assert.match(css,new RegExp('#'+section+'[ >.]'));assert.match(css,/#home \.visit-clock \.clock-count\{background:var\(--dark-glass\).*color:#fff/);assert.match(css,/#prices \.estimate\{background:var\(--dark-glass\);color:#fff/);assert.match(css,/timecard\[data-schedule=regular\]/);assert.match(css,/forced-colors:active/);const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);for(const c of ['#123f5c','#09677d','#244c42','#316655'])assert.ok(1.05/(lum(c)+.05)>4.5,c);});


test('v57 richer signature glass uses distinct dark blue and thermal colors, contrast and explicit active affordances',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/--signature-glass:radial-gradient\(ellipse at 112% 0%/);assert.match(css,/--signature-glass:radial-gradient\(ellipse at 113% -10%,#d1b78555/);assert.match(css,/#home>\.panel\{background:var\(--signature-glass\)/);assert.match(css,/screen:not\(#home\)>h1\{padding:10px 14px 9px.*background:var\(--signature-glass\)/);assert.match(css,/data-facility=schwak\] \.dock a\[aria-current\]\{background:var\(--signature-solid\);color:#fff/);assert.match(css,/data-facility=therme\] \.dock a\[aria-current\]\{background:linear-gradient\(140deg,#f8eaca/);assert.match(css,/prefers-reduced-transparency:reduce/);const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);for(const c of ['#102f54','#125c7f','#08758b','#173e35','#285d4f','#316655'])assert.ok(1.05/(lum(c)+.05)>4.5,c);});


test('v57 static mirror dock is distinctly colored, specular and retains the single portrait/landscape interaction area',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/--dock-mirror:linear-gradient\(180deg,#effcff 0%,#a8e7f7/);assert.match(css,/--dock-mirror:linear-gradient\(180deg,#fff3d4 0%,#d9c497/);assert.match(css,/\.dock::before\{content:"";position:absolute.*pointer-events:none/);assert.match(css,/\.dock\{background:var\(--dock-mirror\).*backdrop-filter:none/);assert.match(css,/\.dock\{background:var\(--rail-mirror\)/);assert.match(css,/\.dock a:focus-visible\{outline:2px solid currentColor/);assert.match(css,/forced-colors:active.*dock a\[aria-current\]\{background:Highlight;color:HighlightText/);});


test('single canonical live price precedes every calculator field in both facilities and stays clear of header/dock',()=>{for(const id of ['schwak','therme'])for(const mode of ['app','web']){const a=app(id,'#prices','?view='+mode+'&lang=de',{},'2027-01-04T10:00:00Z'),markup=a.nodes.get('prices').innerHTML;assert.equal((markup.match(/class="estimate"/g)||[]).length,1);assert.ok(markup.indexOf('class="price-quote"')<markup.indexOf('class="visit-date-control"'));assert.ok(markup.indexOf('class="estimate"')<markup.indexOf('class="quantity"'));assert.match(markup,/Preis-Richtwert · Stand 25.12.2026/);assert.doesNotMatch(a.nodes.get('home').innerHTML,/class="estimate"/);assert.match(markup,/class="price-field"/);const old=a.fixture.price();a.eventHandlers['tasks:input']({target:{matches:q=>q==='[data-count]',dataset:{count:'adult'},value:'2',parentElement:{style:{setProperty(){}}}}});assert.notEqual(a.fixture.price(),old);assert.equal(a.nodes.get('prices').innerHTML,markup);}const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/#prices \.price-quote\{position:sticky;top:calc\(var\(--head\) \+ env\(safe-area-inset-top,0px\)/);assert.match(css,/#prices \.price-field.*min-height:44px/);assert.match(css,/#prices \.quantity \.range-pill,#prices \.quantity input\[type=range\]\{height:44px;min-height:44px/);});


test('all pool task titles have a seamless local halo rather than a boxed capsule, without changing mast or dock',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/data-facility=schwak\]\{--heading-shimmer:#b9e8f3b0/);assert.match(css,/data-facility=therme\]\{--heading-shimmer:#fff1cfb0/);assert.match(css,/data-facility\] \.screen:not\(#home\)>h1\{padding:7px 5px 5px;.*border:0;border-radius:0;box-shadow:none;background:radial-gradient\(ellipse at 18% 52%,var\(--heading-shimmer\),transparent 72%\);color:var\(--surface-ink\)/);assert.match(css,/prefers-reduced-transparency:reduce.*screen:not\(#home\)>h1\{background:none/);});


test('Schwak three-category compact course rows have one Buchen action, one honest note, and anchored one-tap existing dates',()=>{const a=app('schwak','#courses');for(const group of [1,2,3]){a.fixture.setValues({group});const markup=a.fixture.renderCourses();const rows=a.fixture.programs().filter(p=>p.cat===group);assert.equal((markup.match(/class="course-row"/g)||[]).length,rows.length);assert.equal((markup.match(/data-book-course=/g)||[]).length,rows.length);assert.equal((markup.match(/class="source-note course-source"/g)||[]).length,1);assert.match(markup,/Terminauswahl \(Vorschau, keine Buchung\)/);assert.doesNotMatch(markup,/data-course-slot|data-save-course|Gemerkt|Merken|Vormerken|data-group="4"/);}assert.match(src,/p.slots.filter\(upcoming\)/);assert.match(src,/data-course-date=.*aria-pressed/);assert.match(src,/chooseCourseSlot\(k,b.dataset.courseDate\).*closeChoice\(\);drawPanel\('courses'\)/);const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/course-row\{display:grid;grid-template-columns:minmax\(0,1fr\) max-content/);assert.match(css,/course-book\{grid-column:2;min-height:44px/);assert.match(css,/pool-choice\[data-course-popup\]\{position:fixed;inset:auto/);});


test('anchored course chooser clamps near its Buchen control within portrait/landscape visual viewport',()=>{const f=app('schwak').fixture;const below=f.coursePopupPlacement({left:220,right:300,top:120,bottom:164},{left:0,top:0,width:320,height:568},290,220);assert.equal(below.x,10);assert.equal(below.y,170);const above=f.coursePopupPlacement({left:220,right:300,top:500,bottom:544},{left:0,top:0,width:320,height:568},290,220);assert.equal(above.y,274);const wide=f.coursePopupPlacement({left:530,right:610,top:240,bottom:284},{left:44,top:20,width:620,height:280},330,210);assert.ok(wide.x>=52&&wide.x+330<=656);assert.ok(wide.y>=28&&wide.y+210<=292);});


test('prices consolidate all factual rebates and rates behind one labeled disclosure without shrinking sliders',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices'),markup=a.nodes.get('prices').innerHTML;assert.equal((markup.match(/class="panel"/g)||[]).length,1);assert.equal((markup.match(/class="price-facts"/g)||[]).length,1);assert.equal((markup.match(/class="estimate"/g)||[]).length,1);assert.ok(markup.indexOf('class="estimate"')<markup.indexOf('class="price-facts"'));if(id==='schwak'){assert.match(markup,/Rabatte &amp; Bezahlung/);assert.match(markup,/Unter 6 frei/);assert.match(markup,/Familienpass-Bedingungen/);assert.match(markup,/Zeitkarten \+1 € je angefangene 30 Minuten/);}else{for(const term of ['Sauna · 3 Std. 27,50 / 30,50 €, Tag 36 / 39 €','So–Do ab 18 Uhr: Thermen 16,50 / 19 €, Sauna 27,50 / 30,50 €','Salzraum +9,50 €','Sauna ab 6 Jahren','Thermen bis einschließlich 2 Jahre frei','Bedingungen beim Betreiber prüfen'])assert.ok(markup.includes(term),term);}assert.match(markup,/<details class="price-facts"><summary id="price-facts-title">/);assert.doesNotMatch(markup,/price-facts[^>]*hidden/);}const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/#prices \.quantity \.range-pill,#prices \.quantity input\[type=range\]\{height:44px;min-height:44px/);assert.match(css,/#prices \.price-facts-grid\{display:grid;grid-template-columns:minmax\(0,1fr\)/);assert.match(css,/@media \(min-width:365px\)\{#prices \.price-facts-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);});


test('portrait mirror dock reserves only 48px before a single safe-area inset and preserves full 44px targets',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8'),tail=css.slice(css.lastIndexOf('/* v60 portrait dock'));assert.match(tail,/@media \(max-width:860px\) and \(orientation:portrait\)/);assert.match(tail,/--dock:48px/);assert.match(tail,/bottom:0;padding:2px max\(5px,env\(safe-area-inset-right,0px\)\) calc\(2px \+ env\(safe-area-inset-bottom,0px\)\)/);assert.match(tail,/dock a\{min-height:44px;gap:1px/);assert.match(tail,/dock svg\{width:22px;height:22px/);assert.equal(44+2+2,48);assert.match(css,/padding-bottom:calc\(var\(--dock\) \+ env\(safe-area-inset-bottom,0px\) \+ 5px\)/);});


test('v62 both colored portrait docks use a full-width feathered top transition, larger icons and no pointer interception',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8'),tail=css.slice(css.lastIndexOf('/* v62 dock edge'));assert.match(tail,/data-facility=schwak\]\{--dock-top:#effcff/);assert.match(tail,/data-facility=therme\]\{--dock-top:#fff3d4/);assert.match(tail,/max-width:860px\) and \(orientation:portrait\)/);assert.match(tail,/dock\{bottom:0;padding:0 .*calc\(2px \+ env\(safe-area-inset-bottom,0px\)\).*border:0;border-radius:0;box-shadow:none/);assert.match(tail,/dock::before\{inset:auto 0 100%;height:12px.*linear-gradient\(to bottom,transparent.*pointer-events:none/);assert.match(tail,/dock svg\{width:24px;height:24px/);assert.match(tail,/prefers-reduced-transparency:reduce.*dock::before\{display:none/);});


test('price banner gives actual amounts larger typography but retains compact unavailable messages and one live price',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices','?view=app&lang=de',{},'2027-01-04T10:00:00Z');assert.match(a.nodes.get('prices').innerHTML,/class="estimate" data-quote-kind="amount"/);a.fixture.setValues({adults:0,reduced:0});assert.match(a.fixture.renderPrices(),/class="estimate" data-quote-kind="message"/);assert.equal((a.fixture.renderPrices().match(/class="estimate"/g)||[]).length,1);}const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/price-quote\{min-height:52px/);assert.match(css,/estimate\[data-quote-kind=amount\]\{font-size:clamp\(1.35rem,6.6vw,2.1rem\)/);});


test('tall portrait price card uses extra available height without changing short viewport base or adding another amount',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8');assert.match(css,/@media \(min-height:760px\) and \(max-width:860px\) and \(orientation:portrait\)\{html\[data-pool-app=true\] #prices \.price-quote\{min-height:clamp\(68px,9dvh,76px\)/);assert.match(css,/#prices \.price-quote\{min-height:52px/);for(const id of ['schwak','therme'])assert.equal((app(id,'#prices').nodes.get('prices').innerHTML.match(/class="estimate"/g)||[]).length,1);});

test('Schwak single-zone selected day omits redundant facility heading but retains actual time details; Therme zones stay labelled',()=>{const schwak=app('schwak','#times','?view=app&lang=de',{},'2027-01-04T10:00:00Z').fixture.renderTimes(),therme=app('therme','#times','?view=app&lang=de',{},'2027-01-04T10:00:00Z').fixture.renderTimes();assert.doesNotMatch(schwak,/<h3>Schwaketenbad/);assert.match(schwak,/class="timecard"[^>]*><strong>/);assert.match(schwak,/Letzter Einlass/);assert.match(schwak,/Verlassen bis/);assert.match(therme,/<h3>Thermalbad<\/h3>/);assert.match(therme,/<h3>Sauna<\/h3>/);assert.match(fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8'),/data-facility=schwak\] #times \.facts\{grid-template-columns:minmax\(0,1fr\)/);});


test('v65 taller portrait calculator gains breathing room and prominent amount, without changing short layout',()=>{const css=fs.readFileSync(path.join(__dirname,'../styles/pools.css'),'utf8'),tail=css.slice(css.lastIndexOf('/* Tall portrait calculators'));assert.match(tail,/min-height:820px/);assert.match(tail,/padding-top:clamp\(20px,3dvh,26px\)/);assert.match(tail,/price-quote\{min-height:clamp\(88px,11dvh,98px\)/);assert.match(tail,/estimate\[data-quote-kind=amount\]\{font-size:clamp\(1.7rem,7.6vw,2.4rem\)/);assert.match(css,/#prices \.price-quote\{min-height:52px/);for(const id of ['schwak','therme'])assert.equal((app(id,'#prices').nodes.get('prices').innerHTML.match(/class="estimate"/g)||[]).length,1);});


test('v66 pool skip link focuses active section without changing hash and exposes one full localized date',()=>{for(const id of ['schwak','therme'])for(const [lang,day] of [['de','Samstag'],['en','Saturday'],['ru','суббота']]){const a=app(id,'#prices','?view=app&lang='+lang,{},'2026-12-26T08:00:00Z');assert.match(a.nodes.get('home').innerHTML,new RegExp('class="home-date-accessible">'+day,'i'));assert.match(a.nodes.get('home').innerHTML,/aria-hidden="true" class="home-date-day"/);let prevented=false;a.eventHandlers['doc:click']({target:{closest:()=>({classList:{contains:()=>true}})},preventDefault(){prevented=true}});assert.ok(prevented);assert.equal(a.location.hash,'#prices');const html=fs.readFileSync(path.join(root,id==='schwak'?'schwaketenbad':'bodensee-therme','index.html'),'utf8');assert.match(html,/<a class="skip" href="#tasks">/);assert.match(html,/<main id="tasks" tabindex="-1">/);}});

test('Schwak family rates cap billed own eligible children at two, ordinary rate never caps',()=>{const a=app('schwak').fixture;for(const day of ['2027-01-04','2027-01-02'])for(const duration of [1,2])for(const adults of [1,2]){a.setValues({day,duration,adults,reduced:2,family:true});const capped=a.price();for(const reduced of [3,10]){a.setValues({reduced});assert.equal(a.price(),capped);assert.match(a.renderPrices(),/data-family checked/);assert.match(a.renderPrices(),/eigene berechtigte Kinder/);}a.setValues({family:false,reduced:2});const ordinary=a.price();for(const reduced of [3,10]){a.setValues({reduced});assert.ok(a.price()>ordinary);}}a.setValues({day:'2027-01-04',duration:1,adults:2,reduced:10,family:true});assert.equal(a.price(),26.4);a.setValues({day:'2027-01-02'});assert.equal(a.price(),30.4);a.setValues({day:'2027-01-04',duration:2});assert.equal(a.price(),32.8);a.setValues({day:'2027-01-02'});assert.equal(a.price(),36.8);});


test('both pools display the selected visit date consistently after a week button selection',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#times');
  const select=date=>a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{date},hasAttribute:()=>false})}});
  select('2026-12-29');
  assert.equal(a.fixture.rangeStart,'2026-12-25','week start stays stable');
  assert.equal(a.fixture.day,'2026-12-29');
  assert.match(a.nodes.get('times').innerHTML,/data-date="2026-12-29" aria-pressed="true"/);
  assert.match(a.nodes.get('times').innerHTML,/data-day="2026-12-29"/,'calendar button must show the chosen visit date');
  assert.match(a.nodes.get('prices').innerHTML,/data-day="2026-12-29"/);
  const reopened=app(id,'#times','?view=app&lang=de',Object.fromEntries(a.storage));
  assert.match(reopened.nodes.get('times').innerHTML,/data-day="2026-12-29"/);
 }
});

test('both pools explicitly report temporary-only dates when local writes fail',()=>{
 for(const id of ['schwak','therme'])for(const [lang,copy] of [['de',/Nur in dieser Sitzung/],['en',/Only for this session/],['ru',/Только в этой сессии/]]){
  const a=app(id,'#times','?view=app&lang='+lang,{},'2026-12-25T10:00:00Z',true);
  assert.equal(a.fixture.setVisitDate('2026-12-29','times'),true,'local session still works');
  assert.match(a.nodes.get('status').textContent,copy);
  assert.equal(a.fixture.day,'2026-12-29');
  assert.equal(a.storage.has('dr.pool.'+id+'.day'),false);
  a.nodes.get('status').textContent='';
  a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{date:'2026-12-30'},hasAttribute:()=>false})}});
  assert.equal(a.fixture.day,'2026-12-30');
  assert.match(a.nodes.get('status').textContent,copy);
 }
});


test('both pools calendar dialog marks the actual selected visit rather than the week start',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#times','?view=app&lang=de',{['dr.pool.'+id+'.day']:JSON.stringify('2026-12-29'),['dr.pool.'+id+'.rangeStart']:JSON.stringify('2026-12-25')},'2026-12-25T10:00:00Z',false,true);
  a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{day:'2026-12-29'},hasAttribute:k=>k==='data-day',closest:()=>({id:'times'})})}});
  const dialog=a.nodes.get('visit-calendar');
  assert.equal(dialog.open,true);
  assert.match(dialog.innerHTML,/data-calendar-date="2026-12-29" data-schedule="regular" aria-pressed="true"[^>]*tabindex="0"/);
 }
});

test('RC197 pool Start places the real visit dashboard before decorative photo including legacy links',()=>{for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){const a=app(id,'#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z');const h=a.nodes.get('home').innerHTML;assert.ok(h.indexOf('class="panel"')<h.indexOf('class="water-view"'));assert.ok(h.indexOf('class="visit-clock"')<h.indexOf('class="home-date"'));assert.equal((h.match(/data-countdown/g)||[]).length,1);const legacy=app(id,'#home','?view=web&lang='+lang,{},'2027-01-11T09:00:00Z');assert.equal(legacy.nodes.get('home').innerHTML,h)}});
test('RC197 thermal visit planning shows selected date and the real price quote, updates after changes and preserves the six tabs',()=>{for(const lang of ['de','en','ru']){const a=app('therme','#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z');let home=()=>a.nodes.get('home').innerHTML,prices=()=>a.nodes.get('prices').innerHTML;assert.match(home(),/class="thermal-visit"/);assert.match(home(),/data-day="2027-01-11"/);const extract=(str,klass)=>str.match(new RegExp('class="'+klass+'"[^>]*>([^<]*)<'))?.[1];assert.equal(extract(home(),'thermal-total'),extract(prices(),'estimate'));a.fixture.setVisitDate('2027-01-12','home');assert.match(home(),/data-day="2027-01-12"/);a.fixture.go('prices','navigate');a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:'2',matches:s=>s==='[data-count]'}});a.fixture.go('home','navigate');assert.notEqual(extract(home(),'thermal-total'),undefined);assert.equal(extract(home(),'thermal-total'),a.fixture.quote());assert.equal((a.nodes.get('dock').innerHTML.match(/<a href=/g)||[]).length,6)}});
test('RC198 pool group summary and named range values stay live without extra fares',()=>{for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){
 const a=app(id,'#prices','?view=app&lang='+lang,{},'2027-01-04T10:00:00Z');a.fixture.setValues({adults:2,reduced:1});
 const markup=a.fixture.renderPrices();assert.match(markup,/data-group-count>3<\/span>/);assert.equal((markup.match(/class="estimate"/g)||[]).length,1);assert.match(markup,/data-count="adult" value="2" aria-label="[^"]+"/);
 const out={textContent:'3'},root=a.nodes.get('tasks'),old=a.fixture.price();root.querySelector=s=>s==='[data-group-count]'?out:null;
 a.eventHandlers['tasks:input']({target:{matches:q=>q==='[data-count]',dataset:{count:'adult'},value:'5',parentElement:{style:{setProperty(){}}}}});
 assert.equal(out.textContent,'6');assert.notEqual(a.fixture.price(),old);
}});

test('RC199 selected-date home planner is shared by both facilities and reaches the actual price calculator in one action',()=>{
 for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){
  const a=app(id,'#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z');
  const home=()=>a.nodes.get('home').innerHTML;
  assert.match(home(),/class="thermal-visit"[^>]+aria-label=/);
  assert.match(home(),/data-day="2027-01-11"/);
  assert.match(home(),/data-plan-action="prices"[^>]+aria-label=/);
  assert.match(home(),/class="visit-plan-meta"[^>]*>1 (?:Person|visitor|посетитель)[^<]*(?:25\.12\.2026|25 Dec 2026)/);
  assert.ok(home().includes(a.fixture.quote()));
  assert.equal(a.fixture.setVisitDate('2027-01-13','home'),true);
  assert.match(home(),/data-day="2027-01-13"/);
  assert.ok(home().includes(a.fixture.quote()));
  a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{planAction:'prices'}})}});
  assert.equal(a.fixture.active,'prices');assert.equal(a.location.hash,'#prices');
  a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:'3',matches:k=>k==='[data-count]'}});
  a.fixture.go('home','navigate');
  assert.ok(home().includes(a.fixture.quote()));assert.match(home(),/class="visit-plan-meta"[^>]*>[^<]+3/);
  assert.equal((a.nodes.get('dock').innerHTML.match(/<a href=/g)||[]).length,6);
 }
});
test('RC199 thermal draft persists independently across reload and reset, rejecting malformed or foreign selections',()=>{
 const key='dr.pool.therme.visit.v1',foreign='dr.pool.schwak.visit.v1',initial={[key]:JSON.stringify({adult:2,reduced:1,duration:1,tariff:'sauna'}),[foreign]:JSON.stringify({adult:5,reduced:10,duration:2,family:true})};
 const a=app('therme','#home','?view=app&lang=de',initial,'2027-01-11T09:00:00Z');
 assert.equal(a.fixture.price(),82.5);assert.match(a.nodes.get('home').innerHTML,/<\/time> · Sauna/);assert.match(a.nodes.get('prices').innerHTML,/10:00–22:00 · Einlass bis 21:00/);assert.match(a.nodes.get('home').innerHTML,/82,50/);
 a.fixture.go('prices','navigate');a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:'4',matches:k=>k==='[data-count]'}});
 assert.deepEqual(JSON.parse(a.storage.get(key)),{adult:4,reduced:1,duration:1,tariff:'sauna'});
 const restored=app('therme','#home','?view=app&lang=de',Object.fromEntries(a.storage),'2027-01-11T09:00:00Z');
 assert.equal(restored.fixture.price(),137.5);assert.equal(restored.storage.get(foreign),initial[foreign]);
 restored.fixture.go('prices','navigate');restored.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{resetVisit:''}})}});
 assert.equal(restored.fixture.price(),16.5);assert.deepEqual(JSON.parse(restored.storage.get(key)),{adult:1,reduced:0,duration:1,tariff:'bath'});
 const damaged=app('therme','#home','?view=app&lang=de',{[key]:JSON.stringify({adult:999,reduced:-1,duration:4,tariff:'wrong'})},'2027-01-11T09:00:00Z');
 assert.equal(damaged.fixture.price(),16.5);
 const blocked=app('therme','#prices','?view=app&lang=de',{},'2027-01-11T09:00:00Z',true);
 blocked.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:'2',matches:k=>k==='[data-count]'}});
 assert.equal(blocked.fixture.price(),33);assert.match(blocked.nodes.get('status').textContent,/Nur diese Sitzung/);
});
test('RC199 Schwak home loads the existing visit preferences and never turns a closed day into a paid estimate',()=>{
 const a=app('schwak','#home','?view=app&lang=de',{'dr.pool.schwak.visit.v1':JSON.stringify({adult:2,reduced:0,duration:2,family:false})},'2026-12-24T09:00:00Z');
 assert.equal(a.fixture.price(),22);assert.match(a.nodes.get('home').innerHTML,/class="sw-visit-amount">22,00/);
 assert.equal(a.fixture.setVisitDate('2026-12-25','home'),true);
 assert.match(a.nodes.get('home').innerHTML,/class="sw-visit-amount">Laut Plan geschlossen/);
 assert.match(a.nodes.get('home').innerHTML,/data-day="2026-12-25"/);
});

test('RC200 pool Start puts the selected visit before today’s clock and shows one direct price action',()=>{for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){const a=app(id,'#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z');const h=a.nodes.get('home').innerHTML;assert.ok(h.indexOf('class="thermal-visit"')<h.indexOf('class="visit-clock"'));assert.equal((h.match(/data-plan-action="prices"/g)||[]).length,1);assert.match(h,/class="today-line"/);assert.match(h,/data-current-clock/);assert.match(h,/data-countdown/);assert.match(h,/data-day="2027-01-11"/);assert.match(h,/class="visit-plan-meta"/)}});

test('RC201 pool visible quote and weekday text appear in their accessible names in every locale',()=>{for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){
 const a=app(id,'#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z'),h=a.nodes.get('home').innerHTML;
 const quote=h.match(/data-plan-action="prices" aria-label="([^"]+)"><small>([^<]+)<\/small><output[^>]+>([^<]+)<\/output><span[^>]+>›<\/span><small>([^<]+)<\/small>/);
 assert.ok(quote);assert.equal(quote[1],quote.slice(2).join(' '));
 const buttons=[...a.nodes.get('times').innerHTML.matchAll(/data-date="([^"]+)"[^>]+aria-label="([^"]+)"><small>([^<]+)<\/small>\s*<b>([^<]+)<\/b>/g)];
 assert.equal(buttons.length,7);for(const [,date,name,weekday,number] of buttons){assert.ok(name.startsWith(weekday+' '+number+' · '));assert.ok(name.includes(new Intl.DateTimeFormat(lang,{timeZone:'UTC',dateStyle:'long'}).format(new Date(date+'T12:00Z'))))}
}});

test('RC210 compact home is a single read-only handoff; canonical editable visit remains in price tab',()=>{for(const id of ['schwak','therme'])for(const lang of ['de','en','ru']){
 const a=app(id,'#home','?view=app&lang='+lang,{},'2027-01-11T09:00:00Z'),home=()=>a.nodes.get('home').innerHTML,prices=()=>a.nodes.get('prices').innerHTML;
 assert.doesNotMatch(home(),/data-plan-field|visit-date-button|type="range"|data-choice-key/);
 assert.equal((home().match(/data-plan-action="prices"/g)||[]).length,1);assert.match(home(),/data-day="2027-01-11"/);
 a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{planAction:'prices'}})}});assert.equal(a.fixture.active,'prices');
 for(const k of ['data-count="adult"','data-count="reduced"','data-duration',id==='therme'?'data-tariff':'data-family'])assert.ok(prices().includes(k));
 a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:'2',matches:k=>k==='[data-count]'}});
 a.eventHandlers['tasks:input']({target:{dataset:{count:'reduced'},value:'1',matches:k=>k==='[data-count]'}});
 a.eventHandlers['tasks:change']({target:{dataset:{},value:'2',matches:k=>k==='[data-duration]'}});
 a.eventHandlers['tasks:change']({target:{dataset:{},value:'sauna',checked:true,matches:k=>k===(id==='therme'?'[data-tariff]':'[data-family]')}});
 assert.equal(a.fixture.price(),id==='therme'?108:25.2);assert.ok(prices().includes(a.fixture.quote()));
 const old=a.fixture.price();a.eventHandlers['tasks:change']({target:{dataset:{},value:'99',matches:k=>k==='[data-duration]'}});assert.equal(a.fixture.price(),old);
 assert.equal(a.fixture.setVisitDate('2027-01-16','prices'),true);assert.ok(prices().includes(a.fixture.quote()));assert.notEqual(a.fixture.price(),old);
 a.fixture.go('home','navigate');assert.ok(home().includes(a.fixture.quote()));assert.match(home(),/data-day="2027-01-16"/);
 assert.doesNotMatch(a.nodes.get('settings').innerHTML,/data-day|sw-visit-summary|visit-plan/);
}});
// RC208 visitor estimate alternatives share the canonical tariff math without changing selected duration.
test('duration alternatives preserve selected estimate and selected-day entry context',()=>{const a=app('schwak','#prices','?view=app&lang=de',{},'2027-01-11T10:00:00Z').fixture,b=app('therme','#prices','?view=app&lang=de',{},'2027-01-11T10:00:00Z').fixture;a.setValues({day:'2027-01-11',adults:2,reduced:1,duration:1,family:false});assert.deepEqual([a.price(0),a.price(1),a.price(2)],[18,25.5,31.5]);assert.equal(a.price(),25.5);assert.match(a.renderPrices(),/09:00–21:00 · Einlass bis 20:00/);b.setValues({day:'2027-01-12',adults:1,reduced:1,duration:1,tariff:'sauna'});assert.deepEqual([b.price(0),b.price(1),b.price(2)],[null,55,72]);assert.equal(b.price(),55);assert.match(b.renderPrices(),/10:00–22:00 · Einlass bis 21:00 · Dienstag laut veröffentlichtem Plan: Damensauna/);});
test('Pool Start day scale follows the published hours and hides the open bar on closed days',()=>{for(const [id,x,w] of [['schwak',67,226],['therme',67,189]]){const h=app(id,'#home','?view=app&lang=de',{},'2027-01-11T09:00:00Z').nodes.get('home').innerHTML;assert.match(h,new RegExp('class="scale-open" x="'+x+'" y="6" width="'+w+'"'));assert.match(h,/class="scale-now" cx="86"/);assert.match(h,/class="day-scale" aria-hidden="true"/)}});
test('Pool Start date reads naturally in German and Russian',()=>{const text=(id,lang)=>app(id,'#home','?view=app&lang='+lang,{},'2026-12-26T08:00:00Z').nodes.get('home').innerHTML;assert.match(text('schwak','de'),/class="home-date-day">26\.<[\s\S]*Dezember 2026/);assert.match(text('therme','ru'),/class="home-date-day">26<[\s\S]*<span>декабря 2026/)});
