const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/app.js'),'utf8');
const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
const ctx=(code,vars)=>{const box=vm.createContext(vars);vm.runInContext(code,box);return box};
test('Invalid saved visits cannot crash the local visitor plan or inject markup',()=>{
 const box=ctx(between('function validSavedVisit','let date=berlin'),{plus:(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10)});
 const good={date:'2027-01-03',arrival:600,end:780,duration:1,adults:2,discount:2,price:30.4};
 assert.equal(JSON.stringify(box.validSavedVisit(good)),JSON.stringify(good));
 for(const bad of [{...good,date:'2027-02-31'},{...good,price:NaN},{...good,adults:'<img>'},{...good,end:590},{...good,duration:3},{...good,adults:0,discount:0},{...good,date:42},{}])assert.equal(box.validSavedVisit(bad),null);
});
test('Comparison links carry selected dates, family settings and prices into every pool, including an already-mounted section',()=>{
 const date='2027-05-01', calls=[];
 const box=ctx(between('function applyCompareDestination','compare.addEventListener(\'click\''),{
  compareDate:date,party:2,older:3,fullDay:true,ownKids:true,at:780,
  date:'stale',spaDate:'stale',riverDate:'stale',adults:1,discount:0,duration:0,family:false,arrival:null,
  transit:{setDay:d=>calls.push(d),tick:()=>{}},
  cityBus:{setDay:(k,d)=>calls.push(k,d)}
 });
 assert.deepEqual(Array.from(box.applyCompareDestination('rhein-price')),['rhein-times','rhein-price']);
 assert.equal(box.riverDate,date);
 assert.deepEqual(Array.from(box.applyCompareDestination('therme-times')),['therme-times','therme-price']);
 assert.equal(box.spaDate,date);
 assert.deepEqual(Array.from(box.applyCompareDestination('price')),['times','price']);
 assert.deepEqual([box.date,box.adults,box.discount,box.duration,box.family,box.arrival],[date,2,3,2,true,780]);
 box.applyCompareDestination('rhein-route');
 assert.deepEqual(calls,['rhein',date]);
 assert.match(source,/if\(affected.length&&getFlowSection\(destination\)\)render\(affected\)/);
});
test('Entry closure refresh uses Konstanz local time, not Date.m or the bus next-date button',()=>{
 const today='2026-12-22',calls=[],local={day:today,m:1199},clock={hidden:false},nextDate={visible:false};
 const box=ctx(between('let ticker,shownDay','document.addEventListener(\'visibilitychange\',refresh)'),{
  berlin:()=>local,document:clock,date:today,spaDate:today,riverDate:today,arrival:600,page:()=> 'times',
  flow:{key:'schwak'},phoneSections:{matches:true},sheet:{open:false},hours:()=>({last:1200,end:1260}),$:(s)=>s==='.timetable .nextDate'&&nextDate.visible?{}:null,
  render:ids=>calls.push(ids),refreshVenueSections:()=>calls.push('midnight'),paintClock(){},
  clearTimeout(){},setTimeout(){},
 });
 box.refresh();assert.equal(calls.length,0);
 local.m=1200;box.refresh();assert.deepEqual(Array.from(calls[0]),['times']);
 nextDate.visible=true;box.refresh();assert.equal(calls.length,1);
 local.day='2026-12-23';local.m=0;box.refresh();
 assert.equal(box.date,local.day);assert.equal(box.riverDate,local.day);assert.equal(calls[1],'midnight');
});
test('A managed seasonal opening is shown even months ahead, with no guess when dates are absent',()=>{
 const today='2026-12-22', target='2027-05-01', instant=new Date(today+'T12:00Z');
 const lookup=d=>d===target?[540,1200]:[0,0];
 const box=ctx(between('function liveState','let lastHubMinute'),{
  berlin:()=>({day:today,m:780}),venues:{rheinDates:()=>[target],rheinHours:lookup},
  clock:m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),
  localInstant:(day,m)=>Date.parse(day+'T00:00Z')+m*60000,fmt:d=>d,t:(de,ru,en)=>de
 });
 const result=box.liveState(instant,'rhein');
 assert.equal(result.label,target+' 09:00');
 assert.equal(result.open,false);
 box.venues.rheinDates=()=>[];
 assert.equal(box.liveState(instant,'rhein'),null);
});
test('PWA manifest exposes both icon sizes with an explicit same-pool standalone scope and caches them',()=>{
 const dir=require('node:path').join(__dirname,'../dist/baederguide');
 const manifest=JSON.parse(fs.readFileSync(dir+'/manifest.webmanifest','utf8'));
 const sw=fs.readFileSync(dir+'/sw.js','utf8');
 assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./?view=app');assert.equal(manifest.display,'standalone');
 assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
 for(const icon of manifest.icons){
  const png=fs.readFileSync(dir+'/'+icon.src),size=Number(icon.sizes.split('x')[0]);
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.ok(sw.includes('./'+icon.src));
 }
});

test('Berlin schedule instant handles UTC probe rollover and DST season boundaries',()=>{
 const box=ctx(between('const localTime=','const plus='),{Intl,Date});
 for(const [d,m,expected] of [
  ['2027-07-01',1320,'2027-07-01T20:00:00.000Z'],
  ['2026-12-26',1320,'2026-12-26T21:00:00.000Z'],
  ['2027-03-28',1320,'2027-03-28T20:00:00.000Z'],
  ['2027-10-31',1380,'2027-10-31T22:00:00.000Z'],
  ['2027-07-01',1440,'2027-07-01T22:00:00.000Z']
 ])assert.equal(new Date(box.localInstant(d,m)).toISOString(),expected);
});

test('Invalid and expired shared comparison opens a fresh picker with an accessible explanation',()=>{
 const notices=[];let shown=0;const box=ctx(between('function openQuote()', "window.addEventListener('hashchange',openQuote)"),{compare:{open:false,prepend:n=>notices.push(n)},location:{hash:'#compare/bad'},history:{replaceState(){}},parseQuote:()=>null,berlin:()=>({day:'2027-01-02'}),showCompare(){shown++},compareDate:'2026-01-01',at:600,document:{createElement:()=>({setAttribute(k,v){this[k]=v}})},t:(de)=>de});
 box.openQuote();assert.equal(shown,1);assert.equal(box.compareDate,'');assert.equal(box.at,null);assert.equal(notices[0].role,'status');assert.match(notices[0].textContent,/ungültig/);
});
test('Saved visit deletion preserves the visible record when local persistence fails',()=>{
 const code=source.slice(source.indexOf("else if(b.id==='delete')"),source.indexOf("else if(b.id==='save')")).replace(/^else /,'');
 for(const ok of [false,true]){const stored={date:'2027-01-02'};const box=ctx(code,{b:{id:'delete'},stored,notice:'',save:()=>ok,t:de=>de});assert.equal(box.stored,ok?null:stored);assert.match(box.notice,ok?/gelöscht\./:/nicht gelöscht/);}
});

test('Past saved visits are marked archived and cannot export a new calendar reminder',()=>{
 const box=ctx(between('function isPastVisit','function visit'),{berlin:()=>({day:'2027-01-03',m:600})});
 assert.equal(box.isPastVisit({date:'2027-01-02',end:800}),true);
 assert.equal(box.isPastVisit({date:'2027-01-03',end:600}),true);
 assert.equal(box.isPastVisit({date:'2027-01-03',end:601}),false);
 assert.match(source,/if\(!v\|\|isPastVisit\(v\)\)return/);
});

test('Visitor hub presents exactly three single-link choices with schedule, indicative price and escaped inline dated notices',()=>{
 const venueSource=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8');
 const v=vm.runInNewContext(venueSource+';venues');
 v.setManaged({pools:{schwak:{hours:{'2027-01-03':{open:'09:00',close:'13:00',note:'<script>demo</script>',prices:{adultPrice:12}}}}}});
 for(const i of [0,1,2]){
  const h=v.hub((...args)=>args[i],'2027-01-02');
  assert.equal((h.match(/class="venue-card venue-/g)||[]).length,3);assert.equal((h.match(/data-hub-opening=/g)||[]).length,3);assert.equal((h.match(/data-hub-hours=/g)||[]).length,3);assert.equal((h.match(/data-hub-price=/g)||[]).length,3);assert.equal((h.match(/class="hub-date-note"/g)||[]).length,1);
  assert.match(h,/03.01.2027/);assert.match(h,/&lt;script&gt;demo&lt;\/script&gt;/);assert.doesNotMatch(h,/<script>|hub-published-notices|Hörnle|Guide öffnen/);
 }
 assert.match(source,/data-hub-hours/);assert.match(source,/data-hub-price/);assert.match(source,/Saisonöffnung noch offen/);assert.match(source,/Demo-Richtpreis Erw\./);
});

test('Secondary routes are grouped in profile; six distinct destination links and contact alias remain available',()=>{
 const venueSource=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8');
 const v=vm.runInNewContext(venueSource+';venues'),t=(de)=>de,go=(path,label)=>'<a href="#'+path+'">'+label+'</a>';
 const more=v.moreLinks('schwak',t,go);
 for(const key of ['pool','family','history','food'])assert.match(more,new RegExp('href="#'+key+'"'));
 assert.match(more,/<section class="profile-group">/);
 for(const key of ['therme','rhein']){
  const links=v.moreLinks(key,t,go);for(const route of ['history','food'])assert.match(links,new RegExp('#'+key+'-'+route));
  const nav=v.navigation(key,t,(_k,_i,label)=>label,key+'-profile');assert.equal((nav.match(/<a/g)||[]).length,6);
  for(const route of ['times','price','classes','route','profile'])assert.match(nav,new RegExp('href="#'+key+'-'+route+'"'));
  assert.match(nav,new RegExp(key+'-profile" class="active" aria-current="page"'));
 }
 assert.match(source,/section.dataset.flowKind==='contact'.*facility-secondary/);assert.match(source,/story.hidden=true/);assert.doesNotMatch(source,/extras.className='railExtras'/);
 assert.match(source,/const flowTabs=\['home','times','price','classes','route','contact','profile'\]/);
 assert.match(source,/function profileMarkup/);assert.match(source,/profile-languages/);
 assert.match(source,/Einträge bleiben auf diesem Gerät. Kein Konto, keine Reservierung./);
 assert.match(source,/data-course-content/);
});

test('One visit date per pool is changed in hours, thermal tariff opens by default and compare preserves all advanced fields',()=>{
 const v=vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8')+';venues');
 const html=v.render('therme-price',{t:de=>de,link:(a,b)=>'<a href="'+a+'">'+b+'</a>',priceForDate:()=>'<p>Selected date</p>'});
 assert.match(html,/tariff-bath" open/);assert.match(html,/tariff-sauna">/);assert.match(html,/tariff-evening">/);
 const price=source.slice(source.indexOf('function priceForDate'),source.indexOf('function thermalSchedule'));
 assert.match(price,/Datum ändern/);assert.doesNotMatch(price,/type="date"/);
 assert.match(source,/id="cmpAdvanced"/);for(const id of ['smallKids','olderKids','ownKids','tripDate','visitTime','lengthPick'])assert.ok(source.includes(id));
 assert.match(source,/\$\('#cmpAdvanced'\).open=Boolean\(older\|\|younger\)/);
});

test('Directions expose address, phone, parking and external maps without GPS permission',()=>{
 const d=vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/directions.js'),'utf8')+';directions',{URLSearchParams});
 const html=d.render(de=>de,()=>'',{address:'Pool Street 1',phone:'+491234'},'<p>Bus</p>','Parkplatz');
 assert.match(html,/Pool Street 1/);assert.match(html,/tel:\+491234/);assert.match(html,/Parkplatz/);assert.match(html,/google.com\/maps\/dir\/\?api=1&amp;destination=Pool\+Street\+1/);assert.match(html,/maps.apple.com\/\?daddr=Pool\+Street\+1/);assert.match(html,/data-travel="bus"/);assert.match(html,/data-travel="car"/);
 const venueSource=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8');assert.match(venueSource,/schwaketenbad.de\/kontakt-schwaketenbad/);
});

test('The BGK active thumb tab follows the reading position rather than the largest visible section',()=>{
 const box=ctx(between('const visibleTab=','let flow=null')+';this.pick=visibleTab',{});
 const base=[{id:'home',top:0,bottom:260},{id:'times',top:260,bottom:890},{id:'price',top:890,bottom:1500}];
 assert.equal(box.pick(base,0,700,'times'),'home');
 assert.equal(box.pick(base,260,960,'home'),'times');
 assert.equal(box.pick(base,890,1590,'times'),'price');
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/bgk-mobile-guide.css'),'utf8');
 assert.match(css,/padding-bottom:calc\(68px \+ env\(safe-area-inset-bottom,0px\)\)/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/min-height:56px/);
});

test('BGK portrait shows one task, groups contact with route, and changes immediately without scrolling across other panels',()=>{
 const sourceText=between('function scrollToFlow','function flowMarkup');
 const ids=['home','times','price','route','contact'], nodes=new Map(ids.map(id=>[id,{hidden:false,dataset:{flowKind:id},querySelector:()=>({setAttribute(k,v){this[k]=v}}),getBoundingClientRect:()=>({top:id==='contact'?350:0})}]));
 const app={scrollTop:99,getBoundingClientRect:()=>({top:0})},selected=[],glides=[];
 const phoneSections={matches:true};
 const box=ctx(sourceText,{getFlowSection:id=>nodes.get(id),flow:{sections:nodes},phoneSections,flowPageVisible:(id,target)=>(id==='contact'?'route':id)===(target==='contact'?'route':target),stopGlide(){},app,selectFlowTab:id=>selected.push(id),glideTo:(n,smooth)=>glides.push([n,smooth]),queueFlowSelection(){}});
 const visible=()=>[...nodes].filter(([,n])=>!n.hidden).map(([id])=>id);
 box.scrollToFlow('home',true);assert.deepEqual(visible(),['home']);assert.equal(app.scrollTop,0);assert.equal(selected.at(-1),'home');assert.equal(glides.length,0);
 box.scrollToFlow('times',true);assert.deepEqual(visible(),['times']);assert.equal(selected.at(-1),'times');
 box.scrollToFlow('price',true);assert.deepEqual(visible(),['price']);
 box.scrollToFlow('contact',true);assert.deepEqual(visible(),['route','contact']);assert.equal(app.scrollTop,350);assert.equal(selected.at(-1),'contact');assert.equal(glides.length,0);
 phoneSections.matches=false;box.scrollToFlow('home',false);assert.deepEqual(visible(),ids);assert.equal(glides.length,1);
 assert.match(source,/const flowPageVisible=\(id,target\)=>navTarget\(id\)===navTarget\(target\)/);
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/bgk-mobile-guide.css'),'utf8');
 assert.match(css,/\.flow-section\[hidden\]\{display:none!important\}/);assert.match(css,/height:100vh;height:100dvh;min-height:0;padding-bottom:0!important/);assert.match(css,/position:relative;inset:auto;flex:0 0 auto/);assert.match(css,/min-height:48px/);
});

test('Hidden route does not refresh bus data; route return resumes the mounted state',()=>{
 let hidden=true,ticks=0;const day='2026-12-22',bus={closest:()=>hidden?{}:null};
 const box=ctx(between('let ticker,shownDay','document.addEventListener(\'visibilitychange\',refresh)'),{
  berlin:()=>({day,m:600}),document:{hidden:false},date:day,spaDate:day,riverDate:day,arrival:null,page:()=> 'price',
  flow:{key:'schwak'},phoneSections:{matches:true},sheet:{open:false},hours:()=>({last:1200,end:1260}),$:(s)=>s==='#travel-bus:not([hidden])'?bus:null,
  transit:{tick(){ticks++}},cityBus:{tick(){throw Error('wrong bus')}},render(){},refreshVenueSections(){},paintClock(){},clearTimeout(){},setTimeout(){}
 });
 box.refresh();assert.equal(ticks,0);hidden=false;box.refresh();assert.equal(ticks,1);
 assert.ok(source.includes("directions.cancelPending(app.querySelector('.travel'))"));
 assert.ok(source.includes("getFlowSection(navTarget(id))?.querySelector('.travel')?.dispatchEvent(new Event('bgk:location'))"));
});

test('Course cards advertise details rather than booking and use the existing price and operator link',()=>{
 const p={id:0,cat:1,name:'Sample course',about:'Sample details',img:'baby',fee:100,slots:['0423-1600','0424-1000']};
 const box=ctx(between('function courseContent()','function refreshCourses'),{programs:()=>[p],favs:{},berlin:()=>({day:'2026-12-26'}),t:de=>de,group:1,lastCourseGroup:1,courseRegistration:()=> 'Anmeldung ab März',slotText:s=>s,link:(url,label)=>'<a href="'+url+'">'+label+'</a>',official:'https://example.test/',courses:'https://example.test/shop'});
 const html=box.classes();assert.ok(html.includes('Details · 100 €'));assert.ok(html.includes('aria-haspopup="dialog"'));assert.ok(html.includes('Preise und Termine beim Betreiber prüfen.'));assert.ok(html.includes('https://example.test/shop'));assert.ok(!html.includes('>Buchen<'));
});
test('Course opening restores the selected valid date and category update keeps navigation mounted',()=>{
 const p={id:0,cat:1,name:'Sample course',about:'Sample',img:'baby',fee:100,slots:['0423-1600','0424-1000']};
 const choice=new Map([[0,'0424-1000']]);const sheet={open:false,showModal(){this.open=true},scrollTop:99};
 const box=ctx(between('function showCourse','function updateBooking'),{programs:()=>[p],selected:null,slot:'',favs:{},courseChoices:choice,spring:()=>true,unknown:()=>false,fullDate:()=> '2027-04-23',berlin:()=>({day:'2026-12-26'}),sheet,t:de=>de,slotText:s=>s,updateBooking(){}});
 box.showCourse(0);assert.equal(box.slot,'0424-1000');assert.ok(sheet.innerHTML.includes('value="0424-1000" selected'));assert.equal(sheet.scrollTop,0);
 const focus=[];const panel={querySelector:s=>({focus:()=>focus.push(s)})};let fallback=0;const b=ctx(between('function refreshCourses','function showCourse'),{app:{querySelector:()=>panel},courseContent:()=>'<button>Updated</button>',render:()=>fallback++});b.refreshCourses(2);assert.equal(panel.innerHTML,'<button>Updated</button>');assert.deepEqual(focus,['[data-group="2"]']);assert.equal(fallback,0);
 assert.ok(source.includes("courseChoices.set(selected,slot)"));assert.ok(source.includes("sheet.addEventListener('close'"));
});

test('Compare presets are mutually exclusive, reselect is idempotent and switching away retains custom family values',()=>{
 const box=ctx(between('const cmpPresets=','const cmpWords=')+';this.pick=activeComparePreset;this.select=selectComparePreset;this.remember=rememberGroup;this.state=()=>[party,older,younger,ownKids,at,fullDay,compareDate];', {party:2,older:0,younger:0,ownKids:false,at:780,fullDay:true,compareDate:'2027-01-03',compareGroup:{},save:()=>{},t:x=>x});
 assert.equal(box.pick(),'pair');assert.equal(box.select('pair'),false);
 assert.equal(box.select('kids'),true);assert.deepEqual(Array.from(box.state()),[1,2,0,false,780,true,'2027-01-03']);
 vm.runInContext('party=2;older=3;younger=1;ownKids=true;rememberGroup()',box);
 assert.equal(box.pick(),'kids');assert.equal(box.select('kids'),false);
 assert.equal(box.select('solo'),true);assert.deepEqual(Array.from(box.state()).slice(0,4),[1,0,0,false]);
 assert.equal(box.select('kids'),true);assert.deepEqual(Array.from(box.state()),[2,3,1,true,780,true,'2027-01-03']);
 assert.equal(box.select('pair'),true);assert.equal(box.pick(),'pair');
 vm.runInContext('party=3',box);assert.equal(box.pick(),null);
 assert.equal(box.select('unknown'),false);
 assert.match(source,/id="cmpAdvanced"/);
 assert.ok(source.indexOf('id="results" role="region"')<source.indexOf('id="weekPicker"'));
})
test('Compare mobile layout cancels legacy specificity and has one compact fixed viewport scroll surface',()=>{
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/dr-return.css'),'utf8');
 const legacy=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/kompass-v67.css'),'utf8');
 assert.doesNotMatch(legacy,/#compare>div:not\(#results\)/);
 assert.match(css,/#compare \.cmp-presets\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:0/);
 assert.match(css,/#compare #dismiss\{width:44px;min-width:44px;height:44px/);
 assert.match(css,/dialog#compare\{position:fixed;inset:env\(safe-area-inset-top\) 0 0/);
 assert.match(css,/padding:0 12px max\(12px,env\(safe-area-inset-bottom\)\)/);
});

test('Six mounted visitor destinations for each venue keep legacy deep links and contact group',()=>{
 const box=ctx(between('const navTarget=','const specialLabel=')+between('const flowTabs=','const visibleTab=')+';this.paths=flowPaths;this.venue=venueFor;this.visible=flowPageVisible;this.target=navTarget;', {matchMedia:()=>({matches:true}),t:de=>de});
 for(const venue of ['schwak','therme','rhein']){
  const paths=Array.from(box.paths(venue)),prefix=venue==='schwak'?'':venue+'-';
  assert.deepEqual(paths,[venue==='schwak'?'home':venue,prefix+'times',prefix+'price',prefix+'classes',prefix+'route',prefix+'contact',prefix+'profile']);
  assert.ok(paths.every(x=>box.venue(x)===venue));
  assert.equal(box.visible(prefix+'contact',prefix+'route'),true);
  assert.equal(box.visible(prefix+'classes',prefix+'profile'),false);
 }
 assert.equal(box.target('plan'),'profile');assert.equal(box.target('wallet'),'profile');assert.equal(box.target('pass'),'price');
 assert.equal(box.target('therme-history'),'therme');assert.equal(box.target('rhein-food'),'rhein');
});
test('BGK backgrounds are calm opaque gradients and six-column dock retains accessible controls',()=>{
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/bgk-mobile-guide.css'),'utf8');
 assert.match(css,/--bgk-ground:linear-gradient/);
 assert.match(css,/body\[data-view=venues\]\[data-venue=hub\]::after\{display:none;background:none/);
 assert.match(css,/\.venue-card::before\{display:none;background:none/);
 assert.match(css,/grid-template-columns:repeat\(6,minmax\(0,1fr\)\);gap:0/);
 assert.match(css,/min-width:44px;min-height:56px/);
 assert.match(css,/width:36px;height:36px;border-radius:50%/);
 assert.match(source,/a.setAttribute\('aria-label',label\)/);
 assert.match(source,/function overviewFacts/);
 assert.match(source,/profile-languages/);
});

test('Overview has one integrated truthful day/status card and one compare entry, not a duplicated price action',()=>{
 const box=ctx(between('function overviewBrief','function openingPanel'),{t:de=>de,icon:()=>'<svg></svg>'});
 const html=box.overviewBrief('<div id="next-opening">scheduled opening</div>');
 assert.match(html,/class="overview-brief"/);
 assert.match(html,/next-opening.*overview-facts/s);
 assert.equal((html.match(/id="compareOpen"/g)||[]).length,1);
 assert.match(html,/data-facility-rate/);assert.match(html,/Bäder vergleichen/);
 assert.doesNotMatch(between('function flowMarkup','function updateFlowSection'),/price-comparison-entry|id="compareOpen"/);
})

test('Hours surfaces remove residual scene image and respect minimum 44px weekday targets and labels',()=>{
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/bgk-mobile-guide.css'),'utf8');
 assert.match(css,/--scene:none;--shell-photo:none;--paper-photo:none/);
 assert.match(css,/\.spa-calendar,\.timetable,\.season-panel/);
 assert.match(css,/background:var\(--bgk-paper\);color:var\(--bgk-ink\)/);
 assert.match(css,/repeat\(7,minmax\(44px,1fr\)\)/);
 assert.match(css,/repeat\(4,minmax\(44px,1fr\)\)/);
 assert.match(css,/min-width:44px;min-height:44px/);
 assert.match(css,/#compareOpen\.overview-compare span\{display:block\}/);
});

test('Phone clock work is minute-only outside active Overview, re-entry is immediate and rollover preserved',()=>{
 let now=Date.parse('2026-12-22T10:00:00Z'),timer=null,delay=0,painted=0,midnights=0;
 const FakeDate=class extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}};
 const flow={key:'schwak',active:'price'},phoneSections={matches:true};
 const berlin=()=>({day:new Date(now).toISOString().slice(0,10),m:600});
 const box=ctx(between('let ticker,shownDay','document.addEventListener(\'visibilitychange\',refresh)'),{
  Date:FakeDate,berlin,document:{hidden:false},date:'2026-12-22',spaDate:'2026-12-22',riverDate:'2026-12-22',arrival:null,page:()=>flow.active,
  flow,phoneSections,sheet:{open:false},hours:()=>({last:1200,end:1260}),$:()=>null,
  render(){},refreshVenueSections(){midnights++},paintClock(){painted++},clearTimeout(){},setTimeout(fn,ms){timer=fn;delay=ms}
 });
 box.refresh();assert.equal(painted,0);assert.ok(delay>=59000);
 now+=60000;timer();assert.equal(painted,0);assert.ok(delay>=59000);
 flow.active='home';box.refresh(true);assert.equal(painted,1);assert.ok(delay<=1005);
 for(let i=0;i<60;i++){now+=1000;timer();}assert.equal(painted,61);
 flow.active='classes';box.refresh();assert.equal(painted,61);assert.ok(delay>=59000);
 now=Date.parse('2026-12-23T00:00:00Z');box.refresh();assert.equal(midnights,1);assert.equal(box.date,'2026-12-23');assert.equal(painted,61);
 phoneSections.matches=false;box.refresh();assert.equal(painted,62);assert.ok(delay<=1005);
});
