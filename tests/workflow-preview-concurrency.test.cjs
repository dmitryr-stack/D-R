const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../owner-preview/flowdesk-demo/app.js','utf8').split('function render(){')[0]+';globalThis.api={loadOrders,transact,get:()=>orders,applyChange}';
function fixture({locked=true,raw=null}={}){
 let value=raw,writes=0,tail=Promise.resolve();
 let locks={request(key,fn){assert.equal(key,'dr-flowdesk-preview-orders-v1');const p=tail.then(fn);tail=p.catch(()=>{});return p}};
 const storage={getItem(){return value},setItem(key,v){assert.equal(key,'dr-flowdesk-preview-orders-v1');writes++;value=v}};
 return {tab(){const c=vm.createContext({localStorage:storage,navigator:locked?{locks}:{},Date});vm.runInContext(src,c);return c.api},read:()=>JSON.parse(value),writes:()=>writes};
}
const row=(id,amount=10)=>({id,title:'Test',client:'Demo',amount,status:'Neu'});
test('serialized distinct simultaneous creations and status edits are retained',async()=>{
 const f=fixture(),a=f.tab(),b=f.tab();
 await Promise.all([a.transact({type:'create',id:'A',row:row('A')}),b.transact({type:'create',id:'B',row:row('B')})]);
 assert.deepEqual(f.read().slice(0,2).map(o=>o.id),['B','A']);
 const a0=a.loadOrders().find(x=>x.id==='A'),b0=b.loadOrders().find(x=>x.id==='B');
 await Promise.all([a.transact({type:'status',id:'A',base:a0,status:'Erledigt'}),b.transact({type:'status',id:'B',base:b0,status:'In Bearbeitung'})]);
 assert.equal(f.read().find(x=>x.id==='A').status,'Erledigt');assert.equal(f.read().find(x=>x.id==='B').status,'In Bearbeitung');
});
test('stale editor conflicts but independent status change survives field edit',async()=>{
 const f=fixture({raw:JSON.stringify([row('A')])}),a=f.tab(),b=f.tab(),base=a.loadOrders()[0];
 await b.transact({type:'status',id:'A',base,status:'Erledigt'});
 const ok=await a.transact({type:'edit',id:'A',base,row:{...base,title:'Updated'}});assert.ok(!ok.error);assert.equal(f.read()[0].status,'Erledigt');
 const stale=await b.transact({type:'edit',id:'A',base,row:{...base,amount:20}});assert.ok(stale.error);assert.equal(f.read()[0].title,'Updated');assert.equal(f.read()[0].amount,10);
 assert.ok((await b.transact({type:'delete',id:'A',base})).error);
 assert.ok((await b.transact({type:'status',id:'A',base,status:'In Bearbeitung'})).error);
});
test('legacy normalization read-only, real write preserves historical cancellation',async()=>{
 const f=fixture({raw:JSON.stringify([{...row('A'),status:'Wartet auf Rückmeldung'},{...row('B'),status:'Storniert'}])}),a=f.tab();
 assert.equal(a.loadOrders()[0].status,'In Bearbeitung');assert.equal(f.writes(),0);
 await a.transact({type:'create',id:'C',row:row('C')});assert.equal(f.read().find(x=>x.id==='B').status,'Storniert');assert.equal(f.read().find(x=>x.id==='A').status,'In Bearbeitung');
});
test('malformed storage never overwritten and fallback re-reads current data',async()=>{
 const bad=fixture({raw:'{"invalid":true}'});assert.ok((await bad.tab().transact({type:'create',id:'A',row:row('A')})).error);assert.equal(bad.writes(),0);
 const f=fixture({locked:false}),a=f.tab(),b=f.tab();
 await a.transact({type:'create',id:'A',row:row('A')});await b.transact({type:'create',id:'B',row:row('B')});assert.equal(f.read().filter(x=>['A','B'].includes(x.id)).length,2);
});
