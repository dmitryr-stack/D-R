'use strict';
// Explicit app routes display one task screen at every orientation; web remains continuous.
(()=>{
 const nav=document.querySelector('[data-project-tabs]');
 if(!nav)return;
 const homeLink=nav.querySelector?.('[data-home-tab]')||null;
 const entries=[...nav.querySelectorAll('a[href^="#"]')].filter(link=>link!==homeLink).map(link=>({link,panel:document.getElementById(link.hash.slice(1))})).filter(x=>x.panel);
 if(!entries.length)return;
 let active,frame=0;
 const homeNodes=typeof document.querySelectorAll==='function'?[...document.querySelectorAll('[data-mobile-home]')]:[];
 const phone=homeNodes.length&&typeof matchMedia==='function'?matchMedia('(max-width:860px) and (orientation:portrait)'):null;
 const explicitApp=!!document.documentElement?.dataset?.compactCase;
 const sideLayout=explicitApp&&typeof matchMedia==='function'?matchMedia('(orientation: landscape) and (min-width:568px), (min-width:861px)'):null;
 const mobile=()=>explicitApp||!!phone?.matches;
 function paint(next){
  active=next;
  if(homeLink){if(!next)homeLink.setAttribute('aria-current','location');else homeLink.removeAttribute('aria-current');}
  for(const {link} of entries)if(link===active?.link)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
 }
 function mobileEntry(){
  const hash=location.hash;
  if(!hash||hash==='#start')return null;
  // Legacy skip fragments stay meaningful on reload without using mutable state.
  if(hash==='#screen'||hash==='#main')return null;
  const exact=entries.find(x=>x.link.hash===hash);if(exact)return exact;
  const destination=document.getElementById(hash.slice(1));
  if(destination)return entries.find(x=>x.panel.contains(destination))||null;
  return null;
 }
 function focusPanel(entry,scroll=false){
  const panel=entry?.panel||homeNodes.find(node=>node.querySelector?.('h1,h2'));
  const heading=panel?.querySelector?.('h1,h2')||panel;
  if(!heading)return;
  heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
  if(scroll)heading.scrollIntoView({block:'start',behavior:'instant'});
 }
 // Shared task-screen lifecycle. Scroll is local to this document/history entry;
 // filters, forms and business records stay owned by the individual case.
 let initialized=false,entryKey=null,sequence=0;
 const positions=new Map(),orientationPositions=new Map(),entryField='drTaskEntry';
 let layout=sideLayout?.matches?'side':'bottom';
 const orientationKey=(key,mode=layout)=>key+'|'+mode;
 const freshKey=()=>Date.now().toString(36)+'-'+(++sequence);
 const scrollTop=()=>document.scrollingElement?.scrollTop||0;
 function currentEntry(){
  const state=history.state;
  if(state&&typeof state[entryField]==='string')return {key:state[entryField],created:false};
  const key=freshKey();
  // Preserve any application-specific history state; do not create an entry.
  try{history.replaceState({...state,[entryField]:key},'')}catch{}
  return {key,created:true};
 }
 function remember(){
  if(mobile()&&entryKey!==null){
   const top=scrollTop();positions.set(entryKey,top);
   if(sideLayout&&(sideLayout.matches?'side':'bottom')===layout)orientationPositions.set(orientationKey(entryKey),top);
  }
 }
 function transitionPosition(reason,created,key){
  if(reason==='route'||reason==='viewport')return 0;
  if(reason==='initial')return created?0:null;
  if(reason==='history')return orientationPositions.get(orientationKey(key))??positions.get(key)??null;
  // Browser page restoration owns its scroll; never reset an active screen.
  return null;
 }
 function showMobile(reason='route',focusContent=false){
  if(!mobile())return false;
  const next=mobileEntry(),previousFocus=document.activeElement,entry=currentEntry();
  if(initialized&&next===active&&(entry.key===entryKey||reason==='resume')){
   entryKey=entry.key;return true;
  }
  for(const node of homeNodes)node.hidden=!!next;
  for(const item of entries)item.panel.hidden=item!==next;
  paint(next);entryKey=entry.key;initialized=true;
  const top=transitionPosition(reason,entry.created,entry.key);
  if(top!==null){
   window.scrollTo({top,behavior:'instant'});
   // Native traversal can apply its saved offset after popstate. Restore once
   // at the next paint, only if this exact task entry is still selected.
   if(reason==='history'){const key=entry.key;requestAnimationFrame(()=>{if(mobile()&&entryKey===key&&scrollTop()!==top)window.scrollTo({top,behavior:'instant'});});}
  }
  if(focusContent||previousFocus?.closest?.('[hidden]'))focusPanel(next);
  return true;
 }
 function validHash(hash){return hash==='#start'||entries.some(x=>x.link.hash===hash)}
 function navigateMobile(hash,focusContent=false){
  if(!mobile()||!validHash(hash))return false;
  if(location.hash===hash||(hash==='#start'&&!location.hash))return true; // Active home also remains idempotent.
  remember();
  try{history.pushState({[entryField]:freshKey()},'',hash)}
  catch{location.hash=hash}
  showMobile('route',focusContent);
  return true;
 }
 if(phone){
  if(sideLayout)sideLayout.addEventListener('change',()=>{
   const next=sideLayout.matches?'side':'bottom';if(next===layout)return;
   const key=entryKey,prior=orientationPositions.get(orientationKey(key))??positions.get(key)??scrollTop();
   layout=next;const target=orientationPositions.get(orientationKey(key))??prior;
   requestAnimationFrame(()=>{if(entryKey===key&&layout===next){window.scrollTo({top:target,behavior:'instant'});remember();}});
  });
  phone.addEventListener('change',()=>{
   if(explicitApp)return; // CSS changes the dock, not the current screen or its data.

   // A layout transition preserves the route, but begins inside the new screen.
   initialized=false;
   if(showMobile('viewport'))return;
   for(const node of homeNodes)node.hidden=false;
   for(const entry of entries)entry.panel.hidden=false;
   const target=entries.find(x=>x.link.hash===location.hash);
   if(target)target.panel.scrollIntoView({block:'start',behavior:'instant'});
   queue();
  });
  showMobile('initial');
  addEventListener('popstate',()=>showMobile('history'));
  addEventListener('hashchange',()=>showMobile('route'));
  addEventListener('scroll',remember,{passive:true});
  addEventListener('pagehide',remember);
  document.addEventListener('dr:section',()=>showMobile('route'));
  // Case actions can request the same shared navigation without adding duplicate
  // entries or copying screen-controller internals.
  document.addEventListener('dr:navigate',event=>{
   if(navigateMobile(event.detail?.hash,!!event.detail?.focus))event.preventDefault();
  });
  document.addEventListener('click',event=>{
   if(!mobile()||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const link=event.target.closest('a[href^="#"]');
   if(!link)return;
   // Skip is a focus affordance, not a destination in the browser's history.
   if(link.matches?.('.skip,.dr-skip-link')&&['#screen','#main'].includes(link.hash)){
    event.preventDefault();focusPanel(active,true);return;
   }
   if(navigateMobile(link.hash,!nav.contains?.(link)&&link.hash!=='#start'))event.preventDefault();
  });
 }

 function sync(){
  frame=0;
  if(mobile())return;
  const scroll=document.scrollingElement, offset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
  const readingLine=offset+Math.min(96,Math.max(28,(innerHeight-offset-nav.offsetHeight)*.22));
  let next=null;
  for(const entry of entries)if(entry.panel.getBoundingClientRect().top<=readingLine)next=entry;
  if(scroll.scrollHeight>scroll.clientHeight+3&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-3)next=entries.at(-1);
  if(next===active)return;
  paint(next);
 }
 function queue(){if(!mobile()&&!frame)frame=requestAnimationFrame(sync);}
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 addEventListener('hashchange',queue);
 // A direct link opened from a portfolio device must land on its selected section.
 // Some browsers restore at the top after initial fragment navigation. Only repair
 // that case; ordinary clicking, back/forward and manual scrolling stay native.
 function restoreInitialFragment(event){
  if(showMobile('resume'))return;
  if(event?.persisted)return;
  const entry=entries.find(x=>x.link.hash===location.hash);
  if(!entry)return;
  requestAnimationFrame(()=>{
   const scroll=document.scrollingElement;
   if(scroll.scrollTop<=4&&entry.panel.getBoundingClientRect().top>innerHeight*.45){
    entry.panel.scrollIntoView({block:'start',behavior:'instant'});
   }
   queue();
  });
 }
 addEventListener('pageshow',event=>{restoreInitialFragment(event);queue()});
 document.addEventListener('toggle',queue,true);
 queue();
})();
