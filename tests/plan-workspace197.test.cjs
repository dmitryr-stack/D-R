const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'../dist/belegungsplan',file),'utf8');

function fixture(){
 const planRows=Array.from({length:5},(_,i)=>({hidden:false,querySelectorAll:()=>Array.from({length:i+1})}));
 const fields={calendar:{dataset:{},removeAttribute(key){if(key==='data-focus-day')delete this.dataset.focusDay}},
  'plan-workspace':{hidden:true},'plan-focus-week':{setAttribute(k,v){this[k]=v}},
  'plan-focus-note':{textContent:''},'plan-focus-days':{querySelectorAll(){return this.buttons},buttons:[]}};
 for(let i=0;i<5;i++)fields['plan-focus-days'].buttons.push({dataset:{day:String(i)},setAttribute(k,v){this[k]=v},querySelector(){return this.label??={}},label:{}});
 const box=vm.createContext({$:id=>fields[id],planApp:true,locale:'de',tr:x=>x,Plan:{days:['Mon','Tue','Wed','Thu','Fri'],plus:(week,i)=>{const d=new Date(week+'T12:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)}},formatDate:d=>d.slice(8)+'.'+d.slice(5,7)+'.',week:'2027-01-11',planFocusDay:null,Intl,Date});
 const js=source('app.js'),start=js.indexOf('function syncPlanFocus('),end=js.indexOf('function setPlanFocus(',start);
 assert.ok(start>=0&&end>start,'app exposes the real workspace rendering logic');
 vm.runInContext(js.slice(start,end),box);
 return {box,fields,rows:planRows,run(day){box.planFocusDay=day;box.syncPlanFocus(planRows)}};
}
test('real workspace toggles the rendered day, preserving all weekly rows and reporting the selected day',()=>{
 const f=fixture();f.run(null);
 assert.deepEqual(f.rows.map(x=>x.hidden),[false,false,false,false,false]);assert.equal(f.fields['plan-focus-week']['aria-pressed'],'true');
 f.run(2);assert.deepEqual(f.rows.map(x=>x.hidden),[true,true,false,true,true]);assert.equal(f.fields.calendar.dataset.focusDay,'2');
 assert.equal(f.fields['plan-focus-days'].buttons[2]['aria-pressed'],'true');assert.match(f.fields['plan-focus-note'].textContent,/3/);
 f.run(null);assert.ok(f.rows.every(x=>!x.hidden));assert.equal(f.fields.calendar.dataset.focusDay,undefined);
});
test('date chips and focus remain available for the app on any viewport',()=>{
 const f=fixture();f.run(3);assert.match(f.fields['plan-focus-days'].buttons[3]['aria-label'],/14\.01\./);
 f.box.week='2027-01-18';f.run(3);assert.match(f.fields['plan-focus-days'].buttons[3]['aria-label'],/21\.01\./);
 f.box.planApp=false;f.run(3);assert.deepEqual(f.rows.map(x=>x.hidden),[true,true,true,false,true]);assert.equal(f.fields['plan-workspace'].hidden,false);
 f.run(null);assert.ok(f.rows.every(x=>!x.hidden));
});
test('workspace uses native buttons before the actual calendar, never writes storage',()=>{
 const html=source('index.html'),js=source('app.js');assert.match(html,/<section id="plan-workspace"[^>]+hidden/);
 assert.equal((html.match(/data-day="[0-4]"/g)||[]).length,5);
 assert.ok(html.indexOf('id="plan-workspace"')<html.indexOf('id="calendar"'));
 const start=js.indexOf('function syncPlanFocus('),end=js.indexOf('function dayAnchor(',start);
 assert.doesNotMatch(js.slice(start,end),/persist\(|localStorage|writeRecord\(/);
});
