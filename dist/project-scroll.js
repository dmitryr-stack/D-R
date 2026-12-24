'use strict';
// All sections stay in the document; native scrolling, fragment links and history still work.
(()=>{
 const nav=document.querySelector('[data-project-tabs]');
 if(!nav)return;
 const entries=[...nav.querySelectorAll('a[href^="#"]')].map(link=>({link,panel:document.getElementById(link.hash.slice(1))})).filter(x=>x.panel);
 if(!entries.length)return;
 let active,frame=0;
 function sync(){
  frame=0;
  const scroll=document.scrollingElement, offset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
  const readingLine=offset+Math.min(96,Math.max(28,(innerHeight-offset-nav.offsetHeight)*.22));
  let next=null;
  for(const entry of entries)if(entry.panel.getBoundingClientRect().top<=readingLine)next=entry;
  if(scroll.scrollHeight>scroll.clientHeight+3&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-3)next=entries.at(-1);
  if(next===active)return;
  active=next;
  for(const {link} of entries)if(link===active?.link)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
 }
 function queue(){if(!frame)frame=requestAnimationFrame(sync);}
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 addEventListener('hashchange',queue);
 // A direct link opened from a portfolio device must land on its selected section.
 // Some browsers restore at the top after initial fragment navigation. Only repair
 // that case; ordinary clicking, back/forward and manual scrolling stay native.
 function restoreInitialFragment(){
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
