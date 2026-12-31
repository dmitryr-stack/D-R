const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const Plan=require('../dist/belegungsplan/logic.js');
const source=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/app.js'),'utf8');
const day='2026-12-29';
const original={id:'planned-1',date:day,name:'Testschule',className:'2a',start:480,end:540,status:'planned'};
function editor({remote=[original],name='Testschule neu',onConfirm=null}={}){
 let latest=remote.map(x=>({...x})),writes=[],persistCount=0,closed=false,submit;
 const fields={
 'batchForm':{addEventListener(_,fn){submit=fn}},
 'batch-0':{value:name,disabled:false},
 'batchclass-0':{value:'2a'},
 'batchtime-0':{value:'08:00'},
 'batchend-0':{value:'09:00'},
 'batchError':{textContent:''},'batchDialog':{close(){closed=true}}
 };
 const sandbox=vm.createContext({
  $:id=>fields[id],Plan:{...Plan,potentialOverlap:()=>Boolean(onConfirm)},
  dayDate:day,section:'school',batchEntries:[{...original}],batchReturnDay:false,selectedHour:null,store:{},
  tr:x=>x,selectedKey:()=>'demo',advisoryRows:()=>[],
  readLatest:()=>({rows:latest}),originalRowsFor:()=>sandbox.store.rows,
  confirmOverlap:()=>{latest=onConfirm();return true;},closeBatch:()=>{closed=true;},
  writeRecord:(key,row)=>writes.push({key,row}),persist:()=>{persistCount++;return true;},
  drawWeek(){},announce(){},restoreContextFocus(){}
 });
 vm.runInContext(source.slice(source.indexOf("$('batchForm').addEventListener"),source.indexOf("$('prev').addEventListener")),sandbox);
 submit({preventDefault(){}});
 return {writes,persistCount,closed,error:fields.batchError.textContent};
}
test('batch save must not overwrite an attendance change committed by another tab',()=>{
 const result=editor({remote:[{...original,status:'arrived'}]});
 assert.equal(result.persistCount,0);assert.equal(result.writes.length,0);assert.equal(result.closed,false);
 assert.match(result.error,/geändert/);
});
test('batch delete must not remove a changed existing record',()=>{
 const result=editor({remote:[{...original,name:'Andere Schule'}],name:''});
 assert.equal(result.persistCount,0);assert.equal(result.writes.length,0);assert.equal(result.closed,false);
 assert.match(result.error,/geändert/);
});
test('batch save must not ignore appointments added to the same day',()=>{
 const result=editor({remote:[original,{...original,id:'new-er',start:540,end:600}]});
 assert.equal(result.persistCount,0);assert.equal(result.closed,false);
 assert.match(result.error,/geändert/);
});
test('batch save rechecks after overlap confirmation before writing',()=>{
 const result=editor({onConfirm:()=>[{...original,status:'noshow'}]});
 assert.equal(result.persistCount,0);assert.equal(result.closed,false);
 assert.match(result.error,/geändert/);
});
test('a current day snapshot still updates exactly the edited existing row',()=>{
 const result=editor();
 assert.equal(result.persistCount,1);assert.equal(result.writes.length,1);assert.equal(result.closed,true);
 assert.equal(result.writes[0].row.name,'Testschule neu');assert.equal(result.writes[0].row.id,original.id);
 assert.equal(result.writes[0].row.status,'planned');
});
