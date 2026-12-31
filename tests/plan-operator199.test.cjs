const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const Plan=require('../dist/belegungsplan/logic.js');
const rows=[{id:'m',date:'2027-01-11',start:470,end:479,status:'planned',managed:true},{id:'a',date:'2027-01-11',start:480,end:540,status:'arrived'},{id:'b',date:'2027-01-11',start:540,end:600,status:'planned'},{id:'c',date:'2027-01-11',start:600,end:660,status:'planned'},{id:'d',date:'2027-01-11',start:660,end:720,status:'cancelled'}];
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'../dist/belegungsplan',f),'utf8');
test('Operator summary excludes read-only, cancelled, and recorded rows from review; sorts actual pending entries and distinguishes overdue',()=>{
 const s=Plan.reviewDay(rows.slice().reverse(),'2027-01-11',{date:'2027-01-11',minute:610});assert.equal(s.count,2);assert.equal(s.overdue,1);assert.equal(s.first.id,'b');
 assert.equal(Plan.reviewDay(rows,'2027-01-11',{date:'2027-01-12',minute:0}).overdue,2);
 assert.equal(Plan.reviewDay(rows,'2027-01-11',{date:'2027-01-10',minute:1400}).overdue,0);
 assert.deepEqual(Plan.reviewDay(rows,'2027-01-12',{date:'2027-01-11',minute:610}),{count:0,overdue:0,first:null});
});
test('Actual operator action re-reads current rows before opening the existing attendance panel',()=>{
 const html=read('index.html'),js=read('app.js');assert.match(html,/id="plan-review-button"[^>]+aria-controls="dayDialog"/);assert.match(js,/function openReviewDay\(\)\{[^}]*store=readLatest\(\)/);assert.match(js,/openDay\(date,first\?\.start\?\?null,first\?\.id\?\?null\)/);assert.match(js,/Plan\.reviewDay\(rowsFor\(date\),date,Plan\.berlin\(\)\)/);
});
test('Operator panel follows selected day, verifies stale entries at click, and never writes attendance automatically',()=>{
 const vm=require('node:vm');const js=read('app.js'),calls=[];
 const fields={'plan-review':{},'plan-review-label':{},'plan-review-detail':{},'plan-review-button':{addEventListener(){}}};
 let latest=rows;
 const d={date:'2027-01-11',day:0,minute:610},ctx=vm.createContext({$:id=>fields[id],Plan:{...Plan,berlin:()=>d},week:'2027-01-11',weekOf:s=>Plan.plus(s,-Plan.weekday(s)),planFocusDay:null,reviewReturn:false,formatDate:s=>s,tr:s=>s,rowsFor:()=>latest,readLatest:()=>({latest:true}),store:null,openDay:(...args)=>calls.push(args)});
 vm.runInContext(js.slice(js.indexOf('function reviewDate('),js.indexOf('function syncPlanFocus(')),ctx);
 ctx.syncReviewDay();assert.match(fields['plan-review-label'].textContent,/2 offen · 1 überfällig/);assert.match(fields['plan-review-detail'].textContent,/09:00/);
 latest=latest.map(x=>x.id==='b'?{...x,status:'arrived'}:x);
 ctx.openReviewDay();assert.deepEqual(calls.pop(),['2027-01-11',600,'c']);assert.equal(ctx.store.latest,true);
 ctx.planFocusDay=1;ctx.syncReviewDay();assert.match(fields['plan-review-label'].textContent,/2027-01-12 · 0 offen/);ctx.openReviewDay();assert.deepEqual(calls.pop(),['2027-01-12',null,null]);
});
test('Operator pending-overdue summary refreshes when a displayed lesson ends without changing stored attendance',()=>{
 const vm=require('node:vm');const js=read('app.js'),statuses=[];
 const clock={date:'2027-01-11',minute:659},ctx=vm.createContext({Plan:{berlin:()=>({...clock})},lastClock:{date:clock.date,minute:658},$:()=>({querySelectorAll:()=>[]}),syncReviewDay:()=>statuses.push(Plan.reviewDay(rows,clock.date,clock).overdue)});
 vm.runInContext(js.slice(js.indexOf('function updateClock(){'),js.indexOf('function scheduleClock(){')),ctx);
 ctx.updateClock();assert.deepEqual(statuses,[1]);clock.minute=660;ctx.updateClock();assert.deepEqual(statuses,[1,2]);ctx.updateClock();assert.deepEqual(statuses,[1,2]);
 assert.equal(rows.find(x=>x.id==='c').status,'planned');
});

test('Review shortcut returns keyboard focus to its initiating control and normal day close still uses calendar header',()=>{
 const vm=require('node:vm');const js=read('app.js'),calls=[];
 const dialog={open:true,close(){this.open=false;calls.push('close')}};
 const ctx=vm.createContext({reviewReturn:true,$:id=>id==='dayDialog'?dialog:{focus:()=>calls.push('review')},dayAnchor:()=>({focus:()=>calls.push('day')})});
 vm.runInContext(js.slice(js.indexOf('function closeDayPanel(){'),js.indexOf("$('dayDialog').addEventListener('cancel'")),ctx);
 ctx.closeDayPanel();assert.deepEqual(calls,['close','review']);assert.equal(ctx.reviewReturn,false);ctx.closeDayPanel();assert.equal(calls.at(-1),'day');
});
