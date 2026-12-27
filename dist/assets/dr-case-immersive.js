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
  const photo=home.querySelector('.water-view');
  if(photo){const existing=photo.querySelector('.case-hero-orb');if(existing&&force){existing.remove()}
   if(!photo.querySelector('.case-hero-orb')){const dest=recent&&valid(recent)?recent:cfg.primary,icon=iconFor(dest);if(icon){const orb=document.createElement('a');orb.className='case-hero-orb';orb.href='#'+dest;orb.append(icon);const label=document.createElement('span');label.textContent=word(cfg.actions[dest]);orb.append(label);photo.append(orb)}}}
  if(old&&!force)return;
  const panel=build();if(old){old.replaceWith(panel);return}const target=key==='salon'?home.querySelector('.task-editorial'):key==='fresh'?home.querySelector('.hero-media'):key==='dance'?home.querySelector('.poster'):null;
  if(target)target.after(panel);else home.append(panel);
 }
 remember();mount();addEventListener('hashchange',()=>{remember();mount(true)});addEventListener('popstate',()=>{remember();mount(true)});addEventListener('pageshow',()=>mount(true));
 const nav=document.querySelector('#dock,.dock,[data-project-tabs]');
 if(nav)new MutationObserver(()=>{remember();mount(true)}).observe(nav,{attributes:true,attributeFilter:['aria-current'],childList:true,subtree:true});
 viewport.addEventListener('change',()=>mount(true));
 new MutationObserver(()=>mount(true)).observe(root,{attributes:true,attributeFilter:['lang','data-pool-app']});
})();
