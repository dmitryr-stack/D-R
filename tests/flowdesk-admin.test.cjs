const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const vm=require('node:vm');const {DatabaseSync}=require('node:sqlite');
const worker=import('../dist/server/index.js').then(m=>m.default);
const origin='https://dr-flowdesk.example.test';
function setup(){
 const db=new DatabaseSync(':memory:');
 for(const name of fs.readdirSync(path.join(__dirname,'../drizzle')).filter(n=>n.endsWith('.sql')).sort())db.exec(fs.readFileSync(path.join(__dirname,'../drizzle',name),'utf8'));
 const env={DR_ADMIN_AUTH_MODE:'sites-ingress',DR_SITE_ORIGIN:origin,DR_PILOT_OWNER_EMAIL:'owner@example.test',DR_ADMIN_SALON_EMAIL:'salon@example.test',DR_ADMIN_LIVE_SECRET:'TEST_ONLY_credential-A_73B9cX8k42mQ',DR_PILOT_DEMO_PIN:'0000',DR_FLOWDESK_ENABLED:'true',DB:{prepare:q=>({bind:(...args)=>({first:async()=>db.prepare(q).get(...args)??null,run:async()=>db.prepare(q).run(...args),all:async()=>({results:db.prepare(q).all(...args)})})})}};
 return {db,env};
}
function req(route,{actor='owner',id,method='GET',cookie,body,source=origin,headers={}}={}){
 const h={...headers};if(actor){h['oai-authenticated-user-id']=id||'id-'+actor;h['oai-authenticated-user-email']=actor+'@example.test';}
 if(cookie)h.Cookie=cookie;if(method==='POST')h.Origin=source;
 return new Request(origin+route,{method,headers:h,body:body?new URLSearchParams(body):undefined});
}
const send=async(e,route,options)=>(await worker).fetch(req(route,options),e);
const getCookie=async(e,actor='owner',id)=>{
 const r=await send(e,'/api/admin/'+(actor==='salon'?'salon':'guide'),{method:'POST',actor,id,body:{login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}});
 assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];
};
const crm='/admin/flowdesk';
const valid={mode:'create',title:'Design',client:'Meyer & Co.',amount:'123.45',status:'new'};
const post=(e,body,other={})=>send(e,crm,{method:'POST',body,...other});
test('Flowdesk fails closed for anonymous, project editors, wrong identity, disabled gate, untrusted ingress, and invalid session',async()=>{
 const {env,db}=setup();let owner=await getCookie(env);const salon=await getCookie(env,'salon');
 for(const r of [crm,crm+'/export',crm+'/ui.js',crm+'/unknown']){
  for(const opts of [{actor:null},{actor:'owner'},{actor:'salon',cookie:salon},{actor:'salon',cookie:owner},{actor:'owner',id:'other-id',cookie:owner}]){
   const denied=await send(env,r,opts);assert.equal(denied.status,404,r);assert.doesNotMatch(await denied.text(),/Flowdesk/);
  }
 }
 assert.equal((await post(env,valid,{actor:'salon',cookie:salon})).status,404);
 for(const key of ['DR_FLOWDESK_ENABLED','DR_ADMIN_AUTH_MODE','DR_ADMIN_LIVE_SECRET']){
  const old=env[key];delete env[key];assert.equal((await send(env,crm,{cookie:owner})).status,404,key);env[key]=old;
 }
 owner=await getCookie(env);
 env.DR_SITE_ORIGIN='https://wrong.example.test';assert.equal((await send(env,crm,{cookie:owner})).status,404);
 env.DR_SITE_ORIGIN=origin;
 let r=await send(env,'/admin/guide',{cookie:owner});const ownerHTML=await r.text();assert.match(ownerHTML,/<main class="editor-main"><a class="flowdesk-entry" href="\/admin\/flowdesk"/);assert.equal((ownerHTML.match(/href="\/admin\/flowdesk"/g)||[]).length,1);
 r=await send(env,'/admin/salon',{cookie:owner});assert.match(await r.text(),/<main class="editor-main"><a class="flowdesk-entry" href="\/admin\/flowdesk"/);
 r=await send(env,'/admin/salon',{actor:'salon',cookie:salon});assert.doesNotMatch(await r.text(),/Flowdesk/);
 delete env.DR_FLOWDESK_ENABLED;r=await send(env,'/admin/guide',{cookie:owner});assert.doesNotMatch(await r.text(),/Flowdesk/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order').get().n,0);
 db.close();
});
test('Owner CRUD persists exact cents, keeps rows isolated, protects CSV and rejects stale updates',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 const read=route=>send(env,route,{cookie});
 let r=await read(crm);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
 assert.match(await r.text(),/Keine Aufträge gefunden/);
 r=await post(env,{...valid,title:'=SUM(1;1)',client:'<script>alert(1)</script>',amount:'123,45'},{cookie});
 assert.equal(r.status,303);assert.equal(r.headers.get('location'),crm);
 let row=db.prepare('SELECT * FROM flowdesk_order').get();
 assert.equal(row.amount_cents,12345);assert.equal(row.revision,1);assert.equal(row.client,'<script>alert(1)</script>');
 const id=row.id;
 r=await read(crm+'?edit='+id);let html=await r.text();
 assert.match(html,/value="123\.45"/);assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
 assert.doesNotMatch(html,/<script>alert\(1\)<\/script>/);assert.doesNotMatch(html,/autofocus/);assert.match(html,/inputmode="decimal"/);
 assert.match(html,/aria-label="Auftrag bearbeiten:/);
 const other='v2:'+'f'.repeat(64),otherId=crypto.randomUUID();
 db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)').run(other,otherId,'Other private title','Other private client',1,'new',1,'2026-01-01');
 r=await read(crm);html=await r.text();assert.doesNotMatch(html,/Other private/);
 assert.equal((await read(crm+'?edit='+otherId)).status,404);
 assert.equal((await post(env,{...valid,mode:'update',id:otherId,revision:'1'},{cookie})).status,409);
 assert.equal((await post(env,{...valid,mode:'delete',id:otherId,revision:'1',confirm:'yes'},{cookie})).status,409);
 r=await read(crm+'/export');assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/attachment/);
 const exported=await r.text();assert.match(exported,/"'=SUM\(1;1\)"/);assert.doesNotMatch(exported,/Other private/);
 r=await post(env,{...valid,mode:'update',id,revision:'1',status:'done'},{cookie});assert.equal(r.status,303);
 assert.equal((await post(env,{...valid,mode:'update',id,revision:'1'},{cookie})).status,409);
 assert.equal((await post(env,{mode:'delete',id,revision:'1',confirm:'yes'},{cookie})).status,409);
 row=db.prepare('SELECT * FROM flowdesk_order WHERE id=?').get(id);assert.equal(row.status,'done');assert.equal(row.revision,2);
 r=await read(crm+'?view=clients');html=await r.text();assert.match(html,/Meyer &amp; Co\./);assert.doesNotMatch(html,/Other private/);
 assert.equal((await post(env,{mode:'delete',id,revision:'2'},{cookie})).status,422);
 assert.equal((await post(env,{mode:'delete',id,revision:'2',confirm:'yes'},{cookie})).status,303);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order').get().n,1);
 db.close();
});
test('Owner mutations enforce same-origin form, duplicate rejection, bounded size and field validation',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 assert.equal((await post(env,valid,{cookie,source:'https://attacker.example.test'})).status,403);
 assert.equal((await post(env,[...Object.entries(valid),['title','second']],{cookie})).status,400);
 assert.equal((await post(env,{...valid,title:'a'.repeat(9000)},{cookie})).status,413);
 for(const bad of [{title:''},{client:'x\nx'},{status:'other'},{amount:'01'},{amount:'1e2'},{amount:'1000000.01'},{amount:'0.101'},{amount:'-1'}]){
  assert.equal((await post(env,{...valid,...bad},{cookie})).status,422,JSON.stringify(bad));
 }
 const bad=await post(env,{...valid,title:'Keep draft',amount:'not a price'},{cookie});
 assert.match(await bad.text(),/value="Keep draft"/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order').get().n,0);
 const jsonReq=new Request(origin+crm,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json','oai-authenticated-user-id':'id-owner','oai-authenticated-user-email':'owner@example.test'},body:'{}'});
 assert.equal((await (await worker).fetch(jsonReq,env)).status,415);
 db.close();
});
test('Logout invalidates CRM and the static/native source contains no private navigation or data',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 assert.equal((await send(env,crm,{cookie})).status,200);
 await send(env,'/admin/guide',{cookie,method:'POST',body:{mode:'logout'}});
 assert.equal((await send(env,crm,{cookie})).status,404);
 assert.equal((await send(env,crm+'/export',{cookie})).status,404);
 for(const file of ['index.html','pilot.html','assets/pilot-demo-login.js'])assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),/\/admin\/flowdesk/);
 db.close();
});
test('Mobile UI focuses only on explicit fields and supports local search plus status filter',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 const response=await send(env,crm+'/ui.js',{cookie});assert.equal(response.status,200);
 const script=await response.text();
 const hooks={},search={value:'',addEventListener:(event,fn)=>hooks[event]=fn},filter={value:'',addEventListener:(event,fn)=>hooks[event]=fn};
 const list=[{dataset:{status:'new',id:'1'},querySelector:s=>({textContent:s==='h3'?'Design':'Meyer'}),hidden:false},{dataset:{status:'done',id:'2'},querySelector:s=>({textContent:s==='h3'?'Plan':'Nord'}),hidden:false}],count={},empty={};
 let blurred=0;
 const document={querySelector:s=>({'#search':search,'#filter':filter,'#count':count,'#empty':empty})[s],querySelectorAll:()=>list,addEventListener:(event,fn)=>hooks[event]=fn,activeElement:{matches:()=>true,blur(){blurred++}}};
 vm.runInNewContext(script,{document});
 hooks.pointerdown({target:{closest:()=>true}});assert.equal(blurred,0);
 hooks.pointerdown({target:{closest:()=>null}});assert.equal(blurred,1);
 search.value='meyer';hooks.input();assert.equal(list[0].hidden,false);assert.equal(list[1].hidden,true);assert.match(count.textContent,/1 von 2/);
 filter.value='done';hooks.change();assert.equal(list[0].hidden,true);assert.equal(empty.hidden,false);
 search.value='';hooks.input();assert.equal(list[1].hidden,false);
 const html=await (await send(env,crm+'?new=1',{cookie})).text();assert.doesNotMatch(html,/autofocus/);assert.match(html,/16px system-ui/);
 db.close();
});

test('Per-owner cap is atomic and failed migration never falls back to public or client data',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 assert.equal((await post(env,valid,{cookie})).status,303);
 const owner=db.prepare('SELECT owner_actor FROM flowdesk_order LIMIT 1').get().owner_actor;
 const insert=db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)');
 for(let i=1;i<499;i++)insert.run(owner,crypto.randomUUID(),'Test '+i,'Kunde',100,'new',1,'2026-01-01');
 const attempts=await Promise.all([post(env,valid,{cookie}),post(env,valid,{cookie})]);assert.deepEqual(attempts.map(x=>x.status).sort(),[303,409]);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order').get().n,500);
 db.exec('DROP TABLE flowdesk_order');
 assert.equal((await send(env,crm,{cookie})).status,503);
 assert.equal((await send(env,crm+'/export',{cookie})).status,503);
 assert.equal((await send(env,crm,{actor:null})).status,404);
 db.close();
});

test('Filtered CSV preserves owner isolation, exact UI fields, German decimal format and bounded same-origin forms',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env),salon=await getCookie(env,'salon');
 await post(env,{...valid,title:'Katalog',client:'Meyer',status:'done',amount:'123.45'},{cookie});
 await post(env,{...valid,title:'Plan',client:'Nord',status:'new'},{cookie});
 db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)').run('v2:'+'f'.repeat(64),crypto.randomUUID(),'Katalog SECRET','Meyer',1,'done',1,'2026-01-01');
 const exportFilter=(body,opts={})=>send(env,crm+'/export',{cookie,method:'POST',body,...opts});
 let response=await exportFilter({q:'  MEYER ',status:'done'});assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
 const csv=await response.text();assert.match(csv,/"Katalog";"Meyer";"123,45"/);assert.doesNotMatch(csv,/SECRET|Plan/);
 response=await exportFilter({q:'Neu',status:''});assert.doesNotMatch(await response.text(),/"Plan"/);
 const id=db.prepare('SELECT id FROM flowdesk_order WHERE title=?').get('Plan').id;assert.match(await (await exportFilter({q:id,status:''})).text(),/"Plan"/);
 assert.equal((await exportFilter({q:'',status:'invalid'})).status,422);assert.equal((await exportFilter({q:'x'.repeat(101),status:''})).status,422);
 assert.equal((await exportFilter({q:'',status:'',unknown:'x'})).status,422);
 assert.equal((await exportFilter([['q','a'],['q','b']])).status,400);
 assert.equal((await exportFilter({q:'',status:''},{source:'https://attacker.example.test'})).status,403);
 assert.equal((await exportFilter({q:'',status:''},{actor:'salon',cookie:salon})).status,404);
 const html=await (await send(env,crm,{cookie})).text();assert.match(html,/action="\/admin\/flowdesk\/export" method="post" id="exportFilters"/);assert.match(html,/form="exportFilters"/);
 db.close();
});

test('Quick status is a native touch-friendly choice, authorized and revision-checked without editing other fields',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env),salon=await getCookie(env,'salon');
 await post(env,valid,{cookie});const original=db.prepare('SELECT * FROM flowdesk_order').get();
 const data={mode:'status',id:original.id,revision:'1',status:'done'};
 const html=await (await send(env,crm,{cookie})).text();assert.match(html,/<select class="tag" data-quick-status[^>]*aria-label="Status ändern:/);assert.match(html,/data-quick-status[^>]*name="status"/);assert.match(html,/option value="new" selected/);
 assert.equal((await post(env,data,{actor:'salon',cookie:salon})).status,404);
 assert.equal((await post(env,data,{cookie,source:'https://attacker.example.test'})).status,403);
 assert.equal((await post(env,{...data,status:'invalid'},{cookie})).status,422);
 assert.equal((await post(env,{...data,title:'tamper'},{cookie})).status,422);
 assert.equal((await post(env,data,{cookie})).status,303);
 const edited=db.prepare('SELECT * FROM flowdesk_order').get();assert.equal(edited.status,'done');assert.equal(edited.revision,2);for(const field of ['title','client','amount_cents','id','owner_actor'])assert.equal(edited[field],original[field]);
 assert.equal((await post(env,data,{cookie})).status,409);
 const script=await (await send(env,crm+'/ui.js',{cookie})).text();assert.match(script,/data-quick-status.*requestSubmit/);db.close();
});
test('Secret rotation rejects all prior sessions including legacy cookies; owner CRM rows survive and cannot be revived by old secret',async()=>{
 const {env,db}=setup(),initial=env.DR_ADMIN_LIVE_SECRET,cookie=await getCookie(env);
 assert.equal((await post(env,valid,{cookie})).status,303);
 const original=db.prepare('SELECT owner_actor,title FROM flowdesk_order').get();
 const oldToken='a'.repeat(64),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(oldToken))),x=>x.toString(16).padStart(2,'0')).join('');
 db.prepare('INSERT INTO pilot_admin_session(token_hash,actor,expires) VALUES(?,?,?)').run(hash,original.owner_actor,Math.floor(Date.now()/1000)+3600);
 assert.equal((await send(env,crm,{cookie:'__Host-dr-pilot-admin='+oldToken})).status,404);
 env.DR_ADMIN_LIVE_SECRET='TEST_ONLY_rotated-Z_45A2mN9Q81hX';
 for(const route of [crm,crm+'/export',crm+'/ui.js'])assert.equal((await send(env,route,{cookie})).status,404);
 assert.equal((await post(env,valid,{cookie})).status,404);
 const newCookie=(await send(env,'/api/admin/guide',{method:'POST',body:{login:'Admin',secret:env.DR_ADMIN_LIVE_SECRET}})).headers.get('set-cookie').split(';')[0];
 assert.match(await (await send(env,crm,{cookie:newCookie})).text(),/Design/);
 assert.equal(db.prepare('SELECT owner_actor FROM flowdesk_order').get().owner_actor,original.owner_actor);
 env.DR_ADMIN_LIVE_SECRET=initial;
 assert.equal((await send(env,crm,{cookie:newCookie})).status,404);
 assert.equal((await send(env,crm,{cookie})).status,404);
 const restored=await getCookie(env);assert.equal((await send(env,crm,{cookie:restored})).status,200);
 delete env.DR_ADMIN_LIVE_SECRET;
 assert.equal((await send(env,crm,{cookie:restored})).status,404);
 env.DR_ADMIN_LIVE_SECRET=initial;
 assert.equal((await send(env,crm,{cookie:restored})).status,404);
 const active=await getCookie(env);delete env.DR_ADMIN_LIVE_SECRET;
 const invalidLogout=await send(env,'/admin/guide',{method:'POST',cookie:active,source:'https://attacker.example.test',body:{mode:'logout'}});assert.equal(invalidLogout.status,403);
 const logout=await send(env,'/admin/guide',{method:'POST',cookie:active,body:{mode:'logout'}});assert.equal(logout.status,303);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
 env.DR_ADMIN_LIVE_SECRET=initial;assert.equal((await send(env,crm,{cookie:active})).status,404);
 const epoch=db.prepare('SELECT fingerprint,generation FROM pilot_admin_credential_epoch').get();assert.match(epoch.fingerprint,/^[a-f0-9]{64}$/);assert.notEqual(epoch.fingerprint,initial);assert.match(epoch.generation,/^[a-f0-9]{64}$/);
 db.close();
});
test('Legacy PINs cannot configure or authenticate, even without old demo env',async()=>{
 const {env,db}=setup(),good=env.DR_ADMIN_LIVE_SECRET;
 delete env.DR_PILOT_DEMO_PIN;env.DR_ADMIN_LIVE_PIN='0000';delete env.DR_ADMIN_LIVE_SECRET;
 const login=body=>send(env,'/api/admin/guide',{method:'POST',body});
 assert.equal((await login({login:'Admin',pin:'0000'})).status,503);
 env.DR_ADMIN_LIVE_SECRET='0000';assert.equal((await login({login:'Admin',secret:'0000'})).status,503);
 env.DR_ADMIN_LIVE_SECRET='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';assert.equal((await login({login:'Admin',secret:env.DR_ADMIN_LIVE_SECRET})).status,503);
 env.DR_ADMIN_LIVE_SECRET=good;assert.equal((await login({login:'Admin',pin:good})).status,422);assert.equal((await login({login:'Admin',secret:'0000'})).status,422);
 assert.equal((await login({login:'Admin',secret:good})).status,200);
 db.close();
});
