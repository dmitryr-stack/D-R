const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Planner sidebar mode retains independent week, pool and scroll across rotations',()=>{
 const s=read('belegungsplan/app.js');const str=s.slice(s.indexOf('const tabPositions='),s.indexOf('function switchSection'));
 const events={},frames=[],calls=[];const doc={scrollTop:230};const media={matches:false,addEventListener:(type,fn)=>events[type]=fn};const box={window:{matchMedia:()=>media,addEventListener:(type,fn)=>events[type]=fn,scrollTo:o=>{calls.push(o);doc.scrollTop=o.top}},document:{scrollingElement:doc},requestAnimationFrame:fn=>frames.push(fn),week:'2027-01-04',section:'school',pool:'demo'};vm.runInNewContext(str,box);box.trackPlanLayout();
 media.matches=true;doc.scrollTop=0;events.scroll();events.change();frames.shift()();assert.equal(calls.at(-1).top,230);doc.scrollTop=73;events.scroll();
 media.matches=false;events.change();frames.shift()();assert.equal(calls.at(-1).top,230);media.matches=true;events.change();frames.shift()();assert.equal(calls.at(-1).top,73);assert.equal(box.week,'2027-01-04');assert.equal(box.pool,'demo');
 box.rememberTab();box.pool='kurs';box.enterTab();assert.equal(calls.at(-1).top,0);box.pool='demo';box.enterTab();assert.equal(calls.at(-1).top,73);
 assert.doesNotMatch(s,/planView|installedPlan/);assert.match(read('belegungsplan/style.css'),/nav\.calendar-views\{position:fixed;inset:0 auto 0 0;display:flex;flex-direction:column/);
});

test('Planner only uses the app presentation, including old website links and wide viewport',()=>{
 const s=read('belegungsplan/app.js'),boot=s.slice(0,s.indexOf('const initial='));
 for(const search of ['','?view=app&lang=de','?view=web&lang=en']){
  for(const matches of [false,true]){
   const doc={documentElement:{dataset:{}}};
   vm.runInNewContext(boot,{location:{search},document:doc,window:{matchMedia:()=>({matches})},URLSearchParams});
   assert.equal(doc.documentElement.dataset.planApp,'true',search+' / '+matches);
  }
 }
 assert.match(read('belegungsplan/index.html'),/data-plan-app="true"/);
});
