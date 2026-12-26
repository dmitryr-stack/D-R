'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'../dist'),src=fs.readFileSync(path.join(root,'pools/engine.js'),'utf8');
function app(facility,hash='#home',query='?view=app&lang=de',initial={},now='2026-12-25T10:00:00Z'){
 const nodes=new Map(),eventHandlers={},storage=new Map(Object.entries(initial));let scroll=0,timerSequence=0;const timers=new Map();const media={matches:true,addEventListener(k,f){eventHandlers['media:'+k]=f}};const fixed=new Date(now);class Clock extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return +fixed}};
 const node=(id='')=>({id,hidden:false,innerHTML:'',textContent:'',className:'',append(el){nodes.set(el.id,el)},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},querySelector(){return null},scrollIntoView(){},focus(){},addEventListener(k,f){eventHandlers[id+':'+k]=f},contains(){return false}});
 for(const k of ['tasks','dock','profile-title','status','pool-language','pool-language-wrap','pool-language-code'])nodes.set(k,node(k));
 const location={hash,search:query,href:'https://demo.local/'+(facility==='therme'?'bodensee-therme':'schwaketenbad')+'/'+query+hash};
 const ctx={document:{hidden:false,documentElement:{dataset:{facility}},querySelector:s=>nodes.get(s.slice(1))||null,getElementById:id=>nodes.get(id),createElement:()=>node(),scrollingElement:{get scrollTop(){return scroll}},addEventListener(k,f){eventHandlers['doc:'+k]=f}},navigator:{},URL,URLSearchParams,location,history:{replaceState(s,t,h){location.hash=String(h).startsWith('#')?h:new URL(h,location.href).hash;},pushState(s,t,h){location.hash=h}},matchMedia:()=>media,window:{isSecureContext:false,scrollTo(o){scroll=o.top}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(k,f){eventHandlers[k]=f},console,Intl,Date:Clock,setTimeout:f=>{timers.set(++timerSequence,f);return timerSequence},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(src.replace(/\}\)\(\);\s*$/, "globalThis.fixture={hours,setVisitDate,dateGrid,shiftMonth,sliderPosition,scheduleKind,renderTimes,get rangeStart(){return rangeStart},get day(){return day},planClock,localInstant,holiday,saunaRule,validDate,price,upcoming,programs,renderCourses,renderPrices,go,get active(){return active},setValues(v){({day,adults,reduced,duration,family,tariff,group}={day,adults,reduced,duration,family,tariff,group,...v})}};})();"),ctx);
 return {nodes,location,eventHandlers,storage,media,timers,document:ctx.document,markup:ctx.document.documentElement,fixture:ctx.fixture,get scroll(){return scroll},set scroll(v){scroll=v}};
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
test('Web mode retains full content; thermal offers link only to its own operator and no fake course catalog',()=>{
 const a=app('therme','#offers','?view=web&lang=en');assert.equal([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,6);
 const html=a.nodes.get('offers').innerHTML;for(const title of ['Thermal baths','Sauna','Wellness'])assert.match(html,new RegExp(title));assert.doesNotMatch(html,/href="https:\/\//);assert.match(a.nodes.get('settings').innerHTML,/href="https:\/\/www.therme-konstanz.de\//);
 assert.doesNotMatch(html,/Schwaketenbad|Rheinstrandbad|course catalog/i);
 assert.match(a.nodes.get('times').innerHTML,/Sauna/);assert.match(a.nodes.get('prices').innerHTML,/data-tariff/);
});
test('Facility source dates, course slot choices, estimates, maps and offline caches remain available',()=>{
 const a=app('schwak','#classes','?view=app&lang=en');assert.equal(a.location.hash,'#courses');
 assert.match(a.nodes.get('courses').innerHTML,/data-course-slot/);assert.match(a.nodes.get('prices').innerHTML,/data-family/);
 assert.match(a.nodes.get('times').innerHTML,/data-day/);
 const route=a.nodes.get('route').innerHTML;assert.match(route,/Google Maps/);assert.match(route,/Apple Maps/);assert.match(route,/mailto:kontakt@konstanzer-baeder.de/);assert.match(route,/stadtwerke-konstanz.de\/bus\/fahrplan/);assert.doesNotMatch(route,/href="https:\/\/www.schwaketenbad.de/i);
 for(const n of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,n,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,n,'sw.js'),'utf8');
  assert.match(page,/\/pools\/engine.js\?v=21/);assert.match(sw,/\/pools\/engine.js\?v=21/);assert.match(sw,/\/pools\/style.css\?v=22/);assert.doesNotMatch(sw,/api\/|rhein|baederguide/i);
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
test('Local saved course survives reconstruction; past date is marked and no new expired selection is available',()=>{
 const storage={'dr.pool.schwak.courses': JSON.stringify({'3':'0115-1800'})};
 const saved=app('schwak','#courses','?view=app&lang=de',storage);saved.fixture.setValues({group:4});assert.match(saved.fixture.renderCourses(),/0115-1800" selected/);assert.match(saved.fixture.renderCourses(),/Gemerkt/);
 const past=app('schwak','#courses','?view=app&lang=de',storage,'2027-02-01T10:00Z');past.fixture.setValues({group:4});assert.match(past.fixture.renderCourses(),/Vergangenheit/);assert.doesNotMatch(past.fixture.renderCourses(),/option value="0115-1800/);assert.equal(past.fixture.upcoming('0115-1800'),false);
 const other=app('therme','#settings','?view=app&lang=de',storage);assert.doesNotMatch(other.nodes.get('settings').innerHTML,/Gemerkt|Kurse/);
});
test('Facility reselect retains position, explicit task navigation restores stored offsets',()=>{
 const a=app('schwak','#times');a.scroll=410;a.fixture.go('times','navigate');assert.equal(a.scroll,410);a.fixture.go('prices','navigate');assert.equal(a.scroll,0);a.scroll=160;a.fixture.go('times','history');assert.equal(a.scroll,410);a.fixture.go('prices','history');assert.equal(a.scroll,160);
});

test('App header owns language on both pools, changing language keeps the current screen and visit settings; web retains settings language',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#settings','?view=app&lang=de',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  const selector=a.nodes.get('pool-language');assert.equal(a.markup.dataset.poolApp,'true');assert.equal(selector.hidden,true);assert.equal(selector.value,'de');assert.equal(a.nodes.get('pool-language-wrap').hidden,false);assert.equal(a.nodes.get('pool-language-code').textContent,'DE');
  assert.doesNotMatch(a.nodes.get('settings').innerHTML,/data-lang=/);assert.match(a.nodes.get('settings').innerHTML,/Mein Besuch/);
  selector.value='en';a.eventHandlers['pool-language:change']();assert.equal(a.markup.lang,'en');assert.equal(a.nodes.get('pool-language-code').textContent,'EN');assert.equal(a.location.hash,'#settings');assert.equal(a.storage.get('dr.pool.'+id+'.lang'),'"en"');assert.match(a.nodes.get('settings').innerHTML,/My visit/);
  assert.match(a.nodes.get('settings').innerHTML,/January 3, 2027|3 January 2027/);assert.doesNotMatch(a.nodes.get('settings').innerHTML,/data-lang=/);
  const web=app(id,'#settings','?view=web&lang=en');assert.equal(web.markup.dataset.poolApp,'false');assert.equal(web.nodes.get('pool-language').hidden,true);assert.equal(web.nodes.get('pool-language-wrap').hidden,true);assert.match(web.nodes.get('settings').innerHTML,/data-lang="de".*data-lang="en".*data-lang="ru"/);
 }
 const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');assert.match(css,/data-pool-app=true.*minmax\(44px,1fr\) auto minmax\(0,1fr\)/);assert.match(css,/pool-language\{.*min-height:44px/);
});

test('Mobile pool tabs are self-contained without in-body cross-tab jumps; web and responsive transitions retain web shortcuts',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#home','?view=app&lang=de',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  const body=a.nodes.get('home').innerHTML;
  assert.match(body,/Öffnungszeiten/);assert.doesNotMatch(body,/href="#(?:times|prices|courses|offers)"|Zeiten prüfen|Preis berechnen|Entdecken/);
  const settings=a.nodes.get('settings').innerHTML;assert.match(settings,/Mein Besuch/);assert.match(settings,/3. Januar 2027/);assert.doesNotMatch(settings,/href="#times"|data-show-saved/);
  assert.match(settings,/Offizielle Website/);assert.match(a.nodes.get('prices').innerHTML,/data-duration|Offizielle Tarife/);assert.match(a.nodes.get('times').innerHTML,/data-day|Offizielle Zeiten/);assert.match(a.nodes.get('route').innerHTML,/Google Maps/);
  for(const key of ['home','times','prices',id==='schwak'?'courses':'offers','route','settings'])assert.doesNotMatch(a.nodes.get(key).innerHTML,/href="#(?:home|times|prices|courses|offers|route|settings)"|data-show-saved/);
  if(id==='schwak')assert.match(a.nodes.get('courses').innerHTML,/data-group="4"[^>]*>Gemerkt/);else {assert.match(a.nodes.get('offers').innerHTML,/Wellness/);assert.doesNotMatch(a.nodes.get('offers').innerHTML,/href="https:\/\//)};
  a.media.matches=false;a.eventHandlers['media:change']();assert.equal(a.markup.dataset.poolApp,'true');assert.doesNotMatch(a.nodes.get('home').innerHTML,/href="#times"/);assert.doesNotMatch(a.nodes.get('settings').innerHTML,/href="#times"|data-show-saved/);
  const automatic=app(id,'#home','?lang=de');automatic.media.matches=false;automatic.eventHandlers['media:change']();assert.equal(automatic.markup.dataset.poolApp,'false');assert.match(automatic.nodes.get('home').innerHTML,/href="#times"/);assert.match(automatic.nodes.get('settings').innerHTML,/href="#times"/);
  automatic.media.matches=true;automatic.eventHandlers['media:change']();assert.equal(automatic.markup.dataset.poolApp,'true');assert.doesNotMatch(automatic.nodes.get('home').innerHTML,/href="#times"/);assert.doesNotMatch(automatic.nodes.get('settings').innerHTML,/href="#times"|data-show-saved/);
  const web=app(id,'#home','?view=web&lang=de');assert.match(web.nodes.get('home').innerHTML,/href="#times".*href="#prices"/);assert.match(web.nodes.get('settings').innerHTML,/href="#times"/);
 }
});

test('Explicit app survives orientation changes without losing selected tab, scroll, language, rates or visit state; wide app dock is independently scrollable',()=>{
 for(const id of ['schwak','therme']){
  const a=app(id,'#prices','?view=app&lang=en',{['dr.pool.'+id+'.day']:JSON.stringify('2027-01-03')});
  a.fixture.setValues({day:'2027-01-03',adults:2,reduced:1,duration:1});const rate=a.fixture.price();a.scroll=87;
  a.media.matches=false;a.eventHandlers['media:change']();assert.equal(a.markup.dataset.poolApp,'true');assert.equal(a.markup.lang,'en');assert.equal(a.fixture.active,'prices');assert.equal(a.scroll,87);assert.equal(a.fixture.price(),rate);assert.equal(a.nodes.get('pool-language').hidden,true);assert.equal([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,1);
  a.media.matches=true;a.eventHandlers['media:change']();assert.equal(a.fixture.active,'prices');assert.equal(a.scroll,87);assert.equal(a.fixture.price(),rate);
  const web=app(id,'#prices','?view=web&lang=en');web.media.matches=false;web.eventHandlers['media:change']();assert.equal(web.markup.dataset.poolApp,'false');assert.equal([...web.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,6);
 }
 const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');assert.match(css,/@media \(min-width:861px\), \(min-width:568px\) and \(orientation:landscape\)/);assert.match(css,/grid-column:1;grid-row:1\/span 2;position:sticky[^}]*overflow-y:auto/);assert.match(css,/dock a\{flex:0 0 auto;min-height:44px/);assert.match(css,/grid-template-columns:var\(--rail\) minmax\(0,1fr\)/);
});

test('Pool app headers use root serif DR mark and accessible native language control with decorative globe and caret',()=>{
 for(const route of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,route,'index.html'),'utf8');assert.match(page,/<span class="dr-letters" aria-hidden="true">D<i><\/i>R<\/span>/);assert.match(page,/id="pool-language-wrap"[^>]*hidden><svg aria-hidden="true"/);assert.match(page,/id="pool-language-code" aria-hidden="true">DE<\/span><svg aria-hidden="true"/);assert.match(page,/<select id="pool-language"[^>]*aria-label="Sprache auswählen"[^>]*><option value="de" lang="de">Deutsch/);
 }
 const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');assert.match(css,/dr-letters i\{display:block;width:max\(1px/);assert.match(css,/pool-language-wrap[^}]*min-height:44px/);assert.match(css,/pool-language-wrap .pool-language\{position:absolute;inset:0;opacity:0/);
});

test('Pool logo lockups are app-only authentic cached assets with accessible project names and exact DR header color',()=>{
 for(const [route,name] of [['schwaketenbad','Schwaketenbad Konstanz'],['bodensee-therme','Bodensee-Therme Konstanz']]){
  const page=fs.readFileSync(path.join(root,route,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,route,'sw.js'),'utf8');
  assert.ok(page.includes('class="pool-logo" src="/assets/'+route+'-official.svg" alt="'+name+'"'));assert.ok(page.includes('id="profile-title">'+name));assert.ok(sw.includes('/assets/'+route+'-official.svg'));
 }
 const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');
 assert.match(css,/\.pool-logo\{display:none\}/);assert.match(css,/data-pool-app=true\] \.pool-logo\{display:block[^}]*max-height:38px;max-width:min\(100%,96px\)/);assert.match(css,/pool-language-wrap\{color:#17253b\}/);assert.match(css,/return \.dr-letters\{font-size:21.76px;font-family:Georgia/);
});

test('two visitor apps keep distinct living water materials and a single glass dock',()=>{const css=require('node:fs').readFileSync(require('node:path').join(__dirname,'../dist/pools/style.css'),'utf8');assert.match(css,/data-facility=schwak\]\{--water-wash:#c8edf4/);assert.match(css,/data-facility=therme\]\{--water-wash:#dcece3/);assert.match(css,/prefers-reduced-transparency:reduce/);assert.match(css,/pointer-events:none/)});

test('Berlin countdown handles closure, next opening, midnight and summer DST',()=>{const a=app('schwak').fixture,b=app('therme').fixture;const at=(f,s)=>f.planClock(Date.parse(s));assert.equal(at(a,'2026-12-25T10:00:00Z').opened,false);assert.equal(at(a,'2026-12-25T10:00:00Z').remaining,23*3600);assert.equal(at(a,'2026-12-26T09:00:00Z').opened,true);assert.equal(at(a,'2026-12-26T09:00:00Z').remaining,8*3600);assert.equal(at(a,'2026-12-26T17:00:00Z').opened,false);assert.equal(at(a,'2026-12-26T23:59:59Z').nextDay,'2026-12-27');assert.equal(at(b,'2027-01-01T10:30:00Z').remaining,1800);assert.equal(new Date(b.localInstant('2027-07-01',1320)).toISOString(),'2027-07-01T20:00:00.000Z');assert.equal(new Date(b.localInstant('2026-12-26',1320)).toISOString(),'2026-12-26T21:00:00.000Z');assert.match(app('therme').nodes.get('home').innerHTML,/data-current-clock.*data-countdown/)});

test('current-time timer runs only on visible app Start and never on another task',()=>{for(const name of ['schwak','therme']){const a=app(name);assert.equal(a.timers.size,1);a.fixture.go('prices','navigate');assert.equal(a.timers.size,0);a.fixture.go('home','navigate');assert.equal(a.timers.size,1);a.document.hidden=true;a.eventHandlers['doc:visibilitychange']();assert.equal(a.timers.size,0);a.document.hidden=false;a.eventHandlers['doc:visibilitychange']();assert.equal(a.timers.size,1);const web=app(name,'#home','?view=web');assert.equal(web.timers.size,0)}});

test('chosen visit range stays fixed after clicking another day, crosses month/year and restores from storage',()=>{for(const id of ['schwak','therme']){const a=app(id,'#times');const change=v=>a.fixture.setVisitDate(v,'times');const click=v=>a.eventHandlers['tasks:click']({target:{closest:()=>({dataset:{date:v},hasAttribute:()=>false})}});const dates=()=>Array.from(a.nodes.get('times').innerHTML.matchAll(/data-date="([^"]+)"/g),m=>m[1]);change('2027-01-05');assert.deepEqual(dates(),['2027-01-05','2027-01-06','2027-01-07','2027-01-08','2027-01-09','2027-01-10','2027-01-11']);click('2027-01-07');assert.equal(a.fixture.day,'2027-01-07');assert.equal(a.fixture.rangeStart,'2027-01-05');assert.equal(dates()[0],'2027-01-05');assert.match(a.nodes.get('times').innerHTML,/data-date="2027-01-07" aria-pressed="true"/);assert.match(a.nodes.get('times').innerHTML,/data-day="2027-01-05"/);change('2026-12-29');click('2027-01-02');assert.deepEqual(dates(),['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04']);const b=app(id,'#times','?view=app&lang=de',Object.fromEntries(a.storage));assert.equal(b.fixture.rangeStart,'2026-12-29');assert.equal(b.fixture.day,'2027-01-02')}});
test('range sliders update price on input without replacing controls; only help and bus link operator pages',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices');const original=a.nodes.get('prices').innerHTML;assert.match(original,/type="range" min="0" max="5" step="1" data-count="adult"/);assert.match(original,/data-count-value="reduced"/);const ev=(key,n)=>({target:{dataset:{count:key},value:String(n),matches:s=>s==='[data-count]'}});const before=a.fixture.price();a.eventHandlers['tasks:input'](ev('adult',2));assert.notEqual(a.fixture.price(),before);assert.equal(a.nodes.get('prices').innerHTML,original);a.eventHandlers['tasks:input'](ev('reduced',1));assert.ok(a.fixture.price()>before);for(const k of ['home','times','prices',id==='schwak'?'courses':'offers'])assert.doesNotMatch(a.nodes.get(k).innerHTML,/href="https:\/\//);const route=a.nodes.get('route').innerHTML;assert.match(route,/mailto:kontakt@konstanzer-baeder.de/);assert.match(route,/href="tel:/);assert.match(route,/stadtwerke-konstanz.de\/bus\/fahrplan/);assert.doesNotMatch(route,/href="https:\/\/www\.(schwaketenbad|therme-konstanz)\.de/);assert.match(a.nodes.get('settings').innerHTML,/Offizielle Website/)}});

test('arrival summaries are facility-specific and retain the same bus timetable link',()=>{const a=app('schwak').nodes.get('route').innerHTML,b=app('therme').nodes.get('route').innerHTML;assert.match(a,/Linie 12, Haltestelle Schwaketenbad/);assert.match(a,/Kostenlose Parkplätze/);assert.match(a,/Teilweise überdachte Fahrradstellplätze/);assert.match(b,/Linie 5 bis zum Eingang/);assert.match(b,/Linie 908 bis Sternenplatz/);assert.match(b,/Kostenpflichtiges Parkdeck/);assert.match(b,/E-Bike-Stellplätze/);for(const route of [a,b])assert.match(route,/https:\/\/www.stadtwerke-konstanz.de\/bus\/fahrplan\//)});

test('concept disclosure occurs once in existing help, with price and schedule provenance inline only',()=>{for(const id of ['schwak','therme']){const a=app(id);for(const k of ['home','times','prices',id==='schwak'?'courses':'offers','route'])assert.doesNotMatch(a.nodes.get(k).innerHTML,/Unabhängiges DR-Designkonzept/);const help=a.nodes.get('settings').innerHTML;assert.match(help,/Information und Hilfe.*Unabhängiges DR-Designkonzept/);assert.match(a.nodes.get('prices').innerHTML,/Preis-Richtwert/);assert.match(a.nodes.get('times').innerHTML,/Planstand 25.12.2026/);assert.doesNotMatch(a.nodes.get('home').innerHTML,/Planstand 25.12.2026/)}});

test('each pool has its own instantaneous dock indicator in portrait and landscape',()=>{const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');assert.match(css,/data-facility=schwak\] \.dock a\[aria-current\]::after[^}]*bottom:2px/);assert.match(css,/data-facility=therme\] \.dock a\[aria-current\]::after[^}]*top:3px/);assert.match(css,/data-facility=schwak\] \.dock a\[aria-current\]::after\{left:0;top:9px/);assert.match(css,/data-facility=therme\] \.dock a\[aria-current\]::after\{left:auto;right:5px/)});

test('Adult slider caps at 5, reduced at 10, zero allowed and price is immediately exact',()=>{for(const id of ['schwak','therme']){const a=app(id,'#prices');const ev=(key,n)=>({target:{dataset:{count:key},value:String(n),matches:s=>s==='[data-count]'}});const original=a.nodes.get('prices').innerHTML;assert.match(original,/max="5" step="1" data-count="adult"/);assert.match(original,/max="10" step="1" data-count="reduced"/);a.eventHandlers['tasks:input'](ev('adult',99));a.eventHandlers['tasks:input'](ev('reduced',99));const end=a.fixture.price();a.fixture.setValues({adults:5,reduced:10});assert.equal(a.fixture.price(),end);a.eventHandlers['tasks:input'](ev('adult',0));a.eventHandlers['tasks:input'](ev('reduced',0));assert.equal(a.fixture.price(),null);assert.match(src,/quoteMotion\?\.cancel\(\).*prefers-reduced-motion: reduce/);assert.match(src,/estimate.textContent=next;quoteMotion/)}});

test('price motion is optional and a second move cancels previous animation, never the number',()=>{const a=app('schwak','#prices','?view=app&lang=de',{},'2027-01-04T10:00:00Z');let animations=0,cancels=0;const estimate={textContent:'',animate(){animations++;return {cancel(){cancels++}}}}, readout={textContent:''};a.nodes.get('tasks').querySelector=s=>s.includes('.estimate')?estimate:readout;const input=n=>a.eventHandlers['tasks:input']({target:{dataset:{count:'adult'},value:String(n),matches:s=>s==='[data-count]'}});a.media.matches=true;input(2);assert.equal(animations,0);assert.equal(readout.textContent,'2');assert.equal(estimate.textContent,'18,00 €');a.media.matches=false;input(3);assert.equal(animations,1);input(4);assert.equal(animations,2);assert.equal(cancels,1);assert.equal(estimate.textContent,'36,00 €');assert.equal(readout.textContent,'4');a.media.matches=true;input(5);assert.equal(cancels,2);assert.equal(animations,2);assert.equal(estimate.textContent,'45,00 €')});

test('special opening date colors represent actual schedule changes, not regular nighttime closure',()=>{const a=app('schwak','#times','?view=app&lang=de',{},'2026-12-24T05:00:00Z'),b=app('therme','#times','?view=app&lang=de',{},'2026-12-24T05:00:00Z');assert.equal(a.fixture.scheduleKind('2026-12-24'),'special');assert.equal(a.fixture.scheduleKind('2026-12-25'),'closed');assert.equal(a.fixture.scheduleKind('2026-12-26'),'special');assert.equal(a.fixture.scheduleKind('2026-12-27'),'regular');assert.equal(b.fixture.scheduleKind('2026-12-24'),'special');assert.equal(b.fixture.scheduleKind('2026-12-25'),'regular');assert.equal(b.fixture.scheduleKind('2027-01-01'),'special');assert.equal(b.fixture.scheduleKind('2027-01-13'),'special');assert.equal(b.fixture.scheduleKind('2027-01-13',true),'regular');assert.equal(a.fixture.planClock(Date.parse('2026-12-27T02:00:00Z')).opened,false);assert.equal(a.fixture.scheduleKind('2026-12-27'),'regular');assert.match(a.nodes.get('times').innerHTML,/data-date="2026-12-25" aria-pressed="false" data-schedule="closed"/);assert.match(a.nodes.get('times').innerHTML,/Besondere Öffnungszeiten/);assert.match(b.nodes.get('times').innerHTML,/data-date="2026-12-25" aria-pressed="false" data-schedule="regular"/)});

test('range uses a native input inside an accessible filled capsule, with instant state and reduced motion',()=>{const a=app('therme','#prices');assert.match(a.nodes.get('prices').innerHTML,/class="range-pill" style="--fill:20%"><input type="range"/);let fill;const el={dataset:{count:'adult'},value:'5',parentElement:{style:{setProperty:(name,value)=>{assert.equal(name,'--fill');fill=value}}},matches:s=>s==='[data-count]'};a.eventHandlers['tasks:input']({target:el});assert.equal(fill,'100%');el.value='0';a.eventHandlers['tasks:input']({target:el});assert.equal(fill,'0%');const css=fs.readFileSync(path.join(root,'pools/style.css'),'utf8');assert.match(css,/range-pill::before\{[^}]*width:var\(--fill,0%\)/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.quantity \.range-pill::before\{transition:none/);assert.match(css,/range-pill:has\(input:focus-visible\)/)});

test('internal calendar grid spans months, immediate set and reset use Berlin today without confirmation',()=>{for(const id of ['schwak','therme']){const a=app(id,'#times','?view=app&lang=de',{},'2026-12-26T05:30:00Z');assert.equal(a.fixture.shiftMonth('2026-12-01',1),'2027-01-01');assert.equal(a.fixture.dateGrid('2027-01-01').filter(Boolean).length,31);assert.equal(a.fixture.dateGrid('2027-02-01').filter(Boolean).length,28);assert.equal(a.fixture.setVisitDate('2027-01-13','times'),true);assert.equal(a.fixture.rangeStart,'2027-01-13');assert.equal(a.fixture.day,'2027-01-13');assert.equal(a.fixture.setVisitDate('2026-12-25','times'),false);assert.equal(a.fixture.setVisitDate('2026-12-26','times'),true);assert.equal(a.fixture.rangeStart,'2026-12-26');assert.equal(a.fixture.day,'2026-12-26');assert.doesNotMatch(a.nodes.get('times').innerHTML,/type="date"/);assert.match(a.nodes.get('times').innerHTML,/data-day="2026-12-26" aria-haspopup="dialog"/);assert.match(a.nodes.get('prices').innerHTML,/data-day="2026-12-26"/);assert.match(src,/data-calendar-reset.*applyCalendar\(dateNow\(\)\)/);assert.match(src,/calendar-legend/);assert.match(src,/data-calendar-date.*data-schedule/);assert.match(src,/choiceBox\?\.addEventListener\('cancel'/)}});
test('pointer math is continuous and clamps exactly with no jump during drag',()=>{const f=app('schwak').fixture;assert.equal(f.sliderPosition(10,20,100),0);assert.equal(f.sliderPosition(70,20,100),.5);assert.equal(f.sliderPosition(73,20,100),.53);assert.equal(f.sliderPosition(130,20,100),1);assert.match(src,/if\(dragging\?\.el!==el\)/);assert.match(src,/setPointerCapture/);assert.match(src,/lostpointercapture/)});


test('Both pool app Start identities use full venue names, semantic local date and no duplicate target time',()=>{for(const [id,title,logo] of [['schwak','Schwaketenbad','schwaketenbad'],['therme','Bodensee-Therme','bodensee-therme']]){const a=app(id,'#home','?view=app&lang=de',{},'2026-12-26T08:00:00Z'),home=a.nodes.get('home').innerHTML;assert.match(home,new RegExp('class="pool-title-name">'+title+'</span> <span class="pool-title-city">Konstanz'));assert.match(home,/class="home-date" datetime="2026-12-26" aria-label="Samstag, 26. Dezember 2026"/);assert.match(home,/data-current-clock.*data-countdown/);assert.doesNotMatch(home,/data-next-time|Planstand/);assert.match(home,/Öffnungszeiten.*10:00.*18:00|Öffnungszeiten.*09:00.*22:00/);const mast=fs.readFileSync(path.join(root,logo,'index.html'),'utf8');assert.equal((mast.match(/class="pool-logo"/g)||[]).length,1);assert.match(mast,new RegExp(logo+'-official\\.svg'));const web=app(id,'#home','?view=web');assert.doesNotMatch(web.nodes.get('home').innerHTML,/pool-title-city|home-date/)}});
