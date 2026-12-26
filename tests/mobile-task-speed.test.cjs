const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Planner explicit pool switch instant scrolls to the top without an animation',()=>{
 const source=read('belegungsplan/app.js'),str=source.slice(source.indexOf('function enterTab()'),source.indexOf('function switchSection'));
 const calls=[];const box={window:{scrollTo:o=>calls.push(o)}};vm.runInNewContext(str,box);box.enterTab();assert.equal(calls[0].top,0);assert.equal(calls[0].behavior,'instant');assert.match(source,/switchSection\('club'\);enterTab\(\)/);
 assert.match(read('belegungsplan/style.css'),/#weekDialog\{max-height:calc\(100dvh[^}]+overflow-y:auto/);
});
test('Gallery and Fresh direct task links use immediate target navigation without query drift',()=>{
 assert.match(read('portfolio.js'),/target\.scrollIntoView\(\{block:'start',behavior:'instant'\}\)/);
 assert.match(read('freshbites/fresh.js'),/history\.pushState\(null,'','#mix'\);document\.dispatchEvent\(new Event\('dr:section'\)\)/);
 assert.match(read('assets/studio.css'),/#bar #langpop\{max-height:max\(44px,calc\(100dvh[^}]+overflow-y:auto/);
 for(const [file,home] of [['the-salon/app/index.html','id="start" data-mobile-home'],['freshbites/app/index.html','id="start" data-mobile-home'],['dance4you/app/index.html','section data-mobile-home']])assert.ok(read(file).includes(home));
});
