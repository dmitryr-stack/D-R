import {savedVersions,savedVersion,historyView,decode} from './history.mjs';
import {cases,defaults,normalize} from './pilot-model.mjs';
import {flowdeskRoute} from './flowdesk.mjs';

const names={plan:'Belegungsplan',salon:'THE SALON',fresh:'Fresh Bites & Coffee',dance:'DANCE4YOU'};
const paths={plan:'/belegungsplan/',salon:'/the-salon/',fresh:'/freshbites/',dance:'/dance4you/'};
const envNames={plan:'DR_ADMIN_PLAN_EMAIL',salon:'DR_ADMIN_SALON_EMAIL',fresh:'DR_ADMIN_FRESH_EMAIL',dance:'DR_ADMIN_DANCE_EMAIL'};
const email=s=>String(s||'').trim().toLowerCase();
// These headers are platform assertions, not a credential. Enable only behind an
// independently verified Sites ingress that removes caller-supplied identity headers.
function identity(req,env){
 if(env.DR_ADMIN_AUTH_MODE!=='sites-ingress'||!env.DR_SITE_ORIGIN||new URL(req.url).origin!==env.DR_SITE_ORIGIN)return null;
 const id=req.headers.get('oai-authenticated-user-id'),who=email(req.headers.get('oai-authenticated-user-email'));
 return id&&id.length<=256&&who.length<=254&&/^[^\s,@]+@[^\s,@]+$/.test(who)?{id,who}:null;
}
function mayEdit(who,key,env){return !!who&&[env.DR_PILOT_OWNER_EMAIL,env[envNames[key]]].some(v=>email(v)===who.who&&email(v)!=='');}
const secure={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(data,status=200)=>Response.json(data,{status,headers:secure});
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
function validDate(s){if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return false;const t=Date.parse(s+'T12:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s;}
const extraDate={name:'date',label:'Datum',type:'date'};
function fields(key){
 const cfg=cases[key].fields;
 if(key==='plan')return [extraDate,...cfg.filter(f=>f.name!=='day')];
 if(key==='fresh')return cfg.filter(f=>f.name!=='chosen');
 return cfg;
}
function baseline(key){return {...defaults(cases[key]),...(key==='plan'?{date:day()}:{} )};}
function filter(key,v){return Object.fromEntries(fields(key).map(f=>[f.name,v[f.name]]));}
export function normalizeProject(key,input){
 if(!Object.hasOwn(names,key)||!input||typeof input!=='object')return null;
 const v=normalize(cases[key],{...baseline(key),...filter(key,input)});
 if(!v||cases[key].valid(v))return null;
 if(key==='plan'){
  if(!validDate(input.date))return null;
  const d=new Date(input.date+'T12:00Z').getUTCDay();
  if(d<1||d>5||v.start<'08:00'||v.end>'15:00')return null;
  v.date=input.date;
 }
 return filter(key,v);
}
function ownerFlowdeskCard(enabled){
 return enabled?'<a class="flowdesk-entry" href="/admin/flowdesk"><span><small>PRIVATER ARBEITSBEREICH</small><strong>Workflow</strong><span>Aufträge, Kunden und Ergebnisse verwalten.</span></span><b>Öffnen ›</b></a>':'';
}
function editorHeader(key,state,back=paths[key]){
 const action='/admin/'+key;
 return `<header class="editor-header"><a class="editor-back" href="${esc(back)}" aria-label="Zurück zum Projekt">‹</a><div class="editor-brand"><h1>${esc(names[key])}</h1><small>${state.revision?`Stand ${state.revision} · gespeichert`:'Originaldaten'}</small></div><details class="editor-menu"><summary aria-label="Weitere Aktionen">⋯</summary><div class="editor-menu-panel"><a href="?verlauf=1">Verlauf</a><form method="post" action="${action}"><button type="submit" class="secondary" name="mode" value="logout">Abmelden</button></form>${state.data?`<details class="editor-reset"><summary>Originaldaten</summary><form method="post" action="${action}"><input type="hidden" name="revision" value="${state.revision}"><button type="submit" class="secondary" name="mode" value="reset">Alle Originaldaten laden</button></form></details>`:''}</div></details></header>`;
}
function ui(title,content,status=200,savedKey,editor=''){
 const editorKey=Object.keys(names).find(key=>title.endsWith(names[key]));
 return new Response(`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/assets/app-scale.css?v=3"><script defer src="/assets/app-scale.js?v=3"></script><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · D | R</title><style>
 *{box-sizing:border-box}body{margin:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);color:#142c39;font:500 1rem/1.5 system-ui;background:radial-gradient(ellipse at 10% 1%,#f6dfd9,transparent 65%),linear-gradient(145deg,#fff8f4,#f7e9e9);min-height:100vh}a{color:#174a60}header,main{width:min(100% - 28px,54rem);margin-inline:auto}header{padding:14px 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}header a{color:#75312d}main{padding:clamp(16px,4vw,36px);background:#fffaf7;border-radius:20px;margin-block:8px 36px}h1{line-height:1.04;letter-spacing:-.04em;font-size:clamp(1.4rem,4vw,2rem);margin:0 0 10px}.field{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:10px}label{display:grid;gap:4px;font-weight:650}input,select,textarea,button{font:inherit;min-height:44px;padding:7px 10px;border:1px solid #728e96;border-radius:8px;color:inherit;background:#fff;min-width:0}button{background:#87372e;color:#fff;cursor:pointer}button.secondary{color:#173d50;background:#fff}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #146478;outline-offset:3px}.statusline{margin:0 0 16px}@media(max-width:650px){.primary-save{position:sticky;z-index:2;bottom:env(safe-area-inset-bottom,0px);padding:10px 0;background:#fff8f4fa}.primary-save button{width:100%}}.version-list{list-style:none;padding:0;display:grid;gap:8px}.version-list li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px;background:#fff2ec;border-radius:10px}.version-list small{display:block;color:#62463f}.version-list a{min-height:44px;display:inline-flex;align-items:center;padding:0 8px}.day-settings{margin-top:12px}.day-settings summary{min-height:44px;padding:8px 0;cursor:pointer;font-weight:700}.day-apply{display:flex;align-items:center;margin-bottom:8px}.day-apply input{min-height:auto;width:20px;height:20px;margin:6px}.guide-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.guide-tabs a{min-height:44px;border-radius:8px;padding:9px 12px;background:#f8e9e5;color:#682a24}.guide-tabs a[aria-current]{background:#87372e;color:#fff}.guide-section{background:#fff7f4;padding:clamp(10px,2.4vw,20px);border-radius:14px;margin:12px 0}.opening-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px}.opening-day{min-inline-size:0;border:1px solid #e6cdc7;border-radius:8px}.opening-day .field{grid-template-columns:repeat(2,minmax(0,1fr))}.opening-day input{width:100%;padding-inline:4px}.guide-section h2{margin:0 0 12px;font-size:1.13rem}.guide-date{display:flex;align-items:end;gap:8px;flex-wrap:wrap;margin-bottom:12px}.actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.note{background:#deeae7;padding:10px 12px;border-radius:8px}.error{background:#fce5d8}
 .editor-header{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;padding:8px 0}
 .editor-header h1{text-align:center;margin:0;font-size:clamp(1.02rem,4vw,1.42rem);overflow-wrap:anywhere}
 .editor-back,.editor-menu>summary{display:grid;place-items:center;min-height:44px;border:1px solid #e6cdc7;border-radius:10px;background:#fff7f4;color:#75312d;text-decoration:none;font-size:1.55rem}
 .editor-menu{position:relative;z-index:5}.editor-menu summary{cursor:pointer;list-style:none}.editor-menu summary::-webkit-details-marker{display:none}
 .editor-menu-panel{position:absolute;inset:calc(100% + 6px) 0 auto auto;width:min(14rem,80vw);padding:8px;background:#fffaf7;border:1px solid #e6cdc7;border-radius:12px;box-shadow:0 10px 24px #53201924}
 .editor-menu-panel a,.editor-menu-panel button,.editor-reset summary{display:flex;align-items:center;min-height:44px;width:100%;padding:6px 10px;text-align:left;border:0;border-radius:7px}.editor-menu-panel a:hover,.editor-menu-panel button:hover{background:#f3e0da}
 .editor-menu summary:focus-visible,.compact-panel summary:focus-visible,.saved-days summary:focus-visible{outline:2px solid #146478;outline-offset:3px}
 .editor-main{margin-top:0}.editor-main .guide-section{margin:8px 0}.editor-main .guide-section h2{margin-bottom:6px}
 .compact-panel>summary,.saved-days>summary{padding:7px 0;min-height:44px;cursor:pointer;font-weight:700}.past-pages{align-items:center;justify-content:space-between}.past-pages span{font-size:.875rem;color:#62463f}
 .venue-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:#f8e9e5;border-radius:12px;margin:0 0 8px}
 .venue-tabs a{display:grid;place-items:center;min-height:44px;text-align:center;padding:4px 2px;color:#682a24;font-size:clamp(.72rem,3.2vw,.92rem);font-weight:700;line-height:1.12;text-decoration:none;border-radius:8px;overflow-wrap:anywhere}
 .venue-tabs a[aria-current]{background:#87372e;color:#fff}.guide-date.compact-date{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;margin-bottom:8px}
 .editor-main textarea{width:100%;min-height:56px;resize:vertical}.compact-note{display:grid}
 @media(max-width:650px){
 body.admin-app{background:#fffaf7;min-height:100dvh}.editor-header,.editor-main{width:100%;margin-inline:0;padding-inline:12px}
 .editor-header{background:linear-gradient(180deg,#f6dfd9,#fffaf7);position:sticky;top:env(safe-area-inset-top,0px);z-index:4}
 .editor-main{padding-block:4px 12px;margin-bottom:0;border-radius:0}.editor-main .guide-section{padding:8px 10px}
 .editor-main label{font-size:.84rem;line-height:1.22}.editor-main input:not([type=checkbox]),.editor-main select,.editor-main textarea{font-size:16px;width:100%;padding:5px 6px}
 .editor-main .field{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.hours-fields>label:first-child{grid-column:1/-1}
 .editor-main .actions{margin-top:6px}.editor-main .primary-save{bottom:0;padding:5px 0 calc(5px + env(safe-area-inset-bottom,0px))}
 .opening-grid{grid-template-columns:minmax(0,1fr)}.editor-main .note{margin:0 0 8px}
 }
 </style><link rel="stylesheet" href="/assets/admin-theme.css?v=188-hero-1"></head>
 <body${editor?` class="admin-app" data-editor-project="${esc(editorKey??'')}"`:''}>${savedKey?`<script defer src="/assets/admin-saved.js?v=1" data-project="${esc(savedKey)}"></script>`:""}${editor||'<header><a href="/pilot">D | R</a><a href="/">Projekte</a></header>'}<main${editor?' class="editor-main"':''}>${editor?'':`<h1>${esc(title)}</h1>`}${content}</main></body></html>`,{status,headers:{...secure,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
const signin=path=>'/signin-with-chatgpt?return_to='+encodeURIComponent(path);
async function read(env,key){
 const found=await env.DB.prepare('SELECT revision,data,updated_at FROM pilot_project_config WHERE project=?').bind(key).first();
 return {revision:found?.revision??0,data:found?.data?JSON.parse(found.data):null,updatedAt:found?.updated_at??null};
}
async function write(env,key,data,revision){
 const value=data===null?null:JSON.stringify(data), now=new Date().toISOString();
 const sql=revision===0?'INSERT INTO pilot_project_config(project,revision,data,updated_at) VALUES(?,1,?,?) ON CONFLICT(project) DO NOTHING RETURNING revision':'UPDATE pilot_project_config SET data=?, updated_at=?, revision=revision+1 WHERE project=? AND revision=? RETURNING revision';
 return await env.DB.prepare(sql).bind(...(revision===0?[key,value,now]:[value,now,key,revision])).first();
}

const openingLabels={mon:'Montag',tue:'Dienstag',wed:'Mittwoch',thu:'Donnerstag',fri:'Freitag',sat:'Samstag',sun:'Sonntag'};
function editOpening(key,state,attempt=null){
 if(!['salon','fresh'].includes(key))return '';
 const p='/admin/'+key,defaults=state.data?.opening??{};
 const row=([day,label])=>{
  const fallback=key==='fresh'?(day==='sun'?{open:'09:00',close:'14:30'}:{open:'12:00',close:'20:00'}):{};
  const v=attempt?{open:attempt[day+'_open'],close:attempt[day+'_close']}:Object.hasOwn(defaults,day)?(defaults[day]??{}):fallback;
  return `<fieldset class="opening-day"><legend>${label}</legend><div class="field"><label>Öffnet<input type="time" name="${day}_open" value="${esc(v.open)}"></label><label>Schließt<input type="time" name="${day}_close" value="${esc(v.close)}"></label></div></fieldset>`;
 };
 return `<details class="guide-section compact-panel" id="oeffnung"${attempt?' open':''}><summary>Öffnungszeiten</summary><p class="statusline">Die Angaben ersetzen öffentlich alle sieben Wochentage. Beide Felder leer = geschlossen.</p><form method="post" action="${p}"><input type="hidden" name="revision" value="${state.revision}"><div class="opening-grid">${Object.entries(openingLabels).map(row).join('')}</div><div class="actions"><button name="mode" value="save-opening">Speichern</button>${state.data?.opening?'<button name="mode" value="reset-opening" class="secondary">Zeiten zurücksetzen</button>':''}</div></form></details>`;
}
function openingValues(body){
 const days={};
 for(const day of Object.keys(openingLabels)){
  const open=body[day+'_open'],close=body[day+'_close'],time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if(open===''&&close===''){days[day]=null;continue;}
  if(!time.test(open)||!time.test(close)||open>=close)return null;
  days[day]={open,close};
 }
 return days;
}
const sectionNames={plan:'Belegung',salon:'Leistung & Preis',fresh:'Angebot & Preis',dance:'Kurs & Plätze'};
function editFields(list,v,required=true){
 return list.map(f=>{
  const name=esc(f.name),type=esc(f.type),value=esc(v[f.name]),label=esc(f.label);
  const attrs=['min','max','step','maxLength'].filter(k=>f[k]!==undefined).map(k=>` ${k}="${esc(f[k])}"`).join('');
  return `<label>${label}${f.options?`<select name="${name}">${f.options.map(x=>`<option value="${esc(x)}"${String(v[f.name])===x?' selected':''}>${esc(f.display?.[x]??x)}</option>`).join('')}</select>`:`<input ${required?'required ':''}type="${type}" name="${name}" value="${value}"${attrs}>`}</label>`;
 }).join('');
}
// Bounded navigation over existing historical entries; reading a page never changes data.
export function datedPickerPages(overrides,date,requestedPage=null,today=day()){
 const dates=Object.keys(overrides).filter(validDate).sort(),upcoming=dates.filter(d=>d>=today),past=dates.filter(d=>d<today).reverse(),size=14;
 const pages=Math.max(1,Math.ceil(past.length/size)),selected=past.indexOf(date),preferred=selected>=0?Math.floor(selected/size)+1:1;
 const parsed=typeof requestedPage==='string'&&/^[1-9]\d{0,5}$/.test(requestedPage)?Number(requestedPage):preferred, page=Math.max(1,Math.min(pages,parsed));
 let near=upcoming.slice(0,size);if(upcoming.includes(date)&&!near.includes(date))near=[...near.slice(0,size-1),date].sort();
 return {total:dates.length,upcomingCount:upcoming.length,pastCount:past.length,upcoming:near,past:past.slice((page-1)*size,page*size),page,pages,openPast:selected>=0||typeof requestedPage==='string'};
}
function datedEditor(key,state,date,p,input,pastPage=null){
 const overrides=state.data?.dated??{}, slot=overrides[date];
 const editing=input?.mode==='dated-save';
 const values={...baseline(key),...state.data,...slot?.settings,...(editing?input:null)};
 const active=editing?input.apply==='yes':Boolean(slot?.settings);
 const fieldsForDate=fields(key).filter(f=>!['date',...(key==='dance'?['day']:[])].includes(f.name));
 const note=editing?input.note:slot?.note;
 const pages=datedPickerPages(overrides,date,pastPage);
 const marks=(list)=>list.map(d=>`<a href="?date=${d}#termin" ${d===date?'aria-current="page"':''}>${d.split('-').reverse().join('.')}</a>`).join('');
 const pageLink=(number,label)=>`<a href="?date=${date}&amp;past_page=${number}#termin">${label}</a>`;
 const historyNavigation=pages.pages>1?`<nav class="guide-tabs past-pages" aria-label="Vergangene Tage">${pages.page>1?pageLink(pages.page-1,'Zurück'):''}<span>Seite ${pages.page} von ${pages.pages}</span>${pages.page<pages.pages?pageLink(pages.page+1,'Weiter'):''}</nav>`:'';
 return `<section class="guide-section" id="termin"><h2>Änderungen für ein Datum</h2>
  <form method="get" action="${p}#termin" class="guide-date compact-date"><label>Datum<input type="date" name="date" value="${date}" min="2000-01-01" max="2099-12-31" required></label><button class="secondary">Datum öffnen</button></form>
  ${pages.upcomingCount?`<details class="saved-days"><summary>Aktuelle und zukünftige Tage (${pages.upcomingCount})</summary><p class="statusline">Die nächsten Tage zuerst. Weitere Termine über das Datum öffnen.</p><div class="guide-tabs">${marks(pages.upcoming)}</div></details>`:''}
  ${pages.pastCount?`<details class="saved-days"${pages.openPast?' open':''}><summary>Vergangene Tage (${pages.pastCount})</summary><div class="guide-tabs">${marks(pages.past)}</div>${historyNavigation}</details>`:''}
  <form method="post" action="${p}"><input type="hidden" name="revision" value="${state.revision}"><input type="hidden" name="date" value="${date}">
   <label>Öffentlicher Hinweis<textarea name="note" rows="2" maxlength="350" aria-describedby="public-note-help">${esc(note??'')}</textarea></label><small id="public-note-help">Für alle Besucher sichtbar. Keine Namen, Kontaktdaten oder internen Informationen eintragen.</small>
   <details class="day-settings"${active?' open':''}><summary>${sectionNames[key]}</summary><label class="day-apply"><input type="checkbox" name="apply" value="yes"${active?' checked':''}>Für dieses Datum übernehmen</label>
   <div class="field">${editFields(fieldsForDate,values,false)}</div></details><div class="actions primary-save"><button type="submit" name="mode" value="dated-save">Speichern</button></div>
  </form>
  ${slot?`<form method="post" action="${p}" class="actions"><input type="hidden" name="revision" value="${state.revision}"><input type="hidden" name="date" value="${date}"><button type="submit" class="secondary" name="mode" value="dated-reset">Datum zurücksetzen</button></form>`:''}
 </section>`;
}
function editView(key,state,message='',error=false,input=null,status=200,selectedDate=null,flowdesk=false,pastPage=null){
 const p='/admin/'+key;const v={...baseline(key),...state.data,...(input?.mode==='publish'?input:null)};
 const label=sectionNames[key],date=validDate(selectedDate)?selectedDate:day();
 return ui('Admin · '+names[key],`${ownerFlowdeskCard(flowdesk)}${message?`<p role="status" class="note ${error?'error':''}">${esc(message)}</p>`:''}
 ${datedEditor(key,state,date,p,input,pastPage)}
 <details class="guide-section compact-panel" id="stamm"${input?.mode==='publish'?' open':''}><summary>${label} · Standard</summary><form method="post" action="${p}"><input type="hidden" name="revision" value="${state.revision}"><div class="field">${editFields(fields(key),v)}</div><div class="actions"><button type="submit" name="mode" value="publish">Speichern</button></div></form></details>${editOpening(key,state,input?.mode==='save-opening'?input:null)}`,status,message==='Gespeichert.'?key:undefined,editorHeader(key,state));
}
const MAX_UPCOMING_DATES=200,MAX_CONFIG_BYTES=512*1024;
const configBytes=value=>new TextEncoder().encode(JSON.stringify(value??null)).length;
// Keep explicit historical records: the planner also reads past dates.
export function datedChange(key,base,body,today=day()){
 if(!validDate(body.date))return {error:true};
 const all={...base?.dated};
 if(body.mode==='dated-reset')delete all[body.date];
 else{
  const note=typeof body.note==='string'?body.note.replace(/\r\n?/g,'\n').trim():null;
  if(note===null||note.length>350)return {error:true};
  let settings=null;
  if(body.apply==='yes'){
   const weekday=new Date(body.date+'T12:00Z').getUTCDay();
   const dayName=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][weekday];
   settings=normalizeProject(key,key==='dance'?{...body,day:dayName}:body);
   if(!settings)return {error:true};
  }
  if(note||settings){
   if(!Object.hasOwn(all,body.date)&&body.date>=today&&Object.keys(all).filter(d=>d>=today).length>=MAX_UPCOMING_DATES)return {error:'date-limit'};
   all[body.date]={note,...(settings?{settings}:{})};
  }else delete all[body.date];
 }
 const output={...base};if(Object.keys(all).length)output.dated=all;else delete output.dated;
 const data=Object.keys(output).length?output:null;
 if(configBytes(data)>MAX_CONFIG_BYTES&&configBytes(data)>configBytes(base))return {error:'storage-limit'};
 return {data};
}
const notFound=()=>new Response('Nicht gefunden.',{status:404,headers:secure});
const cookie='__Host-dr-pilot-admin';
const sessionTTL=6*60*60;
const cookieValue=(token,age)=>cookie+'='+token+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Strict';
const now=()=>Math.floor(Date.now()/1000);
const extractCookie=req=>req.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
const realOrigin=(req,env)=>!!env.DR_SITE_ORIGIN&&new URL(req.url).origin===env.DR_SITE_ORIGIN&&req.headers.get('Origin')===env.DR_SITE_ORIGIN;
const tokenHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
// A new high-entropy secret is mandatory; the legacy PIN is never accepted.
const liveSecretConfigured=env=>typeof env.DR_ADMIN_LIVE_SECRET==='string'&&/^[A-Za-z0-9_-]{24,128}$/.test(env.DR_ADMIN_LIVE_SECRET)&&new Set(env.DR_ADMIN_LIVE_SECRET).size>=12&&env.DR_ADMIN_LIVE_SECRET!==env.DR_PILOT_DEMO_PIN;
async function secretOK(b,env){
 if(!liveSecretConfigured(env)||typeof b.login!=='string'||b.login.trim().toLowerCase()!=='admin'||typeof b.secret!=='string'||b.secret.length>128)return false;
 const a=await tokenHash(b.secret),c=await tokenHash(env.DR_ADMIN_LIVE_SECRET);let mismatch=0;
 for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^c.charCodeAt(i);return mismatch===0;
}
// Record a fresh unpredictable generation on each observed credential change.
// Keep owner identity hashing unchanged; this epoch applies only to sessions.
async function credentialEpoch(env){
 const enabled=liveSecretConfigured(env);
 const fingerprint=await tokenHash(enabled?'DR/admin/credential/v1:'+env.DR_ADMIN_LIVE_SECRET:'DR/admin/credential/disabled');
 const existing=await env.DB.prepare('SELECT fingerprint,generation FROM pilot_admin_credential_epoch WHERE id=1').bind().first();
 if(existing?.fingerprint===fingerprint)return enabled?existing.generation:null;
 const generation=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 await env.DB.prepare('INSERT INTO pilot_admin_credential_epoch(id,fingerprint,generation) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET fingerprint=excluded.fingerprint,generation=excluded.generation WHERE fingerprint<>excluded.fingerprint').bind(fingerprint,generation).run();
 const current=await env.DB.prepare('SELECT generation FROM pilot_admin_credential_epoch WHERE id=1 AND fingerprint=?').bind(fingerprint).first();
 return enabled?current?.generation??null:null;
}
// Key the budget to the normalized, allowlisted email rather than a header ID.
// Version session scope to reject credentials issued by the earlier auth path.
const attemptActor=async who=>'v2:'+await tokenHash(who.who);
const sessionActor=async who=>'v2:'+await tokenHash(JSON.stringify([who.who,who.id]));
const credentialWindow=10*60;
// Reserve an attempt atomically before checking the credential; both login routes use
// the same durable identity budget, so switching projects cannot reset it.
async function reserveCredentialAttempt(env,who){
 const time=now();
 const row=await env.DB.prepare(`INSERT INTO pilot_admin_login_attempt(actor,attempts,expires) VALUES(?,1,?)
 ON CONFLICT(actor) DO UPDATE SET
 attempts=CASE WHEN expires<=? THEN 1 ELSE attempts+1 END,
 expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
 WHERE expires<=? OR attempts<5 RETURNING attempts`).bind(await attemptActor(who),time+credentialWindow,time,time,time).first();
 return !!row;
}
async function clearCredentialAttempts(env,who){
 await env.DB.prepare('DELETE FROM pilot_admin_login_attempt WHERE actor=? OR expires<=?').bind(await attemptActor(who),now()).run();
}
function limitedCredential(key,api){
 const response=api?json({error:'rate_limited'},429):ui('Pilot-Anmeldung · '+names[key],'<p role="status" class="note error">Zu viele Anmeldeversuche. Bitte warte 10 Minuten.</p><p><a href="/admin/'+key+'">Zurück zur Anmeldung</a></p>',429);
 response.headers.set('Retry-After',String(credentialWindow));return response;
}
const go=(path,token='',age=0)=>new Response(null,{status:303,headers:{...secure,Location:path,'Set-Cookie':cookieValue(token,age)}});
const error=(name,status)=>({error:json({error:name},status)});
function credentialView(key,wrong=false){
 return ui('Pilot-Anmeldung · '+names[key],`
 ${wrong?'<p role="status" class="note error">Benutzer oder Zugangsschlüssel stimmen nicht.</p>':''}
 <form action="/admin/${key}" method="post" autocomplete="off"><input type="hidden" name="mode" value="login">
 <div class="field"><label>Benutzername<input name="login" maxlength="24" autocomplete="off" required></label>
 <label>Zugangsschlüssel<input name="secret" type="password" minlength="24" maxlength="128" autocomplete="current-password" required></label></div>
 <div class="actions"><button type="submit">Anmelden</button></div></form>`,wrong?401:200);
}
async function formBody(req,env){
 if(!realOrigin(req,env))return error('origin',403);
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('content-type')||''))return error('format',415);
 if(Number(req.headers.get('content-length'))>8192)return error('size',413);
 const reader=req.body?.getReader();if(!reader)return error('body',400);
 const decoder=new TextDecoder();let raw='',size=0;
 for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return error('size',413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
 const fields=new URLSearchParams(raw),body=Object.create(null);
 for(const [key,value] of fields){if(Object.hasOwn(body,key))return error('duplicate_field',400);body[key]=value;}
 return {body};
}
async function hasSession(req,env,who){
 const generation=await credentialEpoch(env);
 if(!generation)return false;
 const tok=extractCookie(req);
 if(!/^[a-f0-9]{64}$/.test(tok))return false;
 return !!await env.DB.prepare('SELECT 1 FROM pilot_admin_session WHERE token_hash=? AND actor=? AND expires>? AND credential_epoch=? AND credential_epoch=(SELECT generation FROM pilot_admin_credential_epoch WHERE id=1)').bind(await tokenHash(tok),await sessionActor(who),now(),generation).first();
}
async function openSession(env,who){
 const generation=await credentialEpoch(env);if(!generation)throw Error('Authentication unavailable');
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 await env.DB.prepare('DELETE FROM pilot_admin_session WHERE expires<=?').bind(now()).run();
 await env.DB.prepare('INSERT INTO pilot_admin_session(token_hash,actor,expires,credential_epoch) VALUES(?,?,?,?)').bind(await tokenHash(token),await sessionActor(who),now()+sessionTTL,generation).run();
 return token;
}

const flowdeskAllowed=(who,env)=>env.DR_FLOWDESK_ENABLED==='true'&&!!who&&!!email(env.DR_PILOT_OWNER_EMAIL)&&who.who===email(env.DR_PILOT_OWNER_EMAIL);
export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname.replace(/\/$/,'')||'/';
 if(p==='/api/test-admin')return notFound();
 if(p==='/admin/flowdesk'||p.startsWith('/admin/flowdesk/')){
  try{
   const who=identity(req,env);
   if(!flowdeskAllowed(who,env)||!await hasSession(req,env,who))return notFound();
   return await flowdeskRoute(req,env,await sessionActor(who),formBody);
  }catch{return new Response('Der interne Arbeitsbereich ist vorübergehend nicht verfügbar.',{status:503,headers:secure});}
 }
 const visit=p.match(/^\/api\/project-config\/(plan|salon|fresh|dance)$/);
 const access=p.match(/^\/api\/admin\/(plan|salon|fresh|dance)$/);
 const admin=p.match(/^\/admin\/(plan|salon|fresh|dance)$/);
 if(!visit&&!access&&!admin){
  if(p==='/admin'||p.startsWith('/admin/')||p.startsWith('/api/admin/')||p.startsWith('/api/project-config/')||p==='/baederguide'||p.startsWith('/baederguide/'))return notFound();
  return env.ASSETS?.fetch?env.ASSETS.fetch(req):notFound();
 }
 const key=(visit||access||admin)[1],who=identity(req,env);
 try{
  if(visit){
   if(req.method!=='GET')return json({error:'method'},405);
   const tag=req.headers.get('If-None-Match')?.match(/^"r(0|[1-9]\d{0,8})"$/);
   const seen=tag?Number(tag[1]):-1;
   const row=await env.DB.prepare('SELECT revision, CASE WHEN revision=? THEN NULL ELSE data END AS data FROM pilot_project_config WHERE project=?').bind(seen,key).first();
   const revision=row?.revision??0;
   const headers={...secure,ETag:'"r'+revision+'"'};
   if(seen===revision)return new Response(null,{status:304,headers});
   return Response.json({data:row?.data?JSON.parse(row.data):null,revision},{headers});
  }
  if(access){
   if(req.method==='GET')return mayEdit(who,key,env)?(await credentialEpoch(env)?json({canEdit:true}):json({canEdit:false},503)):json({canEdit:false},who?403:401);
   if(req.method!=='POST')return json({error:'method'},405);
   const parsed=await formBody(req,env);if(parsed.error)return parsed.error;
   if(!who)return json({error:'signin_required'},401);
   if(!mayEdit(who,key,env))return json({error:'project_access'},403);
   if(!await credentialEpoch(env))return json({error:'temporarily_unavailable'},503);
   if(!await reserveCredentialAttempt(env,who))return limitedCredential(key,true);
   if(!await secretOK(parsed.body,env))return json({error:'credential'},422);
   await clearCredentialAttempts(env,who);
   const token=await openSession(env,who);
   return Response.json({ok:true},{headers:{...secure,'Set-Cookie':cookieValue(token,sessionTTL)}});
  }
  if(!who&&req.method==='GET')return ui('Administration',`<p>Nur für freigeschaltete Projektverantwortliche.</p><p><a target="_top" href="${signin(p)}">Mit ChatGPT anmelden</a></p>`,401);
  if(!mayEdit(who,key,env))return ui('Kein Zugriff','<p>Für dieses Projekt ist kein Bearbeitungsrecht hinterlegt.</p>',403);
  if(req.method==='GET'){
   if(!await credentialEpoch(env))return ui('Administration','<p>Die Anmeldung ist derzeit nicht verfügbar.</p>',503);
   if(!await hasSession(req,env,who))return credentialView(key);
  }
  if(req.method==='POST'){
   const parsed=await formBody(req,env);if(parsed.error)return parsed.error;
   const body=parsed.body;
   if(body.mode==='logout'){
    const token=extractCookie(req);
    if(/^[a-f0-9]{64}$/.test(token))await env.DB.prepare('DELETE FROM pilot_admin_session WHERE token_hash=? AND actor=?').bind(await tokenHash(token),await sessionActor(who)).run();
    // Observe disabled/rotated credential even on a logout request.
    try{await credentialEpoch(env)}catch{/* Token already revoked; clear cookie even if epoch migration is unavailable. */}
    return go(p);
   }
   if(!await credentialEpoch(env))return ui('Administration','<p>Die Anmeldung ist derzeit nicht verfügbar.</p>',503);
   if(body.mode==='login'){
    if(!await reserveCredentialAttempt(env,who))return limitedCredential(key,false);
    if(!await secretOK(body,env))return credentialView(key,true);
    await clearCredentialAttempts(env,who);
    return go(p,await openSession(env,who),sessionTTL);
   }
   if(!await hasSession(req,env,who))return credentialView(key,true);
   const state=await read(env,key);
   if(body.mode==='restore-version'){
    const bad=async(message,status)=>showHistory(env,key,await read(env,key),null,false,message,status);
    if(!/^\d+$/.test(body.revision??'')||Number(body.revision)!==state.revision)return bad('Der Live-Stand wurde geändert. Bitte erneut prüfen.',409);
    const version=await savedVersion(env.DB,key,body.restore);
    if(!version||version.revision===state.revision)return bad('Diese Version ist nicht verfügbar.',422);
    if(!await write(env,key,decode(version),state.revision))return bad('Der Live-Stand wurde geändert. Bitte erneut prüfen.',409);
    return new Response(null,{status:303,headers:{...secure,Location:p+'?verlauf=1&saved=1'}});
   }
   return await saveEdit(env,key,p,state,body);
  }
  const state=await read(env,key);
  if(req.method==='GET'){
   if(url.searchParams.has('verlauf'))return showHistory(env,key,state,url.searchParams.get('version'),url.searchParams.has('saved'));
   const message=url.searchParams.has('saved')?'Gespeichert.':'';
   return editView(key,state,message,false,null,200,url.searchParams.get('date'),flowdeskAllowed(who,env),url.searchParams.get('past_page'));
  }
  return json({error:'method'},405);
 }catch{return json({error:'temporarily_unavailable'},503);}
}};
async function showHistory(env,key,state,wanted,saved=false,error='',status=200){
 const list=await savedVersions(env.DB,key);
 const chosen=wanted===null?null:list.find(row=>String(row.revision)===wanted);
 return ui('Verlauf · '+names[key],historyView(key,state,list,chosen,esc,{saved,error}),status,saved?key:undefined);
}
async function saveEdit(env,key,p,state,body){
  const rev=Number(body.revision);
  if(!/^(?:0|[1-9]\d{0,8})$/.test(body.revision||'')||rev!==state.revision)return editView(key,state,'Eine neuere Version wurde gespeichert. Bitte prüfen und erneut veröffentlichen.',true,null,409);
  if(['dated-save','dated-reset'].includes(body.mode)){
   const result=datedChange(key,state.data,body);
   if(result.error){
     const message=result.error==='date-limit'?'Maximal 200 aktuelle oder zukünftige Tage. Bestehende Tage können bearbeitet oder einzeln zurückgesetzt werden.':result.error==='storage-limit'?'Speichergrenze erreicht. Bestehende Daten bleiben erhalten; bitte einzelne nicht mehr benötigte Einträge nach Prüfung zurücksetzen.':'Bitte Datum, Hinweis und Werte prüfen.';
     return editView(key,state,message,true,body,422,body.date);
    }
   if(!await write(env,key,result.data,rev))return editView(key,await read(env,key),'Neuere Version. Bitte prüfen.',true,null,409,body.date);
   return new Response(null,{status:303,headers:{...secure,Location:p+'?date='+body.date+'&saved=1#termin'}});
  }
  if(['salon','fresh'].includes(key)&&['save-opening','reset-opening'].includes(body.mode)){
   const opening=body.mode==='save-opening'?openingValues(body):null;
   if(body.mode==='save-opening'&&!opening)return editView(key,state,'Bitte alle Öffnungszeiten prüfen.',true,body,422);
   const payload={...state.data};if(opening)payload.opening=opening;else delete payload.opening;
   if(!await write(env,key,Object.keys(payload).length?payload:null,rev))return editView(key,await read(env,key),'Neuere Version. Bitte prüfen.',true,null,409);
   return new Response(null,{status:303,headers:{...secure,Location:p+'?saved=1'}});
  }
  if(!['publish','reset'].includes(body.mode))return json({error:'mode'},400);
  const data=body.mode==='reset'?null:normalizeProject(key,body);
  if(data&&state.data?.opening)data.opening=state.data.opening;
  if(data&&state.data?.dated)data.dated=state.data.dated;
  if(body.mode==='publish'&&!data)return editView(key,state,'Bitte alle Felder prüfen. Datum, Zeiten und Werte müssen gültig sein.',true,body,422);
  if(!await write(env,key,data,rev))return editView(key,await read(env,key),'Eine neuere Version wurde gespeichert.',true,null,409);
  return new Response(null,{status:303,headers:{...secure,Location:p+'?saved=1'}});
}
