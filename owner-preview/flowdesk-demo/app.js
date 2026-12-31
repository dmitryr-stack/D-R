"use strict";
const editableStatuses=["Neu","In Bearbeitung","Erledigt"];
const statuses=[...editableStatuses,"Storniert"];
const availableStatuses=current=>statuses.filter(st=>editableStatuses.includes(st)||st===current);
const key="dr-flowdesk-preview-orders-v1";
const initial=[
 {id:"FD-1006",title:"Website überarbeiten",client:"Beispielkunde A",amount:1250,status:"In Bearbeitung"},
 {id:"FD-1005",title:"Schaufenster gestalten",client:"Beispielkunde B",amount:680,status:"Neu"},
 {id:"FD-1004",title:"Katalog erstellen",client:"Beispielkunde C",amount:2400,status:"Erledigt"},
 {id:"FD-1003",title:"Markenauftritt gestalten",client:"Beispielkunde A",amount:980,status:"In Bearbeitung"},
 {id:"FD-1002",title:"Präsentation vorbereiten",client:"Beispielkunde D",amount:450,status:"Erledigt"},
 {id:"FD-1001",title:"Beratung",client:"Beispielkunde E",amount:150,status:"Neu"}
];
const $=s=>document.querySelector(s), el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const eur=n=>new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR",maximumFractionDigits:2}).format(n);
function valid(o){return o && typeof o.id==="string" && typeof o.title==="string" && typeof o.client==="string" && o.client.trim().length>0 && o.client.length<=80 && o.title.trim().length>0 && o.title.length<=80 && Number.isFinite(o.amount)&&o.amount>=0&&o.amount<=1000000&&statuses.includes(o.status)}
function loadOrders(){
 const raw=localStorage.getItem(key);if(raw===null)return initial.map(o=>({...o}));
 const parsed=JSON.parse(raw);
 if(!Array.isArray(parsed))throw new Error("Ungültige lokale Daten");
 const rows=parsed.map(o=>["In Arbeit","Wartet auf Rückmeldung"].includes(o?.status)?{...o,status:"In Bearbeitung"}:o);
 if(!rows.every(valid)||new Set(rows.map(o=>o.id)).size!==rows.length)throw new Error("Ungültige lokale Daten");
 return rows;
}
let orders=[],initialLoadError=false;try{orders=loadOrders()}catch{initialLoadError=true}
let editId=null,editSnapshot=null,view=null,timer,mutating=false;
function notify(msg){$("#toast").textContent=msg;$("#toast").hidden=false;clearTimeout(timer);timer=setTimeout(()=>$("#toast").hidden=true,2500)}
const conflictText="Auftrag wurde in einem anderen Tab geändert. Bitte öffne ihn erneut.";
function applyChange(latest,change){
 const current=latest.find(o=>o.id===change.id),base=change.base;
 const stamp=Math.max(Date.now(),latest.reduce((max,o)=>Math.max(max,recency(o)),0)+1);
 if(change.type==="create"){
  if(current||!valid(change.row))return {error:"Bitte prüfe die Eingaben."};
  return {rows:[{...change.row,status:"Neu",updatedAt:stamp},...latest]};
 }
 if(!current||!base)return {error:conflictText};
 const sameFields=["title","client","amount"].every(k=>current[k]===base[k]);
 if(change.type==="status"){
  if(!editableStatuses.includes(change.status))return {error:"Ungültiger Status."};
  if(current.status===change.status)return {rows:latest,noop:true};
  if(current.status!==base.status)return {error:conflictText};
  return {rows:latest.map(o=>o.id===change.id?{...o,status:change.status,updatedAt:stamp}:o)};
 }
 if(change.type==="edit"){
  if(!sameFields)return {error:conflictText};
  const row={...current,title:change.row.title,client:change.row.client,amount:change.row.amount,updatedAt:stamp};
  if(!valid(row))return {error:"Bitte prüfe die Eingaben."};
  return {rows:latest.map(o=>o.id===change.id?row:o)};
 }
 if(change.type==="delete"){
  if(!sameFields||current.status!==base.status||recency(current)!==recency(base))return {error:conflictText};
  return {rows:latest.filter(o=>o.id!==change.id)};
 }
 return {error:"Ungültige Änderung."};
}
async function transact(change){
 // Web Locks serialize upgraded same-origin tabs; unsupported browsers re-read
 // immediately before write, but localStorage alone cannot make that atomic.
 const commit=()=>{
  const latest=loadOrders();orders=latest;
  const result=applyChange(latest,change);
  if(result.error)return result;
  if(!result.noop)localStorage.setItem(key,JSON.stringify(result.rows));
  orders=result.rows;return result;
 };
 try{return await (globalThis.navigator?.locks?.request?navigator.locks.request(key,commit):commit())}
 catch{return {error:"Daten konnten nicht auf diesem Gerät gespeichert werden."}}
}
function syncOrders(){
 try{orders=loadOrders()}catch{notify("Lokale Daten konnten nicht gelesen werden.");return}
 if(editId&&$("#dialog").open&&!orders.some(o=>o.id===editId)){$("#dialog").close();editId=null;editSnapshot=null;notify("Auftrag wurde in einem anderen Tab gelöscht.")}
 const active=document.activeElement,orderId=active?.closest?.("[data-order-id]")?.dataset.orderId;
 const target=active?.matches?.(".edit")?".edit":"summary";
 render();if(orderId)focusOrder(orderId,target);
}
function focusOrder(id,target="summary"){Array.from(document.querySelectorAll("[data-order-id]")).find(r=>r.dataset.orderId===id)?.querySelector(target)?.focus({preventScroll:true})}
function stageTotals(list){const totals={"Neu":0,"In Bearbeitung":0,"Erledigt":0};for(const o of list){if(editableStatuses.includes(o.status))totals[o.status]+=Math.round(o.amount*100)}return totals}
const normalized=s=>s.trim().normalize("NFC").toLocaleLowerCase("de-DE");
const rank=Object.fromEntries(statuses.map((s,i)=>[s,i]));
const recency=o=>Number.isSafeInteger(o.updatedAt)&&o.updatedAt>=0?o.updatedAt:0;
const prioritized=list=>[...list].sort((a,b)=>rank[a.status]-rank[b.status]||recency(b)-recency(a));
function filtered(){const q=normalized($("#search").value);return prioritized(orders.filter(o=>!q||[o.title,o.client,o.id].some(t=>normalized(t).includes(q))))}
function render(){
 if(view==="home"){
  const totals=stageTotals(orders),keys={"Neu":"new","In Bearbeitung":"active","Erledigt":"done"};$("#totalValue").textContent=eur(Object.values(totals).reduce((a,b)=>a+b,0)/100);$("#metricStageValues").replaceChildren(...editableStatuses.map(status=>{const row=el("div","metric-stage");row.dataset.metricStatus=keys[status];const value=el("strong","",eur(totals[status]/100));value.setAttribute("aria-label",status+": "+value.textContent);row.append(value);return row}));
  $("#chart").replaceChildren(...statuses.filter(st=>editableStatuses.includes(st)||orders.some(o=>o.status===st)).map(st=>{const amount=orders.filter(o=>o.status===st).length,r=el("div","barrow"),track=el("div","track"),i=el("i");r.dataset.status=st;i.style.width=(orders.length?amount/orders.length*100:0)+"%";track.append(i);r.append(el("span","",st),track,el("span","",amount));return r}));
  $("#orders").replaceChildren();$("#clients").replaceChildren();return;
 }
 if(view==="orders"){
  $("#clients").replaceChildren();
  $("#searchFilter").hidden=!$("#search").value.trim();$("#searchFilterText").textContent="Suche: "+$("#search").value.trim();
  const list=filtered();$("#resultCount").textContent=list.length+" von "+orders.length+" Aufträgen";
  $("#orders").replaceChildren(...list.map(o=>{const row=el("article","order"),title=el("div","order-identity"),picker=el("details","status-picker"),pill=el("summary","pill",o.status);const number=el("span","order-number",o.id);number.title=o.id;number.setAttribute("aria-label","Auftragsnummer: "+o.id);title.append(el("strong","clientname",o.client),el("div","ordtitle",o.title),number);row.dataset.orderId=o.id;pill.dataset.status=o.status;pill.setAttribute("aria-label","Status ändern: "+o.title+" – "+o.status);picker.append(pill);const choices=el("div","status-choices");choices.setAttribute("role","group");choices.setAttribute("aria-label","Status wählen");
   for(const st of availableStatuses(o.status)){const opt=el("button","pill",st);opt.type="button";opt.dataset.status=st;if(st===o.status)opt.setAttribute("aria-current","true");opt.addEventListener("click",async()=>{if(view!=="orders"||!picker.open||mutating)return;picker.open=false;if(st===o.status||!editableStatuses.includes(st)){pill.focus({preventScroll:true});return;}
    mutating=true;try{const result=await transact({type:"status",id:o.id,base:o,status:st});notify(result.error||"Status gespeichert");render();if(view==="orders")focusOrder(o.id);}finally{mutating=false;}});choices.append(opt)}picker.append(choices);
   row.append(title,picker,el("div","amount",eur(o.amount)));const edit=el("button","quiet edit","Bearbeiten");edit.type="button";edit.setAttribute("aria-label","Auftrag bearbeiten: "+o.title);edit.addEventListener("click",()=>openForm(o));row.append(edit);return row;}));
  if(!list.length)$("#orders").append(el("div","empty","Keine Aufträge gefunden"));return;
 }
 $("#orders").replaceChildren();
 const clients=new Map();for(const o of prioritized(orders)){const key=normalized(o.client),c=clients.get(key)||{name:o.client,statuses:{},statusValueCents:{}};if(o.status!=="Storniert"){const cents=Math.round(o.amount*100);c.statusValueCents[o.status]=(c.statusValueCents[o.status]||0)+cents;}c.statuses[o.status]=(c.statuses[o.status]||0)+1;clients.set(key,c)}
 const q=normalized($("#clientSearch").value),list=Array.from(clients.entries()).filter(([key])=>key.includes(q)).map(([,c])=>c);$("#clientCount").textContent=list.length+" von "+clients.size+" Kunden";
 const keys={"Neu":"new","In Bearbeitung":"active","Erledigt":"done","Storniert":"cancelled"},icons={new:"N",active:"◷",done:"✓",cancelled:"–"};
 $("#clients").replaceChildren(...list.map(c=>{const row=el("article","clientrow"),summary=el("ul","client-statuses"),current=statuses.filter(st=>st!=="Storniert"&&c.statuses[st]),single=current.length===1;
  const money=status=>{const value=el("strong","client-value",eur((c.statusValueCents[status]||0)/100));value.dataset.valueStatus=keys[status];value.setAttribute("aria-label","Auftragswert "+status+": "+value.textContent);return value;};
  row.append(el("strong","",c.name));if(single)row.append(money(current[0]));summary.setAttribute("aria-label","Auftragsstatus");
  for(const status of statuses){const n=c.statuses[status];if(!n)continue;const line=el("li","client-status-row"),badge=el("span","client-status"),icon=el("span","status-symbol",icons[keys[status]]);icon.setAttribute("aria-hidden","true");line.dataset.statusCount=n;badge.dataset.clientStatus=keys[status];badge.append(icon,el("span","",status));if(status==="Storniert")badge.append(el("strong","",n));line.append(badge);if(!single&&status!=="Storniert")line.append(money(status));summary.append(line)}row.append(summary);return row;}));if(!list.length)$("#clients").append(el("div","empty","Keine Kunden gefunden"));
}
document.addEventListener("click",e=>{const picker=e.target.closest?.(".status-picker");document.querySelectorAll(".status-picker[open]").forEach(p=>{if(p!==picker)p.open=false})});
window.addEventListener("storage",e=>{if(e.key===key||e.key===null)syncOrders()});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;const picker=e.target.closest?.(".status-picker[open]");if(picker){e.preventDefault();picker.open=false;picker.querySelector("summary")?.focus({preventScroll:true})}});
$("#clearSearchFilter").onclick=()=>{$("#search").value="";if(view==="orders")render()};
const viewPositions=new Map(),modePositions=new Map();
const sideMedia=window.matchMedia("(orientation:landscape) and (min-width:568px),(min-width:821px)");
let sideMode=sideMedia.matches;
const scrollSurface=()=>sideMode?document.querySelector("main"):document.scrollingElement;
const positionKey=(v,mode=sideMode)=>v+":"+mode;
function rememberScroll(){if(view===null||sideMedia.matches!==sideMode)return;const top=scrollSurface()?.scrollTop||0;viewPositions.set(view,top);modePositions.set(positionKey(view),top)}
window.addEventListener("scroll",rememberScroll,{passive:true});document.querySelector("main")?.addEventListener("scroll",rememberScroll,{passive:true});
function restoreScroll(){const v=view,mode=sideMedia.matches;sideMode=mode;const top=modePositions.get(positionKey(v,mode))??viewPositions.get(v)??0;requestAnimationFrame(()=>{if(view===v&&sideMode===mode)scrollSurface()?.scrollTo({top,behavior:"instant"})})}
if(sideMedia.addEventListener)sideMedia.addEventListener("change",restoreScroll);else sideMedia.addListener?.(restoreScroll);
function setView(v,reset=false){
 if(view===v||!["home","orders","clients"].includes(v))return;
 const initialView=view===null;if(!initialView)rememberScroll();view=v;
 document.querySelectorAll("[data-view]").forEach(b=>{b.classList.toggle("active",b.dataset.view===v);b.setAttribute("aria-current",b.dataset.view===v?"page":"false")});
 $("#overview").hidden=v!=="home";$("#orderPanel").hidden=v!=="orders";$("#clientPanel").hidden=v!=="clients";
 $("#heading").textContent=({home:"Übersicht",orders:"Aufträge",clients:"Kunden"})[v];
 render();if(!initialView)scrollSurface()?.scrollTo({top:reset?0:(modePositions.get(positionKey(v))??viewPositions.get(v)??0),behavior:"instant"});
}
function openForm(o){if(view!=="orders"||mutating)return;editId=o?.id||null;editSnapshot=o?{...o}:null;const f=$("#form");f.reset();$("#modalTitle").textContent=o?"Auftrag bearbeiten":"Neuer Auftrag";$("#deleteOrder").hidden=!o;if(o)for(const k of ["title","client","amount"])f.elements[k].value=o[k];$("#dialog").showModal();$("#closeDialog").focus({preventScroll:true})}
$("#form").addEventListener("submit",async e=>{e.preventDefault();if(view!=="orders"||mutating)return;const fd=new FormData(e.target),id=editId||"FD-"+(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)),row={id,title:String(fd.get("title")).trim(),client:String(fd.get("client")).trim(),amount:fd.get("amount")===""?NaN:Number(fd.get("amount")),status:"Neu"};
 if(!valid(row))return notify("Bitte prüfe die Eingaben.");
 mutating=true;try{const result=await transact({type:editId?"edit":"create",id,base:editSnapshot,row});if(!result.error){$("#dialog").close();editId=null;editSnapshot=null;}notify(result.error||"Auftrag gespeichert");render();if(!result.error&&view==="orders")focusOrder(id,".edit");}finally{mutating=false;}});
$("#deleteOrder").addEventListener("click",async()=>{if(view!=="orders"||!editId||mutating||!confirm("Diesen Auftrag wirklich löschen?"))return;mutating=true;try{const result=await transact({type:"delete",id:editId,base:editSnapshot});if(!result.error){$("#dialog").close();editId=null;editSnapshot=null;}notify(result.error||"Auftrag gelöscht");render();}finally{mutating=false;}});
$("#dialog").addEventListener("pointerdown",e=>{if(!e.target.closest("input,textarea,select,label,[contenteditable=true]")&&document.activeElement?.matches("input,textarea"))document.activeElement.blur()});$("#closeDialog").addEventListener("click",()=>$("#dialog").close());$("#newOrder").addEventListener("click",()=>openForm(null));$("#search").addEventListener("input",render);document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>setView(b.dataset.view));$("#clientSearch").addEventListener("input",()=>{if(view==="clients")render()});
const csvCell=s=>'"'+String(s).replace(/^[\s]*[=+@\-]/,"'$&").replaceAll('"','""')+'"';$("#exportBtn").onclick=()=>{if(view!=="orders")return;const rows=[["ID","Auftrag","Kunde","EUR","Status"],...filtered().map(o=>[o.id,o.title,o.client,o.amount.toFixed(2).replace(".",","),o.status])];const blob=new Blob(["\ufeff"+rows.map(r=>r.map(csvCell).join(";")).join("\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="workflow-orders.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notify("CSV erstellt")};
$("#date").textContent=new Intl.DateTimeFormat("de-DE",{weekday:"long",day:"numeric",month:"long"}).format(new Date());setView("home");if(initialLoadError)notify("Lokale Daten konnten nicht gelesen werden.");
