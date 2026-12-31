const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');

test('Web/no-JS sections stay visible, and web navigation reflects vertical scroll',()=>{
 for(const page of ['the-salon/app/index.html','freshbites/app/index.html']){
  const html=read(page);
  assert.match(html,/data-project-tabs/);
  assert.match(html,/\/project-scroll\.js\?v=10/);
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

test('Day planner retains controls and contextual dialog without inline expansion',()=>{
 const plan=read('belegungsplan/style.css');
 assert.match(plan,/body>main>\.tabs\{\s*position:sticky/);
 assert.match(plan,/#dayContext\.plan-context,#statusDialog\.plan-context\{position:fixed;inset:auto;left:var\(--context-x/);
});

test('Plain section shortcuts are not repeated inside mobile screens',()=>{

 const salon=read('the-salon/app/index.html');
 assert.equal((salon.match(/href="#leistungen"/g)||[]).length,1);
 assert.equal((salon.match(/google\.com\/maps\/dir\//g)||[]).length,1);
 assert.match(salon,/id="kontakt"/);
 const fresh=read('freshbites/app/index.html');
 for(const id of ['karte','besuch'])assert.equal((fresh.match(new RegExp('href="#'+id+'"','g'))||[]).length,1);
 assert.equal((fresh.match(/href="#mix"/g)||[]).length,1);assert.doesNotMatch(fresh,/task-home-action[^>]*><a[^>]*href="#mix"/);
 const menu=fresh.slice(fresh.indexOf('<section id="karte"'),fresh.indexOf('<section id="mix"')),builder=fresh.slice(fresh.indexOf('<section id="mix"'),fresh.indexOf('<section id="besuch"'));assert.equal((menu.match(/href="https:\/\/mylightspeed\.app\//g)||[]).length,1);assert.equal((builder.match(/href="https:\/\/mylightspeed\.app\//g)||[]).length,1);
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

test('Phone task panels switch synchronously with a single history entry and native desktop fallback',()=>{
 const events={},docEvents={},frames=[],scrolls=[],historyCalls=[];const ids=['menu','edit','visit'];
 const links=ids.map(id=>({hash:'#'+id,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}));
 const heads=Object.fromEntries(ids.map(id=>[id,{id:id+'-heading',setAttribute(k,v){this[k]=v},focus(){document.activeElement=this},scrollIntoView:o=>scrolls.push(o)}]));
 const panels=Object.fromEntries(ids.map(id=>[id,{id,hidden:false,contains:x=>x?.parent===id,querySelector:()=>heads[id],scrollIntoView:o=>scrolls.push(o),getBoundingClientRect:()=>({top:500})}]));
 const homes=[{hidden:false},{hidden:false}];const location={hash:'#edit'};
 const phone={matches:true,addEventListener:(k,cb)=>phone.change=cb};
 const nav={querySelectorAll:()=>links,contains:link=>links.includes(link),offsetHeight:64};
 const window={scrollTo:o=>scrolls.push(o)};
 const document={querySelector:()=>nav,querySelectorAll:()=>homes,getElementById:id=>panels[id],documentElement:{},scrollingElement:{scrollHeight:2400,clientHeight:600,scrollTop:0},addEventListener:(k,cb)=>docEvents[k]=cb};
 const history={pushState:(state,title,hash)=>{historyCalls.push(hash);location.hash=hash}};
 vm.runInNewContext(read('project-scroll.js'),{document,window,history,location,matchMedia:()=>phone,getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,addEventListener:(k,cb)=>(events[k]??=[]).push(cb),requestAnimationFrame:cb=>frames.push(cb)});
 const visible=()=>Object.values(panels).filter(x=>!x.hidden).map(x=>x.id);
 const selected=()=>links.filter(x=>x['aria-current']==='location').map(x=>x.hash);
 assert.deepEqual(visible(),['edit']);assert.deepEqual(selected(),['#edit']);assert.ok(homes.every(x=>x.hidden));
 const click=link=>docEvents.click({button:0,target:{closest:()=>link},preventDefault(){this.defaultPrevented=true}});
 click(links[2]);assert.deepEqual(visible(),['visit']);assert.deepEqual(selected(),['#visit']);assert.deepEqual(historyCalls,['#visit']);assert.equal(scrolls.at(-1).behavior,'instant');
 const scrollCount=scrolls.length;click(links[2]);assert.deepEqual(historyCalls,['#visit']);assert.equal(scrolls.length,scrollCount);
 const skip={hash:'#main',matches:()=>true};click(skip);assert.equal(location.hash,'#visit');assert.deepEqual(historyCalls,['#visit']);assert.equal(document.activeElement.id,'visit-heading');
 const internal={hash:'#edit'};click(internal);assert.equal(document.activeElement.id,'edit-heading');assert.deepEqual(visible(),['edit']);assert.deepEqual(historyCalls,['#visit','#edit']);
 location.hash='#visit';events.hashchange.forEach(fn=>fn());assert.deepEqual(visible(),['visit']);
 location.hash='#start';events.hashchange.forEach(fn=>fn());assert.deepEqual(visible(),[]);assert.ok(homes.every(x=>!x.hidden));assert.deepEqual(selected(),[]);
 location.hash='#menu';docEvents['dr:section']();assert.deepEqual(visible(),['menu']);assert.deepEqual(selected(),['#menu']);
 phone.matches=false;phone.change();assert.deepEqual(visible(),ids);assert.ok(homes.every(x=>!x.hidden));assert.equal(scrolls.at(-1).behavior,'instant');
});

test('Shared mobile screen lifecycle does not reset BFCache or active reselect, and restores exact history entries',()=>{
 const events={},docEvents={},frames=[],scrolls=[];const ids=['kurse','probe','preise'];
 const root={scrollHeight:2400,clientHeight:600,scrollTop:0};
 const links=ids.map(id=>({hash:'#'+id,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}));
 const panels=Object.fromEntries(ids.map(id=>[id,{id,hidden:false,contains(){return false},querySelector(){return null},getBoundingClientRect:()=>({top:500})}]));
 const home={hidden:false};const location={hash:'#kurse'};const entries=[{hash:'#kurse',state:{external:'kept'}}];let index=0;
 const history={get state(){return entries[index].state},replaceState(state){entries[index].state=state},pushState(state,_title,hash){entries.splice(index+1);entries.push({hash,state});index++;location.hash=hash}};
 const nav={querySelectorAll:()=>links,contains:link=>links.includes(link),offsetHeight:64};
 const document={querySelector:()=>nav,querySelectorAll:()=>[home],getElementById:id=>panels[id],documentElement:{},scrollingElement:root,addEventListener:(k,cb)=>docEvents[k]=cb};
 const phone={matches:true,addEventListener:(k,cb)=>phone.change=cb};
 const window={scrollTo:o=>{scrolls.push(o.top);root.scrollTop=o.top}};
 vm.runInNewContext(read('project-scroll.js'),{document,window,history,location,matchMedia:()=>phone,getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,addEventListener:(k,cb)=>(events[k]??=[]).push(cb),requestAnimationFrame:cb=>frames.push(cb)});
 const emit=(type,event={})=>(events[type]||[]).forEach(fn=>fn(event));
 const click=link=>docEvents.click({button:0,target:{closest:()=>link},preventDefault(){this.defaultPrevented=true}});
 const visible=()=>Object.values(panels).filter(x=>!x.hidden).map(x=>x.id);
 assert.equal(entries[0].state.external,'kept');assert.ok(entries[0].state.drTaskEntry);
 root.scrollTop=420;emit('scroll');emit('pagehide');const before=scrolls.length;emit('pageshow',{persisted:true});assert.equal(root.scrollTop,420);assert.equal(scrolls.length,before);
 click(links[0]);assert.equal(root.scrollTop,420);assert.equal(entries.length,1);
 click(links[1]);assert.equal(root.scrollTop,0);root.scrollTop=90;emit('scroll');click(links[0]);assert.equal(root.scrollTop,0);root.scrollTop=222;emit('scroll');
 const back=()=>{index--;location.hash=entries[index].hash;emit('popstate',{state:entries[index].state});emit('hashchange')};
 back();assert.deepEqual(visible(),['probe']);assert.equal(root.scrollTop,90);
 back();assert.deepEqual(visible(),['kurse']);assert.equal(root.scrollTop,420);
 const n=scrolls.length;emit('pageshow',{persisted:true});assert.equal(scrolls.length,n);
 // Shared case action uses the same controller, avoids route-specific state.
 const evt={detail:{hash:'#preise',focus:false},preventDefault(){this.defaultPrevented=true}};
 docEvents['dr:navigate'](evt);assert.equal(evt.defaultPrevented,true);assert.deepEqual(visible(),['preise']);assert.equal(root.scrollTop,0);
 const count=entries.length;docEvents['dr:navigate'](evt);assert.equal(entries.length,count);
});

test('Native Home is an explicit current destination, active reselect keeps the initial URL',()=>{
 const events={},docEvents={},scrolls=[];const home={hidden:false};const root={scrollHeight:2400,clientHeight:600,scrollTop:0};
 const link=hash=>({hash,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}});const homeLink=link('#start'),task=link('#booking');const links=[homeLink,task],panel={hidden:false,contains(){return false},querySelector(){return null}};
 const nav={querySelectorAll:()=>links,querySelector:()=>homeLink,contains:l=>links.includes(l),offsetHeight:64};const location={hash:''};let pushes=0,state=null;const history={get state(){return state},replaceState(s){state=s},pushState(s,_title,hash){state=s;location.hash=hash;pushes++}};
 const document={querySelector:()=>nav,querySelectorAll:()=>[home],getElementById:id=>id==='booking'?panel:home,scrollingElement:root,documentElement:{},addEventListener:(k,cb)=>docEvents[k]=cb};
 vm.runInNewContext(read('project-scroll.js'),{document,window:{scrollTo:o=>{scrolls.push(o.top);root.scrollTop=o.top}},history,location,matchMedia:()=>({matches:true,addEventListener(){}}),getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,addEventListener:(k,cb)=>(events[k]??=[]).push(cb),requestAnimationFrame:()=>{}});
 const click=link=>docEvents.click({button:0,target:{closest:()=>link},preventDefault(){this.defaultPrevented=true}});
 assert.equal(home.hidden,false);assert.equal(panel.hidden,true);assert.equal(homeLink['aria-current'],'location');root.scrollTop=122;click(homeLink);assert.equal(pushes,0);assert.equal(root.scrollTop,122);
 click(task);assert.equal(pushes,1);assert.equal(task['aria-current'],'location');assert.equal(home.hidden,true);assert.equal(panel.hidden,false);assert.equal(homeLink['aria-current'],undefined);
 click(homeLink);assert.equal(pushes,2);assert.equal(home.hidden,false);assert.equal(panel.hidden,true);assert.equal(homeLink['aria-current'],'location');
});

test('Explicit app keeps one task across rotations, with per-orientation scroll and no history changes',()=>{
 const events={},docEvents={},frames=[];const root={scrollHeight:2400,clientHeight:600,scrollTop:0};const location={hash:'#edit'};let state={},pushes=0;
 const link=hash=>({hash,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}}),links=[link('#menu'),link('#edit')];
 const panels={menu:{hidden:false,querySelector(){return null}},edit:{hidden:false,querySelector(){return null}}},home={hidden:false};
 const phone={matches:true,addEventListener(k,cb){this.change=cb}},side={matches:false,addEventListener(k,cb){this.change=cb}};
 const nav={querySelectorAll:()=>links,contains:l=>links.includes(l),offsetHeight:64};const history={get state(){return state},replaceState(s){state=s},pushState(s,_title,hash){state=s;location.hash=hash;pushes++}};
 const document={querySelector:()=>nav,querySelectorAll:()=>[home],getElementById:id=>panels[id],documentElement:{dataset:{compactCase:'freshbites'}},scrollingElement:root,addEventListener:(k,cb)=>docEvents[k]=cb};
 vm.runInNewContext(read('project-scroll.js'),{document,window:{scrollTo:o=>{root.scrollTop=o.top}},history,location,matchMedia:q=>q.includes('and (orientation:portrait)')?phone:side,getComputedStyle:()=>({scrollPaddingTop:'70px'}),innerHeight:600,addEventListener:(k,cb)=>(events[k]??=[]).push(cb),requestAnimationFrame:cb=>frames.push(cb)});
 const emit=type=>(events[type]||[]).forEach(fn=>fn());const flush=()=>{while(frames.length)frames.shift()()};
 assert.equal(panels.edit.hidden,false);assert.equal(panels.menu.hidden,true);assert.equal(home.hidden,true);
 root.scrollTop=312;emit('scroll');phone.matches=false;side.matches=true;phone.change();side.change();flush();assert.equal(root.scrollTop,312);assert.equal(panels.edit.hidden,false);assert.equal(panels.menu.hidden,true);
 root.scrollTop=71;emit('scroll');phone.matches=true;side.matches=false;phone.change();side.change();flush();assert.equal(root.scrollTop,312);assert.equal(pushes,0);assert.equal(location.hash,'#edit');
 phone.matches=false;side.matches=true;phone.change();side.change();flush();assert.equal(root.scrollTop,71);assert.equal(links[1]['aria-current'],'location');assert.equal(pushes,0);
});
