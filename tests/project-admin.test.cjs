const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const worker=import('../dist/server/index.js').then(m=>m.default);
const origin='https://dr-design-preview.courageousbowl3.chatgpt.site';
function setup(){
 const sqlite=new DatabaseSync(':memory:');for(const f of ['0000_pilot_project_config.sql','0001_pilot_admin_session.sql','0002_pilot_project_history.sql','0003_pilot_admin_attempts.sql','0005_pilot_admin_credential_epoch.sql'])sqlite.exec(fs.readFileSync(require('node:path').join(__dirname,'../drizzle/'+f),'utf8'));
 return {DR_ADMIN_AUTH_MODE:'sites-ingress',DR_SITE_ORIGIN:origin,DR_ADMIN_LIVE_SECRET:'TEST_ONLY_credential-A_73B9cX8k42mQ',DR_PILOT_OWNER_EMAIL:'owner@example.test',DR_ADMIN_SALON_EMAIL:'salon@example.test',DB:{prepare:q=>({bind:(...args)=>({first:async()=>sqlite.prepare(q).get(...args)??null,run:async()=>sqlite.prepare(q).run(...args),all:async()=>({results:sqlite.prepare(q).all(...args)})})})},ASSETS:{fetch:async()=>new Response('public baseline')}};
}
const real={who:'owner@example.test',id:'actor-owner'}, unrelated={who:'other@example.test',id:'actor-other'}, salon={who:'salon@example.test',id:'actor-salon'};
function req(path,{actor,method='GET',body,site=origin,cookie}={}){
 const headers={};if(actor){headers['oai-authenticated-user-id']=actor.id;headers['oai-authenticated-user-email']=actor.who;}
 if(method==='POST')headers.Origin=site;if(cookie)headers.Cookie=cookie;
 return new Request(origin+path,{method,headers,body:body?new URLSearchParams(body):undefined});
}
test('Public views are readable; all five administrator views require granted identity',async()=>{
 const w=await worker,e=setup();
 for(const k of ['guide','plan','salon','fresh','dance']){
  assert.equal((await w.fetch(req('/admin/'+k),e)).status,401);
  assert.equal((await w.fetch(req('/admin/'+k,{actor:unrelated}),e)).status,403);
  assert.equal((await w.fetch(req('/api/admin/'+k,{actor:real}),e)).status,200);
  assert.deepEqual(await (await w.fetch(req('/api/project-config/'+k),e)).json(),{data:null,revision:0});
 }
 assert.equal((await w.fetch(req('/admin/salon',{actor:salon}),e)).status,200);
 assert.equal((await w.fetch(req('/admin/fresh',{actor:salon}),e)).status,403);
 assert.equal(await (await w.fetch(req('/'),e)).text(),'public baseline');
});
test('Authoritative updates persist; writes have scope, origin and revision checks, and can be reverted',async()=>{
 const w=await worker,e=setup(),path='/admin/salon',pub='/api/project-config/salon';
 const form={mode:'publish',revision:'0',service:'Demo Styling',price:'62.50',minutes:'45',visible:'Sichtbar'};
 const pin={mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'};
 assert.equal((await w.fetch(req(path,{method:'POST',body:pin}),e)).status,403);
 assert.equal((await w.fetch(req(path,{method:'POST',body:pin,actor:unrelated}),e)).status,403);
 const demo=await w.fetch(req('/api/test-admin',{method:'POST',body:pin}),e);
 assert.equal(demo.status,404);assert.equal(demo.headers.get('set-cookie'),null);
 async function login(actor){const r=await w.fetch(req(path,{actor,method:'POST',body:pin}),e);assert.equal(r.status,303);assert.match(r.headers.get('Set-Cookie'),/HttpOnly; SameSite=Strict/);return r.headers.get('Set-Cookie').split(';')[0];}
 const cookie=await login(salon),ownerCookie=await login(real);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',body:form}),e)).status,401);
 assert.equal((await w.fetch(req(path,{actor:real,method:'POST',body:form,cookie}),e)).status,401);
 assert.equal((await w.fetch(req(path,{method:'POST',body:form}),e)).status,403);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',cookie,body:form,site:'https://example.test'}),e)).status,403);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',cookie,body:{...form,price:'-1'}}),e)).status,422);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',body:form,cookie}),e)).status,303);
 assert.equal((await (await w.fetch(req(pub),e)).json()).data.price,62.5);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',body:form,cookie}),e)).status,409);
 assert.equal((await w.fetch(req(path,{actor:real,method:'POST',cookie:ownerCookie,body:{mode:'reset',revision:'1'}}),e)).status,303);
 assert.deepEqual(await (await w.fetch(req(pub),e)).json(),{data:null,revision:2});
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',cookie,body:{mode:'logout'}}),e)).status,303);
 assert.equal((await w.fetch(req(path,{actor:salon,method:'POST',cookie,body:form}),e)).status,401);
});
test('Guide saves three independent pools, separate dates and prices, then removes only a single date',async()=>{
 const w=await worker,e=setup(),path='/admin/guide';
 const auth=await w.fetch(req(path,{actor:real,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const post=(body,actor=real)=>w.fetch(req(path,{actor,cookie,method:'POST',body}),e);
 const pub=async()=>await (await w.fetch(req('/api/project-config/guide'),e)).json();
 const initial=await (await w.fetch(req(path+'?venue=therme&date=2027-01-02',{actor:real,cookie}),e)).text();
 assert.match(initial,/Schwaketenbad.*Bodensee-Therme.*Rheinstrandbad/s);
 assert.match(initial,/name="date" type="date" value="2027-01-02"/);
 const s=(venue,date,revision,more={})=>({mode:'guide-hours',venue,date,revision:String(revision),status:'open',open:'10:00',close:'19:30',...more});
 assert.equal((await post(s('schwak','2027-01-02',0),unrelated)).status,403);
 assert.equal((await post(s('schwak','2027-02-30',0))).status,422);
 assert.equal((await post(s('schwak','2027-01-02',0))).status,303);
 assert.equal((await post(s('schwak','2027-01-03',1,{status:'closed'}))).status,303);
 assert.equal((await post(s('therme','2027-01-02',2))).status,303);
 assert.equal((await post(s('rhein','2027-05-22',3))).status,303);
 assert.equal((await post({mode:'guide-prices',venue:'therme',revision:'4',adultPrice:'18.25',childPrice:'14.25',weekendAdult:'20.50',weekendChild:'17'})).status,303);
 assert.equal((await post(s('schwak','2027-01-04',4))).status,409);
 const {data,revision}=await pub();
 assert.equal(revision,5);
 assert.equal(data.pools.therme.prices.adultPrice,18.25);
 assert.equal(data.pools.schwak?.hours?.['2027-01-03']?.closed,true);
 assert.equal(data.pools.rhein.hours['2027-05-22'].close,'19:30');
 const vm=require('node:vm');const ctx={cfg:data};vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8')+'\nvenues.setManaged(cfg);',ctx);
 assert.equal(vm.runInContext("venues.thermeHours('2027-01-02').join('-')",ctx),'600-1170');
 assert.equal(vm.runInContext("venues.thermeHours('2027-01-02',true).join('-')",ctx),'600-1320');
 assert.equal(vm.runInContext("venues.rheinHours('2027-05-22').join('-')",ctx),'600-1170');
 assert.equal(vm.runInContext("venues.rates('therme').join('-')",ctx),'18.25-14.25');
 assert.equal((await post({mode:'guide-remove',venue:'schwak',date:'2027-01-02',revision:'5'})).status,303);
 const after=(await pub()).data.pools;
 assert.equal(after.schwak?.hours?.['2027-01-02'],undefined);
 assert.equal(after.schwak?.hours?.['2027-01-03']?.closed,true);
 assert.equal(after.therme.prices.weekendAdult,20.5);
});
test('Saved venue hours do not publish a sample service or bowl, and later edits preserve hours',async()=>{
 const w=await worker,e=setup();
 for(const key of ['salon','fresh']){
  const path='/admin/'+key;
  const auth=await w.fetch(req(path,{actor:real,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
  const cookie=auth.headers.get('set-cookie').split(';')[0];
  const post=body=>w.fetch(req(path,{actor:real,cookie,method:'POST',body}),e);
  const opening={mode:'save-opening',revision:'0'};
  for(const d of ['mon','tue','wed','thu','fri','sat','sun']){opening[d+'_open']=d==='sun'?'':'10:00';opening[d+'_close']=d==='sun'?'':'19:00';}
  const out=await post(opening);assert.equal(out.status,303);
  const pub=async()=>await (await w.fetch(req('/api/project-config/'+key),e)).json();
  assert.deepEqual(Object.keys((await pub()).data),['opening']);
  const payload=key==='salon'?{service:'Schnitt',price:'35',minutes:'45',visible:'Sichtbar'}:{bowl:'Bowl',extra:'Avocado',base:'12',extraPrice:'2',available:'Verfügbar'};
  assert.equal((await post({mode:'publish',revision:'1',...payload})).status,303);
  assert.deepEqual((await pub()).data.opening.mon,{open:'10:00',close:'19:00'});
  assert.equal((await pub()).data.opening.sun,null);
  assert.equal((await post({mode:'reset-opening',revision:'2'})).status,303);
  assert.equal((await pub()).data.opening,undefined);
 }
});
test('Guide day editor commits hours, selected-date price and safely displayed information in one save',async()=>{
 const w=await worker,e=setup(),path='/admin/guide';
 const auth=await w.fetch(req(path,{actor:real,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const post=body=>w.fetch(req(path,{actor:real,cookie,method:'POST',body}),e);
 const day={mode:'guide-day',venue:'therme',date:'2027-01-02',revision:'0',note:'Bahn 2 belegt <Hinweis>',adultPrice:'12.75',childPrice:'',status:'open',open:'10:00',close:'19:30'};
 const invalid=await post({...day,close:'09:45'});
 assert.equal(invalid.status,422);assert.match(await invalid.text(),/Bahn 2 belegt &lt;Hinweis&gt;/);
 const saved=await post(day);assert.equal(saved.status,303);
 const admin=await (await w.fetch(req(saved.headers.get('location'),{actor:real,cookie}),e)).text();
 assert.match(admin,/admin-saved\.js.*data-project="guide"/);assert.match(admin,/name="note".*Bahn 2 belegt &lt;Hinweis&gt;/);
 assert.equal((admin.match(/value="guide-day">Speichern/g)||[]).length,1);
 const result=await (await w.fetch(req('/api/project-config/guide'),e)).json();
 assert.equal(result.revision,1);
 const ctx={cfg:result.data};const vm=require('node:vm');vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/baederguide/venues.js'),'utf8')+'\nvenues.setManaged(cfg);',ctx);
 assert.equal(vm.runInContext("venues.thermeHours('2027-01-02').join('-')",ctx),'600-1170');
 assert.equal(vm.runInContext("venues.rates('therme',true,false,'2027-01-02').join('-')",ctx),'12.75-16.5');
 assert.equal(vm.runInContext("venues.rates('therme',true,false,'2027-01-03').join('-')",ctx),'19-16.5');
 assert.match(vm.runInContext("venues.noteMarkup('therme','2027-01-02')",ctx),/Bahn 2 belegt &lt;Hinweis&gt;/);
 assert.equal(vm.runInContext("venues.notes('therme','2027-01-03')",ctx),'');
});
test('Published revision reaches open project views and reset is applied without reloading the document',async()=>{
 const vm=require('node:vm'),path=require('node:path'),hooks={},received=[],requests=[];
 let config={revision:0,data:null};
 const ctx={window:{},navigator:{},location:{search:''},URLSearchParams,document:{hidden:false,currentScript:{dataset:{project:'plan'}},querySelector:()=>null,addEventListener:(k,fn)=>hooks[k]=fn},addEventListener:(k,fn)=>hooks[k]=fn,setInterval:(fn,n)=>{assert.equal(n,4000);hooks.poll=fn;},fetch:async(url,params)=>{requests.push([url,params]);return {ok:true,json:async()=>config};}};
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/project-admin.js'),'utf8'),ctx);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 ctx.window.drWatchProject(data=>received.push(data));await flush();
 assert.deepEqual(received,[null]);
 config={revision:1,data:{opening:true}};
 hooks.storage({key:'dr-project-saved:guide'});await flush();assert.equal(requests.length,1);
 hooks.storage({key:'dr-project-saved:plan'});await flush();
 assert.deepEqual(received,[null,{opening:true}]);
 hooks.poll();await flush();assert.equal(received.length,2);
 ctx.document.hidden=true;const activeRequests=requests.length;
 hooks.poll();hooks.storage({key:'dr-project-saved:plan'});hooks.online();await flush();assert.equal(requests.length,activeRequests);
 ctx.document.hidden=false;
 config={revision:2,data:null};hooks.visibilitychange();await flush();
 assert.deepEqual(received,[null,{opening:true},null]);assert.equal(requests.length,activeRequests+1);
 assert.ok(requests.every(([url,params])=>url==='/api/project-config/plan'&&params.credentials==='same-origin'&&params.cache==='no-store'));
});
test('Standalone and mobile preview modes keep the data feed, but never render a lock or editor',async()=>{
 const vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../dist/assets/project-admin.js'),'utf8');
 for(const mode of [{projectView:'app'},{search:'?view=app&lang=ru'},{ios:true},{display:true}]){
  const node={querySelector:()=>null,classList:{add(){}}}, title={};
  const ctx={window:{matchMedia:()=>({matches:!!mode.display})},navigator:{standalone:!!mode.ios},location:{search:mode.search??''},URLSearchParams,document:{title,hidden:false,currentScript:{dataset:{project:'guide',projectView:mode.projectView}},querySelector:s=>s==='[data-dated-notice]'?null:node,createElement:()=>{throw new Error('Admin UI must not mount in an app');},addEventListener(){}},addEventListener(){},setInterval(){},fetch:async()=>({ok:true,json:async()=>({revision:2,data:{note:'Published'}})})};
  vm.createContext(ctx);vm.runInContext(source,ctx);
  const seen=await new Promise(resolve=>ctx.window.drWatchProject(resolve));
  assert.deepEqual(seen,{note:'Published'});
 }
 for(const project of ['the-salon','freshbites','dance4you']){
  const page=file=>fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');
  assert.match(page(project+'/app/index.html'),/data-project-view="app"/);
  assert.doesNotMatch(page(project+'/index.html'),/data-project-view="app"/);
 }
});
test('All non-guide admin menus keep independent dated notes and settings; editing defaults does not erase them',async()=>{
 const w=await worker,e=setup();
 for(const [key,fields] of Object.entries({
  plan:{group:'Beispielgruppe',start:'10:00',end:'11:00',pool:'Kursbecken',state:'Geplant'},
  salon:{service:'Schnitt',price:'35',minutes:'45',visible:'Sichtbar'},
  fresh:{bowl:'Bowl',extra:'Avocado',base:'12',extraPrice:'2',available:'Verfügbar'},
  dance:{course:'Hip Hop',time:'16:00',slots:'5',running:'Findet statt'}
 })){
  const path='/admin/'+key;
  const auth=await w.fetch(req(path,{actor:real,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
  const cookie=auth.headers.get('set-cookie').split(';')[0];
  const post=body=>w.fetch(req(path,{actor:real,cookie,method:'POST',body}),e);
  const pub=async()=>await (await w.fetch(req('/api/project-config/'+key),e)).json();
  const r=await post({mode:'dated-save',date:'2027-01-04',revision:'0',note:'Hinweis <A>',apply:'yes',...fields});
  assert.equal(r.status,303,key);
  const page=await (await w.fetch(req(r.headers.get('location').split('#')[0],{actor:real,cookie}),e)).text();
  assert.match(page,/Öffentlicher Hinweis/);assert.match(page,/Hinweis &lt;A&gt;/);assert.match(page,/value="dated-save">Speichern/);
  const d=(await pub()).data;
  assert.equal(d.dated['2027-01-04'].note,'Hinweis <A>');
  assert.ok(d.dated['2027-01-04'].settings);
  if(key==='dance')assert.equal(d.dated['2027-01-04'].settings.day,'Montag');
  assert.equal((await post({mode:'dated-save',date:'2027-01-05',revision:'1',note:'Nur Hinweis'})).status,303);
  assert.deepEqual((await pub()).data.dated['2027-01-05'],{note:'Nur Hinweis'});
  assert.equal((await post({mode:'publish',date:'2027-01-04',day:'Montag',revision:'2',...fields})).status,303);
  assert.equal((await pub()).data.dated['2027-01-05'].note,'Nur Hinweis');
  assert.equal((await post({mode:'dated-reset',date:'2027-01-04',revision:'3'})).status,303);
  assert.equal((await pub()).data.dated['2027-01-04'],undefined);
 }
});
test('Homepage surfaces upcoming dated notices without applying tomorrows prices to today',async()=>{
 const vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../dist/assets/project-admin.js'),'utf8');
 const mount={hidden:true,children:[],replaceChildren(...args){this.children=args;}};
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
 const tomorrow=new Date(Date.parse(today+'T12:00Z')+86400000).toISOString().slice(0,10);
 const data={base:10,dated:{[tomorrow]:{note:'Morgen Sonderpreis',settings:{bowl:'Nord',base:12,available:'Verfügbar'}}}};
 const ctx={window:{},navigator:{},location:{search:''},URLSearchParams,document:{hidden:false,currentScript:{dataset:{project:'fresh',projectView:'app'}},querySelector:k=>k==='[data-dated-notice]'?mount:null,createElement:()=>({textContent:''}),addEventListener(){}},addEventListener(){},setInterval(){},fetch:async()=>({ok:true,json:async()=>({revision:2,data})})};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const seen=await new Promise(resolve=>ctx.window.drWatchProject(resolve));
 assert.equal(seen.base,10);
 assert.equal(mount.hidden,false);
 assert.equal(mount.children[1].textContent,'Morgen Sonderpreis');
 assert.match(mount.children[2].textContent,/Nord · 12,00/);
});
test('History is private and a restore publishes a new revision without deleting snapshots',async()=>{
 const w=await worker,e=setup(),path='/admin/salon';
 const auth=await w.fetch(req(path,{actor:salon,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const post=body=>w.fetch(req(path,{actor:salon,cookie,method:'POST',body}),e);
 const pub=()=>w.fetch(req('/api/project-config/salon'),e);
 const payload={mode:'publish',service:'Schnitt',price:'35',minutes:'45',visible:'Sichtbar'};
 assert.equal((await post({...payload,revision:'0'})).status,303);
 assert.equal((await post({...payload,price:'42.50',revision:'1'})).status,303);
 assert.equal((await w.fetch(req(path+'?verlauf=1'),e)).status,401);
 assert.equal((await w.fetch(req('/admin/fresh?verlauf=1',{actor:salon,cookie}),e)).status,403);
 const preview=await (await w.fetch(req(path+'?verlauf=1&version=1',{actor:salon,cookie}),e)).text();
 assert.match(preview,/Version 2 · Live/);assert.match(preview,/Version 1 wiederherstellen/);
 assert.equal((await post({mode:'restore-version',restore:'1',revision:'1'})).status,409);
 assert.equal((await post({mode:'restore-version',restore:'1',revision:'2'})).status,303);
 const api=await pub();
 assert.equal(api.headers.get('ETag'),'"r3"');
 assert.deepEqual(await api.json(),{revision:3,data:{service:'Schnitt',price:35,minutes:45,visible:'Sichtbar'}});
 const same=await w.fetch(new Request(origin+'/api/project-config/salon',{headers:{'If-None-Match':'"r3"'}}),e);
 assert.equal(same.status,304);assert.equal(await same.text(),'');
 const page=await (await w.fetch(req(path+'?verlauf=1&saved=1',{actor:salon,cookie}),e)).text();
 assert.match(page,/Version 3 · Live/);assert.match(page,/Version 2/);assert.match(page,/Wiederhergestellt und veröffentlicht/);
});
test('The lock signs a verified account straight into its own live editor with no test-mode detour',async()=>{
 const w=await worker,e=setup(),api='/api/admin/salon';
 const pin={login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'};
 const post=(actor,body=pin,site=origin,path=api)=>w.fetch(req(path,{actor,method:'POST',body,site}),e);
 const anon=await post(undefined);assert.equal(anon.status,401);assert.equal(anon.headers.get('set-cookie'),null);
 assert.equal((await post(unrelated)).status,403);
 assert.equal((await post(salon,pin,origin,'/api/admin/guide')).status,403);
 assert.equal((await post(salon,pin,'https://example.test')).status,403);
 assert.equal((await post(salon,{...pin,secret:'9999'})).status,422);
 const logged=await post(salon);assert.deepEqual(await logged.json(),{ok:true});
 const cookie=logged.headers.get('set-cookie').split(';')[0];
 const edit=await w.fetch(req('/admin/salon',{actor:salon,cookie}),e);
 assert.equal(edit.status,200);assert.match(await edit.text(),/Verlauf.*Öffentlicher Hinweis/s);
 assert.equal((await w.fetch(req('/admin/fresh',{actor:salon,cookie}),e)).status,403);
});
test('Authenticated mobile editors expose only project navigation and keep secondary commands reachable',async()=>{
 const w=await worker,e=setup();
 for(const key of ['guide','plan','salon','fresh','dance']){
  const path='/admin/'+key;
  const auth=await w.fetch(req(path,{actor:real,method:'POST',body:{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e);
  const cookie=auth.headers.get('set-cookie').split(';')[0];
  const response=await w.fetch(req(path+(key==='guide'?'?venue=therme&date=2027-01-02':''),{actor:real,cookie}),e);
  const html=await response.text();
  assert.equal(response.status,200);
  assert.match(html,/<header class="editor-header">/);
  assert.match(html,/<details class="editor-menu">.*?Verlauf.*?Abmelden/s);
  assert.match(html,/value="(guide-day|dated-save)">Speichern/);
  assert.doesNotMatch(html,/maximum-scale=1|user-scalable=no/);
  assert.match(html,new RegExp(`data-editor-project="${key}"`));
  assert.match(html,/admin-theme\.css\?v=188/);
  assert.doesNotMatch(html,/<nav[^>]+aria-label="Administration"/);
  if(key==='guide'){
   const nav=html.match(/<nav aria-label="Bad auswählen" class="venue-tabs">(.*?)<\/nav>/s)[1];
   assert.deepEqual([...nav.matchAll(/>([^<>]+)<\/a>/g)].map(x=>x[1]),['Schwaketenbad','Thermalbad','Rheinstrandbad']);
   assert.match(nav,/aria-current="page">Thermalbad/);
   assert.match(html,/<summary>Standardpreise<\/summary>/);
  }
  if(key==='salon'||key==='fresh')assert.match(html,/<details class="guide-section compact-panel" id="oeffnung"><summary>Öffnungszeiten/);
 }
});

test('PIN attempts are shared across projects and both login routes, limited per identity',async()=>{
 const w=await worker,e=setup();
 const wrong={login:'admin',secret:'1234'},right={login:'admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'};
 // A valid authorized editor has an independent budget.
 for(const project of ['guide','plan','salon','fresh','dance']){
  const r=await w.fetch(req('/api/admin/'+project,{actor:real,method:'POST',body:wrong}),e);
  assert.equal(r.status,422);
 }
 const blocked=await w.fetch(req('/admin/salon',{actor:real,method:'POST',body:{...right,mode:'login'}}),e);
 assert.equal(blocked.status,429);assert.equal(blocked.headers.get('Retry-After'),'600');assert.equal(blocked.headers.get('Set-Cookie'),null);
 const apiBlocked=await w.fetch(req('/api/admin/guide',{actor:real,method:'POST',body:right}),e);assert.equal(apiBlocked.status,429);
 assert.equal((await w.fetch(req('/api/admin/salon',{actor:salon,method:'POST',body:right}),e)).status,200);
});
test('A successful PIN login clears the failed-attempt budget',async()=>{
 const w=await worker,e=setup(),path='/api/admin/guide';
 for(let i=0;i<4;i++)assert.equal((await w.fetch(req(path,{actor:real,method:'POST',body:{login:'admin',secret:'1000'}}),e)).status,422);
 assert.equal((await w.fetch(req(path,{actor:real,method:'POST',body:{login:'admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}}),e)).status,200);
 assert.equal((await w.fetch(req(path,{actor:real,method:'POST',body:{login:'admin',secret:'1000'}}),e)).status,422);
});

test('Managed project starts hidden without network and renews queued requests once foregrounded',async()=>{
 const vm=require('node:vm'),path=require('node:path'),hooks={},requests=[];let finish;
 const ctx={window:{},navigator:{},location:{search:''},URLSearchParams,document:{hidden:true,currentScript:{dataset:{project:'plan'}},querySelector:()=>null,addEventListener:(k,fn)=>hooks[k]=fn},addEventListener:(k,fn)=>hooks[k]=fn,setInterval:()=>{},fetch:()=>{requests.push(1);return new Promise(resolve=>finish=()=>resolve({ok:true,json:async()=>({revision:1,data:null})}))}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/assets/project-admin.js'),'utf8'),ctx);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 ctx.window.drWatchProject(()=>{});hooks.storage({key:'dr-project-saved:plan'});hooks.online();await flush();assert.equal(requests.length,0);
 ctx.document.hidden=false;hooks.visibilitychange();await flush();assert.equal(requests.length,1);
 ctx.document.hidden=true;hooks.storage({key:'dr-project-saved:plan'});finish();await flush();assert.equal(requests.length,1);
 ctx.document.hidden=false;hooks.visibilitychange();await flush();assert.equal(requests.length,2);finish();await flush();assert.equal(requests.length,2);
});
