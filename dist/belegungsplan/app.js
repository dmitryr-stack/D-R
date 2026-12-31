const $=id=>document.getElementById(id);
document.documentElement.dataset.planApp='true';
const initial=Plan.berlin(), monday=Plan.plus(initial.date,-initial.day);
let batchEntries=[];let section="school",pool="demo",week=monday,pickerYear=0,dayDate=null,selectedHour=null,selectedRowId=null,editing=null,cancelTarget=null,toastTimer,quickTarget=null,returnToDay=false,editReturnDay=false,cancelReturn=false,batchReturnDay=false,gesturePending=false,flashId='',flashUntil=0,store=Plan.readStore();
const poolNames={demo:tr("Sportbecken 2"),kurs:tr("Kursbecken"),club:tr("Sportvereine"),live:"Früherer Echtzeit-Test"};
const selectedKey=()=>section==="club"?"club":pool;
const data=()=>store[selectedKey()];

const pendingWrites=new Map();
function readLatest(){return Plan.mergeDraft(Plan.readStore(),pendingWrites);}
function persist(){
 store=readLatest();
 try{localStorage.setItem(Plan.storageKey,JSON.stringify(store));pendingWrites.clear();return true;}catch{return false;}
}
window.addEventListener('storage',e=>{
 if(e.key!==Plan.storageKey&&e.key!==null)return;
 store=readLatest();drawWeek();if($('dayDialog').open)drawDay();
});
function el(tag,str,cls){const node=document.createElement(tag);if(str!=null)node.textContent=str;if(cls)node.className=cls;return node;}
function btn(str,fn,cls){const b=el('button',str,cls);b.type='button';b.addEventListener('click',fn);return b;}
function formatDate(d,short=false){return new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',day:'2-digit',month:'2-digit',...(short?{}:{year:'numeric'})}).format(new Date(d+'T12:00:00Z'));}
function weekOf(d){return Plan.plus(d,-Plan.weekday(d));}
function weekNumber(d){const th=Plan.plus(weekOf(d),3),y=Number(th.slice(0,4)),first=weekOf(y+'-01-04');return Math.round((Date.parse(weekOf(d)+'T12:00Z')-Date.parse(first+'T12:00Z'))/604800000)+1;}
function shownReason(x){return displayReason(x.reason,Plan.reasonKeys);}
function describe(x){return x?formatDate(x.date)+' · '+Plan.fmt(x.start)+'–'+Plan.fmt(x.end)+' · '+x.name+' · Klasse '+x.className+' · '+Plan.statuses[x.status]+(x.reason?' · '+tr('Grund: ')+shownReason(x):''):'—';}
let lastAttendance=null;
const undoButtons=[...document.querySelectorAll('.undo-status')];
function syncUndo(){
 const inDay=$('dayDialog').open&&lastAttendance?.key===selectedKey()&&lastAttendance?.after.date===dayDate;
 $('day-undo-strip').hidden=!inDay;
 $('day-undo-message').textContent=inDay?lastAttendance.message:'';
 undoButtons[1].hidden=!lastAttendance;
}
function announce(t,canUndo=false){
 if(!canUndo)lastAttendance=null;
 $('toast').hidden=false;$('toast-message').textContent=t;syncUndo();
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;lastAttendance=null;syncUndo();},canUndo?14000:3000);
}
function undoAttendance(){
 if(!lastAttendance)return;
 const {key,before,after}=lastAttendance;
 const current=readLatest()[key].changes[after.id];
 if(!current||!['id','date','start','end','name','className','status','reason','removed'].every(k=>current[k]===after[k])){
  announce(tr('Der Termin wurde inzwischen geändert.'));return;
 }
 lastAttendance=null;
 writeRecord(key,before);
 const ok=persist();drawWeek();if($('dayDialog').open)drawDay();
 announce(ok?tr('Vorheriger Status wiederhergestellt.'):tr('Speicherung im Browser nicht verfügbar.'));
}
 undoButtons.forEach(b=>b.addEventListener('click',undoAttendance));
function writeRecord(key,after){
 if(!pendingWrites.has(key))pendingWrites.set(key,new Map());
 pendingWrites.get(key).set(after.id,after);
}
function record(action,before,after,attendance=false){
 const key=selectedKey();
 flashId=after.id;flashUntil=Date.now()+650;writeRecord(key,after);const ok=persist();
 const message=ok?action+tr(' gespeichert.'):tr('Speicherung im Browser nicht verfügbar.');
 if(ok&&attendance)lastAttendance={key,before,after,message};
 drawWeek();if($('dayDialog').open)drawDay();
 announce(message,ok&&attendance);
}
const iconPaths={planned:'<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',arrived:'<path d="m6.5 12 3.5 3.5 7.5-7.5" stroke-width="2.7"/>',noshow:'<path d="m8 8 8 8m0-8-8 8" stroke-width="2.7"/>',cancelled:'<path d="M9 8a3.1 3.1 0 1 1 4.5 2.8c-1.1.7-1.5 1.1-1.5 2.5m0 3.3h.01" stroke-width="2.5"/>',free:'<path d="M12 6v12M6 12h12"/>',busy:'<path d="M6 12h12"/>'};
function canonical(status){return status==='departed'?'arrived':status;}
function icon(status){status=canonical(status);const v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('fill','none');v.setAttribute('stroke','currentColor');v.setAttribute('stroke-width','2.3');v.setAttribute('stroke-linecap','round');v.setAttribute('stroke-linejoin','round');v.setAttribute('aria-hidden','true');v.classList.add('glyph','glyph-'+status);v.innerHTML=iconPaths[status]||iconPaths.planned;return v;}
function statusLabel(status){return ({planned:tr('Offen'),arrived:tr('War da'),departed:tr('War da'),noshow:tr('Nicht erschienen'),cancelled:tr('Mit Grund'),free:tr('Freier Termin')})[status];}
const attendanceStates=['arrived','noshow','cancelled'];
function attendanceButtons(x,change){
 const current=canonical(x.status),group=el('div',null,'attendance-buttons');group.setAttribute('role','group');group.setAttribute('aria-label',tr('Status: ')+x.name+' · '+Plan.fmt(x.start));
 for(const status of attendanceStates){const control=btn(null,()=>{if(status!==current)change(status,control);},'attendance-icon '+status);control.dataset.attendanceId=x.id;control.dataset.attendanceStatus=status;control.setAttribute('aria-label',statusLabel(status));control.setAttribute('aria-pressed',String(status===current));control.title=statusLabel(status);control.append(icon(status));group.append(control);}
 return group;
}
function latestLocal(x){
 store=readLatest();return originalRowsFor(x.date).find(row=>row.id===x.id)||null;
}
function chooseAttendance(x,status,fromDay,control){
 const latest=latestLocal(x);if(!latest){announce(tr('Der Termin wurde inzwischen geändert.'));if(fromDay)drawDay();return false;}
 if(status===canonical(latest.status)){drawWeek();if(fromDay)drawDay();return true;}
 if(status==='cancelled'){openCancel(latest,fromDay);return true;}
 const result=changeStatus(latest,status);
 if(result&&fromDay){const replacement=Array.from($('dayRows').querySelectorAll('[data-attendance-id]')).find(el=>el.dataset.attendanceId===x.id&&el.dataset.attendanceStatus===status);replacement?.focus({preventScroll:true});}
 return result;
}
let contextTarget=null;
function calendarTrigger(date,id){const c=$('calendar');return id?[...c.querySelectorAll('[data-lesson-id]')].find(e=>e.dataset.lessonId===id&&e.dataset.date===date):c.querySelector('.dayhead[data-date="'+date+'"]');}
function contextPlacement(a,v,w,h,point){const pad=8,gap=7,left=v.left+pad,right=v.left+v.width-pad,top=v.top+pad,bottom=v.top+v.height-pad,mid=point?.x??(a.left+a.right)/2;let x=Math.max(left,Math.min(right-w,mid-w/2));const low=point?.y??a.bottom,high=point?.y??a.top;let y=low+gap;if(y+h>bottom&&high-gap-h>=top)y=high-gap-h;else if(y+h>bottom)y=Math.max(top,Math.min(bottom-h,high-gap-h));return {x,y:Math.max(top,Math.min(bottom-h,y))};}
function contextViewport(){const v=window.visualViewport,css=getComputedStyle(document.documentElement),safe=k=>parseFloat(css.getPropertyValue('--plan-safe-'+k))||0;return {left:(v?.offsetLeft||0)+safe('left'),top:(v?.offsetTop||0)+safe('top'),width:(v?.width||document.documentElement.clientWidth)-safe('left')-safe('right'),height:(v?.height||document.documentElement.clientHeight)-safe('top')-safe('bottom')};}
function positionContext(dialog,point=null){if(!contextTarget)return;const anchor=calendarTrigger(contextTarget.date,contextTarget.id)||contextTarget.anchor;if(!anchor?.isConnected)return;anchor.setAttribute('aria-expanded','true');const v=contextViewport(),a=anchor.getBoundingClientRect();dialog.style.setProperty('--context-max-w',Math.max(1,v.width-16)+'px');dialog.style.setProperty('--context-max-h',Math.max(1,v.height-16)+'px');const r=dialog.getBoundingClientRect(),pos=contextPlacement(a,v,r.width,r.height,point);dialog.style.setProperty('--context-x',pos.x+'px');dialog.style.setProperty('--context-y',pos.y+'px');}
function showContext(dialog,date,id,anchor,point){contextTarget={date,id,anchor};const trigger=calendarTrigger(date,id)||anchor;trigger?.setAttribute('aria-expanded','true');if(dialog.open)dialog.close();dialog.showModal();positionContext(dialog,point);}
function restoreContextFocus(){if(!contextTarget)return;const {date,id,anchor}=contextTarget;const trigger=calendarTrigger(date,id)||anchor;trigger?.setAttribute('aria-expanded','false');if(trigger?.isConnected)trigger.focus({preventScroll:true});contextTarget=null;}
function closeContext(dialog,restore=true){if(dialog.open)dialog.close();if(restore)restoreContextFocus();else if(contextTarget)(calendarTrigger(contextTarget.date,contextTarget.id)||contextTarget.anchor)?.setAttribute('aria-expanded','false');}
function repositionContext(){for(const id of ['dayContext','statusDialog'])if($(id).open)positionContext($(id));}
window.addEventListener('resize',repositionContext);window.visualViewport?.addEventListener('resize',repositionContext);window.visualViewport?.addEventListener('scroll',repositionContext);
function openDayContext(d,anchor){dayDate=d;selectedHour=null;selectedRowId=null;showContext($('dayContext'),d,null,anchor);$('dayContextAction').focus({preventScroll:true});}
function closeDayContext(){closeContext($('dayContext'));}
$('dayContextAction').textContent=tr('Tagesplan bearbeiten');$('dayContext').setAttribute('aria-label',tr('Tagesplan bearbeiten'));$('dayContextAction').addEventListener('click',()=>{closeContext($('dayContext'),false);openBatch();});$('dayContext').addEventListener('cancel',e=>{e.preventDefault();closeDayContext();});
function openStatus(x,fromDay=false,anchor=null,point=null){if(x.managed){openDay(x.date,x.start);return;}quickTarget={...x};returnToDay=fromDay;dayDate=x.date;selectedHour=x.start;selectedRowId=x.id;if($('dayDialog').open)$('dayDialog').close();$('statusMeta').textContent=(section==='school'?poolNames[pool]:poolNames.club)+' · '+formatDate(x.date);$('statusTime').textContent=Plan.fmt(x.start)+' – '+Plan.fmt(x.end);const classText=x.className&&x.className!=='–'?(section==='school'?tr('Klasse '):'')+x.className:'';$('statusClass').textContent=classText;$('statusClass').hidden=!classText;$('statusTitle').textContent=x.name;$('priorReason').textContent=x.reason?tr('Grund: ')+shownReason(x):'';$('priorReason').hidden=x.status!=='cancelled';if(!x.reason&&x.status==='cancelled')$('priorReason').textContent=tr('Grund erfassen');const buttons=attendanceButtons(x,(status,control)=>{const t=quickTarget,back=returnToDay;if(!t)return;if(status==='cancelled'){quickTarget=null;closeContext($('statusDialog'),false);if(!chooseAttendance(t,status,back,control))restoreContextFocus();return;}if(chooseAttendance(t,status,back,control)){quickTarget=null;closeContext($('statusDialog'),!back);if(back)openDay(t.date,t.start);}});$('statusChoices').replaceChildren(buttons);showContext($('statusDialog'),x.date,x.id,anchor,point);$('statusTitle').focus({preventScroll:true});}
function closeStatus(){const x=quickTarget;quickTarget=null;closeContext($('statusDialog'),!returnToDay);if(x&&returnToDay)openDay(x.date,x.start);}
$('priorReason').addEventListener('click',()=>{if(!quickTarget)return;const x=latestLocal(quickTarget),back=returnToDay;if(!x||x.managed)return;quickTarget=null;closeContext($('statusDialog'),false);openCancel(x,back);});$('closeStatus').addEventListener('click',closeStatus);$('statusDialog').addEventListener('cancel',e=>{e.preventDefault();closeStatus();});
$('statusDetails').addEventListener('click',()=>{if(!quickTarget)return;const x=quickTarget;quickTarget=null;closeContext($('statusDialog'),false);openEditor(x,x.start,x.end,returnToDay);});
function bindSlot(b,x,d,m,end=m+60){let timer=null,origin=null,held=false,touch=false;
 const clear=()=>{clearTimeout(timer);timer=null;origin=null;gesturePending=false;b.classList.remove('holding');};
 b.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&e.pointerType!=='pen'){touch=false;return;}touch=true;held=false;origin={x:e.clientX,y:e.clientY};gesturePending=true;if(x){b.classList.add('holding');timer=setTimeout(()=>{if(!origin)return;if(!b.isConnected||document.hidden){clear();return;}const point=origin;held=true;clear();try{b.setPointerCapture?.(e.pointerId)}catch{}openStatus(x,false,b,point);},500);}});
 b.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10)clear();});
 for(const type of ['pointerup','pointercancel','pointerleave'])b.addEventListener(type,clear);
 b.addEventListener('contextmenu',e=>{if(x&&touch)e.preventDefault();});
 b.addEventListener('click',e=>{if(held){held=false;return;}if(!x){dayDate=d;selectedHour=m;openEditor(null,m,end,false);return;}openStatus(x,false,b);});
}
function shortName(name){return name.slice(0,3).toUpperCase()||'SCH';}
function changeStatus(x,status){if(x.managed||!attendanceStates.includes(status)||status===canonical(x.status))return false;if(status==='cancelled'){openCancel(x);return true;}const updated={...x,status};if(x.status==='cancelled'&&Plan.potentialOverlap(updated,advisoryRows(x.date,selectedKey()))&&!confirmOverlap())return false;delete updated.reason;record(statusLabel(status),x,updated,true);return true;}
const reasons=Plan.reasonKeys;
function renderReasons(selected){$('reasonOptions').replaceChildren(...reasons.map((reason,i)=>{const label=el('label',null,'reason-option'),radio=el('input');radio.type='radio';radio.name='absenceReason';radio.value=reason;radio.id='reason-'+i;radio.checked=reason===selected;label.setAttribute('for',radio.id);label.append(radio,el('span',tr(reason)));return label;}));updateReasonField();}
function updateReasonField(){const custom=$('reasonOptions').querySelector('input:checked')?.value==='Sonstiges';$('cancelNoteWrap').hidden=!custom;$('cancelNote').required=custom;if(!custom)$('cancelNote').value='';}
$('reasonOptions').addEventListener('change',updateReasonField);
function openCancel(x,back=$('dayDialog').open){if(x.managed)return;cancelReturn=back;cancelTarget={...x};dayDate=x.date;selectedHour=x.start;$('cancelTitle').textContent=x.name;const {key,note}=parseReason(x.reason,reasons);renderReasons(key);if(key==='Sonstiges')$('cancelNote').value=note;$('cancelError').textContent='';$('dayDialog').close();$('cancelDialog').showModal();}
function closeCancel(){cancelTarget=null;$('cancelDialog').close();if(cancelReturn)openDay(dayDate,selectedHour);else restoreContextFocus();}
$('closeCancel').addEventListener('click',closeCancel);$('cancelDialog').addEventListener('cancel',e=>{e.preventDefault();closeCancel()});
$('cancelForm').addEventListener('submit',e=>{e.preventDefault();const reason=$('reasonOptions').querySelector('input:checked')?.value,note=$('cancelNote').value.trim();if(!reason||reason==='Sonstiges'&&!note){$('cancelError').textContent=tr('Bitte einen Grund angeben.');return;}if(!cancelTarget)return;const x=latestLocal(cancelTarget);if(!x){$('cancelError').textContent=tr('Der Termin wurde inzwischen geändert.');return;}const prior=parseReason(x.reason,reasons),full=reason==='Sonstiges'?reason+' – '+note:prior.key===reason&&prior.note?reason+' – '+prior.note:reason;cancelTarget=null;$('cancelDialog').close();record(tr('Abwesenheit mit Grund'),x,{...x,status:'cancelled',reason:full},true);if(cancelReturn)openDay(x.date,x.start);else restoreContextFocus();});
let managedSlot=null,managedDates={};
function rowsFor(date){
 const rows=originalRowsFor(date);
 if(section==='club')return rows;
 const x=Plan.managedLesson(date,pool,managedDates[date]?.settings??managedSlot);
 return x?[...rows,x].sort((a,b)=>a.start-b.start):rows;
}
function advisoryRows(date,target){
 const rows=target==='club'?Plan.clubLessons(date,store[target].changes):Plan.lessons(date,store[target].changes,target);
 if(target==='club')return rows;
 const managed=Plan.managedLesson(date,target,managedDates[date]?.settings??managedSlot);
 return managed?[...rows,managed]:rows;
}
function confirmOverlap(){return confirm(tr('Mögliche Zeitüberschneidung im selben Becken oder Vereinsplan. Parallelbelegung kann möglich sein. Trotzdem speichern?'));}
function originalRowsFor(date){return section==='club'?Plan.clubLessons(date,data().changes):Plan.lessons(date,data().changes,pool);}
function bounds(){return section==='club'?Plan.clubBounds:Plan.schoolBounds;}
function suggestedTime(all){const [lo,hi]=bounds(),gap=Plan.gaps(all,lo,hi).find(x=>x.end-x.start>=10);return gap?{start:gap.start,end:Math.min(gap.end,gap.start+60)}:null;}
let planFocusDay=null,reviewReturn=false;
function reviewDate(){
 const today=Plan.berlin(),delta=week===weekOf(today.date)?Math.min(today.day,4):0;
 return Plan.plus(week,planFocusDay??delta);
}
function syncReviewDay(){
 if(!$('plan-review'))return;
 const date=reviewDate(),rows=rowsFor(date),{count,overdue,first}=Plan.reviewDay(rows,date,Plan.berlin());
 $('plan-review').style?.setProperty('--done',rows.length?100-count/rows.length*100+'%':'0%');
 $('plan-review').setAttribute?.('data-review-state',overdue?'overdue':count?'pending':'complete');
 $('plan-review-label').textContent=formatDate(date,true)+' · '+count+' '+tr('offen')+(overdue?' · '+overdue+' '+tr('überfällig'):'');
 $('plan-review-detail').textContent=first?Plan.fmt(first.start)+' · '+first.name:tr('Keine offenen Status');
 $('plan-review-button').textContent=first?tr('Status prüfen'):tr('Tagesliste öffnen');
}
function openReviewDay(){store=readLatest();reviewReturn=true;const date=reviewDate(),{first}=Plan.reviewDay(rowsFor(date),date,Plan.berlin());openDay(date,first?.start??null,first?.id??null);}
$('plan-review-button')?.addEventListener('click',openReviewDay);

function syncPlanFocus(days){
 const sessionCount=n=>{const forms={de:{one:'Termin',other:'Termine'},en:{one:'session',other:'sessions'},ru:{one:'занятие',few:'занятия',many:'занятий'}}[locale];return n+' '+(forms[new Intl.PluralRules(locale).select(n)]||forms.other);};
 const workspace=$('plan-workspace'),calendar=$('calendar');
 const chosen=Number.isInteger(planFocusDay)&&planFocusDay>=0&&planFocusDay<5?planFocusDay:null;
 workspace.hidden=false;
 if(chosen===null)calendar.removeAttribute('data-focus-day');else calendar.dataset.focusDay=String(chosen);
 $('plan-focus-week').setAttribute('aria-pressed',String(chosen===null));
 let total=0,minutes=0;
 for(const [i,row] of days.entries()){
  const date=Plan.plus(week,i),count=row.querySelectorAll('.lesson-slot').length,button=$('plan-focus-days').querySelectorAll('button')[i];
  row.hidden=chosen!==null&&i!==chosen;total+=row.hidden?0:count;
  if(!row.hidden)for(const slot of row.querySelectorAll('.lesson-slot:not(.cancelled)'))minutes+=Number(slot?.dataset?.end||0)-Number(slot?.dataset?.start||0);
  const dayLabel=new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}).format(new Date(date+'T12:00Z')),shortDate=formatDate(date,true);
  button.querySelector('span').textContent=dayLabel;button.querySelector('b').textContent=shortDate;button.setAttribute('aria-label',dayLabel+' '+shortDate+' · '+Plan.days[i]+' '+formatDate(date)+' · '+sessionCount(count));
  button.setAttribute('aria-pressed',String(chosen===i));button.setAttribute('aria-current',date===Plan.berlin?.()?.date?'date':'false');
 }
 $('plan-focus-note').textContent=(chosen===null?tr('Wochenplan')+' · ':'')+sessionCount(total)+' · '+minutes+' '+({de:'Min. Terminzeit',en:'min session time',ru:'мин занятий'})[locale];
 if($('plan-review'))syncReviewDay();
}
function planMotion(){
 if(!matchMedia('(prefers-reduced-motion:no-preference) and (forced-colors:none)').matches)return;
 for(const id of ['calendar','plan-focus-note'])$(id).animate?.([{opacity:.78,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'});
}
function setPlanFocus(day){if(planFocusDay===day)return;planFocusDay=day;syncPlanFocus([...$('calendar').children]);planMotion();}
$('plan-focus-week').addEventListener('click',()=>setPlanFocus(null));
for(const button of $('plan-focus-days').querySelectorAll('button'))button.addEventListener('click',()=>setPlanFocus(Number(button.dataset.day)));
function drawWeek(){const club=section==='club',now=Plan.berlin();$('calendar').classList.toggle('club-calendar',club);$('kw').textContent=tr('KW ')+weekNumber(week);$('range').textContent=formatDate(week,true)+' – '+formatDate(Plan.plus(week,4));$('today').setAttribute('aria-label',$('kw').textContent+' '+$('range').textContent+' · '+tr('Kalenderwoche auswählen'));const days=[];for(let i=0;i<5;i++){const d=Plan.plus(week,i),all=rowsFor(d),row=el('section',null,'day compact-day'+(d===now.date?' today':''));const h=el('h2'),head=btn(null,e=>openDayContext(d,e.currentTarget),'dayhead');head.dataset.date=d;head.setAttribute('aria-expanded','false');head.setAttribute('aria-controls','dayContext');head.setAttribute('aria-haspopup','dialog');const dayLabel=el('b',Plan.days[i]),chevron=el('span','›','day-chevron');
 chevron.setAttribute('aria-hidden','true');
 if(d===now.date){head.setAttribute('aria-current','date');dayLabel.append(' ',el('span',tr('Heute'),'today-tag'));}
 head.append(dayLabel,' ',el('small',formatDate(d,true)),chevron);
 head.setAttribute('aria-label',dayLabel.textContent+' '+formatDate(d)+' · '+tr('Tagesplan ').trim());
 h.append(head);row.append(h);const line=el('div',null,'lesson-strip');line.style.setProperty('--count',String(Math.max(1,Math.min(6,all.length))));for(const x of all){const status=canonical(x.status),slot=el('button',null,'slot lesson-slot '+status+(d===now.date&&now.minute>=x.start&&now.minute<x.end?' active':'')+(x.id===flashId&&Date.now()<flashUntil?' flash':''));slot.type='button';slot.dataset.date=d;slot.dataset.lessonId=x.id;slot.setAttribute('aria-haspopup','dialog');slot.setAttribute('aria-expanded','false');slot.setAttribute('aria-controls',x.managed?'dayDialog':'statusDialog');slot.dataset.start=String(x.start);slot.dataset.end=String(x.end);const top=el('span',null,'slot-top');const times=el('span',null,'slot-times');times.append(el('span',Plan.fmt(x.start),'time'),' ',el('span',Plan.fmt(x.end),'end-time'));top.append(times,icon(status));// The visible name switches between full and abbreviated at the CSS breakpoint.
 const short=el('span',club?x.name:shortName(x.name),'short');
 slot.append(top,' ',el('span',x.name,'name'),short);if(x.className&&x.className!=='–'&&!club)slot.append(' ',el('span',x.className,'slot-class'));if(club&&x.name==='SSV'&&x.className.includes(tr('Vorschlag')))slot.append(' ',el('span',tr('Vorschlag'),'slot-class'));const label=Plan.days[i]+' '+Plan.fmt(x.start)+'–'+Plan.fmt(x.end)+' '+x.name+(x.className&&x.className!=='–'?' · '+x.className:'')+' · '+statusLabel(status)+(x.reason?' · '+shownReason(x):'');slot.title=label;
 const details=[Plan.days[i],statusLabel(status)];
 if(short.textContent!==x.name)details.push(x.name);
 if(x.reason)details.push(shownReason(x));
 if(club&&x.className&&x.className!=='–')details.push(x.className);
 if(x.managed)details.push(tr('Nur über Administration änderbar'));
 if(x.managed){slot.title=label+' · '+tr('Pilot')+' · '+tr('Nur über Administration änderbar');slot.classList.add('managed-slot');slot.append(' ',el('span',tr('Pilot'),'slot-class'));slot.addEventListener('click',()=>openDay(d,x.start,x.id));}else bindSlot(slot,x,d,x.start,x.end);
 slot.append(el('span',' · '+details.join(' · '),'sr-only'));
 line.append(slot);}if(all.length)row.append(line);else row.append(el('p',tr('Keine Termine. Tag öffnen zum Eintragen.'),'empty-day'));days.push(row);}replaceWeek(days);}
function dayAnchor(){return $('calendar').querySelector('.dayhead[data-date="'+dayDate+'"]');}
function replaceWeek(days){syncPlanFocus(days);$('calendar').replaceChildren(...days);repositionContext();}
function closeDayPanel(){if($('dayDialog').open)$('dayDialog').close();const anchor=reviewReturn?$('plan-review-button'):dayAnchor();reviewReturn=false;anchor?.focus({preventScroll:true});}
$('dayDialog').addEventListener('cancel',e=>{e.preventDefault();closeDayPanel();});
function openDay(d,m=null,id=dayDate===d&&selectedHour===m?selectedRowId:null){const panel=$('dayDialog');dayDate=d;selectedHour=m;selectedRowId=id;if(!dayAnchor()){week=weekOf(d);if(planFocusDay!==null)planFocusDay=Plan.weekday(d);drawWeek();}else if(planFocusDay!==null&&planFocusDay!==Plan.weekday(d))setPlanFocus(Plan.weekday(d));drawDay();if(!panel.open)panel.showModal();$('closeDay').focus({preventScroll:true});syncUndo();if(m!==null){const rows=$('dayRows'),r=[...rows.children].find(x=>x.dataset.rowId===id)||rows.querySelector('[data-hour="'+m+'"]');if(r){r.focus({preventScroll:true});r.scrollIntoView({block:'nearest'});}}}
function managedAttendance(x){const status=el('span',null,'managed-status');status.setAttribute('aria-label',statusLabel(canonical(x.status))+' · '+tr('Pilot'));status.append(icon(x.status),el('span',tr('Pilot')));return status;}
function drawDay(){if(!dayDate)return;const priorScroll=$('dayDialog').scrollTop,club=section==='club',all=rowsFor(dayDate);$('dayTitle').textContent=(Plan.days[Plan.weekday(dayDate)]||'Tag')+' · '+formatDate(dayDate);const rows=[];for(const x of all){const row=el('div',null,'dayrow school-dayrow'+((selectedRowId?x.id===selectedRowId:x.start===selectedHour)?' target':''));row.dataset.hour=String(x.start);row.dataset.rowId=x.id;row.tabIndex=-1;row.setAttribute('role','group');row.setAttribute('aria-label',x.name+' · '+Plan.fmt(x.start)+'–'+Plan.fmt(x.end));if(x.managed){row.classList.add('managed-dayrow');const name=el('div',null,'managed-name');name.append(el('strong',x.name),el('small',tr('Nur über Administration änderbar')));row.replaceChildren(el('span',Plan.fmt(x.start)+'–'+Plan.fmt(x.end),'hour'),name,managedAttendance(x));rows.push(row);continue;}row.classList.add('attendance-row');const identity=el('div',null,'attendance-identity'),label=el('strong',x.name),sub=el('small',club?x.className:tr('Klasse ')+x.className),time=el('span',Plan.fmt(x.start)+'–'+Plan.fmt(x.end),'attendance-time');identity.append(label,sub);const edit=btn(tr('Bearbeiten'),()=>openEditor(x,x.start,x.end,true),'attendance-edit');edit.setAttribute('aria-label',tr('Termin bearbeiten')+' · '+x.name+' · '+Plan.fmt(x.start));row.replaceChildren(identity,time,attendanceButtons(x,(status,control)=>chooseAttendance(x,status,true,control)),edit);if(x.status==='cancelled')row.append(btn(tr('Grund: ')+(shownReason(x)||tr('Noch nicht dokumentiert')),()=>openCancel(x),'reason-link'));rows.push(row);}if(all.filter(x=>!x.managed).length<6){const add=btn(null,()=>{const t=suggestedTime(rowsFor(dayDate));if(!t){const [lo,hi]=bounds();openEditor(null,lo,Math.min(lo+60,hi),true);$('formError').textContent=tr('Keine freie Zeit im Plan. Bitte Zeit für eine mögliche Parallelbelegung prüfen.');return;}openEditor(null,t.start,t.end,true);},'blank-lesson');add.append(icon('free'),el('span',club?tr('Verein hinzufügen'):tr('Schule hinzufügen')));add.setAttribute('aria-label',club?tr('Verein hinzufügen'):tr('Schule hinzufügen'));rows.push(add);}$('dayRows').replaceChildren(...rows);$('dayDialog').scrollTop=priorScroll;const school=[...Plan.lessons(dayDate,store.demo.changes,'demo'),...Plan.lessons(dayDate,store.kurs.changes,'kurs')];$('clubDayNote').hidden=!club||!all.some(x=>x.status!=='cancelled'&&school.some(y=>y.status!=='cancelled'&&Plan.overlap(x,y)));}

const fieldDialog=el('dialog'),fieldTitle=el('h2'),fieldChoices=el('div'),fieldClose=btn('×',()=>fieldDialog.close(),'close');fieldDialog.id='fieldPicker';fieldTitle.id='fieldTitle';fieldDialog.setAttribute('aria-labelledby',fieldTitle.id);fieldClose.setAttribute('aria-label',({de:'Abbrechen',en:'Cancel',ru:'Отмена'})[locale]);fieldChoices.className='field-choices';const fieldHead=el('div',null,'dialog-head');fieldHead.append(fieldTitle,fieldClose);fieldDialog.append(fieldHead,fieldChoices);document.body.append(fieldDialog);
function fieldText(f){return f.tagName==='SELECT'?f.selectedOptions[0]?.textContent:f.type==='date'&&f.value?formatDate(f.value):f.value;}
function refreshField(f){const b=f.nextElementSibling;if(b?.classList.contains('field-trigger')){b.textContent=fieldText(f)||'—';b.setAttribute('aria-label',b.dataset.label+' · '+b.textContent);}}
function installField(f){if(f.hidden){refreshField(f);return;}const label=f.getAttribute('aria-label')||f.labels[0]?.firstChild.textContent.trim(),b=btn(fieldText(f)||'—',()=>openField(f,label),'field-trigger');b.dataset.label=label;b.setAttribute('aria-label',label+' · '+b.textContent);b.setAttribute('aria-haspopup','dialog');b.disabled=f.disabled;f.hidden=true;f.after(b);f.addEventListener('click',e=>{e.preventDefault();if(!b.disabled)b.click();});}
let finishWheel=null;
fieldDialog.addEventListener('close',()=>{finishWheel?.();finishWheel=null;});
const wheelIndex=(top,max)=>Math.max(0,Math.min(max,Math.round(top/44)));
const wheelDigits=(value,max)=>/^\d{1,2}$/.test(value)&&Number(value)<=max?Number(value):null;
function wheelTime(h,m,lo,hi){const n=h*60+m;return Number.isInteger(h)&&Number.isInteger(m)&&h>=0&&h<24&&m>=0&&m<60&&n>=lo&&n<=hi?Plan.fmt(n):null;}
function renderTimeWheels(f,write){
 const lo=Plan.parseTime(f.min),hi=Plan.parseTime(f.max),current=Plan.parseTime(f.value),initial=Number.isFinite(current)?current:lo,values=[Math.floor(initial/60),initial%60],max=[23,59],wheels=[],captions=({de:['Stunde','Minute','Zeit außerhalb der Belegungszeit'],en:['Hour','Minute','Time outside schedule'],ru:['Часы','Минуты','Время вне расписания']})[locale],grid=el('div',null,'time-wheels'),message=el('p',null,'wheel-message');message.setAttribute('role','status');let timer;
 const commit=()=>{clearTimeout(timer);const value=wheelTime(...values,lo,hi);message.textContent=value?'':captions[2];if(value)write(value);};
 const readout=()=>{const value=wheelTime(...values,lo,hi);message.textContent=value?'':captions[2];};
 const set=(i,n,scroll=false,settle=false)=>{const w=wheels[i],old=values[i];values[i]=n;w.children[old]?.removeAttribute('data-selected');w.children[n]?.setAttribute('data-selected','');w.setAttribute('aria-valuenow',n);w.setAttribute('aria-valuetext',String(n).padStart(2,'0'));if(scroll)w.scrollTop=n*44;readout();clearTimeout(timer);if(settle)commit();else timer=setTimeout(commit,100);};
 for(let i=0;i<2;i++){const wrap=el('div',null,'time-wheel-wrap'),label=el('b',captions[i]),wheel=el('div',null,'time-wheel'),entry=el('input');wheel.tabIndex=0;wheel.setAttribute('role','spinbutton');wheel.setAttribute('aria-label',captions[i]);wheel.setAttribute('aria-valuemin','0');wheel.setAttribute('aria-valuemax',String(max[i]));wheel.setAttribute('aria-valuenow',String(values[i]));wheel.setAttribute('aria-valuetext',String(values[i]).padStart(2,'0'));entry.type='text';entry.inputMode='numeric';entry.maxLength=2;entry.hidden=true;entry.className='wheel-direct';entry.setAttribute('aria-label',captions[i]);
  for(let n=0;n<=max[i];n++){const row=el('span',String(n).padStart(2,'0'));row.dataset.value=String(n);row.setAttribute('aria-hidden','true');if(n===values[i])row.setAttribute('data-selected','');wheel.append(row);}
  wheels.push(wheel);const enter=()=>{entry.hidden=false;delete entry.dataset.cancel;entry.value=String(values[i]).padStart(2,'0');entry.removeAttribute('aria-invalid');entry.focus({preventScroll:true});entry.select();};const direct=()=>{const n=wheelDigits(entry.value,max[i]);if(n===null){entry.setAttribute('aria-invalid','true');return false;}entry.removeAttribute('aria-invalid');set(i,n,true,true);return true;};
  entry.addEventListener('input',()=>{if(entry.value.length===2)direct();});entry.addEventListener('blur',()=>{if(!entry.dataset.cancel)direct();entry.hidden=true;});entry.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(direct()){entry.hidden=true;wheel.focus({preventScroll:true});}}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();entry.dataset.cancel='true';entry.hidden=true;wheel.focus({preventScroll:true});}});
  wheel.addEventListener('scroll',()=>{const n=wheelIndex(wheel.scrollTop,max[i]);if(n!==values[i])set(i,n);},{passive:true});wheel.addEventListener('click',e=>{const row=e.target.closest('[data-value]');if(!row)return;const n=Number(row.dataset.value);if(n===values[i])enter();else set(i,n,true,true);});wheel.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();enter();return;}const add=e.key==='ArrowUp'||e.key==='ArrowRight'?1:e.key==='ArrowDown'||e.key==='ArrowLeft'?-1:0;if(add||e.key==='Home'||e.key==='End'){e.preventDefault();set(i,e.key==='Home'?0:e.key==='End'?max[i]:Math.max(0,Math.min(max[i],values[i]+add)),true,true);}});
  wrap.append(label,wheel,entry);grid.append(wrap);
 }
 fieldChoices.append(grid,message);fieldDialog.showModal();wheels.forEach((w,i)=>w.scrollTop=values[i]*44);wheels[0].focus({preventScroll:true});finishWheel=commit;readout();
}
function openField(f,label){const focus=()=> (fieldChoices.querySelector('[aria-pressed=true]')||fieldChoices.firstElementChild)?.focus({preventScroll:true}),list=()=>fieldChoices.replaceChildren(),choice=(text,fn,selected=false)=>{const b=btn(text,fn);b.setAttribute('aria-pressed',String(selected));fieldChoices.append(b);return b;},write=v=>{if(f.value!==v){f.value=v;f.dispatchEvent(new Event('change',{bubbles:true}));refreshField(f);}},save=v=>{write(v);fieldDialog.close();};fieldTitle.textContent=label;list();
 if(f.tagName==='SELECT'){for(const o of f.options)choice(o.textContent,()=>save(o.value),o.selected);}
 else if(f.type==='date'){let first=(f.value||dayDate).slice(0,7)+'-01';const month=()=>{list();choice('‹',()=>{first=Plan.plus(first,-1).slice(0,7)+'-01';month()}).setAttribute('aria-label',({de:'Vorheriger Monat',en:'Previous month',ru:'Предыдущий месяц'})[locale]);fieldChoices.append(el('b',first.slice(0,7)));choice('›',()=>{first=Plan.plus(first,32).slice(0,7)+'-01';month()}).setAttribute('aria-label',({de:'Nächster Monat',en:'Next month',ru:'Следующий месяц'})[locale]);for(let d=first;d.slice(0,7)===first.slice(0,7);d=Plan.plus(d,1))if(Plan.weekday(d)<5)choice(formatDate(d,true),()=>save(d),d===f.value);focus();};month();}
 else {renderTimeWheels(f,write);return;}
 fieldDialog.showModal();focus();}
function openEditor(x,m=480,until=m+60,back=$('dayDialog').open){if(x?.managed)return;editReturnDay=back;editing=x?{...x}:null;$('editArea').textContent=poolNames[selectedKey()].toUpperCase();$('editHeading').textContent=x?tr('Termin bearbeiten'):tr('Einrichtung eintragen');$('editName').value=x?.name||'';$('editNameLabel').textContent=section==='club'?tr('Verein / Gruppe'):tr('Schule / Einrichtung');$('editClass').value=x?.className||'';$('editDate').value=x?.date||dayDate;$('editPoolWrap').hidden=section==='club';$('editPool').value=pool;const [min,max]=bounds();for(const id of ['editStart','editEnd']){$(id).min=Plan.fmt(min);$(id).max=Plan.fmt(max);$(id).lang=locale;}$('editStart').value=Plan.fmt(x?.start??m);$('editStart').dataset.previous=String(x?.start??m);$('editEnd').value=Plan.fmt(x?.end??until);$('editEnd').dataset.manual='false';$('editClassLabel').textContent=section==='club'?tr('Gruppe'):tr('Klasse');$('editClass').placeholder=section==='club'?tr('Optional'):tr('z. B. 3a');$('formError').textContent='';$('clearLesson').hidden=!x||x.status!=='planned';$('dayDialog').close();for(const id of ['editDate','editPool','editStart','editEnd'])installField($(id));$('editDialog').showModal();$('closeEdit').focus({preventScroll:true});}
$('editEnd').addEventListener('change',()=>{$('editEnd').dataset.manual='true';});
$('editStart').addEventListener('change',()=>{const start=Plan.parseTime($('editStart').value),old=Number($('editStart').dataset.previous),end=Plan.parseTime($('editEnd').value);if(!Number.isFinite(start))return;if($('editEnd').dataset.manual!=='true'||!Number.isFinite(end)||end<=start){const duration=end-old;$('editEnd').value=Plan.fmt(Math.min(bounds()[1],start+(duration>0?duration:60)));}$('editStart').dataset.previous=String(start);refreshField($('editEnd'));});
function closeEditor(){if($('editDialog').open)$('editDialog').close();editing=null;if(editReturnDay)openDay(dayDate,selectedHour);else restoreContextFocus();}
$('editForm').addEventListener('submit',e=>{e.preventDefault();if(editing){const latest=latestLocal(editing);if(!latest){$('formError').textContent=tr('Der Termin wurde inzwischen geändert.');return;}editing=latest;}const source=selectedKey(),target=section==='club'?'club':$('editPool').value,transfer=source!==target,start=Plan.parseTime($('editStart').value),x={id:editing&&!transfer?editing.id:'new:'+crypto.randomUUID(),date:$('editDate').value,name:$('editName').value.trim(),className:$('editClass').value.trim()||'–',start,end:Plan.parseTime($('editEnd').value),status:editing?.status||'planned',...(editing?.reason?{reason:editing.reason}:{})};const error=section==='club'?Plan.clubValidate(x,store[target].changes):Plan.validate(x,store[target].changes,target);if(error){$('formError').textContent=error;return;}if(Plan.potentialOverlap(x,advisoryRows(x.date,target))&&!confirmOverlap())return;const before=editing,action=!before?tr('Termin angelegt'):transfer?tr('Becken gewechselt'):before.date!==x.date||before.start!==x.start||before.end!==x.end?tr('Termin verschoben'):tr('Termin bearbeitet');editing=null;$('editDialog').close();if(transfer){if(before)writeRecord(source,{...before,removed:true});writeRecord(target,x);const ok=persist();pool=target;dayDate=x.date;week=weekOf(x.date);flashId=x.id;flashUntil=Date.now()+650;switchSection('school');announce(ok?action+tr(' gespeichert.'):tr('Speicherung im Browser nicht verfügbar.'));}else{record(action,before,x);if(x.date!==dayDate){dayDate=x.date;week=weekOf(x.date);drawWeek();}}if(editReturnDay)openDay(dayDate,x.start);else restoreContextFocus();});
$('clearLesson').addEventListener('click',()=>{if(!editing)return;const x=latestLocal(editing);if(!x||x.status!=='planned'){announce(tr('Der Termin wurde inzwischen geändert.'));return;}editing=null;$('editDialog').close();record(tr('Termin entfernt'),x,{...x,removed:true});if(editReturnDay)openDay(dayDate);else restoreContextFocus();});
$('closeEdit').addEventListener('click',closeEditor);$('editDialog').addEventListener('cancel',e=>{e.preventDefault();closeEditor();});$('closeDay').addEventListener('click',closeDayPanel);
for(const name of Plan.schools){const o=el('option');o.value=name;$('schoolOptions').append(o);}
function openBatch(){batchReturnDay=$('dayDialog').open;const all=originalRowsFor(dayDate),club=section==='club';$('batchArea').textContent=poolNames[selectedKey()].toUpperCase()+tr(' · TAGESPLAN');$('batchTitle').textContent=Plan.days[Plan.weekday(dayDate)]+' · '+formatDate(dayDate);$('batchError').textContent='';const rows=[];batchEntries=[...all];while(batchEntries.length<6)batchEntries.push(null);batchEntries.forEach((x,i)=>{const row=el('div',null,'batchrow'),times=el('div',null,'batchtimes'),start=el('input'),end=el('input');start.type='time';end.type='time';start.step='60';end.step='60';start.lang=locale;end.lang=locale;const [min,max]=bounds();start.min=end.min=Plan.fmt(min);start.max=end.max=Plan.fmt(max);start.id='batchtime-'+i;end.id='batchend-'+i;start.setAttribute('aria-label',tr('Beginn Termin ')+(i+1));end.setAttribute('aria-label',tr('Ende Termin ')+(i+1));start.value=x?Plan.fmt(x.start):'';end.value=x?Plan.fmt(x.end):'';start.addEventListener('change',()=>{const m=Plan.parseTime(start.value),until=Plan.parseTime(end.value);if(Number.isFinite(m)&&(!Number.isFinite(until)||until<=m))end.value=Plan.fmt(Math.min(bounds()[1],m+60));refreshField(end);});times.append(start,end);const input=el('input');input.id='batch-'+i;if(!club)input.setAttribute('list','schoolOptions');input.setAttribute('aria-label',(club?tr('Verein'):tr('Schule'))+tr(' Termin ')+(i+1));input.maxLength=70;input.value=x?.name||'';input.placeholder=club?tr('Verein'):tr('Schule');const cls=el('input');cls.id='batchclass-'+i;cls.setAttribute('aria-label',(club?tr('Gruppe'):tr('Klasse'))+tr(' Termin ')+(i+1));cls.placeholder=club?tr('Gruppe'):tr('Klasse');cls.maxLength=20;cls.value=x?.className==='–'?'':x?.className||'';row.append(times,input,cls);if(x&&x.status!=='planned'){start.disabled=true;end.disabled=true;input.disabled=true;cls.disabled=true;}installField(start);installField(end);rows.push(row);});$('batchRows').replaceChildren(...rows);$('dayDialog').close();$('batchDialog').showModal();}
function closeBatch(){$('batchDialog').close();if(batchReturnDay)openDay(dayDate,selectedHour);else restoreContextFocus();}
$('editWholeDay').addEventListener('click',openBatch);$('closeBatch').addEventListener('click',closeBatch);$('batchDialog').addEventListener('cancel',e=>{e.preventDefault();closeBatch();});
$('batchForm').addEventListener('submit',e=>{e.preventDefault();const updates=[],proposed=[];for(let i=0;i<batchEntries.length;i++){const x=batchEntries[i],field=$('batch-'+i),name=field.value.trim(),className=$('batchclass-'+i).value.trim()||'–',rawStart=$('batchtime-'+i).value,rawEnd=$('batchend-'+i).value;if(field.disabled){if(x)proposed.push(x);continue;}if(!name){if(x)updates.push({x,after:{...x,removed:true}});continue;}if(!rawStart||!rawEnd){$('batchError').textContent=tr('Bitte Beginn und Ende für ')+name+tr(' wählen.');return;}const after={id:x?.id||'new:'+crypto.randomUUID(),date:dayDate,start:Plan.parseTime(rawStart),end:Plan.parseTime(rawEnd),name,className,status:'planned'};proposed.push(after);if(!x||x.name!==name||x.className!==className||x.start!==after.start||x.end!==after.end)updates.push({x,after});}if(proposed.length>Math.max(6,batchEntries.filter(Boolean).length)){$('batchError').textContent=tr('Maximal sechs Termine pro Tag.');return;}for(const {after:x} of updates){if(x.removed)continue;if(!Plan.validTime(x)){$('batchError').textContent=tr('Ungültige Zeit: ')+x.name;return;}if(!Plan.withinSchedule(x,section==='club')){$('batchError').textContent=tr(section==='club'?'Sportvereine: 14:00–20:00 Uhr.':'Schulschwimmen: 08:00–15:00 Uhr.');return;}}if(!updates.length){closeBatch();return;}
 const snapshot=batchEntries.filter(Boolean);
 const isCurrentDay=()=>{
  store=readLatest();
  const current=originalRowsFor(dayDate);
  const fields=['id','date','start','end','name','className','status','reason','removed'];
  return current.length===snapshot.length&&snapshot.every(before=>current.some(now=>fields.every(k=>now[k]===before[k])));
 };
 const stale=()=>{$('batchError').textContent=tr('Der Tagesplan wurde inzwischen geändert. Bitte Eingaben sichern und den Tageseditor neu öffnen.');};
 if(!isCurrentDay()){stale();return;}
 const managed=advisoryRows(dayDate,selectedKey()).filter(x=>x.managed);
 if(updates.some(({after})=>Plan.potentialOverlap(after,[...proposed,...managed]))&&!confirmOverlap())return;
 if(!isCurrentDay()){stale();return;}
 $('batchDialog').close();for(const {after} of updates)writeRecord(selectedKey(),after);const ok=persist();drawWeek();announce(ok?tr('Tagesplan gespeichert.'):tr('Speicherung im Browser nicht verfügbar.'));if(batchReturnDay)openDay(dayDate,selectedHour);else restoreContextFocus();});
$('prev').addEventListener('click',()=>{week=Plan.plus(week,-7);drawWeek();planMotion();});$('next').addEventListener('click',()=>{week=Plan.plus(week,7);drawWeek();planMotion();});function isoYear(d){return Number(Plan.plus(weekOf(d),3).slice(0,4));}
function weekStart(year,number){return Plan.plus(weekOf(String(year)+'-01-04'),(number-1)*7);}
function drawWeekPicker(){ $('pickerYear').textContent=String(pickerYear);const current=weekOf(Plan.berlin().date),max=weekNumber(String(pickerYear)+'-12-28'),items=[];for(let i=1;i<=max;i++){const start=weekStart(pickerYear,i),b=btn(null,()=>{week=start;$('weekDialog').close();drawWeek();planMotion();},'week-choice'+(start===week?' selected':'')+(start===current?' current':''));b.append(el('b',tr('KW ')+i),el('small',formatDate(start,true)));b.setAttribute('aria-label',tr('KW ')+i+' · '+formatDate(start,true)+' – '+formatDate(Plan.plus(start,4)));b.setAttribute('aria-pressed',String(start===week));if(start===current)b.setAttribute('aria-current','date');items.push(b);}$('weekChoices').replaceChildren(...items); }
function closeWeek(){$('weekDialog').close();}
$('today').addEventListener('click',()=>{pickerYear=isoYear(week);drawWeekPicker();$('weekDialog').showModal();$('weekChoices').querySelector('.selected')?.scrollIntoView({block:'nearest'});});
const currentWeekButton=$('plan-current-week');function syncCurrentWeekButton(){if(!currentWeekButton)return;currentWeekButton.hidden=week===weekOf(Plan.berlin().date);currentWeekButton.textContent=({de:'Aktuelle Woche',en:'Current week',ru:'Текущая неделя'})[document.documentElement.lang]||'Aktuelle Woche'}
currentWeekButton?.addEventListener('click',()=>{week=weekOf(Plan.berlin().date);if(planFocusDay!==null)planFocusDay=Math.min(Plan.berlin().day,4);drawWeek();});
if(currentWeekButton){new MutationObserver(syncCurrentWeekButton).observe($('kw'),{childList:true,subtree:true,characterData:true});new MutationObserver(syncCurrentWeekButton).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});syncCurrentWeekButton();}
$('yearPrev').addEventListener('click',()=>{if(pickerYear>1900){pickerYear--;drawWeekPicker();}});$('yearNext').addEventListener('click',()=>{if(pickerYear<2100){pickerYear++;drawWeekPicker();}});$('closeWeek').addEventListener('click',closeWeek);$('currentWeek').addEventListener('click',()=>{week=weekOf(Plan.berlin().date);if(planFocusDay!==null)planFocusDay=Math.min(Plan.berlin().day,4);closeWeek();drawWeek();});
const tabPositions=new Map();
const tabKey=()=>week+':'+(section==='club'?'club':pool);
let planWideLayout=null;
const positionKey=()=>tabKey()+(planWideLayout===null?'':planWideLayout?':wide':':portrait');
function rememberTab(){tabPositions.set(positionKey(),document.scrollingElement?.scrollTop||0);}
function enterTab(){window.scrollTo({top:tabPositions.get(positionKey())||0,behavior:'instant'});}
function trackPlanLayout(){
 const media=window.matchMedia('(min-width:568px) and (orientation:landscape), (min-width:861px)');
 planWideLayout=media.matches;rememberTab();
 window.addEventListener('scroll',()=>{if(media.matches===planWideLayout)rememberTab();},{passive:true});
 media.addEventListener('change',()=>{
  const previous=tabPositions.get(positionKey())??(document.scrollingElement?.scrollTop||0);
  planWideLayout=media.matches;const destination=positionKey(),top=tabPositions.get(destination)??previous;
  requestAnimationFrame(()=>{if(positionKey()!==destination)return;window.scrollTo({top,behavior:'instant'});});
 });
}
function switchSection(value){if($('dayDialog').open)$('dayDialog').close();section=value;document.body.classList.toggle('sport',section==='club');$('clubTab').setAttribute('aria-pressed',String(section==='club'));$('pageTitle').textContent=section==='club'?tr('Sportvereine'):tr('Schulschwimmen');$('calendar').setAttribute('aria-label',(section==='club'?tr('Sportvereine'):poolNames[pool])+tr(' von Montag bis Freitag'));$('daySubtitle').textContent=section==='club'?tr('VEREINSPLAN · 14–20 UHR'):poolNames[pool].toUpperCase()+tr(' · 08–15 UHR');document.body.classList.toggle('course-pool',section==='school'&&pool==='kurs');$('sport2Pool').setAttribute('aria-pressed',String(section==='school'&&pool==='demo'));$('coursePool').setAttribute('aria-pressed',String(section==='school'&&pool==='kurs'));$('editWholeDay').hidden=false;drawWeek();}
$('sport2Pool').addEventListener('click',()=>{if(section==='school'&&pool==='demo')return;rememberTab();pool='demo';flashId='';switchSection('school');enterTab()});$('coursePool').addEventListener('click',()=>{if(section==='school'&&pool==='kurs')return;rememberTab();pool='kurs';flashId='';switchSection('school');enterTab()});
$('clubTab').addEventListener('click',()=>{if(section!=='club'){rememberTab();switchSection('club');enterTab()}})
;const planLanguage=document.getElementById('plan-language');
if(planLanguage){
 const query=new URLSearchParams(location.search),savedWeek=query.get('week'),savedPool=query.get('pool');
 if(savedWeek&&/^\d{4}-\d{2}-\d{2}$/.test(savedWeek)&&Number.isFinite(Date.parse(savedWeek+'T12:00Z'))&&new Date(savedWeek+'T12:00Z').toISOString().slice(0,10)===savedWeek&&savedWeek>='1900-01-01'&&savedWeek<='2100-12-31')week=weekOf(savedWeek);
 if(savedPool==='kurs')pool='kurs';if(savedPool==='club')section='club';
 if(matchMedia('(max-width:860px) and (orientation:portrait)').matches)planFocusDay=week===monday?Math.min(initial.day,4):0;
 const requestedDay=query.get('day');if(requestedDay==='week')planFocusDay=null;else if(/^[0-4]$/.test(requestedDay))planFocusDay=Number(requestedDay);
 planLanguage.value=locale;planLanguage.hidden=false;planLanguage.setAttribute('aria-label',({de:'Sprache',en:'Language',ru:'Язык'})[locale]);
 planLanguage.addEventListener('change',()=>{if(!['de','en','ru'].includes(planLanguage.value))return;const u=new URL(location.href);u.searchParams.set('lang',planLanguage.value);u.searchParams.set('day',planFocusDay??'week');u.searchParams.set('week',week);u.searchParams.set('pool',selectedKey());u.hash='';location.assign(u.href);});installField(planLanguage);
}
switchSection(section);if(window.matchMedia)trackPlanLayout();let lastClock=Plan.berlin(),clockTimer;
function updateClock(){
 const now=Plan.berlin();
 if(now.date!==lastClock.date){
  if(gesturePending||document.querySelector('dialog[open]'))return;
  if(week===weekOf(lastClock.date))week=weekOf(now.date);
  lastClock=now;drawWeek();return;
 }
 if(now.minute===lastClock.minute)return;
 lastClock=now;
 for(const slot of $('calendar').querySelectorAll('.slot[data-date]'))slot.classList.toggle('active',slot.dataset.date===now.date&&now.minute>=Number(slot.dataset.start)&&now.minute<Number(slot.dataset.end));
 syncReviewDay();
}
function scheduleClock(){
 clearTimeout(clockTimer);
 if(document.hidden)return;
 updateClock();
 clockTimer=setTimeout(scheduleClock,60025-Date.now()%60000);
}
document.addEventListener('visibilitychange',scheduleClock);
document.addEventListener('close',scheduleClock,true);
window.addEventListener('pageshow',scheduleClock);
scheduleClock();
const modalClosers={weekDialog:closeWeek,dayContext:closeDayContext,dayDialog:closeDayPanel,statusDialog:closeStatus,editDialog:closeEditor,cancelDialog:closeCancel,batchDialog:closeBatch};
function outsideDialog(dialog,event){const r=dialog.getBoundingClientRect();return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;}
for(const [id,close] of Object.entries(modalClosers)){const dialog=$(id);let startedOutside=false;dialog.addEventListener('pointerdown',e=>{startedOutside=e.target===dialog&&outsideDialog(dialog,e);});dialog.addEventListener('pointercancel',()=>{startedOutside=false;});dialog.addEventListener('click',e=>{if(startedOutside&&e.target===dialog&&outsideDialog(dialog,e)){startedOutside=false;close();}else startedOutside=false;});}
const view=location.hash.slice(1);
if(view==='picker')$('today').click();
if(view==='day')openDay(monday);
if(view==='edit'){dayDate=monday;openBatch()}
if(view==='status'||/^slot-[0-5]$/.test(view)){
 const list=rowsFor(monday);
 const item=view==='status'?(list.find(x=>x.status==='planned')||list[0]):list[Number(view.slice(5))];
 if(item)openStatus(item);else openDay(monday);
}
if(window!==window.top)document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
  e.preventDefault();parent.postMessage('close-plan',location.origin);
 }
});

document.addEventListener('DOMContentLoaded',()=>window.drWatchProject?.(x=>{
 if(!managedSlot&&!x&&!Object.keys(managedDates).length)return;
 managedDates=x?.dated??{};
 managedSlot=x&&typeof x.group==='string'?x:null;
 drawWeek();if($('dayDialog').open)drawDay();
}),{once:true});

/* Preserve status motion across Planner redraws. */
(()=>{
 const root=document.documentElement;if(root.dataset.drFinish!=='plan')return;
 const calendar=document.querySelector('#calendar');if(!calendar)return;
 const media=matchMedia('(max-width:860px) and (orientation:portrait) and (forced-colors:none) and (prefers-reduced-motion:no-preference)');
 const states=['planned','arrived','noshow','cancelled','departed'];let previous=new Map();const active=new Set();
 media.addEventListener('change',()=>{if(!media.matches){for(const a of active)a.cancel();active.clear()}});
 function update(){
  const scope=document.querySelector('.calendar-views button[aria-pressed=true]')?.id||'',next=new Map();
  for(const slot of calendar.querySelectorAll('.lesson-slot[data-lesson-id]')){
   const glyph=slot.querySelector('.glyph');if(!glyph)continue;
   const key=JSON.stringify([scope,slot.dataset.date,slot.dataset.lessonId]),status=states.find(x=>slot.classList.contains(x)),color=getComputedStyle(glyph).backgroundColor,old=previous.get(key);
   next.set(key,{status,color});
   if(old&&old.status!==status&&old.color!==color&&root.dataset.planApp==='true'&&media.matches&&glyph.animate){const a=glyph.animate([{backgroundColor:old.color},{backgroundColor:color}],{duration:180,easing:'ease-out'});active.add(a);const release=()=>active.delete(a);a.addEventListener('finish',release,{once:true});a.addEventListener('cancel',release,{once:true});}
  }
  previous=next;
 }
 update();new MutationObserver(update).observe(calendar,{childList:true});
})();
