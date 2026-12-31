const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const lib=import('../dist/assets/pilot-workbench.mjs');

test('All four editors attach exactly once and use valid starting data',async()=>{
 const {cases,normalize,defaults}=await lib;
 const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/pilot.html'),'utf8');
 assert.deepEqual(Object.keys(cases),['plan','salon','fresh','dance']);
 assert.deepEqual([...html.matchAll(/data-workbench="([^"]+)"/g)].map(m=>m[1]),Object.keys(cases));
 for(const c of Object.values(cases)){const v=normalize(c,defaults(c));assert.ok(v&&!c.valid(v));assert.ok(c.render(v).head&&c.render(v).detail);}
});
test('Plan blocks reversed schedule and reports duration',async()=>{
 const {cases,normalize,defaults}=await lib;
 const p=cases.plan,state={...defaults(p),group:'Demo Z',start:'14:30',end:'15:10',state:'Anwesend'};
 assert.match(p.render(normalize(p,state)).detail,/40 Min/);
 assert.ok(p.valid(normalize(p,{...state,end:'13:10'})));
});
test('Hides unavailable services, excludes sold-out extras, and blocks trial intent for cancelled classes',async()=>{
 const {cases,defaults}=await lib;
 const {salon,fresh,dance}=cases;
 assert.match(salon.render({...defaults(salon),visible:'Ausgeblendet'}).head,/ausgeblendet/);
 assert.match(fresh.render({...defaults(fresh),available:'Ausverkauft'}).head,/10,90/);
 assert.match(dance.render({...defaults(dance),slots:0}).detail,/Warteliste/);
 assert.match(dance.render({...defaults(dance),running:'Fällt aus'}).detail,/nicht verfügbar/);
});
