(function(root,factory){const v=factory();if(typeof module==='object')module.exports=v;else root.Plan=v;})(this,function(){
const tr=globalThis.tr||((key)=>key);
const schoolBounds=[480,900],clubBounds=[840,1200];
const reasonKeys=['Krankheit / Personalausfall','Schulveranstaltung','Unterrichtsausfall / Ferien','Organisatorische Gründe','Anreise / Wetter','Grund nicht mitgeteilt','Sonstiges'];
const schools=['Seeschule','Wellenberg','Uferwald','Sonnental','Wiesengrund'];
const starts=[480,540,600,720,840],days=[tr('Montag'),tr('Dienstag'),tr('Mittwoch'),tr('Donnerstag'),tr('Freitag')];
const statuses={planned:tr('Geplant'),arrived:tr('War da'),departed:tr('War da'),noshow:tr('Nicht erschienen'),cancelled:tr('Mit Grund')};
const fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
function weekday(d){return validDate(d)?(new Date(d+'T12:00:00Z').getUTCDay()+6)%7:-1;}
function plus(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
function seed(d,pool='demo'){const w=weekday(d);if(w<0||w>4)return [];const offset=pool==='kurs'?2:0;return starts.map((start,i)=>({id:(pool==='kurs'?'kurs:':'')+d+':'+i,date:d,name:schools[(i+w+offset)%5],className:['3a','4b','2a','4a','3b'][(i+w+offset)%5],start,end:start+60,...(pool==='demo'&&w===0&&i===2?{reason:'Schulveranstaltung'}:{}),status:pool==='demo'&&w===0?['arrived','noshow','cancelled','planned','planned'][i]:'planned'}));}
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
function lessons(d,changes={},pool='demo'){return [...seed(d,pool).filter(x=>!Object.hasOwn(changes,x.id)),...Object.values(changes).filter(x=>x.date===d&&!x.removed)].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));}
function availableStarts(all){const busy=all.filter(x=>x.status!=='cancelled');return Array.from({length:37},(_,i)=>480+i*10).filter(m=>!busy.some(x=>overlap(x,{start:m,end:m+60})));}
function freeSlots(all){const slots=[];for(const m of availableStarts(all)){if(!slots.length||m>=slots.at(-1)+60)slots.push(m);}return slots;}
function tally(entries,freeCount=0){const counts={planned:0,arrived:0,noshow:0,cancelled:0,free:freeCount};for(const x of entries){const status=x.status==='departed'?'arrived':x.status;if(Object.hasOwn(counts,status)&&status!=='free')counts[status]++;}return counts;}
// Operator review is derived only from editable, unresolved sessions on the displayed day.
function reviewDay(rows,date,now){
 const pending=rows.filter(x=>x.date===date&&!x.managed&&!x.removed&&x.status==='planned').sort((a,b)=>a.start-b.start||a.end-b.end||String(a.id).localeCompare(String(b.id)));
 return {count:pending.length,overdue:pending.filter(x=>date<now.date||date===now.date&&x.end<=now.minute).length,first:pending[0]||null};
}
const terminal=x=>['departed','noshow','cancelled'].includes(x.status);
function state(d,m,changes={}){const all=lessons(d,changes),past=all.filter(x=>m>=x.end||terminal(x)),open=all.filter(x=>m<x.end&&!terminal(x)),active=open.find(x=>m>=x.start),next=active||open[0]||null;return{all,past,open,active,next,following:open.filter(x=>x!==next)};}
// Potential overlaps are advisory: the same pool can have parallel lanes.
function potentialOverlap(x,all){return x.status!=='cancelled'&&!x.removed&&all.some(o=>o.id!==x.id&&o.status!=='cancelled'&&!o.removed&&overlap(x,o));}
function conflict(x,changes,pool='demo'){return lessons(x.date,changes,pool).find(o=>o.id!==x.id&&o.status!=='cancelled'&&o.start<x.end&&o.end>x.start);}
function validate(x,changes,pool='demo'){if(!validDate(x.date)||weekday(x.date)>4)return tr('Bitte einen Werktag von Montag bis Freitag wählen.');if(!x.name.trim()||!x.className.trim())return tr('Schule und Klasse sind erforderlich.');if(!validTime(x))return tr('Bitte eine gültige Beginn- und Endzeit am selben Tag wählen.');if(!withinSchedule(x))return tr('Schulschwimmen: 08:00–15:00 Uhr.');if(!hasRoom(x,lessons(x.date,changes,pool)))return tr('Maximal sechs Termine pro Tag.');return '';}
function statusLabel(x,m){return x.status==='planned'&&m>=x.end?'Nicht bestätigt · Zeit vorbei':x.status==='arrived'&&m>=x.end?'Angekommen · Abgang offen':statuses[x.status];}
function berlin(now=new Date()){const a=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));return{day:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(a.weekday),minute:Number(a.hour)*60+Number(a.minute),date:a.year+'-'+a.month+'-'+a.day};}
function clubSeed(d){const w=weekday(d);if(w<0||w>4)return [];const item=(name,start,end,className)=>({id:'club:'+d+':'+name,date:d,name,start,end,className,status:'planned'});return w%2===0?[item('SV Wellenflug',840,1080,tr('Verein'))]:[item('SSV',960,1080,tr('Studierende · Vorschlag')),item('Team Salto',1080,1200,tr('Training'))];}
function clubLessons(d,changes={}){return [...clubSeed(d).filter(x=>!Object.hasOwn(changes,x.id)),...Object.values(changes).filter(x=>x.date===d&&!x.removed)].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));}
function clubConflict(x,changes){return clubLessons(x.date,changes).find(o=>o.id!==x.id&&o.status!=='cancelled'&&o.start<x.end&&o.end>x.start);}
function clubValidate(x,changes){if(!validDate(x.date)||weekday(x.date)>4)return tr('Bitte Montag bis Freitag wählen.');if(!x.name.trim())return tr('Verein / Gruppe eingeben.');if(!validTime(x))return tr('Bitte eine gültige Beginn- und Endzeit am selben Tag wählen.');if(!withinSchedule(x,true))return tr('Sportvereine: 14:00–20:00 Uhr.');if(!hasRoom(x,clubLessons(x.date,changes)))return tr('Maximal sechs Termine pro Tag.');return '';}
function parseTime(value){if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return NaN;const [h,m]=value.split(':').map(Number);return h*60+m;}
function validTime(x,min=0,max=1439){return Number.isInteger(x.start)&&Number.isInteger(x.end)&&x.start>=min&&x.end<=max&&x.end>x.start;}
function withinSchedule(x,club=false){return validTime(x,...(club?clubBounds:schoolBounds));}
function managedLesson(date,pool,settings){
 const x=settings;
 if(!x||!validDate(date)||weekday(date)>4||x.date!==date||x.pool!==(pool==='kurs'?'Kursbecken':'Sportbecken 2')||typeof x.group!=='string'||!x.group.trim())return null;
 const start=parseTime(x.start),end=parseTime(x.end),states={'Geplant':'planned','Anwesend':'arrived','Nicht gekommen':'noshow','Abgesagt':'cancelled'};
 if(!withinSchedule({start,end})||!Object.hasOwn(states,x.state))return null;
 return {id:'published-pilot-'+date,date,name:x.group,className:'–',start,end,status:states[x.state],managed:true};
}
function hasRoom(x,all){return all.some(o=>o.id===x.id)||all.length<6;}
function gaps(all,min,max){const out=[];let cursor=min;for(const x of all.filter(x=>x.status!=='cancelled'&&!x.removed).sort((a,b)=>a.start-b.start)){if(x.end<=min||x.start>=max)continue;if(x.start>cursor)out.push({start:cursor,end:Math.min(x.start,max)});cursor=Math.max(cursor,x.end);if(cursor>=max)break;}if(cursor<max)out.push({start:cursor,end:max});return out;}
function clubSpans(d,changes={}){const all=clubLessons(d,changes);return [...all.filter(x=>x.status!=='cancelled'),...gaps(all,840,1200).map(x=>({...x,date:d,status:'free'}))].sort((a,b)=>a.start-b.start);}
const storageKey='dr.plan.demo.v1';
function readStore(){
 let prior;
 try{prior=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const result={};
 for(const pool of ['demo','live','kurs','club']){
  const data=prior?.[pool];
  const changes=Object.fromEntries(Object.entries(data?.changes||{}).filter(([id,row])=>
   row && row.id===id && !id.startsWith('published-pilot-') && validDate(row.date) && validTime(row) &&
   typeof row.name==='string' && typeof row.className==='string' &&
   Object.hasOwn(statuses,row.status)));
  result[pool]={changes,log:Array.isArray(data?.log)?data.log:[]};
 }
 return result;
}
function mergeDraft(latest,pending){
 for(const [pool,patch] of pending){
  const next=latest[pool];
  for(const [id,row] of patch)Object.defineProperty(next.changes,id,{value:row,enumerable:true,writable:true,configurable:true});
 }
 return latest;
}
function demoChanges(){return readStore().demo.changes}
return{reviewDay,schoolBounds,clubBounds,reasonKeys,withinSchedule,managedLesson,storageKey,readStore,mergeDraft,demoChanges,schools,days,starts,fmt,parseTime,tally,validTime,hasRoom,gaps,weekday,plus,seed,lessons,availableStarts,freeSlots,overlap,potentialOverlap,state,validate,conflict,terminal,statusLabel,statuses,berlin,clubSeed,clubLessons,clubValidate,clubConflict,clubSpans};
});
