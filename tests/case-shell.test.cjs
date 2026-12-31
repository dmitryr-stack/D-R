'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Four mobile cases keep single header language and canonical return; no redundant local website shortcut',()=>{
 for(const [route,id] of [['freshbites/app','fresh-language'],['the-salon/app','salon-lang'],['dance4you/app','dance-language'],['belegungsplan','plan-language']]){
  const page=read(route+'/index.html'),header=page.match(/<header\b[^>]*>.*?<\/header>/s)[0];
  assert.match(page,/data-compact-case=/);assert.equal((page.match(new RegExp('id="'+id+'"','g'))||[]).length,1);assert.match(header,new RegExp('id="'+id+'"'));assert.match(page,route==='belegungsplan'?/compact-case\.css\?v=6/:/visitor-(?:the-salon|freshbites|dance4you)\.css\?v=2/);
  assert.doesNotMatch(page,/<a[^>]*href="\/(?:freshbites|the-salon|dance4you)\/"[^>]*>[^<]*(?:Zur Webseite|Zur Website|Webseite öffnen)/i);
 }
 assert.match(read('assets/return-swipe.js'),/dataset\?\.compactCase\)row\.prepend\(home\)/);
 const css=read('assets/compact-case.css');assert.match(css,/--dr-case-header-size:44px/);assert.match(css,/grid-column:2;grid-row:1;justify-self:center/);assert.match(css,/inset-block-end:-7px/);assert.match(css,/100dvh/);
 for(const f of ['sw.js','freshbites/sw.js','freshbites/app/sw.js','the-salon/sw.js','dance4you/sw.js'])assert.match(read(f),f==='sw.js'?/compact-case\.css\?v=6/:/visitor-(?:the-salon|freshbites|dance4you)\.css\?v=2/);
});
test('Planner header language changes preserve validated selected week and pool without stale dialog',()=>{
 const s=read('belegungsplan/app.js');assert.match(s,/week=weekOf\(savedWeek\)/);assert.match(s,/savedPool==='kurs'/);assert.match(s,/savedPool==='club'/);assert.match(s,/u\.searchParams\.set\('week',week\);u\.searchParams\.set\('pool',selectedKey\(\)\);u\.hash=''/);assert.match(s,/toISOString\(\)\.slice\(0,10\)===savedWeek/);
});

test('Visitor CSS bundle is deterministic shared source and app-only wide layout',()=>{
 const expected=[read('assets/compact-case.css'),read('assets/landscape-case.css')].join('\n').replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.trim()).filter(Boolean).join('\n')+'\n';
 assert.equal(read('assets/visitor-shell.css'),expected);
 const css=read('assets/landscape-case.css');assert.match(css,/orientation:landscape.*min-width:568px/);assert.match(css,/position:fixed;inset:0 auto 0 0/);assert.match(css,/overflow-y:auto/);
 for(const id of ['freshbites','the-salon','dance4you']){assert.match(read(id+'/app/index.html'),/data-visitor-app/);assert.ok(read(id+'/app/index.html').includes('visitor-'+id+'.css?v=2'));assert.match(read(id+'/app/index.html'),/visitor-picker\.js\?v=master-1/);assert.match(read(id+'/sw.js'),/visitor-picker\.js\?v=master-1/);assert.match(read('assets/visitor-'+id+'.css'),/dr-picker-source/);assert.doesNotMatch(read(id+'/index.html'),/data-visitor-app/);}
});

test('Visitor glass refinements are app-scoped, preserve natural service panel height and do not alter Planner',()=>{
 const css=read('assets/landscape-case.css');
 assert.match(css,/html\[data-visitor-app\] :is\(\.menu-card,\.visit-card,\.pane,\.week-board\)\{border-radius:14px;box-shadow:inset/);
 assert.match(css,/data-compact-case="freshbites"\] body \.tabs>a\[aria-current\]\{border-radius:30px;background:linear-gradient/);assert.match(css,/data-compact-case="the-salon"\] body \.tabs>a\[aria-current\]\{[^}]*box-shadow:inset 0 0 0 1px/);assert.match(css,/data-compact-case="dance4you"\] body \.app-tabs>a\[aria-current\]\{[^}]*box-shadow:inset 0 -3px/);
 assert.match(css,/html\[data-visitor-app\]\[data-compact-case="the-salon"\] body #leistungen:not\(\[hidden\]\)\{min-height:0;grid-template-rows:auto/);
 assert.doesNotMatch(read('belegungsplan/index.html'),/visitor-shell.css/);
});

test('Visitor phone docks extend to perimeter with soft feather, enlarged icons and one safe inset; wide rail untouched',()=>{
 const css=read('assets/landscape-case.css'),phone=css.slice(css.indexOf('/* Edge-to-edge phone dock'));
 assert.match(phone,/@media\(max-width:860px\) and \(orientation:portrait\)/);
 assert.match(phone,/inset:auto 0 0;width:100%;max-width:none/);
 assert.match(phone,/padding:2px max\(5px,env\(safe-area-inset-right,0px\)\) env\(safe-area-inset-bottom,0px\)/);
 assert.match(phone,/border:0;border-radius:0;background:transparent;box-shadow:none/);
 assert.match(phone,/inset:-14px 0 0[^}]*linear-gradient\(to bottom,transparent,var\(--task-dock,#282127\) 14px\)/);
 assert.match(phone,/min-height:50px/);assert.match(phone,/width:28px;height:28px/);
 assert.match(phone,/padding-bottom:calc\(60px \+ env\(safe-area-inset-bottom,0px\)\)/);
});
