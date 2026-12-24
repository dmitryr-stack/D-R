const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');

test('PWA sections stay visible, and the navigation reflects vertical scroll through the last section',()=>{
 for(const page of ['the-salon/app/index.html','freshbites/app/index.html']){
  const html=read(page);
  assert.match(html,/data-project-tabs/);
  assert.match(html,/\/project-scroll\.js\?v=3/);
  assert.equal((html.match(/<section[^>]*data-screen/g)||[]).length,4);
  assert.doesNotMatch(html,/<section[^>]*data-screen[^>]*\bhidden\b/);
 }
 const ids=['menu','edit','visit'], events={}, frames=[];
 const root={scrollHeight:2400,clientHeight:600,scrollTop:0};
 const tops=[700,1300,2050];
 const links=ids.map(id=>({hash:'#'+id,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}));
 const nav={querySelectorAll:()=>links,offsetHeight:64};
 vm.runInNewContext(read('project-scroll.js'),{
  document:{querySelector:()=>nav,getElementById:id=>({getBoundingClientRect:()=>({top:tops[ids.indexOf(id)]-root.scrollTop})}),
   scrollingElement:root,documentElement:{},addEventListener(){}},
  getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,
  addEventListener:(type,fn)=>{events[type]=fn},requestAnimationFrame:fn=>frames.push(fn),
 });
 const selected=()=>links.filter(x=>x['aria-current']==='location').map(x=>x.hash);
 frames.shift()(); assert.deepEqual(selected(),[]);
 root.scrollTop=660;events.scroll();frames.shift()();assert.deepEqual(selected(),['#menu']);
 root.scrollTop=1300;events.hashchange();frames.shift()();assert.deepEqual(selected(),['#edit']);
 root.scrollTop=1800;events.scroll();frames.shift()();assert.deepEqual(selected(),['#visit']);
});

test('Pool scrolling retains native gestures and the day planner retains controls and its scrollable dialog',()=>{
 const guide=read('baederguide/app.js'),plan=read('belegungsplan/style.css');
 assert.match(guide, /\['touchstart','wheel'\]\)app\.addEventListener\(type,stopGlide,\{passive:true\}\)/);
 assert.match(guide, /const visible=atEnd\?bounds\.at\(-1\)\?\.id/);
 assert.match(read('baederguide/dr-return.css'), /not\(\[data-flow-kind=home\]\)\{\s*min-height:0/);
 assert.match(plan,/body>main>\.tabs\{\s*position:sticky/);
 assert.match(plan,/#dayDialog\{max-height:min\(86dvh,840px\);overflow-y:auto/);
});

test('Plain section shortcuts are not repeated inside mobile screens',()=>{
 const guide=read('baederguide/app.js');
 assert.doesNotMatch(guide,/visit-contact|const timer=add\(items\[1\]/);
 assert.match(guide,/contact:\(\)=>venues\.contacts/);
 const salon=read('the-salon/app/index.html');
 assert.equal((salon.match(/href="#leistungen"/g)||[]).length,1);
 assert.equal((salon.match(/google\.com\/maps\/dir\//g)||[]).length,1);
 assert.match(salon,/id="kontakt"/);
 const fresh=read('freshbites/app/index.html');
 for(const id of ['karte','mix','besuch'])assert.equal((fresh.match(new RegExp('href="#'+id+'"','g'))||[]).length,1);
 assert.equal((fresh.match(/href="https:\/\/mylightspeed\.app\//g)||[]).length,1);
});


test('Initial deep links repair top-of-page restoration without overriding manual scroll',()=>{
 const events={},frames=[],calls=[];const root={scrollHeight:2400,clientHeight:600,scrollTop:0};
 const panel={getBoundingClientRect:()=>({top:1400-root.scrollTop}),scrollIntoView:options=>calls.push(options)};
 const link={hash:'#termin',setAttribute(){},removeAttribute(){}};
 const nav={querySelectorAll:()=>[link],offsetHeight:64};
 vm.runInNewContext(read('project-scroll.js'),{document:{querySelector:()=>nav,getElementById:()=>panel,scrollingElement:root,documentElement:{},addEventListener(){}},location:{hash:'#termin'},getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,addEventListener:(type,fn)=>{events[type]=fn},requestAnimationFrame:fn=>frames.push(fn)});
 frames.shift()();events.pageshow();while(frames.length)frames.shift()();
 assert.equal(calls.length,1);assert.equal(calls[0].block,'start');assert.equal(calls[0].behavior,'instant');
 root.scrollTop=800;events.pageshow();while(frames.length)frames.shift()();assert.equal(calls.length,1);
});
