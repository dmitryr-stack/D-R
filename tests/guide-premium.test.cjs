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
  flow:{key:'schwak'},sheet:{open:false},hours:()=>({last:1200,end:1260}),$:(s)=>s==='.timetable .nextDate'&&nextDate.visible?{}:null,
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
