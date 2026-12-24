const localTime=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
const when=s=>{const time=new Date(s);return Number.isFinite(time.getTime())?localTime.format(time):'—';};
const projectLabels={schwak:'Schwaketenbad',therme:'Bodensee-Therme',rhein:'Rheinstrandbad'};
const names={plan:'Belegung',salon:'Leistung & Preis',fresh:'Angebot & Preis',dance:'Kurs & Plätze'};
const equal=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export function areas(key,oldValue,nextValue){
 if(!oldValue)return nextValue?['Gespeicherte Einstellungen']:['Originaldaten'];
 if(!nextValue)return ['Originaldaten'];
 const changed=[];
 if(key==='guide'){
  for(const [pool,label] of Object.entries(projectLabels)){
   const a=oldValue.pools?.[pool]??(oldValue.venue===pool?oldValue:null);
   const b=nextValue.pools?.[pool]??(nextValue.venue===pool?nextValue:null);
   if(!equal(a,b))changed.push(label);
  }
 }else{
  const {opening:aHours,dated:aDates,...a}=oldValue,{opening:bHours,dated:bDates,...b}=nextValue;
  if(!equal(a,b))changed.push(names[key]);
  if(!equal(aHours,bHours))changed.push('Öffnungszeiten');
  if(!equal(aDates,bDates))changed.push('Datum & Hinweis');
 }
 return changed.length?changed:['Keine inhaltliche Änderung'];
}
const decode=row=>row?.data?JSON.parse(row.data):null;
export async function savedVersions(db,key){
 const result=await db.prepare('SELECT revision,data,updated_at FROM pilot_project_history WHERE project=? ORDER BY revision DESC LIMIT 30').bind(key).all();
 return result.results;
}
export async function savedVersion(db,key,revision){
 if(!/^(?:0|[1-9]\d{0,8})$/.test(String(revision??'')))return null;
 return db.prepare('SELECT revision,data,updated_at FROM pilot_project_history WHERE project=? AND revision=?').bind(key,Number(revision)).first();
}
export {decode};
export function historyView(key,state,list,chosen,esc,{saved=false,error=''}={}){
 const area=(a,b)=>areas(key,a,b).map(esc).join(' · ');
 const label=r=>'Version '+r.revision;
 const sections=list.map((r,i)=>{
  const previous=list[i+1];
  const desc=previous?area(decode(previous),decode(r)):r.data?'Gesicherter Stand':'Originaldaten';
  return `<li><div><strong>${label(r)}${r.revision===state.revision?' · Live':''}</strong><small>${r.revision?esc(when(r.updated_at)):'Originaldaten'}</small><small>${desc}</small></div>${r.revision!==state.revision?`<a href="?verlauf=1&amp;version=${r.revision}#restore">Prüfen</a>`:''}</li>`;
 }).join('');
 const confirm=chosen&&chosen.revision!==state.revision?`<section class="guide-section" id="restore"><h2>${label(chosen)} wiederherstellen?</h2><p>${area(state.data,decode(chosen))}</p><p>Der Stand wird als neue Version veröffentlicht.</p><form method="post"><input type="hidden" name="revision" value="${state.revision}"><input type="hidden" name="restore" value="${chosen.revision}"><button type="submit" name="mode" value="restore-version">Wiederherstellen</button></form></section>`:'';
 return `<nav class="guide-tabs" aria-label="Administration"><a href="?">Zur Bearbeitung</a><a href="?verlauf=1" aria-current="page">Verlauf</a></nav>
 ${saved?'<p class="note" role="status">Wiederhergestellt und veröffentlicht.</p>':''}${error?`<p class="note error" role="alert">${esc(error)}</p>`:''}
 ${confirm}${sections?`<ol class="version-list">${sections}</ol>`:'<p>Noch keine gespeicherten Änderungen.</p>'}`;
}
