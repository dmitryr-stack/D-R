/* Schwaketenbad's local visit preferences. The pool engine remains the sole
   owner of dates, tariffs and totals. No account, booking or network writes. */
(function(){
 'use strict';
 const KEY='dr.pool.schwak.visit.v1', DEFAULT=Object.freeze({adult:1,reduced:0,duration:1,family:false});
 function normalize(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const {adult,reduced,duration,family}=value;
  if(!Number.isInteger(adult)||adult<0||adult>5||!Number.isInteger(reduced)||reduced<0||reduced>10||![0,1,2].includes(duration)||typeof family!=='boolean')return null;
  return {adult,reduced,duration,family};
 }
 function load(store){try{return normalize(JSON.parse(store.getItem(KEY)))||null}catch{return null}}
 function persist(store,value){try{const draft=normalize(value);if(!draft)return false;store.setItem(KEY,JSON.stringify(draft));return true}catch{return false}}
 if(typeof module==='object'&&module.exports){module.exports={KEY,DEFAULT,normalize,load,persist};return}
 const html=document.documentElement;if(html.dataset.facility!=='schwak')return;
 const prices=document.getElementById('prices'),home=document.getElementById('home'),settings=document.getElementById('settings');if(!prices||!home||!settings)return;
 const store=()=>{try{return window.localStorage}catch{return null}},app=()=>html.dataset.poolApp==='true',q=s=>prices.querySelector(s);
 const words={de:['Mein Besuch','Eintritt (Richtwert)','Ticket bearbeiten','Auswahl zurücksetzen','Auswahl lokal gespeichert','Nur für diese Sitzung','Offline · Datenstand 25.12.2026','Besuch planen'],en:['My visit','Estimated admission','Edit ticket','Reset selection','Selection saved locally','This session only','Offline · data dated 25 Dec 2026','Plan a visit'],ru:['Мой визит','Ориентировочная цена','Изменить билет','Сбросить выбор','Выбор сохранён на устройстве','Только для этой сессии','Офлайн · данные от 25.12.2026','План визита']};
 const copy=()=>words[html.lang]||words.de;
 const get=()=>normalize({adult:Number(q('[data-count=adult]')?.value),reduced:Number(q('[data-count=reduced]')?.value),duration:Number(q('[data-duration]')?.value),family:!!q('[data-family]')?.checked});
 const same=(a,b)=>a&&b&&JSON.stringify(a)===JSON.stringify(b);
 let last=load(store()),hydrating=false,applied=false,saved=!!last,timer=0,frame=0;
 function apply(draft){
  hydrating=true;const original=document.activeElement;
  for(const [selector,prop,value] of [['[data-duration]','value',String(draft.duration)],['[data-family]','checked',draft.family]]){const el=q(selector);if(el&&el[prop]!==value){el[prop]=value;el.dispatchEvent(new Event('change',{bubbles:true}))}}
  for(const [key,n] of [['adult',draft.adult],['reduced',draft.reduced]]){const el=q('[data-count='+key+']');if(el&&Number(el.value)!==n){el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}))}}
  if(original===document.body&&document.activeElement!==original)document.activeElement?.blur();
  hydrating=false;
 }
 function text(node,value){if(node&&node.textContent!==value)node.textContent=value}
 function el(name,cls){const node=document.createElement(name);if(cls)node.className=cls;return node}
 function summary(parent,kind){
  let card=parent.querySelector('.sw-visit-summary');if(card)return card;
  card=el('a','sw-visit-summary');card.href='#prices';card.dataset.swSummary=kind;
  const left=el('span','sw-visit-details'),label=el('small','sw-visit-label'),date=el('strong','sw-visit-date');left.append(label,date);
  const right=el('span','sw-visit-total'),caption=el('small','sw-visit-caption'),amount=el('strong','sw-visit-amount');right.append(caption,amount);
  const arrow=el('span','sw-arrow');arrow.textContent='›';arrow.setAttribute('aria-hidden','true');card.append(left,right,arrow);
  if(kind==='home'){const panel=parent.querySelector(':scope > .panel');panel?.after(card)}else{const panel=parent.querySelector(':scope > .panel');panel?.querySelector('h2')?.after(card)}return card;
 }
 function render(){
  if(!app())return;const w=copy(),quote=q('.estimate'),date=q('.visit-date-button span'),draft=get();if(!quote||!date||!draft)return;
  for(const [parent,kind] of [[home,'home'],[settings,'settings']]){const card=summary(parent,kind);text(card.querySelector('.sw-visit-label'),w[0]);text(card.querySelector('.sw-visit-date'),date.textContent);text(card.querySelector('.sw-visit-caption'),w[1]);text(card.querySelector('.sw-visit-amount'),quote.textContent);card.setAttribute('aria-label',w[2]+' · '+date.textContent+' · '+quote.textContent);}
  let bar=prices.querySelector('.sw-draft-tools');if(!bar){bar=el('div','sw-draft-tools');const note=el('small','sw-draft-note'),reset=el('button','sw-draft-reset');reset.type='button';reset.addEventListener('click',()=>{apply(DEFAULT);commit();q('[data-choice-key=duration]')?.focus({preventScroll:true})});bar.append(note,reset);const fields=q('.quantities');fields?.after(bar)}
  text(bar.querySelector('.sw-draft-note'),saved?w[4]:w[5]);text(bar.querySelector('button'),w[3]);bar.querySelector('button').disabled=same(draft,DEFAULT);
  let offline=home.querySelector(':scope > .sw-offline');if(!offline){offline=el('p','sw-offline');offline.setAttribute('role','status');home.prepend(offline)}text(offline,w[6]);offline.hidden=navigator.onLine;
 }
 function commit(){clearTimeout(timer);timer=0;if(!app()||hydrating)return;const next=get();if(next&&!same(last,next)){saved=persist(store(),next);last=saved?next:null}render()}
 function schedule(){if(!app()||hydrating)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{render();const next=get();if(next&&!same(next,last)){clearTimeout(timer);timer=setTimeout(commit,180)}})}
 function start(){if(!app())return;if(!applied){applied=true;if(last)apply(last);else{last=get();saved=!!last&&persist(store(),last)}}render()}
 start();
 // The engine replaces panel content after date/language changes. Observe only
 // its small price subtree; no timer, app-wide observer or extra price formula.
 new MutationObserver(schedule).observe(prices,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-quote-kind']});
 for(const pane of [home,settings])new MutationObserver(()=>{if(app()&&(!pane.querySelector('.sw-visit-summary')||pane===home&&!home.querySelector('.sw-offline')))schedule()}).observe(pane,{childList:true});
 new MutationObserver(()=>{start();schedule()}).observe(html,{attributes:true,attributeFilter:['lang','data-pool-app']});
 prices.addEventListener('input',schedule);prices.addEventListener('change',schedule);prices.addEventListener('pointerup',schedule);
 addEventListener('online',render);addEventListener('offline',render);addEventListener('pageshow',start);addEventListener('pagehide',commit);
})();
