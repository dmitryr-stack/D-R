/* Compact current calendar summary: only the presently rendered actual case rows. */
(()=>{
 const root=document.documentElement;if(root.dataset.drFinish!=='plan')return;
 const calendar=document.querySelector('#calendar');if(!calendar)return;
 const box=document.createElement('section');box.className='plan-week-overview';calendar.before(box);
 const labels={de:['Termine','Anwesend','Fehlt','Abgesagt'],en:['Sessions','Arrived','No-show','Cancelled'],ru:['Занятия','Пришли','Не пришли','Отменено']};
 function update(){
  const rows=[...calendar.querySelectorAll('.day:not([hidden]) .lesson-slot')],words=labels[root.lang]||labels.de,values=[rows.length,rows.filter(x=>x.classList.contains('arrived')).length,rows.filter(x=>x.classList.contains('noshow')).length,rows.filter(x=>x.classList.contains('cancelled')).length];
  box.hidden=root.dataset.planApp!=='true';box.setAttribute('aria-label',(calendar.hasAttribute('data-focus-day')?{de:'Tagesübersicht',en:'Day summary',ru:'Итоги дня'}:{de:'Zusammenfassung dieser Woche',en:'This week summary',ru:'Итоги этой недели'})[root.lang]||'Summary');
  box.replaceChildren(...values.map((n,i)=>{const a=document.createElement('div'),b=document.createElement('strong'),c=document.createElement('small');b.textContent=n;c.textContent=words[i];a.append(b,c);return a}))
 }
 update();new MutationObserver(update).observe(calendar,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['lang','data-plan-app']});
})();
/* Optional drag handle only for selection sheets, never an editor/save window. */
(()=>{
 const root=document.documentElement,phone=matchMedia('(max-width:860px) and (orientation:portrait)');
 const selector='#visit-calendar,#pool-choice,#weekDialog,.dr-picker-dialog';
 const mobile=()=>phone.matches&&(root.hasAttribute('data-visitor-app')||root.dataset.poolApp==='true'||root.dataset.planApp==='true');
 function syncTask(){const nav=document.querySelector('#dock,.dock,[data-project-tabs]'),current=nav?.querySelector('a[aria-current]')?.hash||location.hash;
  const task=root.dataset.planApp==='true'||(mobile()&&!!current&&!['#home','#start','#main','#screen'].includes(current));
  root.toggleAttribute('data-case-task',task);
 }
 const routeNav=document.querySelector('#dock,.dock,[data-project-tabs]');if(routeNav)new MutationObserver(syncTask).observe(routeNav,{attributes:true,attributeFilter:['aria-current'],childList:true,subtree:true});
 addEventListener('hashchange',syncTask);addEventListener('popstate',syncTask);phone.addEventListener('change',syncTask);syncTask();
 const cancel=dialog=>{if(dialog.open&&dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close()};
 function prepare(dialog){
  const old=dialog.querySelector(':scope > .dr-sheet-handle');
  if(!mobile()||!dialog.open||dialog.hasAttribute('data-course-popup')){old?.remove();return}
  if(old){old.setAttribute('aria-label',({de:'Fenster schließen',en:'Close sheet',ru:'Закрыть окно'})[root.lang]||'Close sheet');return}
  const b=document.createElement('button');b.type='button';b.className='dr-sheet-handle';b.setAttribute('data-no-swipe','');b.setAttribute('aria-label',({de:'Fenster schließen',en:'Close sheet',ru:'Закрыть окно'})[root.lang]||'Close sheet');
  let drag=null,skip=false;
  const reset=()=>{dialog.removeAttribute('data-dr-sheet-drag');dialog.style.removeProperty('--dr-sheet-drag')};
  b.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,y:e.clientY};skip=false;try{b.setPointerCapture(e.pointerId)}catch{}});
  b.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dy=e.clientY-drag.y;if(Math.abs(dy)>7)skip=true;dialog.setAttribute('data-dr-sheet-drag','');dialog.style.setProperty('--dr-sheet-drag',Math.max(0,Math.min(180,dy))+'px')});
  b.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const dismiss=e.clientY-drag.y>70;drag=null;reset();if(dismiss){skip=true;cancel(dialog)}});
  b.addEventListener('pointercancel',()=>{drag=null;skip=true;reset()});
  b.addEventListener('click',()=>{if(!skip)cancel(dialog);skip=false});
  dialog.prepend(b);
 }
 function install(){for(const d of document.querySelectorAll(selector)){prepare(d);new MutationObserver(()=>prepare(d)).observe(d,{attributes:true,attributeFilter:['open','data-course-popup'],childList:true})}}
 install();phone.addEventListener('change',()=>document.querySelectorAll(selector).forEach(prepare));
 new MutationObserver(()=>{syncTask();document.querySelectorAll(selector).forEach(prepare)}).observe(root,{attributes:true,attributeFilter:['lang','data-pool-app','data-plan-app']});
})();
/* RC210: dedicated app tabs own their primary action; no duplicate home shortcut injection. */
/* Actual Fresh output only. */
(()=>{
 const root=document.documentElement;if(root.dataset.drFinish!=='fresh')return;
 const query=matchMedia('(max-width:860px) and (orientation:portrait) and (forced-colors:none) and (prefers-reduced-motion:no-preference)');
 for(const [selector,frames] of [
  ['#bowl-live-total',[{transform:'scale(.98)'},{transform:'scale(1.025)',offset:.55},{transform:'scale(1)'}]],
  ['#bowl-quantity-total',[{opacity:.7},{opacity:1}]],
  ['#bowl-status',[{opacity:.7,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}]]
 ]){
  const el=document.querySelector(selector);if(!el)continue;let last=el.textContent,active;
  new MutationObserver(()=>{const value=el.textContent;if(value===last)return;last=value;active?.cancel();if(!value.trim()||!root.hasAttribute('data-visitor-app')||!query.matches||!el.getClientRects().length||!el.animate)return;active=el.animate(frames,{duration:180,easing:'ease-out'});}).observe(el,{childList:true,subtree:true,characterData:true});
  query.addEventListener('change',()=>{if(!query.matches)active?.cancel()});
 }
})();

/* Spatial press; native events unchanged. */
(()=>{const root=document.documentElement;if(!root.hasAttribute("data-dr-finish"))return;const mq=matchMedia("(prefers-reduced-motion:no-preference) and (forced-colors:none)");let hit,id,x,y,at,t;const clear=()=>{clearTimeout(t);hit?.removeAttribute("data-dr-press");hit=null};addEventListener("pointerdown",e=>{if(!mq.matches||!e.isPrimary||e.button!==0)return;const el=e.target.closest?.("button,a[href],[role=button],input[type=range],label:has(input:is([type=radio],[type=checkbox]))");if(!el||el.matches(":disabled,[aria-disabled=true],.dr-sheet-handle"))return;clear();hit=el;id=e.pointerId;x=e.clientX;y=e.clientY;at=performance.now();hit.setAttribute("data-dr-press","")},{passive:true});addEventListener("pointermove",e=>{if(hit&&id===e.pointerId&&!hit.matches("input[type=range]")&&Math.hypot(e.clientX-x,e.clientY-y)>12)clear()},{passive:true});addEventListener("pointerup",e=>{if(id===e.pointerId&&hit)t=setTimeout(clear,Math.max(0,80-(performance.now()-at)))},{passive:true});addEventListener("pointercancel",clear);addEventListener("blur",clear);addEventListener("pagehide",clear);mq.addEventListener("change",clear)})();
