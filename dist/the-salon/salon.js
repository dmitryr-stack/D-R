(() => {
  "use strict";
  const form=document.querySelector("#request");
  const status=document.querySelector("#status");
  const panel=document.querySelector("#draft");
  const copy=document.querySelector("#copy");
  const preview=document.querySelector("#draft-text");
  const hint=document.querySelector("#price-hint");
  const {name,phone,service,when}=form.elements;
  const tr=value=>globalThis.salonTranslate?.(value)??value;
  const idle=()=>tr("Ein Entwurf wird nur hier im Browser angezeigt.");
  let wantsPrice=false, priceService="", revision=0;
  function setPriceQuestion(enabled){
    wantsPrice=enabled;
    priceService=enabled?service.value:"";
    hint.hidden=!enabled;
    if(enabled)service.setAttribute("aria-describedby","price-hint");
    else service.removeAttribute("aria-describedby");
  }
  function resetDraft(){
    revision++;
    panel.hidden=true;
    preview.value="";
    status.textContent=idle();
  }
  document.querySelectorAll("[data-service]").forEach(link=>link.addEventListener("click",event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    service.value=link.dataset.service;
    setPriceQuestion(true);
    resetDraft();
    status.textContent=tr("Leistung ausgewählt. Der Entwurf fragt auch nach dem Preis.");
  }));
  form.addEventListener("reset",()=>{
    [name,phone].forEach(field=>field.setCustomValidity(""));
    setPriceQuestion(false);resetDraft();status.textContent=tr("Demo zurückgesetzt.");
  });
  form.querySelector("[data-example]").addEventListener("click",()=>{
    if(!service.value)service.selectedIndex=1;
    name.value=tr("Demo Beispiel");
    phone.value="030 23125 000";
    [name,phone].forEach(field=>field.setCustomValidity(""));
    when.value=tr("Freitag ab 15 Uhr");
    resetDraft();status.textContent=tr("Beispieldaten eingesetzt.");
  });
  form.addEventListener("input",event=>{
    if(event.target===phone||event.target===name)event.target.setCustomValidity("");
    if(event.target===service)setPriceQuestion(false);
    resetDraft();
  });
  form.addEventListener("salon:offerchange",()=>{
    if(wantsPrice&&priceService!==service.value)setPriceQuestion(false);
    resetDraft();
  });
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const f=new FormData(form);
    const val=key=>String(f.get(key)||"").trim();
    const number=val("phone"), digits=number.replace(/\D/g,"");
    if(!/^\+?[\d ()./\-]+$/.test(number)||digits.length<7||digits.length>15){
      phone.setCustomValidity(tr("Bitte gib eine gültige Telefonnummer ein."));phone.reportValidity();return;
    }
    if(!val("name")){name.setCustomValidity(tr("Bitte gib deinen Namen ein."));name.reportValidity();return;}
    const lines=[tr("DEMO · Nicht versenden"),tr("Hallo THE SALON Konstanz,"),"",tr("ich möchte einen Termin anfragen."),tr("Name")+": "+val("name"),tr("Telefon")+": "+number,tr("Leistung")+": "+(service.selectedOptions?.[0]?.textContent?.trim()||tr(val("service"))),tr("Wunschzeit")+": "+(val("when")||tr("flexibel"))];
    if(wantsPrice)lines.push(tr("Könnt ihr mir bitte auch den aktuellen Preis nennen?"));
    if(val("note"))lines.push("",tr("Hinweis")+": "+val("note"));
    lines.push("",tr("Vielen Dank!"));
    revision++;
    preview.value=lines.join("\n");
    panel.hidden=false;
    status.textContent=tr("Entwurf bereit. Deine Anfrage ist noch nicht versendet.");
    copy.focus({preventScroll:true});
    panel.scrollIntoView({block:"nearest"});
  });
  copy.addEventListener("click",async()=>{
    if(panel.hidden)return;
    const turn=revision;
    try{
      await navigator.clipboard.writeText(preview.value);
      if(turn===revision)status.textContent=tr("Entwurf kopiert. Es wurde nichts versendet.");
    }catch{
      if(turn!==revision)return;
      preview.focus();preview.select();preview.setSelectionRange(0,preview.value.length);
      status.textContent=tr("Text markiert. Du kannst ihn jetzt kopieren.");
    }
  });
  document.addEventListener("dr:language",()=>{
    [name,phone].forEach(field=>field.setCustomValidity(""));
    resetDraft();
  });
  document.querySelector("#prepare").disabled=false;
})();
