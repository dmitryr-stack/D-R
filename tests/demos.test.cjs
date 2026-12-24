const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/../archived-demos/demos.js','utf8');
function app(key,lang,state={}){
 const root={addEventListener(){}};
 const box={localStorage:{getItem:k=>k.endsWith(".1")?JSON.stringify(state):null},document:{body:{className:key},documentElement:{},getElementById:()=>root},location:{href:'https://demo.test/'+key+'/?lang='+lang,hash:''},navigator:{},URL,top:null,window:null};
 vm.createContext(box);vm.runInContext(script,box);
 return src=>vm.runInContext(src,box);
}
test('27 localized views render and contain no undefined values',()=>{
 for(const key of ['happyfit','sukanya','hofliebe'])for(const lang of ['ru','en','de']){
  const run=app(key,lang);
  for(let n=0;n<3;n++){
   const html=run('tab='+n+';render();root.innerHTML');
   assert.match(html,/<h2>/);assert.doesNotMatch(html,/undefined|NaN/);
  }
 }
});
test('Stock ranks available units, money uses cents and only a mock list changes',()=>{
 const run=app('hofliebe','de');
 run('saved.items[4]=1');
 assert.equal(run('total()'),640);assert.equal(run('match(0)'),0);
 assert.equal(run('ranked().length'),11);assert.equal(run('match(ranked()[0])'),1);
 run('saved.items.fill(9)');assert.ok(run('match(ranked()[0])<count()'));
});
test('Appointment end time and foot massage duration are consistent',()=>{
 const run=app('sukanya','ru');
 assert.equal(run("endTime('12:30',1)"),'14:00');
 assert.doesNotMatch(run('selected=4;wellness()'),/data-do="len:1"/);
});
test('Every concept has an independent homepage, official links and a local cover',()=>{
 for(const key of ['happyfit','sukanya','hofliebe']){
  const run=app(key,'de');
  const html=run('root.innerHTML');
  for(const marker of ['id="home"','id="visit"','id="faq"','href="tel:', 'src="hero.webp"','class="contact-link"'])assert.ok(html.includes(marker));
  assert.ok(fs.statSync(__dirname+'/../archived-demos/'+key+'/hero.webp').size>10000);
 }
});
test('Rest timer, treatment times and vending search',()=>{
 const fit=app('happyfit','de'),spa=app('sukanya','en'),hof=app('hofliebe','ru');
 assert.match(fit('tab=1;fitness()'),/pause:90/);
 assert.equal(fit('timerText()'),'0:00');
 assert.match(spa('tab=1;duration=2;wellness()'),/data-do="time:3"[^>]+disabled/);
 assert.match(hof('tab=2;shop()'),/Город, улица или район/);
 assert.match(hof('tab=0;shop()'),/Поиск продуктов/);
});
test('Damaged storage does not break the apps or erase valid quantities',()=>{
 const bad={items:[3,-1,15,"4"],place:999,sets:null,sessions:null,booking:{date:'invalid'}};
 for(const key of ['happyfit','hofliebe','sukanya']){
  const run=app(key,'ru',bad);
  assert.equal(run('saved.items.join()'),'3,0,0,0,0,0,0,0');
  assert.equal(run('saved.place'),0);
  assert.equal(run('saved.booking'),null);
  assert.match(run('root.innerHTML'),/lang=ru#projekt/);
  for(let n=0;n<3;n++)assert.doesNotMatch(run('tab='+n+';render();root.innerHTML'),/undefined|NaN/);
 }
});
