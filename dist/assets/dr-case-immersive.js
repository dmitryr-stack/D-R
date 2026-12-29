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
/* Mobile case home shortcuts; use only existing routes and local state. */
(()=>{
 'use strict';
 const root=document.documentElement,key=root.dataset.drFinish;
 const cases={
 schwak:{home:'#home',primary:'prices',actions:{prices:['Preis berechnen','Estimate admission','Рассчитать цену'],times:['Öffnungszeiten','Opening hours','Часы работы'],courses:['Kurse entdecken','Find courses','Найти курсы']}},
 therme:{home:'#home',primary:'times',actions:{times:['Besuch planen','Plan a visit','Запланировать визит'],prices:['Preis berechnen','Estimate admission','Рассчитать цену'],offers:['Wellness entdecken','Explore wellness','Велнес и отдых']}},
 salon:{home:'#start',primary:'leistungen',actions:{leistungen:['Leistung auswählen','Choose a service','Выбрать услугу'],termin:['Termin anfragen','Prepare an appointment','Подготовить запись'],kontakt:['Kontakt & Anfahrt','Contact & directions','Контакты и маршрут']}},
 fresh:{home:'#start',primary:'mix',actions:{mix:['Bowl zusammenstellen','Build your bowl','Собрать боул'],karte:['Karte entdecken','Explore menu','Посмотреть меню'],besuch:['Besuch planen','Plan a visit','Запланировать визит']}},
 dance:{home:'section[data-mobile-home].hero',primary:'kurse',actions:{kurse:['Kurs finden','Find a class','Найти занятие'],probe:['Probetraining anfragen','Request a trial class','Запросить пробное занятие'],preise:['Preise ansehen','View prices','Посмотреть цены']}}
 };
 const cfg=cases[key];if(!cfg)return;
 const storageKey='dr.case.last-task.'+key;
 const lang=()=>['de','en','ru'].includes(root.lang)?root.lang:'de';
 const word=(a)=>a[['de','en','ru'].indexOf(lang())];
 const viewport=matchMedia('(max-width:860px) and (orientation:portrait)');
 const mobile=()=>viewport.matches&&(root.hasAttribute('data-visitor-app')||root.dataset.poolApp==='true');
 const brands={salon:'THE SALON',fresh:'Freshbites',dance:'DANCE4YOU'};
 const valid=k=>Object.hasOwn(cfg.actions,k)&&!!document.querySelector('a[href="#'+k+'"]');
 let recent=null;try{const raw=localStorage.getItem(storageKey);if(Object.hasOwn(cfg.actions,raw))recent=raw}catch{}
 function remember(){const k=location.hash.slice(1);if(mobile()&&valid(k)){recent=k;try{localStorage.setItem(storageKey,k)}catch{}}}
 function iconFor(k){const svg=document.querySelector('nav a[href="#'+k+'"] svg');if(!svg)return null;const clone=svg.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.removeAttribute('id');return clone}
 function build(){const panel=document.createElement('section');panel.className='case-immersive-actions';panel.setAttribute('aria-label',word(['Schnellzugriff','Quick access','Быстрые действия']));const title=document.createElement('h2');title.textContent=word(['Dein nächster Schritt','Your next step','Следующий шаг']);panel.append(title);
  const primary=recent&&valid(recent)?recent:cfg.primary;
  for(const k of [primary,...Object.keys(cfg.actions).filter(x=>x!==primary)]){if(!valid(k))continue;const a=document.createElement('a');a.className='case-action'+(k===primary?' case-action-primary':'');a.href='#'+k;a.dataset.quickTarget=k;const copy=document.createElement('span');if(k===primary){const small=document.createElement('small');small.textContent=recent===k?word(['Fortsetzen','Continue','Продолжить']):word(['Schnell starten','Quick start','Быстрый старт']);copy.append(small)}const strong=document.createElement('strong');strong.textContent=word(cfg.actions[k]);copy.append(strong);a.append(copy);const icon=iconFor(k);if(icon){const frame=document.createElement('span');frame.className='case-action-icon';frame.append(icon);a.append(frame)}panel.append(a)}return panel;
 }
 let homeObserver,observed;
 function mount(force=false){const home=document.querySelector(cfg.home);if(!home)return;
  if(home!==observed){homeObserver?.disconnect();observed=home;homeObserver=new MutationObserver(()=>{if(!home.querySelector(':scope > .case-immersive-actions'))mount()});homeObserver.observe(home,{childList:true})}
  const old=home.querySelector(':scope > .case-immersive-actions');
  if(!mobile()){old?.remove();home.querySelector('.case-hero-orb')?.remove();home.querySelector('.case-display-brand')?.remove();return}
  if(brands[key]&&!home.querySelector('.case-display-brand')){const name=document.createElement('p');name.className='case-display-brand';name.textContent=brands[key];name.setAttribute('aria-hidden','true');home.prepend(name)}
  const dest=recent&&valid(recent)?recent:cfg.primary;
  const signature=[lang(),dest,recent===dest,Object.keys(cfg.actions).filter(valid)].join("|");
  const photo=home.querySelector('.water-view');
  if(photo){const existing=photo.querySelector('.case-hero-orb');if(existing&&existing.dataset.quickSignature!==signature){const label=existing.querySelector('span'),icon=iconFor(dest);if(label&&icon){existing.href='#'+dest;existing.replaceChildren(icon,label);label.textContent=word(cfg.actions[dest]);existing.dataset.quickSignature=signature}}
   if(!photo.querySelector('.case-hero-orb')){const icon=iconFor(dest);if(icon){const orb=document.createElement('a');orb.className='case-hero-orb';orb.href='#'+dest;orb.dataset.quickSignature=signature;orb.append(icon);const label=document.createElement('span');label.textContent=word(cfg.actions[dest]);orb.append(label);photo.append(orb)}}}
  if(old&&(!force||old.dataset.quickSignature===signature))return;
  const panel=build();panel.dataset.quickSignature=signature;
  if(old){const active=document.activeElement,focused=old.contains(active)?active.closest('[data-quick-target]')?.dataset.quickTarget:null;old.replaceWith(panel);if(focused&&panel.getClientRects().length)[...panel.querySelectorAll('[data-quick-target]')].find(a=>a.dataset.quickTarget===focused)?.focus({preventScroll:true});return}const target=key==='salon'?home.querySelector('.task-editorial'):key==='fresh'?home.querySelector('.hero-media'):key==='dance'?home.querySelector('.poster'):null;
  if(target)target.after(panel);else home.append(panel);
 }
 remember();mount();addEventListener('hashchange',()=>{remember();mount(true)});addEventListener('popstate',()=>{remember();mount(true)});addEventListener('pageshow',()=>mount(true));
 const nav=document.querySelector('#dock,.dock,[data-project-tabs]');
 if(nav)new MutationObserver(()=>{remember();mount(true)}).observe(nav,{attributes:true,attributeFilter:['aria-current'],childList:true,subtree:true});
 viewport.addEventListener('change',()=>mount(true));
 new MutationObserver(()=>mount(true)).observe(root,{attributes:true,attributeFilter:['lang','data-pool-app']});
})();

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
