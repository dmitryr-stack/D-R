const test=require('node:test');
const assert=require('node:assert/strict');
const plan=require('../dist/belegungsplan/logic.js');
const monday='2026-12-14';
test('The phone preview shows the same demo records as the week view',()=>{
 const rows=plan.lessons(monday,plan.demoChanges());
 assert.deepEqual(rows.map(x=>x.status),['arrived','noshow','cancelled','planned','planned']);
 assert.ok(rows[2].reason);
 const changed={...rows[3],status:'arrived'};
 assert.equal(plan.lessons(monday,{[changed.id]:changed})[3].status,'arrived');
 assert.ok(plan.lessons(monday,{},'kurs').every(x=>x.status==='planned'));
 assert.ok(plan.clubLessons(monday).every(x=>x.id.startsWith('club:')));
});
test('A sixth session may overlap, a seventh cannot be added',()=>{
 const extra={id:'extra',name:'Test',className:'2b',date:monday,start:545,end:610,status:'planned'};
 assert.equal(plan.validate(extra,{}),'');
 assert.ok(plan.validate({...extra,id:'more'},{extra}));
 assert.ok(plan.validate({...extra,end:520},{}));
 assert.equal(plan.lessons(monday,{extra}).length,6);
 assert.equal(plan.lessons(monday,{extra:{...extra,removed:true}}).length,5);
});
test('A damaged entry cannot hide another lesson or wipe a pool',()=>{
 const row={...plan.lessons(monday)[0],name:'Updated'};
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({
   demo:{changes:{bad:null,[row.id]:row}},club:null
  })}});
  assert.deepEqual(plan.demoChanges(),{[row.id]:row});
  assert.equal(plan.lessons(monday,plan.readStore().demo.changes)[0].name,'Updated');
 }finally{
  if(storage)Object.defineProperty(globalThis,'localStorage',storage);
  else delete globalThis.localStorage;
 }
});
test('pending changes from one tab do not replace unrelated changes in another',()=>{
 const first={...plan.seed(monday)[0],status:'arrived'};
 const second={...plan.seed(monday)[1],status:'noshow'};
 const remote=plan.readStore();
 remote.demo.changes[second.id]=second;
 remote.club.changes['already-there']={id:'already-there'};
 const draft=new Map([['demo',new Map([[first.id,first]])]]);
 const merged=plan.mergeDraft(remote,draft);
 assert.deepEqual(merged.demo.changes,{[second.id]:second,[first.id]:first});
 assert.deepEqual(merged.club.changes,{'already-there':{id:'already-there'}});
});

test('Potential same-pool overlap is advisory and ignores self, cancelled, removed and adjacent entries',()=>{
 const a={id:'a',start:540,end:600,status:'planned'};
 assert.equal(plan.potentialOverlap(a,[{id:'b',start:570,end:630,status:'planned'}]),true);
 assert.equal(plan.potentialOverlap(a,[a,{id:'b',start:600,end:660,status:'planned'},{id:'c',start:570,end:630,status:'cancelled'},{id:'d',start:570,end:630,status:'planned',removed:true}]),false);
 assert.equal(plan.potentialOverlap({...a,status:'cancelled'},[{id:'b',start:570,end:630,status:'planned'}]),false);
});

test('Reactivating cancelled appointments uses the same overlap advisory before changing state',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../dist/belegungsplan/app.js'),'utf8');
 const code=source.slice(source.indexOf('function changeStatus('),source.indexOf('const reasons='));
 const x={id:'a',date:monday,status:'cancelled',start:480,end:540};let writes=0,confirm=false;
 const box=require('node:vm').createContext({Plan:{statuses:{arrived:'Arrived'},potentialOverlap:()=>true},attendanceStates:['planned','arrived','noshow','cancelled'],statusLabel:v=>v,canonical:v=>v,advisoryRows:()=>[],selectedKey:()=> 'demo',confirmOverlap:()=>confirm,record(){writes++}});
 require('node:vm').runInContext(code,box);box.changeStatus(x,'arrived');assert.equal(writes,0);confirm=true;box.changeStatus(x,'arrived');assert.equal(writes,1);
 confirm=false;box.changeStatus(x,'planned');assert.equal(writes,1);confirm=true;box.changeStatus(x,'planned');assert.equal(writes,2);
});
