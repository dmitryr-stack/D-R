(function(){
'use strict';
const form=document.querySelector('#booking');
const {name,phone,service,time}=form.elements;
const stat=document.querySelector('#booking-status'),draft=document.querySelector('#draft'),text=document.querySelector('#draft-text'),hint=document.querySelector('#price-hint'),copy=document.querySelector('#copy-draft');
const tr=value=>globalThis.salonTranslate?.(value)??value;
const idle=()=>tr('Ein Entwurf wird nur hier im Browser angezeigt.');
const pulse=e=>{if(e.getClientRects?.().length&&globalThis.matchMedia?.('(prefers-reduced-motion:no-preference) and (forced-colors:none)')?.matches){e.getAnimations().forEach(a=>a.cancel());e.animate({opacity:[.78,1],transform:['translateY(3px)','none']},160)}};
let asksPrice=false,priceService="",revision=0,estimateNote="";
const estimateSummary=document.querySelector("#salon-estimate-note");
const formatQuote=(amount,min)=>amount===null?tr('auf Anfrage'):(min?tr('ab')+' ':'')+new Intl.NumberFormat(document.documentElement.lang,{style:'currency',currency:'EUR',minimumFractionDigits:Number.isInteger(amount)?0:2}).format(amount);
const estimateText=()=>estimateNote?[tr(estimateNote[0]),estimateNote[1]&&tr(estimateNote[1]),tr("Personen")+": "+estimateNote[2],tr("Preisorientierung")+": "+formatQuote(estimateNote[3],estimateNote[4])].filter(Boolean).join(" · "):"";
function syncEstimateNote(){if(estimateSummary){estimateSummary.hidden=!estimateNote;estimateSummary.textContent=estimateText();}}
const serviceSelection=document.querySelector('#service-selection'),continuation=document.querySelector('.consult-continue');
function syncServiceSelection(){const active=asksPrice&&service.value;if(continuation)continuation.hidden=!active;for(const b of document.querySelectorAll('button[data-price]'))b.setAttribute('aria-pressed',String(!!active&&b.dataset.price===service.value));if(serviceSelection){serviceSelection.hidden=!active;serviceSelection.textContent=active?tr('Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.'):'';}}
function setPriceQuestion(enabled){estimateNote="";syncEstimateNote();asksPrice=enabled;priceService=enabled?service.value:"";hint.hidden=!enabled;
    if(enabled)service.setAttribute("aria-describedby","price-hint");
    else service.removeAttribute("aria-describedby");syncServiceSelection();}
function clearDraft(){revision++;draft.hidden=true;text.value='';stat.textContent=idle();}
document.querySelectorAll('[data-price]').forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(a.tagName==='BUTTON')e.preventDefault();
 const enable=!(asksPrice&&service.value===a.dataset.price);service.value=a.dataset.price;setPriceQuestion(enable);clearDraft();
 if(enable)stat.textContent=tr('Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.');
}));
// Reuse the live service list.
const consult=[...document.querySelectorAll('[data-salon-consult]')].filter(a=>a.dataset.salonConsult!==undefined);
function availableConsult(a){const b=document.querySelectorAll('button[data-price]')[Number(a.dataset.salonConsult)],article=b?.closest('article');return article&&!article.hidden&&[...service.options].some(o=>o.value===b.dataset.price&&!o.disabled)?b:null;}
function syncConsult(){for(const a of consult){const b=availableConsult(a);a.hidden=!b;a.disabled=!b;if(b){const label=a.querySelector('[data-salon-title]'),name=b.closest('article').querySelector('h2').textContent;if(label.textContent!==name)label.textContent=name;}}}
function openScreen(hash){if(document.dispatchEvent(new CustomEvent('dr:navigate',{cancelable:true,detail:{hash,focus:true}})))location.hash=hash;}
let chooseEstimate=()=>false;
function showEstimate(){openScreen('#leistungen');const heading=document.querySelector('#salon-estimate-title');heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'instant'});}
for(const a of consult)a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const b=availableConsult(a);if(!b){e.preventDefault();syncConsult();return;}if(chooseEstimate(Number(a.dataset.salonConsult),b.dataset.price))return; if(service.value!==b.dataset.price||estimateNote){service.value=b.dataset.price;setPriceQuestion(false);clearDraft();}openScreen('#termin');});
for(const b of document.querySelectorAll('[data-salon-go]')){if(!b.dataset.salonGo)continue;b.disabled=false;b.addEventListener('click',()=>{if(b.dataset.salonGo==='leistungen')showEstimate();else openScreen('#'+b.dataset.salonGo);});}
if(consult.length){syncConsult();new MutationObserver(syncConsult).observe(document.querySelector('#leistungen'),{attributes:true,attributeFilter:['hidden','data-price'],childList:true,subtree:true,characterData:true});}
const estimator=document.querySelector('#salon-estimator');
if(estimator){
 const $=id=>document.querySelector('#salon-'+id),goal=$('goal'),tier=$('tier'),people=$('people'),total=$('total'),count=$('count'),recommendation=$('recommendation'),confirm=$('estimate-confirm'),tiers=$('tier-choice');
 const ids=['Schnitt & Styling','Farbe & Balayage','Barber & Bart','Beratung'],titles=['Damen · Schnitt & Styling','Balayage','Herrenschnitt klassisch','Flaunt Extensions / Verdichtung'];

 // Nur die Auswahl bleibt auf dem Gerät, nie Name oder Telefon.
 const choiceKey='dr.salon.choice',remember=()=>{try{localStorage.setItem(choiceKey,[goal.value,tier.value,people.value])}catch{}};
 try{const kept=localStorage.getItem(choiceKey);if(/^[0-3],[01],[1-4]$/.test(kept))[goal.value,tier.value,people.value]=kept.split(',')}catch{}
 function update(e){
  if(e?.type==='input')remember();
  const index=Number(goal.value),row=document.querySelectorAll('[data-estimate]')[index],cells=row?.querySelectorAll('td')??[];
  $('tier-label').hidden=cells.length<2;if(tiers){tiers.hidden=cells.length<2;[...tiers.children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===Number(tier.value)));b.lastElementChild.textContent=cells[i]?.textContent.trim()??''})}
  const amount=cells[cells.length>1?Number(tier.value):0]?.textContent.trim()??'',digits=amount.match(/\d+(?:[.,]\d+)?/);
  const n=Math.max(1,Math.min(4,Math.round(Number(people.value)||1))),min=/^(ab|from|от)/.test(amount);
  count.textContent=n;
  consult.forEach((a,i)=>{const b=a.querySelector('[data-salon-from]'),v=document.querySelectorAll('[data-estimate]')[i]?.querySelectorAll('td')[0];if(b&&v)b.textContent=v.textContent.trim();});
  const unit=digits?Number(digits[0].replace(',','.')):null,quote=unit===null?null:unit*n,next=formatQuote(quote,min);
  if(total.textContent!==next){
   total.textContent=next;
   if(e?.type==='input')pulse(total);
  }
  const expected=ids[index],button=document.querySelectorAll('button[data-price]')[index],valid=[...service.options].some(o=>o.value===expected&&!o.disabled)&&(index===3||button?.dataset.price===expected&&!button.closest('article').hidden);
  recommendation.textContent=valid?[tr(expected),cells.length>1&&tr(['Stylist','Master'][Number(tier.value)]),n>1&&unit!==null&&n+' × '+formatQuote(unit,min)].filter(Boolean).join(' · '):tr('auf Anfrage');confirm.disabled=!valid;
  return valid?{expected,n,cells,quote,min}:null;
 }
 chooseEstimate=(index,id)=>{if(ids[index]!==id)return false;service.value=id;setPriceQuestion(false);clearDraft();goal.value=String(index);tier.value='0';people.value='1';remember();if(!update())return false;showEstimate();return true;};
 for(const field of [goal,tier,people])field.addEventListener('input',update);
 [...tiers?.children??[]].forEach((b,i)=>b.addEventListener('click',()=>{tier.value=String(i);update({type:'input'});}));
 confirm.addEventListener('click',()=>{const chosen=update();if(!chosen)return;service.value=chosen.expected;setPriceQuestion(true);clearDraft();estimateNote=[titles[Number(goal.value)],chosen.cells.length>1?['Stylist','Master'][Number(tier.value)]:'',chosen.n,chosen.quote,chosen.min];syncEstimateNote();openScreen('#termin');});
 form.addEventListener('salon:offerchange',update);
 document.addEventListener('dr:language',update);
 if(typeof MutationObserver!=='undefined'){const watch=new MutationObserver(update);for(const b of document.querySelectorAll('button[data-price]')){watch.observe(b,{attributes:true,attributeFilter:['data-price']});watch.observe(b.closest('article'),{attributes:true,attributeFilter:['hidden']});}}
 estimator.hidden=false;update();
}
form.addEventListener('reset',()=>{[name,phone].forEach(field=>field.setCustomValidity(''));setPriceQuestion(false);clearDraft();stat.textContent=tr('Demo zurückgesetzt.');});
form.querySelector('[data-example]').addEventListener('click',()=>{
 if(!service.value)service.selectedIndex=1;
 name.value=tr('Demo Beispiel');
 phone.value='030 23125 000';
 [name,phone].forEach(field=>field.setCustomValidity(''));
 time.value=tr('Freitag ab 15 Uhr');
 clearDraft();stat.textContent=tr('Beispieldaten eingesetzt.');
});
form.addEventListener('input',e=>{
 if(e.target===phone||e.target===name)e.target.setCustomValidity('');
 if(e.target===service)setPriceQuestion(false);
 clearDraft();
});
form.addEventListener('salon:offerchange',()=>{
 if(asksPrice&&priceService!==service.value)setPriceQuestion(false);
 else syncServiceSelection();
 clearDraft();
});
form.addEventListener('submit',e=>{
 e.preventDefault();
 const f=new FormData(form),value=k=>String(f.get(k)||'').trim();
 const number=value('phone'),digits=number.replace(/\D/g,'');
 if(!/^\+?[\d ()./\-]+$/.test(number)||digits.length<7||digits.length>15){
  phone.setCustomValidity(tr('Bitte gib eine gültige Telefonnummer ein.'));phone.reportValidity();return;
 }
 if(!value('name')){name.setCustomValidity(tr('Bitte gib deinen Namen ein.'));name.reportValidity();return;}
 const body=[tr('DEMO · Nicht versenden'),tr('Hallo THE SALON Konstanz,'),'',tr('ich möchte einen Termin anfragen.'),tr('Name')+': '+value('name'),tr('Telefon')+': '+number,tr('Leistung')+': '+(service.selectedOptions?.[0]?.textContent?.trim()||tr(value('service'))),tr('Wunschzeit')+': '+(value('time')||tr('flexibel')),...(asksPrice?[tr('Könnt ihr mir bitte auch den aktuellen Preis nennen?')]:[]),...(estimateNote?[estimateText()]:[]),...(value('note')?['',tr('Hinweis')+': '+value('note')]:[]),'',tr('Vielen Dank!')].join('\n');
 revision++;
 text.value=body;
 draft.hidden=false;pulse(draft);stat.textContent=tr('Entwurf bereit. Deine Anfrage ist noch nicht versendet.');
 copy.focus({preventScroll:true});draft.scrollIntoView({block:'nearest'});
});
copy.addEventListener('click',async()=>{
 if(draft.hidden)return;
 const turn=revision;
 try{await navigator.clipboard.writeText(text.value);if(turn===revision)stat.textContent=tr('Entwurf kopiert. Es wurde nichts versendet.');}
 catch{if(turn!==revision)return;text.focus();text.select();text.setSelectionRange(0,text.value.length);stat.textContent=tr('Text markiert. Du kannst ihn jetzt kopieren.');}
});
document.addEventListener('dr:language',()=>{[name,phone].forEach(field=>field.setCustomValidity(''));clearDraft();syncServiceSelection();syncConsult();syncEstimateNote();});
document.querySelector('#prepare').disabled=false;
}());
