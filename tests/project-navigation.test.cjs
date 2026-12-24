const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');

function returnFrom(pathname,language){
 const events={},calls=[],row={append:a=>calls.push(a.href)};
 const document={
  querySelector:q=>q==='[data-case-row]'?row:null,
  querySelectorAll:()=>[],body:{},addEventListener:(k,fn)=>events[k]=fn,
  createElement:()=>({setAttribute(){}})
 };
 vm.runInNewContext(read('assets/return-swipe.js'),{
  document,window:{matchMedia:()=>({matches:true})},performance:{now:()=>15},
  location:{pathname,assign:url=>calls.push(url)},innerWidth:390,
  sessionStorage:{getItem:key=>{assert.equal(key,'dr.gallery.language');return language}}
 });
 events.touchstart({target:{closest:()=>null},touches:[{identifier:2,clientX:60,clientY:100}]});
 events.touchend({touches:[],changedTouches:[{identifier:2,clientX:250,clientY:111}]});
 return calls;
}
test('The header and right swipe restore the matching project in the gallery language',()=>{
 const gallery=read('index.html');
 for(const [route,card] of Object.entries({baederguide:'guide',belegungsplan:'plan','the-salon':'salon',freshbites:'fresh',dance4you:'dance'})){
  assert.ok(gallery.includes('id="'+card+'Project"'));
  for(const lang of ['ru','de','en',null,'unsupported']){
   const href='/'+(['ru','de','en'].includes(lang)?'?lang='+lang:'')+'#'+card+'Project';
   assert.deepEqual(returnFrom('/'+route+'/',lang),[href,href]);
   if(['salon','fresh','dance'].includes(card))assert.deepEqual(returnFrom('/'+route+'/app/',lang),[href,href]);
  }
 }
});
test('Pool comparison is reachable from the chooser in all gallery languages',()=>{
 const hub=vm.runInNewContext(read('baederguide/venues.js')+';venues.hub');
 for(const [i,label] of ['Bäder vergleichen','Сравнить бассейны','Compare pools'].entries()){
  const markup=hub((...t)=>t[i],'2026-12-22');
  assert.equal((markup.match(/id="compareOpen"/g)||[]).length,1);
  assert.match(markup,new RegExp('id="compareOpen"[^>]+aria-haspopup="dialog".*'+label));
  assert.ok(markup.includes('id="rocketOpen"'));
 }
});
test('Calendar changes week on Monday while preserving a manually selected week and an open dialog',()=>{
 const Plan=require('../dist/belegungsplan/logic.js');
 const source=read('belegungsplan/app.js');
 const clock=source.slice(source.indexOf('function updateClock()'),source.indexOf('function scheduleClock()'));
 const ctx={
  Plan:{berlin:()=>({date:'2027-01-04',minute:3})},
  weekOf:d=>Plan.plus(d,-Plan.weekday(d)),
  lastClock:{date:'2027-01-03',minute:1439},week:'2026-12-28',
  gesturePending:false,document:{querySelector:()=>true},drawWeek(){},
 };
 vm.createContext(ctx);vm.runInContext(clock,ctx);
 ctx.updateClock();assert.equal(ctx.week,'2026-12-28');
 ctx.document.querySelector=()=>null;ctx.updateClock();assert.equal(ctx.week,'2027-01-04');
 ctx.lastClock={date:'2027-01-03',minute:1439};ctx.week='2027-02-01';ctx.updateClock();
 assert.equal(ctx.week,'2027-02-01');
});
test('The menu only offers choices with a matching bowl style in both layouts',()=>{
 for(const page of ['freshbites/index.html','freshbites/app/index.html']){
  const html=read(page);
  const styles=[...html.matchAll(/data-bowl-style="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(styles,['Veggy','Chicken','Pulled Beef']);
  for(const value of styles)assert.ok(html.includes('name="protein" value="'+value+'"'));
  assert.ok(html.includes('id="extra-count"'));
 }
});
