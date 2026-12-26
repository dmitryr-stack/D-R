'use strict';
// Phone apps display one task screen; desktop and no-JS remain a continuous document.
(()=>{
 const nav=document.querySelector('[data-project-tabs]');
 if(!nav)return;
 const entries=[...nav.querySelectorAll('a[href^="#"]')].map(link=>({link,panel:document.getElementById(link.hash.slice(1))})).filter(x=>x.panel);
 if(!entries.length)return;
 let active,frame=0;
 const homeNodes=typeof document.querySelectorAll==='function'?[...document.querySelectorAll('[data-mobile-home]')]:[];
 const phone=homeNodes.length&&typeof matchMedia==='function'?matchMedia('(max-width:860px) and (orientation:portrait)'):null;
 const mobile=()=>!!phone?.matches;
 function paint(next){
  active=next;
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
 function showMobile(reset=true,focusContent=false){
  if(!mobile())return false;
  const next=mobileEntry(),previousFocus=document.activeElement;
  if(next===active&&!reset)return true;
  for(const node of homeNodes)node.hidden=!!next;
  for(const entry of entries)entry.panel.hidden=entry!==next;
  paint(next);
  if(reset)window.scrollTo({top:0,behavior:'instant'});
  if(focusContent||previousFocus?.closest?.('[hidden]'))focusPanel(next);
  return true;
 }
 if(phone){
  phone.addEventListener('change',()=>{
   if(showMobile())return;
   for(const node of homeNodes)node.hidden=false;
   for(const entry of entries)entry.panel.hidden=false;
   const target=entries.find(x=>x.link.hash===location.hash);
   if(target)target.panel.scrollIntoView({block:'start',behavior:'instant'});
   queue();
  });
  showMobile();
  addEventListener('hashchange',()=>showMobile());
  document.addEventListener('dr:section',()=>showMobile());
  document.addEventListener('click',event=>{
   if(!mobile()||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const link=event.target.closest('a[href^="#"]');
   if(!link)return;
   // Skip is a focus affordance, not a destination in the browser's history.
   if(link.matches?.('.skip,.dr-skip-link')&&['#screen','#main'].includes(link.hash)){
    event.preventDefault();focusPanel(active,true);return;
   }
   if(!entries.some(x=>x.link.hash===link.hash)&&link.hash!=='#start')return;
   event.preventDefault();
   if(location.hash===link.hash)return; // Re-tapping the active task preserves scroll/work.
   try{history.pushState(null,'',link.hash)}catch{location.hash=link.hash}
   showMobile(true,!nav.contains?.(link)&&link.hash!=='#start');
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
 function restoreInitialFragment(){
  if(showMobile())return;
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
 addEventListener('pageshow',()=>{restoreInitialFragment();queue()});
 document.addEventListener('toggle',queue,true);
 queue();
})();
