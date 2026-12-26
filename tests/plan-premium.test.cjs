const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Plan=require('../dist/belegungsplan/logic.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../dist/belegungsplan',file),'utf8');
const monday='2026-12-14';
const demoRow={id:'extra',date:monday,name:'Testgruppe',className:'2a',start:480,end:540,status:'planned'};

test('school and club editors enforce the advertised hours including boundaries',()=>{
 for(const row of [{start:480,end:540},{start:840,end:900}])assert.equal(Plan.validate({...demoRow,...row},{}),'');
 for(const row of [{start:479,end:540},{start:840,end:901}])assert.ok(Plan.validate({...demoRow,...row},{}));
 for(const row of [{start:840,end:900},{start:1140,end:1200}])assert.equal(Plan.clubValidate({...demoRow,...row},{}),'');
 for(const row of [{start:839,end:900},{start:1140,end:1201}])assert.ok(Plan.clubValidate({...demoRow,...row},{}));
 assert.ok(Plan.withinSchedule({start:480,end:900}));
 assert.equal(Plan.withinSchedule({start:479,end:900}),false);
 assert.equal(Plan.withinSchedule({start:840,end:1201},true),false);
 // The bulk editor uses the same predicate as the single slot editor.
 assert.match(source('app.js'),/Plan\.withinSchedule\(x,section==='club'\)/);
});

test('published pilot rows are valid, pool and date scoped, and not mutable local records',()=>{
 const settings={date:monday,pool:'Sportbecken 2',group:'Beispielgruppe',start:'08:10',end:'09:10',state:'Anwesend'};
 const row=Plan.managedLesson(monday,'demo',settings);
 assert.equal(row.managed,true);
 assert.equal(row.status,'arrived');
 assert.equal(Plan.managedLesson(monday,'kurs',settings),null);
 assert.equal(Plan.managedLesson('2026-12-15','demo',settings),null);
 for(const wrong of [{start:'07:59'},{end:'15:10'},{end:'08:00'},{group:''},{state:'unknown'}])assert.equal(Plan.managedLesson(monday,'demo',{...settings,...wrong}),null);
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 try{
  // Earlier deep links could accidentally create a local record with an admin-owned id.
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({demo:{changes:{[row.id]:{...row,status:'noshow'},[demoRow.id]:demoRow}}})}});
  assert.deepEqual(Plan.readStore().demo.changes,{[demoRow.id]:demoRow});
 }finally{if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage;}
 // The same calendar action also serves a direct #slot-n link from the portfolio.
 const app=source('app.js'),status=app.slice(app.indexOf('function openStatus('),app.indexOf('function closeStatus('));
 let opened;
 const context=vm.createContext({openDay:(...args)=>{opened=args;}});
 vm.runInContext(status,context);context.openStatus(row);
 assert.deepEqual(opened,[monday,490]);
});

function localeContext(lang){
 const text=source('locale.js');
 return vm.createContext({location:{search:'?lang='+lang},URLSearchParams,document:{documentElement:{},body:{},createTreeWalker:()=>({nextNode:()=>false}),querySelectorAll:()=>[]},NodeFilter:{SHOW_TEXT:4}});
}
test('absence reasons survive switching languages, including legacy data and free text',()=>{
 const cs={};
 for(const lang of ['de','en','ru']){
  cs[lang]=localeContext(lang);vm.runInContext(source('locale.js'),cs[lang]);cs[lang].keys=Plan.reasonKeys;
 }
 for(const [lang,expected,custom] of [['de','Schulveranstaltung','Sonstiges'],['en','School event','Other'],['ru','Школьное мероприятие','Другое']]){
  const ctx=cs[lang];
  assert.equal(vm.runInContext("displayReason('Schulveranstaltung',keys)",ctx),expected);
  assert.equal(vm.runInContext("displayReason('School event',keys)",ctx),expected);
  assert.equal(vm.runInContext("displayReason('Школьное мероприятие',keys)",ctx),expected);
  assert.equal(vm.runInContext("displayReason('Other – Test detail',keys)",ctx),custom+' – Test detail');
  assert.equal(vm.runInContext("displayReason('',keys)",ctx),'');
  assert.equal(vm.runInContext("parseReason('Другое – Test detail',keys).key",ctx),'Sonstiges');
 }
});

test('day and appointment sheet share three icon-only attendance actions, editor has no duplicate attendance change',()=>{
 const app=source('app.js'),html=source('index.html'),css=source('style.css');
 assert.match(app,/attendanceStates=\['arrived','noshow','cancelled'\]/);
 assert.match(app,/row\.replaceChildren\(identity,time,attendanceButtons\(x/);
 assert.match(app,/statusChoices'\)\.replaceChildren\(buttons\)/);
 assert.match(app,/control.setAttribute\('aria-pressed',String\(status===current\)\)/);assert.match(app,/control.append\(icon\(status\)\)/);assert.match(app,/editing=latest/);assert.match(app,/latestLocal\(cancelTarget\)/);
 assert.doesNotMatch(html,/id="resetStatus"/);assert.match(html,/class="status-actions"/);
 assert.match(css,/\.attendance-icon\{[^}]*min-height:44px/);assert.match(css,/\.attendance-edit\{[^}]*min-height:44px/);
 for(const lang of ['de','en','ru']){const c=localeContext(lang);vm.runInContext(source('locale.js'),c);assert.notEqual(vm.runInContext("tr('Offen')",c),'');}
});
