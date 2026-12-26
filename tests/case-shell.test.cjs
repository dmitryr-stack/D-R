'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Four mobile cases keep single header language and canonical return; no redundant local website shortcut',()=>{
 for(const [route,id] of [['freshbites/app','fresh-language'],['the-salon/app','salon-lang'],['dance4you/app','dance-language'],['belegungsplan','plan-language']]){
  const page=read(route+'/index.html'),header=page.match(/<header\b[^>]*>.*?<\/header>/s)[0];
  assert.match(page,/data-compact-case=/);assert.equal((page.match(new RegExp('id="'+id+'"','g'))||[]).length,1);assert.match(header,new RegExp('id="'+id+'"'));assert.match(page,/compact-case\.css\?v=3/);
  assert.doesNotMatch(page,/<a[^>]*href="\/(?:freshbites|the-salon|dance4you)\/"[^>]*>[^<]*(?:Zur Webseite|Zur Website|Webseite öffnen)/i);
 }
 assert.match(read('assets/return-swipe.js'),/dataset\?\.compactCase\)row\.prepend\(home\)/);
 const css=read('assets/compact-case.css');assert.match(css,/--dr-case-header-size:44px/);assert.match(css,/grid-column:2;grid-row:1;justify-self:center/);assert.match(css,/inset-block-end:-7px/);assert.match(css,/100dvh/);
 for(const f of ['sw.js','freshbites/sw.js','freshbites/app/sw.js','the-salon/sw.js','dance4you/sw.js'])assert.match(read(f),/compact-case\.css\?v=3/);
});
test('Planner header language changes preserve validated selected week and pool without stale dialog',()=>{
 const s=read('belegungsplan/app.js');assert.match(s,/week=weekOf\(savedWeek\)/);assert.match(s,/savedPool==='kurs'/);assert.match(s,/savedPool==='club'/);assert.match(s,/u\.searchParams\.set\('week',week\);u\.searchParams\.set\('pool',selectedKey\(\)\);u\.hash=''/);assert.match(s,/toISOString\(\)\.slice\(0,10\)===savedWeek/);
});
