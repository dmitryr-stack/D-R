// Private CRM. No sample data, no client-side persistence or public endpoints.
const PATH='/admin/flowdesk';
const STATUS={new:'Neu',active:'In Bearbeitung',waiting:'Wartet auf Rückmeldung',done:'Erledigt',cancelled:'Storniert'};
const ALLOWED=new Set(Object.keys(STATUS));
const EDITABLE=new Set(['new','active','waiting','done']);
const statusOptions=current=>Object.entries(STATUS).filter(([key])=>EDITABLE.has(key)||key===current);
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow'};
const policy="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const currency=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(n/100);
const idOK=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
const response=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const ordersURL=({q='',filter='',client=''}={})=>PATH+'?'+new URLSearchParams({view:'orders',...(q?{q}:{}),...(filter?{status:filter}:{}),...(client?{client}:{})});
const redirect=filters=>response(null,303,{Location:ordersURL(filters)});
const trim=s=>typeof s==='string'?s.trim().normalize('NFC'):'';
const normalized=s=>trim(s).toLocaleLowerCase('de-DE');
const filterText=s=>typeof s==='string'&&s.length<=100&&!/[\u0000-\u001f\u007f]/.test(s);
function viewFilters(url){const q=trim(url.searchParams.get('q')??''),filter=url.searchParams.get('status')??'',client=trim(url.searchParams.get('client')??'');return {q:filterText(q)?q:'',filter:ALLOWED.has(filter)?filter:'',client:filterText(client)?client:''};}
function matchesOrder(o,{q='',filter='',client=''}={}){return (!filter||o.status===filter)&&(!client||normalized(o.client)===normalized(client))&&(!q||[o.title,o.client,o.id].some(v=>normalized(v).includes(normalized(q))));}
export function normalizeOrder(body){
 if(!body||typeof body!=='object')return null;
 const title=trim(body.title),client=trim(body.client),amount=body.amount,status=body.status;
 const safe=s=>s.length>0&&s.length<=100&&!/[\u0000-\u001f\u007f]/.test(s);
 if(!safe(title)||!safe(client)||!ALLOWED.has(status)||typeof amount!=='string'||!/^(?:0|[1-9]\d{0,6})(?:[.,]\d{1,2})?$/.test(amount))return null;
 const [whole,fraction='']=amount.replace(',','.').split('.');
 const amount_cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(!Number.isSafeInteger(amount_cents)||amount_cents<0||amount_cents>100000000)return null;
 return {title,client,amount_cents,status};
}
function revision(v){return typeof v==='string'&&/^[1-9]\d{0,8}$/.test(v)?Number(v):null;}
async function rows(db,owner){
 return (await db.prepare('SELECT id,title,client,amount_cents,status,revision,updated_at FROM flowdesk_order WHERE owner_actor=? ORDER BY updated_at DESC,id DESC LIMIT 500').bind(owner).all()).results;
}
async function one(db,owner,id){
 if(!idOK(id))return null;
 return await db.prepare('SELECT id,title,client,amount_cents,status,revision,updated_at FROM flowdesk_order WHERE owner_actor=? AND id=?').bind(owner,id).first();
}
export async function flowdeskRoute(req,env,owner,parseForm){
 const url=new URL(req.url),p=url.pathname.replace(/\/$/,'');
 if(p===PATH+'/ui.js'){
  if(req.method!=='GET')return response('Methode nicht erlaubt.',405,{Allow:'GET'});
  return response(script,200,{'Content-Type':'text/javascript; charset=utf-8','Content-Security-Policy':policy});
 }
 if(p===PATH+'/export'){
  if(req.method!=='GET'&&req.method!=='POST')return response('Methode nicht erlaubt.',405,{Allow:'GET, POST'});
  let q='',status='',client='';
  if(req.method==='POST'){
   const parsed=await parseForm(req,env);if(parsed.error)return parsed.error;
   const body=parsed.body;
   if(Object.keys(body).some(k=>k!=='q'&&k!=='status'&&k!=='client'))return response('Ungültiger Filter.',422);
   q=trim(body.q??'');status=body.status??'';client=trim(body.client??'');
   if(!filterText(q)||!filterText(client)||(status!==''&&!ALLOWED.has(status)))return response('Ungültiger Filter.',422);
  }
  const list=(await rows(env.DB,owner)).filter(o=>matchesOrder(o,{q,filter:status,client}));
  return response(csv(list),200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="workflow-orders.csv"'});
 }
 if(p!==PATH)return response('Nicht gefunden.',404);
 if(req.method==='GET'){
  const list=await rows(env.DB,owner);
  const edit=url.searchParams.get('edit');
  if(edit!==null){
   const item=await one(env.DB,owner,edit);
   if(!item)return response('Nicht gefunden.',404);
   return screen(list,{edit:item,view:'orders'});
  }
  const newOrder=url.searchParams.get('new')==='1',view=newOrder?'orders':url.searchParams.get('view')==='clients'?'clients':url.searchParams.get('view')==='orders'?'orders':'overview';
  return screen(list,{newOrder,view,...viewFilters(url)});
 }
 if(req.method!=='POST')return response('Methode nicht erlaubt.',405,{Allow:'GET, POST'});
 const parsed=await parseForm(req,env);if(parsed.error)return parsed.error;
 const b=parsed.body,mode=b.mode;
 if(!['create','update','delete','status'].includes(mode))return response('Ungültige Aktion.',400);
 if(mode!=='create'&&(!idOK(b.id)||revision(b.revision)===null))return response('Ungültiger Auftrag.',422);
 const listError=async(message,status,edit=null,newOrder=false,draft=null)=>screen(await rows(env.DB,owner),{message,status,edit,newOrder,draft,view:'orders',...viewFilters(url)});
 if(mode==='status'){
  if(!EDITABLE.has(b.status)||Object.keys(b).some(k=>!['mode','id','revision','status'].includes(k)))return listError('Ungültiger Status.',422);
  const result=await env.DB.prepare('UPDATE flowdesk_order SET status=?,revision=revision+1,updated_at=? WHERE owner_actor=? AND id=? AND revision=? AND revision<999999999 RETURNING id').bind(b.status,new Date().toISOString(),owner,b.id,revision(b.revision)).first();
  if(!result)return listError('Auftrag wurde zwischenzeitlich geändert. Bitte erneut prüfen.',409);
  return redirect(viewFilters(url));
 }
 if(mode==='delete'){
  if(b.confirm!=='yes')return listError('Bitte bestätige das Löschen.',422,await one(env.DB,owner,b.id));
  const result=await env.DB.prepare('DELETE FROM flowdesk_order WHERE owner_actor=? AND id=? AND revision=? RETURNING id').bind(owner,b.id,revision(b.revision)).first();
  if(!result)return listError('Auftrag nicht verfügbar oder geändert. Bitte erneut öffnen.',409);
  return redirect();
 }
 const item=mode==='update'?await one(env.DB,owner,b.id):null;
 if(mode==='update'&&(!item||item.revision!==revision(b.revision)))return listError('Auftrag nicht verfügbar oder geändert. Bitte erneut öffnen.',409);
 const v=normalizeOrder(b);
 if(!v||(!EDITABLE.has(v.status)&&item?.status!==v.status))return listError('Bitte Titel, Kunde, Betrag und Status prüfen.',422,item,mode==='create',b);
 const now=new Date().toISOString();
 if(mode==='create'){
  const result=await env.DB.prepare('INSERT INTO flowdesk_order(owner_actor,id,title,client,amount_cents,status,revision,updated_at) SELECT ?,?,?,?,?,?,1,? WHERE (SELECT COUNT(*) FROM flowdesk_order WHERE owner_actor=?)<500 RETURNING id').bind(owner,crypto.randomUUID(),v.title,v.client,v.amount_cents,v.status,now,owner).first();
  if(!result)return listError('Maximal 500 Aufträge. Bitte exportiere und lösche nicht mehr benötigte Einträge.',409,null,true);
 }else{
  const result=await env.DB.prepare('UPDATE flowdesk_order SET title=?,client=?,amount_cents=?,status=?,revision=revision+1,updated_at=? WHERE owner_actor=? AND id=? AND revision=? AND revision<999999999 RETURNING id').bind(v.title,v.client,v.amount_cents,v.status,now,owner,b.id,revision(b.revision)).first();
  if(!result)return listError('Auftrag nicht verfügbar oder geändert. Bitte erneut öffnen.',409);
 }
 return redirect();
}
export function csv(list){
 // Prefix formula-capable cells incl. those hidden behind whitespace; quote every field.
 const cell=value=>{let s=String(value);if(/^\s*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 return '\ufeff'+[['Auftrag','Kunde','Betrag EUR','Status','Aktualisiert'],...list.map(v=>[v.title,v.client,(v.amount_cents/100).toFixed(2).replace('.',','),STATUS[v.status],v.updated_at])].map(r=>r.map(cell).join(';')).join('\r\n')+'\r\n';
}
const css='*{box-sizing:border-box}html{touch-action:pan-x pan-y pinch-zoom}body{margin:0;color:#142c39;background:radial-gradient(ellipse at 2% 2%,#f6dfd9,transparent 58%),linear-gradient(145deg,#fff8f4,#f2e8ec);font:500 1rem/1.5 system-ui;min-height:100dvh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}:focus-visible{outline:2px solid #146478;outline-offset:3px}a{color:#75312d}header,main{max-width:70rem;margin:auto;padding:16px clamp(14px,4vw,36px)}header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.brand{font-weight:850;font-size:1.6rem;letter-spacing:-.08em;background:linear-gradient(135deg,#763f82,#c05656,#e39756);background-clip:text;color:transparent}.private{font-size:.875rem;letter-spacing:.04em;color:#68413e}.toplinks{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.sub{color:#645657;margin:0}h1{font-size:clamp(2rem,6vw,3rem);line-height:1.04;letter-spacing:-.05em;margin:8px 0}h2{font-size:1.25rem;margin:0 0 8px}h3{margin:0;font-size:1.05rem}.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:22px}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.metric,.panel{border:1px solid #e8cfc8;border-radius:20px;background:#fffaf7;box-shadow:0 8px 22px #5320190b;padding:clamp(12px,3vw,24px);min-width:0}.metric small{display:block;color:#644747;font-size:.82rem}.metric strong{display:block;font-size:clamp(1.05rem,3.8vw,2.1rem);letter-spacing:-.045em;overflow-wrap:anywhere}.metric:last-child{background:linear-gradient(145deg,#833c37,#5e2e43);color:#fff;border:0}.metric:last-child small{color:#fff0eb}.metric:last-child strong{white-space:nowrap;overflow-wrap:normal;font-size:clamp(1rem,3.8vw,2.1rem)}.workflow{display:grid;gap:12px}.workflow-row{display:grid;grid-template-columns:minmax(0,9rem) minmax(0,1fr) auto;gap:12px;align-items:center}.workflow-row progress{width:100%;height:.65rem;accent-color:#87372e}.client-card{border-top:1px solid #eadbd7;padding:12px 0}.client-card summary{gap:12px;flex-wrap:wrap}.client-card summary span{flex:1;min-width:0;overflow-wrap:anywhere}.client-orders{list-style:none;padding:0;margin:6px 0 0}.client-orders li{padding:10px 0;border-top:1px solid #eadbd7}.client-orders .btn{width:100%;justify-content:space-between;text-align:left;gap:8px}.client-orders .btn span{overflow-wrap:anywhere}.client-orders .btn small{flex-shrink:0}.panel{margin-top:16px}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.tabs a,.btn,button{display:inline-flex;align-items:center;justify-content:center;text-decoration:none;min-height:44px;border:1px solid #dbc3bd;border-radius:10px;padding:8px 13px;background:#fff9f5;color:#75312d;font:700 1rem/1.2 system-ui;cursor:pointer}.primary,.tabs a[aria-current]{background:#87372e;color:#fff;border-color:#87372e}.toolbar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);gap:8px;margin:12px 0}input,select{width:100%;min-width:0;min-height:44px;border:1px solid #9c807c;border-radius:9px;background:#fff;color:#142c39;padding:9px;font:500 16px system-ui}.row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto minmax(0,.8fr) auto;align-items:center;gap:10px;padding:14px 0;border-top:1px solid #eadbd7}.row>*{min-width:0;overflow-wrap:anywhere}.edit{gap:6px}.row p{margin:0;color:#645657}.status-form{margin:0;min-width:0}.status-form select.tag{min-height:44px;font-size:16px;max-width:100%;padding:5px 24px 5px 8px;cursor:pointer}.tag{border-radius:20px;background:#f4e3dc;color:#71392f;padding:5px 9px;font-size:.875rem;text-align:center}.tag[data-status=done]{background:#e2eee4;color:#2e6241}.tag[data-status=cancelled]{background:#ece8e9;color:#61565a}.tag[data-status=waiting]{background:#e5e9f4;color:#40537f}.tag[data-status=active]{background:#faedd2;color:#775222}.empty{padding:28px 8px;text-align:center;color:#645657}.fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}label{display:grid;gap:5px;font-weight:650}form{margin:12px 0 0}.filter-chip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0}.filter-chip span{min-width:0;overflow-wrap:anywhere}.toolbar+.actions{margin-top:0;margin-bottom:12px}.actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:18px}.danger{color:#9e2525;background:#fff5f5}details summary{min-height:44px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;color:#75312d;font-weight:700}details label{display:flex;align-items:center}details input[type=checkbox]{width:22px}.note{padding:12px;border-radius:10px;background:#fce5d8}.clients .row{grid-template-columns:minmax(0,1fr) auto auto}.footer{color:#645657;text-align:center;font-size:.875rem;padding:16px 0 30px}[hidden]{display:none!important}@media(max-width:640px){.hero .primary{width:100%}.metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.metric{border-radius:13px;padding:12px 8px}.metric:last-child{grid-column:1/-1}.metric:last-child strong{font-size:clamp(1.05rem,5vw,1.8rem)}.row{grid-template-columns:minmax(0,1fr) auto;gap:6px}.row .client{grid-row:2}.row .status-form{justify-self:end;grid-row:2}.row .amount{grid-column:2;grid-row:1;text-align:right}.row .edit{grid-column:1/-1;justify-self:start;min-height:44px}.toolbar,.fields{grid-template-columns:1fr}.clients .row{grid-template-columns:minmax(0,1fr) auto}.clients .row .amount{grid-row:1}.tabs a{flex:1}.actions .primary{width:100%}}';
function form(item,draft){
 const edit=!!item;
 const field=(label,name,value,attrs)=>'<label>'+label+'<input name="'+name+'" value="'+esc(typeof draft?.[name]==='string'?draft[name].slice(0,100):value)+'" '+attrs+' required></label>';
 return '<section class="panel" aria-labelledby="editTitle"><h2 id="editTitle">'+(edit?'Auftrag bearbeiten':'Neuer Auftrag')+'</h2><form action="'+PATH+'" method="post"><input type="hidden" name="mode" value="'+(edit?'update':'create')+'">'+(edit?'<input type="hidden" name="id" value="'+esc(item.id)+'"><input type="hidden" name="revision" value="'+item.revision+'">':'')+'<div class="fields">'+field('Auftrag','title',item?.title??'','maxlength="100"')+field('Kunde','client',item?.client??'','maxlength="100"')+field('Betrag (€)','amount',edit?(item.amount_cents/100).toFixed(2):'','inputmode="decimal" maxlength="10"')+'<label>Status<select name="status">'+statusOptions(item?.status).map(([v,label])=>'<option value="'+v+'"'+((draft?.status??item?.status)===v?' selected':'')+'>'+label+'</option>').join('')+'</select></label></div><div class="actions"><button class="primary" type="submit">Speichern</button><a class="btn" href="'+PATH+'?view=orders">Abbrechen</a></div></form>'+(edit?'<details><summary>Auftrag löschen</summary><form method="post" action="'+PATH+'"><input type="hidden" name="mode" value="delete"><input type="hidden" name="id" value="'+esc(item.id)+'"><input type="hidden" name="revision" value="'+item.revision+'"><label><input type="checkbox" name="confirm" value="yes" required> Dauerhaft löschen</label><div class="actions"><button class="danger" type="submit">Löschen</button></div></form></details>':'')+'</section>';
}
function quickStatus(o,filters){
 return '<form class="status-form" action="'+esc(ordersURL(filters))+'" method="post"><input type="hidden" name="mode" value="status"><input type="hidden" name="id" value="'+esc(o.id)+'"><input type="hidden" name="revision" value="'+o.revision+'"><select class="tag" data-quick-status data-status="'+esc(o.status)+'" name="status" aria-label="Status ändern: '+esc(o.title)+'">'+statusOptions(o.status).map(([key,label])=>'<option value="'+key+'"'+(key===o.status?' selected':'')+'>'+label+'</option>').join('')+'</select><noscript><button type="submit">Status speichern</button></noscript></form>';
}
function screen(list,{view='overview',message='',status=200,edit=null,newOrder=false,draft=null,q='',filter='',client=''}={}){
 const completed=list.filter(o=>o.status==='done').length,active=list.filter(o=>['new','active','waiting'].includes(o.status)).length;
 const total=list.filter(o=>o.status!=='cancelled').reduce((n,o)=>n+o.amount_cents,0);
 const map=new Map();
 for(const o of list){const key=o.client.toLocaleLowerCase('de-DE');const v=map.get(key)||{label:o.client,count:0,open:0,done:0,orders:[]};v.count++;v.orders.push(o);if(['new','active','waiting'].includes(o.status))v.open++;if(['done','cancelled'].includes(o.status))v.done++;map.set(key,v);}
 const nav=[['overview','Übersicht'],['orders','Aufträge'],['clients','Kunden']].map(([key,label])=>'<a href="'+PATH+(key==='overview'?'':'?view='+key)+'"'+(view===key?' aria-current="page"':'')+'>'+label+'</a>').join('');
 const metrics='<section class="metrics" aria-label="Kennzahlen"><div class="metric"><small>Offen</small><strong>'+active+'</strong></div><div class="metric"><small>Erledigt</small><strong>'+completed+'</strong></div><div class="metric"><small>Auftragswert</small><strong>'+currency(total)+'</strong><small>Ohne stornierte Aufträge</small></div></section>';
 const overview=view==='overview'?metrics+'<section class="panel" aria-labelledby="workflowTitle"><h2 id="workflowTitle">Auftragsübersicht</h2><p class="sub">Verteilung nach aktuellem Status</p><div class="workflow">'+Object.entries(STATUS).filter(([key])=>EDITABLE.has(key)||list.some(o=>o.status===key)).map(([key,name])=>{const n=list.filter(o=>o.status===key).length;return '<div class="workflow-row"><span>'+name+'</span><progress max="'+Math.max(list.length,1)+'" value="'+n+'" aria-label="'+name+'"></progress><strong>'+n+'</strong></div>';}).join('')+'</div>'+(!list.length?'<p class="empty">Keine Aufträge erfasst.</p>':'')+'</section>':'';
 const filters={q,filter,client},matches=o=>matchesOrder(o,filters);
 const visibleCount=list.filter(matches).length;
 const listHtml=view==='orders'?'<section class="panel" aria-labelledby="ordersTitle"><h2 id="ordersTitle">Aufträge</h2><p class="sub" id="count" aria-live="polite">'+visibleCount+' von '+list.length+' Aufträgen</p><form class="toolbar" action="'+PATH+'/export" method="post" id="exportFilters"><input type="hidden" name="client" id="clientFilter" value="'+esc(client)+'"><input id="search" name="q" value="'+esc(q)+'" maxlength="100" type="search" aria-label="Auftrag oder Kunde suchen" placeholder="Auftrag oder Kunde suchen" autocomplete="off"><select id="filter" name="status" aria-label="Status filtern"><option value="">Alle Status</option>'+Object.entries(STATUS).filter(([key])=>EDITABLE.has(key)||list.some(o=>o.status===key)||key===filter).map(([key,name])=>'<option value="'+key+'"'+(key===filter?' selected':'')+'>'+name+'</option>').join('')+'</select></form><div class="filter-chip" id="clientChip"'+(client?'':' hidden')+'><span>Kunde: <b>'+esc(client)+'</b></span><a class="btn" id="clearClient" href="'+esc(ordersURL({q,filter}))+'">Alle Kunden</a></div><div class="filter-chip" id="searchChip"'+(q?'':' hidden')+'><span>Suche: <b id="searchLabel">'+esc(q)+'</b></span><a class="btn" id="clearSearch" href="'+esc(ordersURL({filter,client}))+'">Suche löschen</a></div><div class="actions"><button class="btn" type="submit" form="exportFilters">Gefilterte Aufträge als CSV exportieren</button></div><div id="rows">'+list.map(o=>'<article class="row" data-order data-id="'+esc(o.id)+'" data-status="'+esc(o.status)+'"'+(matches(o)?'':' hidden')+'><h3>'+esc(o.title)+'</h3><p class="client">'+esc(o.client)+'</p>'+quickStatus(o,filters)+'<strong class="amount">'+currency(o.amount_cents)+'</strong><a class="btn edit" href="'+PATH+'?edit='+esc(o.id)+'" aria-label="Auftrag bearbeiten: '+esc(o.title)+'">Bearbeiten</a></article>').join('')+'</div><p class="empty" id="empty"'+(visibleCount?' hidden':'')+'>Keine Aufträge gefunden.</p></section>':'';
 const clients=view==='clients'?'<section class="panel clients"><h2>Kunden</h2><p class="sub">Kunden aus deinen Aufträgen. Öffne einen Kunden, um einzelne Aufträge anzusehen. Geschlossen: erledigte und stornierte Aufträge.</p><label>Kunden suchen<input type="search" id="clientSearch" autocomplete="off" maxlength="100" placeholder="Kundenname"></label><p class="sub" id="clientCount" aria-live="polite">'+map.size+' Kunden</p>'+Array.from(map.values()).map(c=>'<details class="client-card" data-client><summary><span data-client-name>'+esc(c.label)+'</span><small>'+c.count+(c.count===1?' Auftrag':' Aufträge')+' · '+c.open+' offen · '+c.done+' geschlossen</small></summary><a class="btn" href="'+esc(ordersURL({client:c.label}))+'">Alle Aufträge dieses Kunden</a><ul class="client-orders">'+c.orders.map(o=>'<li><a class="btn" href="'+PATH+'?view=orders&amp;q='+encodeURIComponent(o.id)+'"><span>'+esc(o.title)+'</span><small>'+STATUS[o.status]+'</small></a></li>').join('')+'</ul></details>').join('')+'<p class="empty" id="clientEmpty"'+(map.size?' hidden':'')+'>Keine Kunden gefunden.</p></section>':'';
 const title={overview:'Alles im Blick.',orders:'Deine Aufträge.',clients:'Deine Kunden.'}[view];
 const subtitle={overview:'Aufträge und Ergebnisse auf einen Blick.',orders:'Aufträge vom Erstkontakt bis zum Abschluss verwalten.',clients:'Kunden und zugehörige Aufträge an einem Ort.'}[view];
 return response('<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>Workflow · D | R</title><style>'+css+'</style><script defer src="'+PATH+'/ui.js"></script></head><body><header><span class="brand">D | R</span><span class="private">Workflow · Privat</span><div class="toplinks"><a class="btn" href="/admin/plan">Administration</a><form method="post" action="/admin/plan"><button name="mode" value="logout">Abmelden</button></form></div></header><main><section class="hero"><div><p class="private">INTERNER ARBEITSBEREICH · NUR INHABER</p><h1>'+title+'</h1><p class="sub">'+subtitle+'</p></div>'+(view==='orders'&&!edit&&!newOrder?'<a class="btn primary" href="'+PATH+'?new=1">＋ Neuer Auftrag</a>':'')+'</section><nav class="tabs" aria-label="Workflow">'+nav+'</nav>'+(message?'<p role="alert" class="note">'+esc(message)+'</p>':'')+(view==='orders'?((edit||newOrder?form(edit,draft):'')+listHtml):view==='clients'?clients:overview)+'<p class="footer">D | R · Workflow · Keine öffentliche Datenfreigabe</p></main>'+'</body></html>',status,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':policy});
}
const script="(()=>{document.querySelector('.tabs a[aria-current=page]')?.addEventListener('click',e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)e.preventDefault()});document.addEventListener('pointerdown',e=>{if(!e.target.closest('input,textarea,select,label,[contenteditable=true]')&&document.activeElement?.matches('input,textarea'))document.activeElement.blur()});document.addEventListener('change',e=>{if(e.target.matches?.('[data-quick-status]')&&e.target.value!==e.target.dataset.status){const q=document.querySelector('#search')?.value.trim()||'',status=document.querySelector('#filter')?.value||'',client=document.querySelector('#clientFilter')?.value||'';e.target.form.action='/admin/flowdesk?'+new URLSearchParams({view:'orders',...(q?{q}:{}),...(status?{status}:{}),...(client?{client}:{})});e.target.form.requestSubmit()}});const search=document.querySelector('#search'),filter=document.querySelector('#filter'),rows=[...document.querySelectorAll('[data-order]')];const clientSearch=document.querySelector('#clientSearch');if(clientSearch){const clients=[...document.querySelectorAll('[data-client]')];clientSearch.addEventListener('input',()=>{const q=clientSearch.value.trim().normalize('NFC').toLocaleLowerCase('de-DE');let n=0;for(const c of clients){c.hidden=!c.querySelector('[data-client-name]').textContent.normalize('NFC').toLocaleLowerCase('de-DE').includes(q);if(!c.hidden)n++}document.querySelector('#clientCount').textContent=n+' von '+clients.length+' Kunden';document.querySelector('#clientEmpty').hidden=n!==0})}if(!search||!filter)return;const client=document.querySelector('#clientFilter'),clientChip=document.querySelector('#clientChip'),searchChip=document.querySelector('#searchChip'),searchLabel=document.querySelector('#searchLabel');const update=()=>{const c=(client?.value||'').trim().normalize('NFC').toLocaleLowerCase('de-DE');if(clientChip)clientChip.hidden=!c;if(searchChip)searchChip.hidden=!search.value.trim();if(searchLabel)searchLabel.textContent=search.value.trim();const q=search.value.trim().normalize('NFC').toLocaleLowerCase('de-DE');let n=0;for(const row of rows){const match=(!filter.value||row.dataset.status===filter.value)&&(!c||row.querySelector('.client').textContent.trim().normalize('NFC').toLocaleLowerCase('de-DE')===c)&&(!q||[row.querySelector('h3').textContent,row.querySelector('.client').textContent,row.dataset.id].some(v=>v.normalize('NFC').toLocaleLowerCase('de-DE').includes(q)));row.hidden=!match;if(match)n++}document.querySelector('#count').textContent=n+' von '+rows.length+' Aufträgen';document.querySelector('#empty').hidden=n!==0};search.addEventListener('input',update);filter.addEventListener('change',update);document.querySelector('#clearClient')?.addEventListener('click',e=>{e.preventDefault();client.value='';update()});document.querySelector('#clearSearch')?.addEventListener('click',e=>{e.preventDefault();search.value='';update()});})();";
