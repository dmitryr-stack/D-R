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
 const r=await send(e,'/api/admin/'+(actor==='salon'?'salon':'plan'),{method:'POST',actor,id,body:{login:'Admin',secret:'TEST_ONLY_credential-A_73B9cX8k42mQ'}});
 assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];
};
const crm='/admin/flowdesk';
const valid={mode:'create',title:'Design',client:'Meyer & Co.',amount:'123.45',status:'new'};
const post=(e,body,other={})=>send(e,crm,{method:'POST',body,...other});
test('Flowdesk fails closed for anonymous, project editors, wrong identity, disabled gate, untrusted ingress, and invalid session',async()=>{
 const {env,db}=setup();let owner=await getCookie(env);const salon=await getCookie(env,'salon');
 for(const r of [crm,crm+'/export',crm+'/ui.js',crm+'/unknown']){
  for(const opts of [{actor:null},{actor:'owner'},{actor:'salon',cookie:salon},{actor:'salon',cookie:owner},{actor:'owner',id:'other-id',cookie:owner}]){
   const denied=await send(env,r,opts);assert.equal(denied.status,404,r);assert.doesNotMatch(await denied.text(),/Workflow/);
  }
 }
 assert.equal((await post(env,valid,{actor:'salon',cookie:salon})).status,404);
 for(const key of ['DR_FLOWDESK_ENABLED','DR_ADMIN_AUTH_MODE','DR_ADMIN_LIVE_SECRET']){
  const old=env[key];delete env[key];assert.equal((await send(env,crm,{cookie:owner})).status,404,key);env[key]=old;
 }
 owner=await getCookie(env);
 env.DR_SITE_ORIGIN='https://wrong.example.test';assert.equal((await send(env,crm,{cookie:owner})).status,404);
 env.DR_SITE_ORIGIN=origin;
 let r=await send(env,'/admin/plan',{cookie:owner});const ownerHTML=await r.text();assert.match(ownerHTML,/<main class="editor-main"><a class="flowdesk-entry" href="\/admin\/flowdesk"/);assert.equal((ownerHTML.match(/href="\/admin\/flowdesk"/g)||[]).length,1);
 r=await send(env,'/admin/salon',{cookie:owner});assert.match(await r.text(),/<main class="editor-main"><a class="flowdesk-entry" href="\/admin\/flowdesk"/);
 r=await send(env,'/admin/salon',{actor:'salon',cookie:salon});assert.doesNotMatch(await r.text(),/Workflow/);
 delete env.DR_FLOWDESK_ENABLED;r=await send(env,'/admin/plan',{cookie:owner});assert.doesNotMatch(await r.text(),/Workflow/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order').get().n,0);
 db.close();
});
test('Owner CRUD persists exact cents, keeps rows isolated, protects CSV and rejects stale updates',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 const read=route=>send(env,route,{cookie});
 let r=await read(crm);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
 assert.match(await r.text(),/Keine Aufträge erfasst/);
 r=await post(env,{...valid,title:'=SUM(1;1)',client:'<script>alert(1)</script>',amount:'123,45'},{cookie});
 assert.equal(r.status,303);assert.equal(r.headers.get('location'),crm+'?view=orders');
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
 r=await post(env,{mode:'status',id,revision:'1',status:'done'},{cookie});assert.equal(r.status,303);
 assert.equal((await post(env,{...valid,mode:'update',id,revision:'1'},{cookie})).status,409);
 assert.equal((await post(env,{mode:'delete',id,revision:'1',confirm:'yes'},{cookie})).status,409);
 row=db.prepare('SELECT * FROM flowdesk_order WHERE id=?').get(id);assert.equal(row.status,'done');assert.equal(row.revision,2);
 r=await read(crm+'?view=clients');html=await r.text();assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);assert.doesNotMatch(html,/Other private/);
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
 await send(env,'/admin/plan',{cookie,method:'POST',body:{mode:'logout'}});
 assert.equal((await send(env,crm,{cookie})).status,404);
 assert.equal((await send(env,crm+'/export',{cookie})).status,404);
 for(const file of ['index.html','pilot.html','assets/pilot-demo-login.js'])assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),/\/admin\/flowdesk/);
 db.close();
});
test('Mobile UI focuses only on explicit fields and supports local search across statuses',async()=>{
 const {env,db}=setup();const cookie=await getCookie(env);
 const response=await send(env,crm+'/ui.js',{cookie});assert.equal(response.status,200);
 const script=await response.text();
 const hooks={},search={value:'',addEventListener:(event,fn)=>hooks[event]=fn},client={value:'Meyer'},clientChip={},searchChip={},searchLabel={};
 const clearClient={addEventListener:(event,fn)=>hooks.clearClient=fn},clearSearch={addEventListener:(event,fn)=>hooks.clearSearch=fn};
 const list=[{dataset:{status:'new',id:'1'},querySelector:s=>({textContent:s==='h3'?'Design':'Meyer'}),hidden:false},{dataset:{status:'done',id:'2'},querySelector:s=>({textContent:s==='h3'?'Plan':'Nord'}),hidden:false},{dataset:{status:'cancelled',id:'3'},querySelector:s=>({textContent:s==='h3'?'Historic':'Meyer AA'}),hidden:false}],count={},empty={};
 let blurred=0;
 const document={querySelector:s=>({'#search':search,'#count':count,'#empty':empty,'#clientFilter':client,'#clientChip':clientChip,'#searchChip':searchChip,'#searchLabel':searchLabel,'#clearClient':clearClient,'#clearSearch':clearSearch})[s],querySelectorAll:()=>list,addEventListener:(event,fn)=>hooks[event]=fn,activeElement:{matches:()=>true,blur(){blurred++}}};
 vm.runInNewContext(script,{document,URLSearchParams});
 hooks.pointerdown({target:{closest:()=>true}});assert.equal(blurred,0);
 hooks.pointerdown({target:{closest:()=>null}});assert.equal(blurred,1);
 search.value='design';hooks.input();assert.equal(list[0].hidden,false);assert.equal(list[1].hidden,true);assert.equal(list[2].hidden,true);assert.match(count.textContent,/1 von 3/);assert.equal(clientChip.hidden,false);assert.equal(searchChip.hidden,false);
 search.value='unmatched';hooks.input();assert.equal(list[0].hidden,true);assert.equal(empty.hidden,false);
 search.value='design';hooks.input();assert.equal(list[0].hidden,false);assert.equal(list[2].hidden,true);assert.equal(client.value,'Meyer');assert.equal(search.value,'design');
 hooks.clearClient({preventDefault(){}});assert.equal(client.value,'');assert.equal(search.value,'design');assert.equal(clientChip.hidden,true);assert.equal(list[2].hidden,true);
 hooks.clearSearch({preventDefault(){}});assert.equal(searchChip.hidden,true);assert.equal(list.every(x=>!x.hidden),true);assert.match(count.textContent,/3 von 3/);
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
 const html=await (await send(env,crm+'?view=orders',{cookie})).text();assert.match(html,/action="\/admin\/flowdesk\/export" method="post" id="exportFilters"/);assert.match(html,/form="exportFilters"/);assert.ok(html.indexOf('form="exportFilters"')<html.indexOf('id="rows"'));
 db.close();
});

test('Quick status is an in-app touch-friendly choice, authorized and revision-checked without editing other fields',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env),salon=await getCookie(env,'salon');
 await post(env,valid,{cookie});const original=db.prepare('SELECT * FROM flowdesk_order').get();
 const data={mode:'status',id:original.id,revision:'1',status:'done'};
 const html=await (await send(env,crm+'?view=orders',{cookie})).text();assert.match(html,/<summary class="tag" data-quick-status[^>]*aria-label="Status ändern:/);assert.match(html,/data-status-choice[^>]*name="status"/);assert.match(html,/value="new" type="button" aria-current="true"/);
 assert.equal((await post(env,data,{actor:'salon',cookie:salon})).status,404);
 assert.equal((await post(env,data,{cookie,source:'https://attacker.example.test'})).status,403);
 assert.equal((await post(env,{...data,status:'invalid'},{cookie})).status,422);
 assert.equal((await post(env,{...data,title:'tamper'},{cookie})).status,422);
 assert.equal((await post(env,data,{cookie})).status,303);
 const edited=db.prepare('SELECT * FROM flowdesk_order').get();assert.equal(edited.status,'done');assert.equal(edited.revision,2);for(const field of ['title','client','amount_cents','id','owner_actor'])assert.equal(edited[field],original[field]);
 assert.equal((await post(env,data,{cookie})).status,409);
 const script=await (await send(env,crm+'/ui.js',{cookie})).text();assert.match(script,/data-status-choice.*dataset.pending/);db.close();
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
 const newCookie=(await send(env,'/api/admin/plan',{method:'POST',body:{login:'Admin',secret:env.DR_ADMIN_LIVE_SECRET}})).headers.get('set-cookie').split(';')[0];
 assert.match(await (await send(env,crm+'?view=orders',{cookie:newCookie})).text(),/Design/);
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
 const invalidLogout=await send(env,'/admin/plan',{method:'POST',cookie:active,source:'https://attacker.example.test',body:{mode:'logout'}});assert.equal(invalidLogout.status,403);
 const logout=await send(env,'/admin/plan',{method:'POST',cookie:active,body:{mode:'logout'}});assert.equal(logout.status,303);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
 env.DR_ADMIN_LIVE_SECRET=initial;assert.equal((await send(env,crm,{cookie:active})).status,404);
 const epoch=db.prepare('SELECT fingerprint,generation FROM pilot_admin_credential_epoch').get();assert.match(epoch.fingerprint,/^[a-f0-9]{64}$/);assert.notEqual(epoch.fingerprint,initial);assert.match(epoch.generation,/^[a-f0-9]{64}$/);
 db.close();
});
test('Legacy PINs cannot configure or authenticate, even without old demo env',async()=>{
 const {env,db}=setup(),good=env.DR_ADMIN_LIVE_SECRET;
 delete env.DR_PILOT_DEMO_PIN;env.DR_ADMIN_LIVE_PIN='0000';delete env.DR_ADMIN_LIVE_SECRET;
 const login=body=>send(env,'/api/admin/plan',{method:'POST',body});
 assert.equal((await login({login:'Admin',pin:'0000'})).status,503);
 env.DR_ADMIN_LIVE_SECRET='0000';assert.equal((await login({login:'Admin',secret:'0000'})).status,503);
 env.DR_ADMIN_LIVE_SECRET='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';assert.equal((await login({login:'Admin',secret:env.DR_ADMIN_LIVE_SECRET})).status,503);
 env.DR_ADMIN_LIVE_SECRET=good;assert.equal((await login({login:'Admin',pin:good})).status,422);assert.equal((await login({login:'Admin',secret:'0000'})).status,422);
 assert.equal((await login({login:'Admin',secret:good})).status,200);
 db.close();
});

test('Direct edits expose only authenticated owner orders and clients expose only a deduplicated owner directory',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env),salon=await getCookie(env,'salon');
 await post(env,{...valid,title:'First client order'},{cookie});
 await post(env,{...valid,title:'Second client order'},{cookie});
 const orders=db.prepare('SELECT * FROM flowdesk_order ORDER BY title').all();
 db.prepare('INSERT INTO flowdesk_order VALUES(?,?,?,?,?,?,?,?)').run('v2:'+'f'.repeat(64),crypto.randomUUID(),'OTHER ORDER',valid.client,1,'new',1,'2026-01-01');
 const orderPage=await (await send(env,crm+'?view=orders',{cookie})).text();
 assert.equal((orderPage.match(/class="btn edit"/g)||[]).length,orders.length);
 for(const o of orders)assert.match(orderPage,new RegExp('href="/admin/flowdesk\\?edit='+o.id+'"'));
 assert.doesNotMatch(orderPage,/data-context-trigger|id="contextActions"|Als erledigt markieren|Als neu markieren|Auftrag dauerhaft entfernen/);
 const editPage=await (await send(env,crm+'?edit='+orders[0].id,{cookie})).text();
 assert.match(editPage,/Auftrag löschen.*name="confirm" value="yes" required/s);
 assert.doesNotMatch(orderPage,/OTHER ORDER|autofocus/);
 const clientPage=await (await send(env,crm+'?view=clients',{cookie})).text();
 assert.equal((clientPage.match(/data-client><strong/g)||[]).length,1);assert.doesNotMatch(clientPage,/data-context-trigger|id="contextActions"/);
 assert.match(clientPage,/data-client-name/);assert.doesNotMatch(clientPage,/First client order|Second client order|view=orders&amp;|Alle Aufträge dieses Kunden/);
 assert.doesNotMatch(clientPage,/OTHER ORDER/);
 assert.equal((await send(env,crm+'?view=clients',{actor:'salon',cookie:salon})).status,404);
 const [first,second]=orders;
 assert.equal((await post(env,{mode:'delete',id:first.id,revision:'1'},{cookie})).status,422);
 assert.equal((await post(env,{mode:'delete',id:first.id,revision:'1',confirm:'yes'},{cookie,source:'https://attacker.example.test'})).status,403);
 assert.equal((await post(env,{mode:'status',id:first.id,revision:'1',status:'done'},{cookie})).status,303);
 assert.equal(db.prepare('SELECT status FROM flowdesk_order WHERE id=?').get(second.id).status,'new');
 assert.equal((await post(env,{mode:'delete',id:first.id,revision:'1',confirm:'yes'},{cookie})).status,409);
 assert.equal((await post(env,{mode:'delete',id:first.id,revision:'2',confirm:'yes'},{cookie})).status,303);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM flowdesk_order WHERE id=?').get(second.id).n,1);
 db.close();
});

test('Status picker does not submit unchanged value; changing it submits once without context actions',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const script=await (await send(env,crm+'/ui.js',{cookie})).text(),events={};let requests=0;
 const document={querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(type,fn)=>events[type]=fn};
 vm.runInNewContext(script,{document,URLSearchParams});
 const target={matches:s=>s==='.status-form',dataset:{}},choice={matches:s=>s==='[data-status-choice]',hasAttribute:()=>true};let cancelled=0;
 const attempt=()=>events.submit({target,submitter:choice,preventDefault(){cancelled++}});
 attempt();assert.equal(cancelled,1);assert.equal(target.dataset.pending,undefined);
 choice.hasAttribute=()=>false;attempt();assert.equal(cancelled,1);assert.equal(target.dataset.pending,'true');assert.match(target.action,/view=orders/);
 attempt();assert.equal(cancelled,2);
 let focused=0;const picker={open:true,querySelector:()=>({focus(){focused++}})};
 events.keydown({key:'Escape',target:{closest:()=>picker},preventDefault(){}});assert.equal(picker.open,false);assert.equal(focused,1);
 assert.doesNotMatch(script,/contextActions|data-context-trigger|contextmenu/);
 db.close();
});

test('Cancellation is historical only; new orders and active status changes cannot be cancelled',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 assert.equal((await post(env,{...valid,status:'cancelled'},{cookie})).status,422);
 await post(env,valid,{cookie});const original=db.prepare('SELECT * FROM flowdesk_order').get();
 assert.equal((await post(env,{mode:'status',id:original.id,revision:'1',status:'cancelled'},{cookie})).status,422);
 assert.equal((await post(env,{...valid,mode:'update',id:original.id,revision:'1',status:'cancelled'},{cookie})).status,422);
 let html=await (await send(env,crm+'?new=1',{cookie})).text();
 assert.doesNotMatch(html,/data-status-choice[^>]*value="cancelled"/);
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE id=?").run(original.id);
 html=await (await send(env,crm+'?edit='+original.id,{cookie})).text();
 assert.match(html,/value="cancelled" type="button" aria-current="true">Storniert<\/button>/);
 assert.equal((await post(env,{...valid,title:'Historical correction',mode:'update',id:original.id,revision:'1',status:'cancelled'},{cookie})).status,303);
 assert.equal(db.prepare('SELECT status FROM flowdesk_order WHERE id=?').get(original.id).status,'cancelled');
 const exported=await (await send(env,crm+'/export',{cookie})).text();assert.match(exported,/Storniert/);
 assert.equal((await post(env,{mode:'status',id:original.id,revision:'2',status:'active'},{cookie})).status,303);
 assert.equal((await post(env,{mode:'status',id:original.id,revision:'3',status:'cancelled'},{cookie})).status,422);
 db.close();
});

test('Integrated status and deletion reject stale credential epoch and revision, while fresh owner session can act on exactly one selected order',async()=>{
 const {env,db}=setup(),old=await getCookie(env);
 await post(env,{...valid,title:'Selected order'},{cookie:old});await post(env,{...valid,title:'Other order'},{cookie:old});
 const selected=db.prepare("SELECT * FROM flowdesk_order WHERE title='Selected order'").get();
 const other=db.prepare("SELECT * FROM flowdesk_order WHERE title='Other order'").get();
 const statusAction={mode:'status',id:selected.id,revision:'1',status:'done'};
 env.DR_ADMIN_LIVE_SECRET='TEST_ONLY_combined-Z_85C2pM9Q14hX';
 assert.equal((await post(env,statusAction,{cookie:old})).status,404);
 assert.equal((await post(env,{mode:'delete',id:selected.id,revision:'1',confirm:'yes'},{cookie:old})).status,404);
 assert.equal((await send(env,crm+'?view=clients',{cookie:old})).status,404);
 const response=await send(env,'/api/admin/plan',{method:'POST',body:{login:'Admin',secret:env.DR_ADMIN_LIVE_SECRET}});assert.equal(response.status,200);
 const fresh=response.headers.get('set-cookie').split(';')[0];
 const page=await (await send(env,crm+'?view=clients',{cookie:fresh})).text();assert.match(page,/data-client><strong/);assert.doesNotMatch(page,new RegExp(selected.id+'|'+other.id));const freshOrders=await (await send(env,crm+'?view=orders',{cookie:fresh})).text();assert.match(freshOrders,new RegExp(selected.id));assert.match(freshOrders,new RegExp(other.id));
 assert.equal((await post(env,statusAction,{cookie:fresh})).status,303);
 assert.equal((await post(env,statusAction,{cookie:fresh})).status,409);
 assert.equal((await post(env,{mode:'delete',id:selected.id,revision:'2'},{cookie:fresh})).status,422);
 assert.equal((await post(env,{mode:'delete',id:selected.id,revision:'2',confirm:'yes'},{cookie:fresh})).status,303);
 assert.deepEqual(db.prepare('SELECT id,status,owner_actor FROM flowdesk_order').all().map(row=>({...row})),[{id:other.id,status:other.status,owner_actor:other.owner_actor}]);
 db.close();
});

test('Flowdesk overview is read-only, Orders is the unique mutation/export screen and clients directory does not duplicate orders; direct query remains compatible',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 await post(env,{...valid,title:'One private order',client:'Meyer',status:'new'},{cookie});
 await post(env,{...valid,title:'Second private order',client:'Meyer',status:'done'},{cookie});
 await post(env,{...valid,title:'Third private order',client:'Nord',status:'new'},{cookie});
 const get=async(path)=>(await send(env,crm+path,{cookie})).text();
 const overview=await get('');
 assert.doesNotMatch(overview,/<small>(Offen|Erledigt)<\/small>/);
 assert.match(overview,/<small>Auftragswert gesamt<\/small>/);
 assert.match(overview,/data-status="new"><span>Neu<\/span>[\s\S]*?<progress[^>]*value="2"/);
 assert.match(overview,/data-status="done"><span>Erledigt<\/span>[\s\S]*?<progress[^>]*value="1"/);
 assert.match(overview,/id="workflowTitle"/);
 assert.doesNotMatch(overview,/One private order|Neuer Auftrag|id="rows"|id="contextActions"|data-quick-status|id="exportFilters"|data-client><strong/);
 assert.match(overview,/href="\/admin\/flowdesk" aria-current="page"/);
 const order=await get('?view=orders');
 assert.match(order,/href="\/admin\/flowdesk\?view=orders" aria-current="page"/);
 assert.match(order,/Neuer Auftrag|id="exportFilters"/);
 assert.equal((order.match(/class="btn edit"/g)||[]).length,3);assert.doesNotMatch(order,/id="workflowTitle"|data-client><strong|data-context-trigger/);
 const clients=await get('?view=clients');
 assert.equal((clients.match(/data-client><strong/g)||[]).length,2);assert.match(clients,/data-client-name>Meyer<\/strong>/);assert.match(clients,/data-client-name>Nord<\/strong>/);assert.doesNotMatch(clients,/One private order|Second private order|Third private order|Alle Aufträge dieses Kunden/);
 assert.match(clients,/id="clientSearch"/);
 assert.doesNotMatch(clients,/Neuer Auftrag|id="exportFilters"|id="contextActions"|data-quick-status|id="workflowTitle"/);
 const selected=db.prepare("SELECT id FROM flowdesk_order WHERE title='One private order'").get().id;
 assert.doesNotMatch(clients,/view=orders&amp;q=/);
 const deep=await get('?view=orders&q='+selected);
 assert.match(deep,new RegExp('id="search" name="q" value="'+selected+'"'));
 assert.match(deep,/1 von 3 Aufträgen/);
 assert.equal((deep.match(/data-status="(?:new|done)" hidden><div class="order-identity">/g)||[]).length,2);
 const edit=await get('?edit='+selected);assert.match(edit,/href="\/admin\/flowdesk\?view=orders" aria-current="page"/);
 const add=await get('?new=1');assert.match(add,/href="\/admin\/flowdesk\?view=orders" aria-current="page"/);
 const invalid=await post(env,{...valid,title:'keep draft',amount:'not valid'},{cookie});assert.match(await invalid.text(),/view=orders" aria-current="page"/);
 db.close();
});
test('Owner CRM returns and signs out through retained administrator route after legacy case retirement',()=>{const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../admin-worker/flowdesk.mjs'),'utf8');assert.match(source,/href="\/admin\/plan"/);assert.match(source,/action="\/admin\/plan"/);assert.doesNotMatch(source,/\/admin\/guide/);});

test('Three current status stages, search and client scope ignore stale UI status filters; export compatibility retains all historical rows',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,client,status] of [['First','Meyer','new'],['Second','Meyer','active'],['Other','Meyer AA','done'],['Historic','Nord','new']]){
  assert.equal((await post(env,{...valid,title,client,status},{cookie})).status,303);
 }
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title='Historic'").run();db.prepare("UPDATE flowdesk_order SET status='waiting' WHERE title='Second'").run();
 const first=db.prepare("SELECT * FROM flowdesk_order WHERE title='First'").get();
 const all=await (await send(env,crm+'?view=orders',{cookie})).text();
 assert.match(all,/4 von 4 Aufträgen/);assert.doesNotMatch(all,/Alle Status|id="filter"|Status filtern/);assert.match(all,/In Bearbeitung/);assert.doesNotMatch(all,/Wartet auf Rückmeldung|value="waiting"|data-status="waiting"/);
 const stale=await (await send(env,crm+'?view=orders&status=done',{cookie})).text();assert.match(stale,/4 von 4 Aufträgen/);assert.doesNotMatch(stale,/data-order[^>]* hidden/);
 const active=await (await send(env,crm,{cookie})).text();assert.doesNotMatch(active,/<small>(Offen|Erledigt)<\/small>/);assert.match(active,/<small>Auftragswert gesamt<\/small>/);assert.match(active,/data-status="active"><span>In Bearbeitung<\/span>[\s\S]*?<progress[^>]*value="1"/);assert.doesNotMatch(active,/Wartet auf Rückmeldung/);
 const clients=await (await send(env,crm+'?view=clients',{cookie})).text();assert.match(clients,/data-client-name>Meyer<\/strong>/);assert.doesNotMatch(clients,/view=orders&amp;client=/);
 const scoped=await (await send(env,crm+'?view=orders&client=Meyer&status=new&q=First',{cookie})).text();
 assert.match(scoped,/1 von 4 Aufträgen/);assert.match(scoped,/id="clientChip"[^>]*><span>Kunde: <b>Meyer/);assert.match(scoped,/id="searchChip"[^>]*><span>Suche: <b id="searchLabel">First/);
 assert.match(scoped,/id="clearClient" href="[^"]*view=orders&amp;q=First"/);
 const changed=await send(env,crm+'?view=orders&client=Meyer&status=new&q=First',{method:'POST',cookie,body:{mode:'status',id:first.id,revision:'1',status:'active'}});
 assert.equal(changed.status,303);const location=new URL(changed.headers.get('location'),origin);assert.equal(location.searchParams.get('client'),'Meyer');assert.equal(location.searchParams.get('status'),null);assert.equal(location.searchParams.get('q'),'First');
 assert.equal(db.prepare('SELECT status FROM flowdesk_order WHERE id=?').get(first.id).status,'active');
 const after=await (await send(env,location.pathname+location.search,{cookie})).text();assert.match(after,/1 von 4 Aufträgen/);
 const clearStatus=await (await send(env,crm+'?view=orders&client=Meyer',{cookie})).text();assert.match(clearStatus,/2 von 4 Aufträgen/);
 const csv=async body=>(await (await send(env,crm+'/export',{cookie,method:'POST',body})).text());
 const clientCSV=await csv({client:'Meyer',q:'',status:''});assert.match(clientCSV,/"First"/);assert.match(clientCSV,/"Second"/);assert.doesNotMatch(clientCSV,/"Other"|"Historic"/);
 const allCSV=await csv({client:'',q:'',status:''});assert.match(allCSV,/"Historic"/);assert.match(allCSV,/"Storniert"/);
 db.close();
});

test('Workflow brand is visible only to the owner, internal compatibility route remains /admin/flowdesk',async()=>{const {env}=setup();const cookie=await getCookie(env);const r=await send(env,'/admin/plan',{cookie});assert.match(await r.text(),/href="\/admin\/flowdesk"[\s\S]*?<strong>Workflow<\/strong>/);const view=await send(env,'/admin/flowdesk',{cookie});assert.match(await view.text(),/<title>Workflow · D \| R<\/title>/);});

// The directory summarizes exact mixed orders without recreating the Orders screen.
test('Workflow Kunden groups mixed statuses and refreshes after owner status change without order controls',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,client,status] of [['Neu A','Meyer','new'],['Aktiv A','Meyer','active'],['Wartet A','Meyer','active'],['Fertig A','Meyer','done'],['Alt A','Meyer','new'],['Neu B','Nord','new']]){assert.equal((await post(env,{...valid,title,client,status},{cookie})).status,303)}
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title='Alt A'").run();db.prepare("UPDATE flowdesk_order SET status='waiting' WHERE title='Wartet A'").run();
 const get=async()=>(await send(env,crm+'?view=clients',{cookie})).text();
 const cards=page=>Array.from(page.matchAll(/<article class="client-card" data-client>[\s\S]*?<\/article>/g)).map(x=>x[0]);
 const card=(page,name)=>cards(page).find(x=>x.includes('data-client-name>'+name+'<'));
 const count=(c,key)=>Number(c.match(new RegExp('data-status-count="(\\d+)"><span class="client-status" data-client-status="'+key+'"'))?.[1]||0);
 const first=await get(),a=card(first,'Meyer'),b=card(first,'Nord');
 assert.doesNotMatch(a,/5 Aufträge/);assert.doesNotMatch(b,/1 Auftrag/);for(const key of ['new','done','cancelled'])assert.equal(count(a,key),1);assert.equal(count(a,'active'),2);assert.equal(count(a,'waiting'),0);assert.equal(count(b,'new'),1);assert.equal(count(b,'done'),0);
 assert.match(a,/aria-hidden="true">N<\/span><span>Neu/);assert.match(a,/aria-hidden="true">✓<\/span><span>Erledigt/);assert.doesNotMatch(a,/<a |<button |<form |<select |Neu A|Aktiv A|Wartet A|Fertig A|Alt A/);
 const update=db.prepare("SELECT id,revision FROM flowdesk_order WHERE title='Neu A'").get();
 assert.equal((await post(env,{mode:'status',id:update.id,revision:String(update.revision),status:'done'},{cookie})).status,303);
 const next=card(await get(),'Meyer');assert.doesNotMatch(next,/5 Aufträge/);assert.equal(count(next,'new'),0);assert.equal(count(next,'done'),2);assert.equal(count(next,'cancelled'),1);assert.match(await get(),/id="clientSearch"/);db.close();
});

test('Workflow Kunden displays exact EUR order value per client, excludes historic cancellation and updates after edit',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,client,status,amount] of [['Web','Meyer','new','12.34'],['App','Meyer','done','1000.01'],['Alt','Meyer','new','9876.54'],['Zero','Nord','new','0'],['Nur Alt','Süd','new','200.00']]){assert.equal((await post(env,{...valid,title,client,status,amount},{cookie})).status,303)}
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title IN ('Alt','Nur Alt')").run();
 const get=async()=>(await send(env,crm+'?view=clients',{cookie})).text();
 const card=(page,name)=>Array.from(page.matchAll(/<article class="client-card" data-client>[\s\S]*?<\/article>/g)).map(x=>x[0]).find(x=>x.includes('data-client-name>'+name+'<'));
 const page=await get();assert.match(page,/Auftragswert ohne stornierte Aufträge/);assert.match(page,/keine Zahlungsübersicht/);
 assert.match(card(page,'Meyer'),/data-value-status="new"[^>]*>12,34\s*€/);assert.match(card(page,'Meyer'),/data-value-status="done"[^>]*>1\.000,01\s*€/);assert.doesNotMatch(card(page,'Meyer'),/1\.012,35|3 Aufträge/);
 assert.match(card(page,'Nord'),/class="client-value"[^>]*>0,00\s*€/);assert.doesNotMatch(card(page,'Süd'),/class="client-value"|200,00/);assert.match(card(page,'Süd'),/data-client-status="cancelled"/);
 assert.doesNotMatch(card(page,'Meyer'),/10\.888,89|9\.876,54|class="btn edit"|<form|<button/);
 const o=db.prepare("SELECT * FROM flowdesk_order WHERE title='Web'").get();
 const changed=await post(env,{mode:'update',id:o.id,revision:String(o.revision),title:o.title,client:o.client,amount:'12.35',status:o.status},{cookie});assert.equal(changed.status,303);
 assert.match(card(await get(),'Meyer'),/data-value-status="new"[^>]*>12,35\s*€/);
 assert.equal((await send(env,crm+'?view=clients')).status,404);db.close();
});

test('Workflow has one top value card with three exclusive subtotals synchronized with Kunden',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,status,amount] of [['N','new','10.01'],['I','active','20.02'],['W','active','30.03'],['D','done','40.04'],['C','new','999.99']])assert.equal((await post(env,{...valid,title,client:'Meyer',status,amount},{cookie})).status,303);
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title='C'").run();db.prepare("UPDATE flowdesk_order SET status='waiting' WHERE title='W'").run();
 const get=async(path)=>(await send(env,crm+path,{cookie})).text();
 const value=(html,status)=>html.match(new RegExp('data-client-status="'+status+'"[^>]*>[\\s\\S]*?<\\/li>'))?.[0]||'';
 const overview=await get(''),metric=overview.match(/<section class="metrics"[^>]*>[\s\S]*?<\/section>/)[0];assert.equal((metric.match(/class="metric"/g)||[]).length,1);assert.match(metric,/Auftragswert gesamt<\/small><strong>100,10\s*€/);assert.doesNotMatch(metric,/Offen|Wartet|<small>Ohne stornierte Aufträge/);assert.match(metric,/data-metric-status="new"><strong aria-label="Neu: 10,01\s*€">10,01\s*€/);assert.match(metric,/data-metric-status="active"><strong aria-label="In Bearbeitung: 50,05\s*€">50,05\s*€/);assert.match(metric,/data-metric-status="done"><strong aria-label="Erledigt: 40,04\s*€">40,04\s*€/);
 const page=await get('?view=clients');for(const [status,total] of [['new','10,01'],['active','50,05'],['done','40,04']])assert.match(value(page,status),new RegExp('class="client-value"[^>]*>'+total+'\\s*€'));assert.doesNotMatch(value(page,'cancelled'),/client-value|999,99/);assert.equal(value(page,'waiting'),'');
 const o=db.prepare("SELECT id,revision FROM flowdesk_order WHERE title='N'").get();assert.equal((await post(env,{mode:'status',id:o.id,revision:String(o.revision),status:'done'},{cookie})).status,303);
 const next=await get('?view=clients');assert.equal(value(next,'new'),'');assert.match(value(next,'done'),/class="client-value"[^>]*>50,05\s*€/);const updatedOverview=await get('');assert.match(updatedOverview,/Auftragswert gesamt<\/small><strong>100,10\s*€/);assert.match(updatedOverview,/data-metric-status="new"><strong aria-label="Neu: 0,00\s*€">0,00\s*€/);assert.match(updatedOverview,/data-metric-status="done"><strong aria-label="Erledigt: 50,05\s*€">50,05\s*€/);const edited=db.prepare('SELECT * FROM flowdesk_order WHERE id=?').get(o.id);assert.equal((await post(env,{mode:'update',id:edited.id,revision:String(edited.revision),title:edited.title,client:edited.client,status:'done',amount:'10.20'},{cookie})).status,303);const afterEdit=await get('');assert.match(afterEdit,/Auftragswert gesamt<\/small><strong>100,29\s*€/);assert.match(afterEdit,/data-metric-status="done"><strong aria-label="Erledigt: 50,24\s*€">50,24\s*€/);assert.match(value(await get('?view=clients'),'done'),/50,24\s*€/);db.close();
});

test('Legacy waiting is read only as active everywhere, writes cannot create it and old filters remain safe',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 assert.equal((await post(env,{...valid,title:'Legacy status',status:'active',amount:'42.17'},{cookie})).status,303);
 const prior=db.prepare("SELECT id,revision FROM flowdesk_order WHERE title='Legacy status'").get();db.prepare("UPDATE flowdesk_order SET status='waiting' WHERE id=?").run(prior.id);
 const get=async(path)=>(await send(env,crm+path,{cookie})).text();
 for(const path of ['', '?view=orders','?view=clients','?new=1','?edit='+prior.id,'?view=orders&status=waiting','?view=orders&status=active']){const page=await get(path);assert.doesNotMatch(page,/Wartet auf Rückmeldung|value="waiting"|data-status="waiting"/);assert.match(page,/In Bearbeitung/);}
 const active=await get('?view=orders&status=active');assert.match(active,/1 von 1 Aufträgen/);assert.match(active,/value="active" type="button" aria-current="true"/);
 const exportOld=await (await send(env,crm+'/export',{cookie,method:'POST',body:{status:'waiting',q:'',client:''}})).text();assert.match(exportOld,/"Legacy status"/);assert.match(exportOld,/"In Bearbeitung"/);assert.doesNotMatch(exportOld,/Wartet/);
 assert.equal((await post(env,{...valid,title:'Rejected waiting',status:'waiting'},{cookie})).status,422);
 assert.equal((await post(env,{mode:'status',id:prior.id,revision:String(prior.revision),status:'waiting'},{cookie})).status,422);
 const original=db.prepare('SELECT status,revision,amount_cents FROM flowdesk_order WHERE id=?').get(prior.id);assert.equal(original.status,'waiting');assert.equal(original.revision,prior.revision);assert.equal(original.amount_cents,4217);
 assert.equal((await post(env,{mode:'status',id:prior.id,revision:String(prior.revision),status:'done'},{cookie})).status,303);assert.equal(db.prepare('SELECT status FROM flowdesk_order WHERE id=?').get(prior.id).status,'done');db.close();
});

test('Workflow Kunden renders each amount exactly once, plain status pills, and no repeated totals for mixed clients',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,client,status,amount] of [['Änderung','Ein Kunde','done','150.00'],['Zwei A','Gemischt','new','10.00'],['Zwei B','Gemischt','active','20.00'],['Alt','Gemischt','new','30.00']])assert.equal((await post(env,{...valid,title,client,status,amount},{cookie})).status,303);
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title='Alt'").run();
 const html=await (await send(env,crm+'?view=clients',{cookie})).text();
 const card=name=>Array.from(html.matchAll(/<article class="client-card" data-client>[\s\S]*?<\/article>/g)).map(x=>x[0]).find(x=>x.includes('data-client-name>'+name+'<'));const single=card('Ein Kunde'),mixed=card('Gemischt');
 assert.match(single,/data-client-name>Ein Kunde<\/strong><strong class="client-value" data-value-status="done"[^>]*>150,00\s*€/);assert.equal((single.match(/class="client-value"/g)||[]).length,1);assert.doesNotMatch(single,/1 Auftrag|status-value|<span>Erledigt<\/span><strong>/);
 assert.match(mixed,/data-client-name>Gemischt<\/strong><ul/);assert.equal((mixed.match(/class="client-value"/g)||[]).length,2);assert.match(mixed,/data-value-status="new"[^>]*>10,00\s*€/);assert.match(mixed,/data-value-status="active"[^>]*>20,00\s*€/);assert.doesNotMatch(mixed,/30,00|3 Aufträge|<button|<a |<select/);db.close();
});

test('Workflow form is Kunde, Auftrag, Betrag only; default Neu and edits never write status',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const read=async p=>(await send(env,crm+p,{cookie})).text();
 const fields=html=>html.match(/<div class="fields">([\s\S]*?)<\/div>/)?.[1];
 for(const p of ['?new=1']){const f=fields(await read(p));assert.match(f,/Kunde<input[^>]*name="client"[\s\S]*Auftrag<input[^>]*name="title"[\s\S]*Betrag \(€\)<input[^>]*name="amount"/);assert.doesNotMatch(f,/name="status"|autofocus/);}
 const details={title:'Default order',client:'Demo',amount:'124.00'};
 assert.equal((await post(env,{mode:'create',...details},{cookie})).status,303);
 const original=db.prepare('SELECT * FROM flowdesk_order').get();assert.equal(original.status,'new');
 for(const stage of ['new','active','done']){
  let row=db.prepare('SELECT * FROM flowdesk_order').get();
  if(row.status!==stage){assert.equal((await post(env,{mode:'status',id:row.id,revision:String(row.revision),status:stage},{cookie})).status,303);row=db.prepare('SELECT * FROM flowdesk_order').get();}
  const f=fields(await read('?edit='+row.id));assert.match(f,/name="client"[\s\S]*name="title"[\s\S]*name="amount"/);assert.doesNotMatch(f,/name="status"|autofocus/);
  assert.equal((await post(env,{mode:'update',id:row.id,revision:String(row.revision),...details,amount:'124.19'},{cookie})).status,303);
  const updated=db.prepare('SELECT * FROM flowdesk_order').get();assert.equal(updated.status,stage);assert.equal(updated.amount_cents,12419);
 }
 const row=db.prepare('SELECT * FROM flowdesk_order').get();
 assert.equal((await post(env,{mode:'update',id:row.id,revision:String(row.revision),...details,status:'new'},{cookie})).status,422);
 assert.equal((await post(env,{mode:'status',id:row.id,revision:String(row.revision),status:'active'},{cookie})).status,303);
 assert.equal((await post(env,{mode:'update',id:row.id,revision:String(row.revision),...details},{cookie})).status,409);
 assert.equal(db.prepare('SELECT status FROM flowdesk_order').get().status,'active');db.close();
});

test('Workflow compact views retain headings, controls and screen-reader customer counts without a visible introduction',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 await post(env,valid,{cookie});
 for(const view of ['overview','orders','clients']){
  const html=await (await send(env,crm+'?view='+view,{cookie})).text();
  assert.doesNotMatch(html,/<section class="hero"|INTERNER ARBEITSBEREICH|Alles im Blick\.|Deine Aufträge\.|Deine Kunden\./);
  assert.match(html,/<h1 class="sr-only">(?:Übersicht|Aufträge|Kunden)<\/h1>/);
  if(view==='overview')assert.match(html,/Auftragswert gesamt<\/small>/);
  if(view==='orders'){assert.match(html,/<h2 id="ordersTitle">Aufträge<\/h2><a class="btn primary"[^>]*>＋ Neuer Auftrag/);assert.match(html,/id="count" aria-live="polite"/);}
  if(view==='clients'){assert.match(html,/<p class="sr-only" id="clientCount" aria-live="polite">/);assert.match(html,/<p class="sr-only">Auftragswert ohne stornierte Aufträge/);assert.match(html,/id="clientSearch"/);}
 }
 db.close();
});

test('Workflow compact density preserves explicit touch targets and unmodified form/status controls',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 await post(env,valid,{cookie});
 const page=await (await send(env,crm+'?view=orders',{cookie})).text();
 assert.match(page,/\.row\{gap:7px;padding:8px 0\}/);
 assert.match(page,/\.row \.edit\{grid-column:2;grid-row:2;justify-self:end;min-height:44px\}/);
 assert.match(page,/\.status-picker>summary\.tag\{[^}]*min-height:44px/);
 assert.match(page,/data-quick-status/);assert.match(page,/Bearbeiten/);assert.match(page,/<div class="order-identity"><strong class="client">Meyer &amp; Co\.<\/strong><h3 class="order-title">Design<\/h3>/);
 assert.doesNotMatch(page,/autofocus/);db.close();
});

test('Workflow owner header sticks above scrolling content without altering routes and controls',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const page=await (await send(env,crm+'?view=clients',{cookie})).text();
 assert.match(page,/header\{position:sticky;top:env\(safe-area-inset-top,0px\);z-index:4/);
 assert.match(page,/scroll-padding-top:calc\(54px \+ env\(safe-area-inset-top,0px\)\)/);
 assert.match(page,/<header><a class="dr-return" href="\/admin\/plan"[^>]*>D<span>\|<\/span>R<\/a><form class="header-logout" method="post" action="\/admin\/plan"><button name="mode" value="logout">Abmelden<\/button><\/form><span class="workflow-brand">/);assert.match(page,/class="workflow-mark"[^>]*>W<span>\.<\/span>/);assert.match(page,/min-height:48px/);assert.match(page,/id="clientSearch"/);db.close();
});

test('Workflow orders and mixed customers follow live priority Neu, In Bearbeitung, Erledigt, historical cancelled',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 for(const [title,client,status,date] of [['Old active','A','active','2026-01-03'],['New order','B','new','2026-01-01'],['Done A','A','done','2026-01-04'],['Done C','C','done','2026-01-02'],['Old cancel','D','new','2026-01-05']]){
  assert.equal((await post(env,{...valid,title,client,status},{cookie})).status,303);
  db.prepare('UPDATE flowdesk_order SET updated_at=? WHERE title=?').run(date,title);
 }
 db.prepare("UPDATE flowdesk_order SET status='cancelled' WHERE title='Old cancel'").run();
 const read=async v=>(await send(env,crm+'?view='+v,{cookie})).text();
 const orderNames=html=>Array.from(html.matchAll(/<h3 class="order-title">([^<]+)<\/h3>/g),x=>x[1]);
 const clientNames=html=>Array.from(html.matchAll(/data-client-name>([^<]+)<\/strong>/g),x=>x[1]);
 assert.deepEqual(orderNames(await read('orders')),['New order','Old active','Done A','Done C','Old cancel']);
 assert.deepEqual(clientNames(await read('clients')),['B','A','C','D']);
 const row=db.prepare("SELECT id,revision FROM flowdesk_order WHERE title='Old active'").get();
 assert.equal((await post(env,{mode:'status',id:row.id,revision:String(row.revision),status:'new'},{cookie})).status,303);
 assert.deepEqual(orderNames(await read('orders')),['Old active','New order','Done A','Done C','Old cancel']);
 assert.deepEqual(clientNames(await read('clients')),['A','B','C','D']);
 assert.equal((await post(env,{mode:'status',id:row.id,revision:String(row.revision+1),status:'done'},{cookie})).status,303);
 assert.deepEqual(orderNames(await read('orders')),['New order','Old active','Done A','Done C','Old cancel']);
 assert.deepEqual(clientNames(await read('clients')),['B','A','C','D']);db.close();
});

test('Workflow shows the authentic order number after customer and order name, preserving full search and CSV',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 assert.equal((await post(env,valid,{cookie})).status,303);
 const row=db.prepare('SELECT * FROM flowdesk_order').get();
 const page=await (await send(env,crm+'?view=orders&q='+row.id,{cookie})).text();
 assert.match(page,/1 von 1 Aufträgen/);
 assert.match(page,new RegExp('<strong class="client">Meyer &amp; Co\\.<\\/strong><h3 class="order-title">Design<\\/h3><span class="order-number" title="'+row.id+'" aria-label="Auftragsnummer: '+row.id+'">'+row.id+'<\\/span>'));
 assert.match(page,/\.order-number\{[^}]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis/);
 const exported=await (await send(env,crm+'/export',{cookie})).text();assert.match(exported,/"Auftragsnummer"/);assert.match(exported,new RegExp('"'+row.id+'"'));
 db.close();
});

test('Workflow customer active amounts use saturated gold with readable contrast and other status colors unchanged',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const page=await (await send(env,crm+'?view=clients',{cookie})).text();
 assert.match(page,/\.client-value\[data-value-status=active\]\{color:#926900\}/);
 assert.match(page,/\.client-value\[data-value-status=done\]\{color:#147b43\}/);
 const l=hex=>{const [r,g,b]=hex.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
 assert.ok((l('fff3ef')+.05)/(l('926900')+.05)>=4.5);
 db.close();
});

test('Workflow centers only the overview group and preserves order/customer independent task screens',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const get=async v=>(await send(env,crm+'?view='+v,{cookie})).text();
 const overview=await get('overview');assert.match(overview,/<div class="overview-group"><section class="metrics"[^>]*>[\s\S]*?Auftragsübersicht[\s\S]*?<\/section><\/div><p class="footer">/);
 assert.match(overview,/\.overview-group\{margin-block:auto;width:100%;flex:0 0 auto\}/);
 for(const v of ['orders','clients'])assert.doesNotMatch(await get(v),/<div class="overview-group">/);db.close();
});

test('Workflow wide and landscape shell reuses one accessible navigation without changing owner destinations',async()=>{
 const {env,db}=setup(),cookie=await getCookie(env);
 const page=await (await send(env,crm+'?view=clients',{cookie})).text();
 assert.match(page,/@media \(orientation:landscape\) and \(min-width:568px\),\(min-width:821px\)/);
 assert.match(page,/--workflow-side:clamp\(136px,24vw,230px\)/);
 assert.match(page,/\.tabs\{position:fixed;inset:0 auto 0 0;[^}]*overflow-y:auto/);
 assert.equal((page.match(/<nav class="tabs" aria-label="Workflow">/g)||[]).length,1);
 assert.match(page,/<a href="\/admin\/flowdesk\?view=clients" aria-current="page">Kunden<\/a>/);
 assert.match(page,/id="clientSearch"/);assert.doesNotMatch(page,/data-quick-status/);db.close();
});


test('protected Workflow portrait tab dock has full-perimeter feather and one safe inset, with unchanged owner session routing',async()=>{const {env,db}=setup(),cookie=await getCookie(env),page=await (await send(env,crm+'?view=clients',{cookie})).text();assert.match(page,/\.tabs\{position:fixed;inset:auto 0 0;.*calc\(2px \+ env\(safe-area-inset-bottom,0px\)\)/);assert.match(page,/\.tabs::before\{content:"";position:absolute;inset:-7px 0 0;pointer-events:none/);assert.match(page,/\.tabs a\{flex-direction:column;justify-content:center;min-height:44px;gap:1px;padding:2px 3px 3px/);assert.match(page,/prefers-reduced-transparency:reduce/);assert.match(page,/id="clientSearch"/);db.close();});
