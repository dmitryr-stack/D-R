'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'../dist'),src=fs.readFileSync(path.join(root,'pools/engine.js'),'utf8');
function app(facility,hash='#home',query='?view=app&lang=de',initial={},now='2026-12-25T10:00:00Z'){
 const nodes=new Map(),eventHandlers={},storage=new Map(Object.entries(initial));let scroll=0,timerSequence=0;const timers=new Map();const media={matches:true,addEventListener(k,f){eventHandlers['media:'+k]=f}};const fixed=new Date(now);class Clock extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return +fixed}};
 const node=(id='')=>({id,hidden:false,innerHTML:'',textContent:'',className:'',append(el){nodes.set(el.id,el)},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},querySelector(){return null},scrollIntoView(){},focus(){},addEventListener(k,f){eventHandlers[id+':'+k]=f},contains(){return false}});
 for(const k of ['tasks','dock','profile-title','status','pool-language','pool-language-wrap','pool-language-code'])nodes.set(k,node(k));
 const location={hash,search:query,href:'https://demo.local/'+(facility==='therme'?'bodensee-therme':'schwaketenbad')+'/'+query+hash};
 const ctx={document:{hidden:false,documentElement:{dataset:{facility}},querySelector:s=>nodes.get(s.slice(1))||null,getElementById:id=>nodes.get(id),createElement:()=>node(),scrollingElement:{get scrollTop(){return scroll}},addEventListener(k,f){eventHandlers['doc:'+k]=f}},navigator:{},URL,URLSearchParams,location,history:{replaceState(s,t,h){location.hash=String(h).startsWith('#')?h:new URL(h,location.href).hash;},pushState(s,t,h){location.hash=h}},matchMedia:()=>media,window:{isSecureContext:false,scrollTo(o){scroll=o.top}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(k,f){eventHandlers[k]=f},console,Intl,Date:Clock,setTimeout:f=>{timers.set(++timerSequence,f);return timerSequence},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(src.replace(/\}\)\(\);\s*$/, "globalThis.fixture={hours,planClock,localInstant,holiday,saunaRule,validDate,price,upcoming,programs,renderCourses,renderPrices,go,get active(){return active},setValues(v){({day,adults,reduced,duration,family,tariff,group}={day,adults,reduced,duration,family,tariff,group,...v})}};})();"),ctx);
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
 const html=a.nodes.get('offers').innerHTML;for(const slug of ['therme','sauna','wellness'])assert.match(html,new RegExp('https://www.therme-konstanz.de/'+slug));
 assert.doesNotMatch(html,/Schwaketenbad|Rheinstrandbad|course catalog/i);
 assert.match(a.nodes.get('times').innerHTML,/Sauna/);assert.match(a.nodes.get('prices').innerHTML,/data-tariff/);
});
test('Facility source dates, course slot choices, estimates, maps and offline caches remain available',()=>{
 const a=app('schwak','#classes','?view=app&lang=en');assert.equal(a.location.hash,'#courses');
 assert.match(a.nodes.get('courses').innerHTML,/data-course-slot/);assert.match(a.nodes.get('prices').innerHTML,/data-family/);
 assert.match(a.nodes.get('times').innerHTML,/data-day/);
 const route=a.nodes.get('route').innerHTML;assert.match(route,/Google Maps/);assert.match(route,/Apple Maps/);assert.match(route,/schwaketenbad.de/);
 for(const n of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,n,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,n,'sw.js'),'utf8');
  assert.match(page,/\/pools\/engine.js\?v=10/);assert.match(sw,/\/pools\/engine.js\?v=10/);assert.match(sw,/\/pools\/style.css\?v=10/);assert.doesNotMatch(sw,/api\/|rhein|baederguide/i);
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
  const selector=a.nodes.get('pool-language');assert.equal(a.markup.dataset.poolApp,'true');assert.equal(selector.hidden,false);assert.equal(selector.value,'de');assert.equal(a.nodes.get('pool-language-wrap').hidden,false);assert.equal(a.nodes.get('pool-language-code').textContent,'DE');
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
  if(id==='schwak')assert.match(a.nodes.get('courses').innerHTML,/data-group="4"[^>]*>Gemerkt/);else assert.match(a.nodes.get('offers').innerHTML,/Offizielle Angebote/);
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
  a.media.matches=false;a.eventHandlers['media:change']();assert.equal(a.markup.dataset.poolApp,'true');assert.equal(a.markup.lang,'en');assert.equal(a.fixture.active,'prices');assert.equal(a.scroll,87);assert.equal(a.fixture.price(),rate);assert.equal(a.nodes.get('pool-language').hidden,false);assert.equal([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,1);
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
