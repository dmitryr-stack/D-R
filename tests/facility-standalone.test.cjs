'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'../dist'),src=fs.readFileSync(path.join(root,'pools/engine.js'),'utf8');
function app(facility,hash='#home',query='?view=app&lang=de'){
 const nodes=new Map(),eventHandlers={},storage=new Map();let scroll=0;
 const node=(id='')=>({id,hidden:false,innerHTML:'',textContent:'',className:'',append(el){nodes.set(el.id,el)},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},querySelector(){return null},scrollIntoView(){},focus(){},addEventListener(k,f){eventHandlers[id+':'+k]=f},contains(){return false}});
 for(const k of ['tasks','dock','profile-title','status'])nodes.set(k,node(k));
 const location={hash,search:query,href:'https://demo.local/'+(facility==='therme'?'bodensee-therme':'schwaketenbad')+'/'+query+hash};
 const ctx={document:{documentElement:{dataset:{facility}},querySelector:s=>nodes.get(s.slice(1))||null,getElementById:id=>nodes.get(id),createElement:()=>node(),scrollingElement:{get scrollTop(){return scroll}},addEventListener(k,f){eventHandlers['doc:'+k]=f}},navigator:{},URL,URLSearchParams,location,history:{replaceState(s,t,h){location.hash=String(h).startsWith('#')?h:new URL(h,location.href).hash;},pushState(s,t,h){location.hash=h}},matchMedia:()=>({matches:true,addEventListener(){}}),window:{isSecureContext:false,scrollTo(o){scroll=o.top}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(k,f){eventHandlers[k]=f},console,Intl,Date};
 vm.runInNewContext(src,ctx);
 return {nodes,location,eventHandlers,storage};
}
test('Distinct mobile routes expose six correct facility-specific tabs, no old hub or comparison',()=>{
 for(const [id,expected] of [['schwak',['home','times','prices','courses','route','settings']],['therme',['home','times','prices','offers','route','settings']]]){
  const a=app(id);assert.deepEqual([...a.nodes.keys()].slice(4),expected);
  assert.deepEqual(expected.filter(k=>!a.nodes.get(k).hidden),['home']);
  assert.doesNotMatch(a.nodes.get('dock').innerHTML,/rhein|compare|venues/i);
  assert.equal(a.location.hash,'#home');
  for(const k of expected){a.location.hash='#'+k;a.eventHandlers.hashchange();assert.deepEqual(expected.filter(x=>!a.nodes.get(x).hidden),[k]);assert.match(a.nodes.get(k).innerHTML,/<h1 tabindex="-1">/)}
  a.location.hash='#rhein';a.eventHandlers.hashchange();assert.equal(a.location.hash,'#home');
 }
});
test('Web mode retains full content; thermal offers link only to its own operator and no fake course catalog',()=>{
 const a=app('therme','#offers','?view=web&lang=en');assert.equal([...a.nodes.values()].filter(x=>x.className==='screen'&&!x.hidden).length,6);
 const html=a.nodes.get('offers').innerHTML;for(const slug of ['therme','sauna','wellness'])assert.match(html,new RegExp('https://www.therme-konstanz.de/'+slug));
 assert.doesNotMatch(html,/Schwaketenbad|Rheinstrandbad|course catalog/i);
 assert.match(a.nodes.get('times').innerHTML,/Sauna/);assert.match(a.nodes.get('prices').innerHTML,/data-tariff/);
});
test('Facility source dates, course slot choices, estimates, maps and offline caches remain available',()=>{
 const a=app('schwak','#classes','?view=app&lang=en');assert.equal(a.location.hash,'#courses');
 assert.match(a.nodes.get('courses').innerHTML,/data-course-slot/);assert.match(a.nodes.get('prices').innerHTML,/data-family/);
 assert.match(a.nodes.get('times').innerHTML,/data-day/);
 const route=a.nodes.get('route').innerHTML;assert.match(route,/Google Maps/);assert.match(route,/Apple Maps/);assert.match(route,/schwaketenbad.de/);
 for(const n of ['schwaketenbad','bodensee-therme']){
  const page=fs.readFileSync(path.join(root,n,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,n,'sw.js'),'utf8');
  assert.match(page,/\/pools\/engine.js\?v=1/);assert.match(sw,/\/pools\/engine.js\?v=1/);assert.match(sw,/\/pools\/style.css\?v=1/);assert.doesNotMatch(sw,/api\/|rhein|baederguide/i);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,n,'manifest.webmanifest'),'utf8'));assert.match(manifest.start_url,/view=app/);
 }
});
