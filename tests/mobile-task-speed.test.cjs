const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Planner explicit pool switch restores its week-specific position without animation',()=>{
 const source=read('belegungsplan/app.js'),str=source.slice(source.indexOf('const tabPositions='),source.indexOf('function switchSection'));
 const calls=[];const box={window:{scrollTo:o=>calls.push(o)},document:{scrollingElement:{scrollTop:230}},week:'2027-01-04',section:'school',pool:'demo'};vm.runInNewContext(str,box);box.enterTab();assert.equal(calls[0].top,0);assert.equal(calls[0].behavior,'instant');box.rememberTab();box.pool='kurs';box.enterTab();assert.equal(calls.at(-1).top,0);box.pool='demo';box.enterTab();assert.equal(calls.at(-1).top,230);box.week='2027-01-11';box.enterTab();assert.equal(calls.at(-1).top,0);assert.match(source,/switchSection\('club'\);enterTab\(\)/);
 assert.match(read('belegungsplan/style.css'),/#weekDialog\{max-height:calc\(100dvh[^}]+overflow-y:auto/);
});
test('Gallery direct task links remain instant; Fresh menu stays read-only without query drift',()=>{
 assert.match(read('portfolio.js'),/target\.scrollIntoView\(\{block:'start',behavior:'instant'\}\)/);
 const fresh=read('freshbites/fresh.js'),home=fresh.slice(fresh.indexOf('const quick='),fresh.indexOf('// Read-only search'));assert.match(home,/new CustomEvent\('dr:navigate'/);assert.doesNotMatch(fresh.replace(home,''),/new CustomEvent\('dr:navigate'/);assert.doesNotMatch(read('freshbites/fresh.js'),/connectBowl|data-choose-style|menu-selection/);assert.match(read('freshbites/fresh.js'),/form.addEventListener\('input'/);
 assert.match(read('assets/studio.css'),/#bar #langpop\{max-height:max\(44px,calc\(100dvh[^}]+overflow-y:auto/);
 for(const [file,home] of [['the-salon/app/index.html','id="start" data-mobile-home'],['freshbites/app/index.html','id="start" data-mobile-home'],['dance4you/app/index.html','section data-mobile-home']])assert.ok(read(file).includes(home));
});
