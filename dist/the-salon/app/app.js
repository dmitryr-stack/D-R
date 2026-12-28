(function(){
'use strict';
const form=document.querySelector('#booking');
const {name,phone,service,time}=form.elements;
const stat=document.querySelector('#booking-status'),draft=document.querySelector('#draft'),text=document.querySelector('#draft-text'),hint=document.querySelector('#price-hint'),copy=document.querySelector('#copy-draft');
const tr=value=>globalThis.salonTranslate?.(value)??value;
const idle=()=>tr('Ein Entwurf wird nur hier im Browser angezeigt.');
let asksPrice=false,priceService="",revision=0;
const serviceSelection=document.querySelector('#service-selection');
function syncServiceSelection(){const active=asksPrice&&service.value;for(const b of document.querySelectorAll('button[data-price]'))b.setAttribute('aria-pressed',String(!!active&&b.dataset.price===service.value));if(serviceSelection){serviceSelection.hidden=!active;serviceSelection.textContent=active?tr('Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.'):'';}}
function setPriceQuestion(enabled){asksPrice=enabled;priceService=enabled?service.value:"";hint.hidden=!enabled;
    if(enabled)service.setAttribute("aria-describedby","price-hint");
    else service.removeAttribute("aria-describedby");syncServiceSelection();}
function clearDraft(){revision++;draft.hidden=true;text.value='';stat.textContent=idle();}
document.querySelectorAll('[data-price]').forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(a.tagName==='BUTTON')e.preventDefault();
 const enable=!(asksPrice&&service.value===a.dataset.price);service.value=a.dataset.price;setPriceQuestion(enable);clearDraft();
 if(enable)stat.textContent=tr('Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.');
}));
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
 const body=[tr('DEMO · Nicht versenden'),tr('Hallo THE SALON Konstanz,'),'',tr('ich möchte einen Termin anfragen.'),tr('Name')+': '+value('name'),tr('Telefon')+': '+number,tr('Leistung')+': '+(service.selectedOptions?.[0]?.textContent?.trim()||tr(value('service'))),tr('Wunschzeit')+': '+(value('time')||tr('flexibel')),...(asksPrice?[tr('Könnt ihr mir bitte auch den aktuellen Preis nennen?')]:[]),...(value('note')?['',tr('Hinweis')+': '+value('note')]:[]),'',tr('Vielen Dank!')].join('\n');
 revision++;
 text.value=body;
 draft.hidden=false;stat.textContent=tr('Entwurf bereit. Deine Anfrage ist noch nicht versendet.');
 copy.focus({preventScroll:true});draft.scrollIntoView({block:'nearest'});
});
copy.addEventListener('click',async()=>{
 if(draft.hidden)return;
 const turn=revision;
 try{await navigator.clipboard.writeText(text.value);if(turn===revision)stat.textContent=tr('Entwurf kopiert. Es wurde nichts versendet.');}
 catch{if(turn!==revision)return;text.focus();text.select();text.setSelectionRange(0,text.value.length);stat.textContent=tr('Text markiert. Du kannst ihn jetzt kopieren.');}
});
document.addEventListener('dr:language',()=>{[name,phone].forEach(field=>field.setCustomValidity(''));clearDraft();syncServiceSelection();});
document.querySelector('#prepare').disabled=false;
}());
