(() => {
 const entry=document.currentScript;
 const key=entry?.dataset.project;
 const localMode=['static','native'].includes(document.documentElement?.dataset?.drMode);
 if(!['plan','salon','fresh','dance'].includes(key))return;
 const localDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
 const publicLang=()=>['de','en','ru'].includes(document.documentElement?.lang)?document.documentElement.lang:'de';
 const publicCopy={de:{notice:'Hinweis',closed:'Geschlossen',demoHours:'Öffnungszeiten · Demo-Einstellungen',unavailable:'Nicht verfügbar',available:'Verfügbar',soldout:'Ausverkauft',cancel:'Fällt aus',slots:'freie Plätze',days:['Mo','Di','Mi','Do','Fr','Sa','So']},en:{notice:'Notice',closed:'Closed',demoHours:'Opening hours · demo settings',unavailable:'Unavailable',available:'Available',soldout:'Sold out',cancel:'Cancelled',slots:'places available',days:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']},ru:{notice:'Объявление',closed:'Закрыто',demoHours:'Часы работы · демонастройки',unavailable:'Недоступно',available:'В наличии',soldout:'Распродано',cancel:'Отменено',slots:'свободных мест',days:['Пн','Вт','Ср','Чт','Пт','Сб','Вс']}};
 function currentForDate(data,today){
  const dated=data?.dated??{}, active=dated[today]?.settings;
  if((key==='salon'||key==='fresh')&&active)return {...data,...active};
  if(key==='dance'){
   const next=Object.keys(dated).sort().find(d=>d>=today&&dated[d]?.settings);
   if(next)return {...data,...dated[next].settings,effectiveDate:next};
  }
  return data;
 }
 function showDatedNotice(data,today){
  const mount=document.querySelector('[data-dated-notice]'),dated=data?.dated;
  if(!mount)return;
  const dates=Object.keys(dated??{}).sort(),d=dates.find(d=>d>=today&&(dated[d]?.note||dated[d]?.settings));
  if(!d){mount.hidden=true;mount.replaceChildren();return;}
  const entry=dated[d],cfg=entry.settings;
  const lang=publicLang(),copy=publicCopy[lang];
  const price=n=>new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(n);
  const title=document.createElement('strong');title.textContent=copy.notice+' · '+d.split('-').reverse().join('.');
  const info=document.createElement('p');info.textContent=entry.note||'';
  const summary=document.createElement('small');summary.textContent=!cfg?'':key==='salon'?cfg.service+' · '+(cfg.visible==='Ausgeblendet'?copy.unavailable:price(cfg.price)):key==='fresh'?cfg.bowl+' · '+price(cfg.base)+' · '+({'Verfügbar':copy.available,'Ausverkauft':copy.soldout}[cfg.available]||cfg.available):key==='dance'?cfg.course+' · '+cfg.time+' · '+(cfg.running==='Fällt aus'?copy.cancel:cfg.slots+' '+copy.slots):cfg.group+' · '+cfg.start+'–'+cfg.end+' · '+cfg.pool;
  mount.replaceChildren(title,...(entry.note?[info]:[]),...(cfg?[summary]:[]));mount.hidden=false;
 }
 // Direct links register the scope too.
 const worker={salon:'/the-salon/sw.js',plan:'/sw.js',fresh:'/freshbites/sw.js'}[key];
 if(worker && document.documentElement?.dataset?.drMode!=='native' && window.isSecureContext && 'serviceWorker' in navigator &&
    !(key==='fresh' && location.pathname.startsWith('/freshbites/app/'))){
  addEventListener('load',()=>navigator.serviceWorker.register(worker).catch(()=>{}),{once:true});
 }
 const readers=new Set();
 let failures=0, retryAt=0, retryTimer;
 function backoff(){
  failures=Math.min(4,failures+1);
  const wait=Math.min(60000,4000*2**failures);
  retryAt=Date.now()+wait;
  if(retryTimer)clearTimeout(retryTimer);
  retryTimer=setTimeout(()=>{retryAt=0;refreshProject();},wait);
 }
 let current=null,pending=false,queued=false,seenDate=null;
 async function refreshProject(force=false){
  if(localMode||!readers.size)return;
  if(document.hidden||navigator.onLine===false){if(force)queued=true;return;}
  force=force||queued;
  if(!force&&Date.now()<retryAt)return;
  if(pending){if(force)queued=true;return;}
  queued=false;pending=true;
  try{
   const opts={credentials:'same-origin',cache:'no-store'};
   if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')opts.signal=AbortSignal.timeout(8000);
   if(current)opts.headers={'If-None-Match':'"r'+current.revision+'"'};
   const r=await fetch('/api/project-config/'+key,opts);
   if(!r.ok&&r.status!==304){backoff();return;}
   const update=r.status===304?current:await r.json();
   if(!update){backoff();return;}
   failures=retryAt=0;if(retryTimer)clearTimeout(retryTimer);
   if(!Number.isInteger(update.revision)||(current&&update.revision<current.revision))return;
   const today=localDay();
   if(current?.revision===update.revision&&seenDate===today)return;
   current=update;seenDate=today;
   showDatedNotice(update.data,today);
   const v=currentForDate(update.data,today);
   for(const render of readers){try{render(v);}catch{}}
  }catch{backoff();}finally{pending=false;if(queued&&!document.hidden)refreshProject(true);}
 }
 window.drWatchProject=render=>{
  if(localMode)return;
  readers.add(render);
  if(current)render(currentForDate(current.data,seenDate));else refreshProject(true);
 };
 if(!localMode){
 addEventListener('storage',e=>{if(e.key==='dr-project-saved:'+key)refreshProject(true);});
 addEventListener('pageshow',event=>{if(event.persisted)refreshProject();});
 addEventListener('focus',()=>refreshProject());
 document.addEventListener('visibilitychange',()=>refreshProject());
 addEventListener('online',()=>{retryAt=0;refreshProject(true);});
 setInterval(refreshProject,60000);
 }
 let displayedOpening=null,originalOpening=null;
 window.drDisplayOpening=opening=>{
  const panel=document.querySelector('[data-managed-hours]'),source=document.querySelector('[data-opening-source]'),demo=document.querySelector('[data-salon-demo-opening]');
  if(!panel)return;
  if(!opening){
   if(originalOpening?.panel===panel){
    panel.replaceChildren(...originalOpening.nodes);panel.hidden=originalOpening.hidden;
    if(source)source.hidden=originalOpening.sourceHidden;
    originalOpening=null;
   }
   if(demo)demo.hidden=true;displayedOpening=null;return;
  }
  if(originalOpening?.panel!==panel)originalOpening={panel,nodes:Array.from(panel.childNodes),hidden:panel.hidden,sourceHidden:source?.hidden??false};
  displayedOpening=opening;if(source&&key!=='salon')source.hidden=true;if(demo){demo.textContent=publicCopy[publicLang()].demoHours;demo.hidden=false;}
  const copy=publicCopy[publicLang()],keys=['mon','tue','wed','thu','fri','sat','sun'];
  const rows=keys.map((key,i)=>{
   const v=opening[key],row=document.createElement('div'),day=document.createElement('dt'),time=document.createElement('dd');
   day.textContent=copy.days[i];time.textContent=v?v.open+'–'+v.close:copy.closed;row.append(day,time);return row;
  });
  panel.replaceChildren(...rows);panel.hidden=false;
 };
 function refreshLocale(){
  if(current)showDatedNotice(current.data,localDay());
  if(displayedOpening)window.drDisplayOpening(displayedOpening);
 }
 document.addEventListener('dr:language',refreshLocale);
 if(typeof MutationObserver!=='undefined'&&document.documentElement)new MutationObserver(refreshLocale).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const target=()=>document.querySelector(
   key==='plan'?'.plan-screen > header':key==='dance'?'.bar-inner':key==='salon'?'.mast .mast-inner,html.salon-app .mast':key==='fresh'?'.mast>.bar':'body > header > .wrap');
 const host=target();
 const brand=host?.querySelector(':scope > :is(.brand,.wordmark,.bgk-brand)');
 host?.classList.add('dr-case-header','dr-case-header-'+key);
 brand?.classList.add('dr-case-brand');
 // Presentation mode only; the subscriber above is unaffected.
 const view=new URLSearchParams(location.search).get('view');
 const installed=navigator.standalone===true||window.matchMedia?.('(display-mode: standalone), (display-mode: window-controls-overlay)').matches;
 const appView=entry.dataset.projectView==='app'||view==='app'||(view!=='web'&&installed);
 if(!localMode&&!appView&&host&&!host.querySelector('.dr-project-admin')){
   const button=document.createElement('a');
   button.className='dr-project-admin';button.setAttribute('aria-label','Administration');button.title='Administration';button.href='/admin/'+key;
   button.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2.4"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>';
   if(brand)brand.after(button);else host.prepend(button);
 }
 if(key!=='salon')return;
 const article=document.querySelector('#leistungen article.service'),link=article?.querySelector('[data-price],[data-service]');
 const choice=document.querySelector('select[name=service]');
 const k=link&&('price' in link.dataset?'price':'service'),original=link?.dataset[k];
 const option=link&&choice&&[...choice.options].find(o=>o.value===original);
 const title=article?.querySelector('h2,h3'),description=article?.querySelector('p');
 const source={title:title?.textContent,description:description?.textContent,aria:link?.getAttribute('aria-label'),option:option?.textContent};
 const anchor=option&&document.createComment('service option');
 if(anchor)option.after(anchor);
 const managedId='salon-live-service';
 let latest=null;
 const baseline=value=>window.salonTranslateOriginal?.(value)??value;
 const label=value=>window.salonTranslate?.(value)??value;
 const text=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
 function renderSalonService(data){
  if(!article||!link||!option)return;
  const custom=data&&typeof data.service==='string'&&Number.isFinite(data.price)&&Number.isInteger(data.minutes);
  const hidden=custom&&data.visible==='Ausgeblendet',before=choice.value===option.value;
  article.hidden=!!hidden;
  if(hidden){
   if(option.isConnected)option.remove();
   if(before){choice.selectedIndex=0;choice.dispatchEvent(new Event('input',{bubbles:true}));}
   return;
  }
  const lang=document.documentElement.lang;
  const money=n=>new Intl.NumberFormat(lang||'de',{style:'currency',currency:'EUR'}).format(n);
  const offer=({en:'Pilot offer · from ',ru:'Пилотное предложение · от '})[lang]||'Pilotangebot · ab ';
  const duration=({en:' min',ru:' мин'})[lang]||' Min.';
  const detail=custom?offer+money(data.price)+' · '+data.minutes+duration:baseline(source.description);
  // Unique ids even if an offer is named like an existing service.
  const id=custom?managedId:original, name=custom?data.service:baseline(source.title);
  const caption=custom?name+' — '+detail:baseline(source.option);
  const changed=option.value!==id||option.textContent!==caption;
  if(!option.isConnected)anchor.before(option);
  link.dataset[k]=option.value=id;
  text(option,caption);text(title,name);text(description,detail);
  if(custom)link.setAttribute('aria-label',label('Preis anfragen')+': '+caption);
  else if(source.aria!==null)link.setAttribute('aria-label',baseline(source.aria));
  else link.removeAttribute('aria-label');
  if(before){
   choice.value=id;
   if(changed)choice.dispatchEvent(new Event('salon:offerchange',{bubbles:true}));
  }
 }
 window.drWatchProject(data=>{
  latest=data;
  window.drDisplayOpening(data?.opening);
  renderSalonService(data);
 });
 document.addEventListener('dr:language',()=>renderSalonService(latest));
})();
