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
 return {DR_ADMIN_AUTH_MODE:'sites-ingress',DR_SITE_ORIGIN:origin,DR_PILOT_DEMO_PIN:'0000',DR_ADMIN_LIVE_SECRET:'TEST_ONLY_credential-A_73B9cX8k42mQ',DR_PILOT_OWNER_EMAIL:'owner@example.test',DR_ADMIN_SALON_EMAIL:'salon@example.test',DB:{prepare:q=>({bind:(...args)=>({first:async()=>sqlite.prepare(q).get(...args)??null,run:async()=>sqlite.prepare(q).run(...args),all:async()=>({results:sqlite.prepare(q).all(...args)})})})}};
}
function req(path,{actor='salon',method='GET',body,cookie,site=origin}={}){
 const headers={};if(actor){headers['oai-authenticated-user-id']='actor-'+actor;headers['oai-authenticated-user-email']=actor+'@example.test';}
 if(method==='POST')headers.Origin=site;if(cookie)headers.Cookie=cookie;
 return new Request(origin+path,{method,headers,body:body?new URLSearchParams(body):undefined});
}
const post=(path,body,more={})=>req(path,{method:'POST',body,...more});
test('Demo endpoint is closed and live PIN is mandatory and distinct',async()=>{
 const w=await worker,e=setup();
 const demo=pin=>w.fetch(post('/api/test-admin',{login:'Admin',secret:pin},{actor:null}),e);
 assert.equal((await demo('0000')).status,404);
 assert.equal((await demo('1234')).status,404);
 const signIn=(pin,actor='salon',key='salon')=>w.fetch(post('/api/admin/'+key,{login:'Admin',secret:pin},{actor}),e);
 assert.equal((await signIn('0000')).status,422);
 assert.equal((await signIn('TEST_ONLY_credential-A_73B9cX8k42mQ',null)).status,401);
 assert.equal((await signIn('TEST_ONLY_credential-A_73B9cX8k42mQ','salon','fresh')).status,403);
 assert.equal((await signIn('TEST_ONLY_credential-A_73B9cX8k42mQ')).status,200);
 const denied=await w.fetch(post('/admin/salon',{mode:'login',login:'Admin',secret:'0000'}),e);assert.equal(denied.status,401);
 const granted=await w.fetch(post('/admin/salon',{mode:'login',login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}),e);assert.equal(granted.status,303);
 e.DR_ADMIN_LIVE_SECRET='';
 assert.equal((await signIn('')).status,503);
 e.DR_PILOT_DEMO_PIN='';assert.equal((await demo('')).status,404);
 delete e.DR_ADMIN_LIVE_SECRET;e.DR_PILOT_DEMO_PIN='0000';
 assert.equal((await signIn('0000')).status,503,'No demo fallback');
 e.DR_ADMIN_LIVE_SECRET='0000';assert.equal((await signIn('0000')).status,503,'Reused demo credential is rejected');
});
test('Ambiguous duplicate URL form parameters are rejected before writes or authentication',async()=>{
 const w=await worker,e=setup();
 for(const pathname of ['/api/admin/salon','/admin/salon']){
  const r=await w.fetch(post(pathname,[['mode','login'],['login','Admin'],['secret','0000'],['secret','1234']]),e);
  assert.equal(r.status,400,pathname);assert.deepEqual(await r.json(),{error:'duplicate_field'});assert.equal(r.headers.get('set-cookie'),null);
 }
 const auth=await w.fetch(post('/api/admin/salon',{login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}),e);
 const cookie=auth.headers.get('set-cookie').split(';')[0];
 const payload=[['mode','publish'],['mode','reset'],['revision','0'],['service','Test'],['price','1'],['minutes','45'],['visible','Sichtbar']];
 assert.equal((await w.fetch(post('/admin/salon',payload,{cookie}),e)).status,400);
 assert.deepEqual(await (await w.fetch(req('/api/project-config/salon'),e)).json(),{revision:0,data:null});
});
test('Editing hours alone retains date-specific price, public note and unrelated pools',async()=>{
 const w=await worker,e=setup();
 const auth=await w.fetch(post('/api/admin/guide',{login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'},{actor:'owner'}),e);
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
 const login={login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'};
 assert.equal((await w.fetch(post('/api/admin/guide',login,{actor:'owner',site:origin}),e)).status,403);
 const migrated=new Request(e.DR_SITE_ORIGIN+'/api/admin/guide',{method:'POST',headers:{Origin:e.DR_SITE_ORIGIN,'oai-authenticated-user-id':'actor-owner','oai-authenticated-user-email':'owner@example.test'},body:new URLSearchParams(login)});
 assert.equal((await w.fetch(migrated,e)).status,200);
 assert.equal((await w.fetch(post('/api/admin/guide',login,{actor:'owner',site:'https://attacker.example'}),e)).status,403);
});

test('Direct/unconfigured Worker ignores spoofed identities and cannot issue or reuse an admin session',async()=>{
 const w=await worker,e=setup();
 const path='/api/admin/salon',login={login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'};
 const granted=await w.fetch(post(path,login),e);assert.equal(granted.status,200);
 const cookie=granted.headers.get('set-cookie').split(';')[0];
 delete e.DR_ADMIN_AUTH_MODE;
 assert.equal((await w.fetch(req(path),e)).status,401);
 const direct=await w.fetch(post(path,login),e);
 assert.equal(direct.status,401);assert.equal(direct.headers.get('Set-Cookie'),null);
 assert.equal((await w.fetch(req('/admin/salon',{cookie}),e)).status,401);
 assert.equal((await w.fetch(post('/admin/salon',{mode:'reset',revision:'0'},{cookie}),e)).status,403);
 assert.deepEqual(await (await w.fetch(req('/api/project-config/salon'),e)).json(),{revision:0,data:null});
 e.DR_ADMIN_AUTH_MODE='sites-ingress';delete e.DR_ADMIN_LIVE_SECRET;
 assert.equal((await w.fetch(req('/admin/salon',{cookie}),e)).status,503);
});
test('Changing forged IDs and authorized email case cannot reset the shared PIN budget',async()=>{
 const w=await worker,e=setup();
 const submit=(id,pin,pathname='/api/admin/salon')=>w.fetch(new Request(origin+pathname,{method:'POST',headers:{Origin:origin,'oai-authenticated-user-id':id,'oai-authenticated-user-email':id.endsWith('2')?' OWNER@EXAMPLE.TEST ':'owner@example.test'},body:new URLSearchParams({mode:'login',login:'Admin',secret:pin})}),e);
 for(let i=0;i<5;i++)assert.equal((await submit('id-'+i,'9999',i%2===0?'/api/admin/salon':'/api/admin/guide')).status,422);
 const blocked=await submit('new-id','TEST_ONLY_credential-A_73B9cX8k42mQ','/admin/fresh');
 assert.equal(blocked.status,429);assert.equal(blocked.headers.get('Set-Cookie'),null);
});
test('Demo route cannot act as a PIN oracle even for an authenticated editor',async()=>{
 const w=await worker,e=setup();
 for(const pin of ['0000','1234','9999']){
  const r=await w.fetch(post('/api/test-admin',{login:'Admin',secret:pin}),e);
  assert.equal(r.status,404);assert.equal(await r.text(),'Nicht gefunden.');assert.equal(r.headers.get('Set-Cookie'),null);
 }
});
