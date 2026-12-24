const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const worker=import('../dist/server/index.js').then(m=>m.default);
const origin='https://dr-design-preview.courageousbowl3.chatgpt.site';
function setup(){
 const sqlite=new DatabaseSync(':memory:');
 for(const name of fs.readdirSync(path.join(__dirname,'../drizzle')).filter(n=>n.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync(path.join(__dirname,'../drizzle',name),'utf8'));
 return {DR_PILOT_DEMO_PIN:'0000',DR_ADMIN_LIVE_PIN:'1234',DR_PILOT_OWNER_EMAIL:'owner@example.test',DR_ADMIN_SALON_EMAIL:'salon@example.test',DB:{prepare:q=>({bind:(...args)=>({first:async()=>sqlite.prepare(q).get(...args)??null,run:async()=>sqlite.prepare(q).run(...args),all:async()=>({results:sqlite.prepare(q).all(...args)})})})}};
}
function req(path,{actor='salon',method='GET',body,cookie,site=origin}={}){
 const headers={};if(actor){headers['oai-authenticated-user-id']='actor-'+actor;headers['oai-authenticated-user-email']=actor+'@example.test';}
 if(method==='POST')headers.Origin=site;if(cookie)headers.Cookie=cookie;
 return new Request(origin+path,{method,headers,body:body?new URLSearchParams(body):undefined});
}
const post=(path,body,more={})=>req(path,{method:'POST',body,...more});
test('Demo PIN and live PIN can be independent; demo endpoint cannot verify live PIN',async()=>{
 const w=await worker,e=setup();
 const demo=pin=>w.fetch(post('/api/test-admin',{login:'Admin',pin},{actor:null}),e);
 assert.equal((await demo('0000')).status,200);
 assert.equal((await demo('1234')).status,401);
 const signIn=(pin,actor='salon',key='salon')=>w.fetch(post('/api/admin/'+key,{login:'Admin',pin},{actor}),e);
 assert.equal((await signIn('0000')).status,422);
 assert.equal((await signIn('1234',null)).status,401);
 assert.equal((await signIn('1234','salon','fresh')).status,403);
 assert.equal((await signIn('1234')).status,200);
 const denied=await w.fetch(post('/admin/salon',{mode:'login',login:'Admin',pin:'0000'}),e);assert.equal(denied.status,401);
 const granted=await w.fetch(post('/admin/salon',{mode:'login',login:'Admin',pin:'1234'}),e);assert.equal(granted.status,303);
 e.DR_ADMIN_LIVE_PIN='';
 assert.equal((await signIn('')).status,422);
 e.DR_PILOT_DEMO_PIN='';assert.equal((await demo('')).status,401);
 delete e.DR_ADMIN_LIVE_PIN;e.DR_PILOT_DEMO_PIN='0000';
 assert.equal((await signIn('0000')).status,200,'Legacy pilot PIN is accepted until live PIN is provisioned');
});
test('Ambiguous duplicate URL form parameters are rejected before writes or authentication',async()=>{
 const w=await worker,e=setup();
 for(const pathname of ['/api/test-admin','/api/admin/salon','/admin/salon']){
  const r=await w.fetch(post(pathname,[['mode','login'],['login','Admin'],['pin','0000'],['pin','1234']]),e);
  assert.equal(r.status,400,pathname);assert.deepEqual(await r.json(),{error:'duplicate_field'});assert.equal(r.headers.get('set-cookie'),null);
 }
 const auth=await w.fetch(post('/api/admin/salon',{login:'Admin',pin:'1234'}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const payload=[['mode','publish'],['mode','reset'],['revision','0'],['service','Test'],['price','1'],['minutes','45'],['visible','Sichtbar']];
 assert.equal((await w.fetch(post('/admin/salon',payload,{cookie}),e)).status,400);
 assert.deepEqual(await (await w.fetch(req('/api/project-config/salon'),e)).json(),{revision:0,data:null});
});
test('Editing hours alone retains date-specific price, public note and unrelated pools',async()=>{
 const w=await worker,e=setup();
 const auth=await w.fetch(post('/api/admin/guide',{login:'Admin',pin:'1234'},{actor:'owner'}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const put=body=>w.fetch(post('/admin/guide',body,{actor:'owner',cookie}),e);
 const view=()=>w.fetch(req('/api/project-config/guide'),e).then(r=>r.json());
 const common={venue:'therme',date:'2027-01-02'};
 assert.equal((await put({...common,revision:'0',mode:'guide-day',status:'open',open:'10:00',close:'19:30',note:'Bahn 2 belegt',adultPrice:'12.75',childPrice:''})).status,303);
 assert.equal((await put({...common,revision:'1',mode:'guide-hours',status:'closed'})).status,303);
 let result=await view();assert.deepEqual(result.data.pools.therme.hours[common.date],{closed:true,note:'Bahn 2 belegt',prices:{adultPrice:12.75}});
 assert.equal((await put({...common,revision:'2',mode:'guide-hours',status:'open',open:'09:00',close:'13:00'})).status,303);
 result=await view();assert.deepEqual(result.data.pools.therme.hours[common.date],{open:'09:00',close:'13:00',note:'Bahn 2 belegt',prices:{adultPrice:12.75}});
 const html=await (await w.fetch(req('/admin/guide?venue=therme&date=2027-01-02',{actor:'owner',cookie}),e)).text();
 assert.match(html,/Öffentlicher Hinweis/);assert.match(html,/Für alle Besucher sichtbar/);assert.match(html,/Bahn 2 belegt/);
});
test('Changing guide config leaves the prior in-memory revision unchanged',async()=>{
 const {changeGuide}=await import('../admin-worker/guide-editor.mjs');
 const value={pools:{therme:{prices:{adultPrice:20}}}};
 const update=changeGuide(value,{venue:'therme',mode:'guide-price-reset'});
 assert.deepEqual(value,{pools:{therme:{prices:{adultPrice:20}}}});
 assert.deepEqual(update,{pools:{therme:{}}});
});
test('A migrated private host accepts only its configured origin',async()=>{
 const w=await worker,e=setup();e.DR_SITE_ORIGIN='https://dr-v188-studio.courageousbowl3.chatgpt.site';
 const login={login:'Admin',pin:'1234'};
 assert.equal((await w.fetch(post('/api/admin/guide',login,{actor:'owner',site:origin}),e)).status,403);
 assert.equal((await w.fetch(post('/api/admin/guide',login,{actor:'owner',site:e.DR_SITE_ORIGIN}),e)).status,200);
 assert.equal((await w.fetch(post('/api/admin/guide',login,{actor:'owner',site:'https://attacker.example'}),e)).status,403);
});
