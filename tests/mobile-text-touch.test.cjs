'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('planner session counts use correct plural forms',()=>{
 const src=read('belegungsplan/app.js'),fn=src.match(/const sessionCount=.*;$/m);
 assert.ok(fn,'sessionCount exists');
 const label=(locale,n)=>vm.runInNewContext(fn[0]+`sessionCount(${n})`,{locale,Intl});
 assert.deepEqual([0,1,2,5,11,21,22].map(n=>label('ru',n)),['0 занятий','1 занятие','2 занятия','5 занятий','11 занятий','21 занятие','22 занятия']);
 assert.equal(label('de',1),'1 Termin');assert.equal(label('de',5),'5 Termine');
 assert.equal(label('en',1),'1 session');assert.equal(label('en',5),'5 sessions');
 assert.doesNotMatch(src,/tr\('Termine'\)/);
});
test('studio holiday notice link keeps a 44px touch target',()=>{
 assert.match(read('dance4you/dance.css'),/#holiday a\{[^}]*min-height:44px/);
});
test('showcase share label does not break mid-word',()=>{
 const rule=read('assets/studio.css').match(/#projekt \.campaign-share\{[^}]*\}/)[0];
 assert.match(rule,/white-space:nowrap/);assert.doesNotMatch(rule,/overflow-wrap:anywhere/);
});
