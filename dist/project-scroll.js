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
  if(hash==='#screen'||hash==='#main')return active||null;
  const exact=entries.find(x=>x.link.hash===hash);if(exact)return exact;
  const destination=document.getElementById(hash.slice(1));
  if(destination)return entries.find(x=>x.panel.contains(destination))||null;
  return null;
 }
 function showMobile(reset=true){
  if(!mobile())return false;
  const next=mobileEntry();
  for(const node of homeNodes)node.hidden=!!next;
  for(const entry of entries)entry.panel.hidden=entry!==next;
  if(next!==active||reset){paint(next);if(reset)window.scrollTo({top:0,behavior:'instant'})}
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
   if(!link||(!entries.some(x=>x.link.hash===link.hash)&&link.hash!=='#start'))return;
   event.preventDefault();
   if(location.hash!==link.hash)history.pushState(null,'',link.hash);
   showMobile();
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
 function queue(){if(!frame)frame=requestAnimationFrame(sync);}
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
