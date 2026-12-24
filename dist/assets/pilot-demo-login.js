(() => {
 const panel=document.querySelector('#local-login'), form=panel.querySelector('form'), out=panel.querySelector('[role=status]');
 const shell=document.querySelector('#pilot-editor'), tools=document.querySelector('#editor-tools'), nav=document.querySelector('#editor-cases'), editor=document.querySelector('#editor-fields'), logout=document.querySelector('#local-logout');
 const key='dr-pilot-local-admin-unlocked-v1';
 const params=new URLSearchParams(location.search);
 const requested=params.get('admin');
 const desired=[...document.querySelectorAll('[data-workbench]')].find(e=>e.dataset.workbench===requested);
 if(!desired&&location.hash!=='#local-login')return;
 document.body.classList.add('pilot-admin-mode');
 shell.hidden=false;
 if(desired){
  const card=desired.closest('[data-case]');
  document.querySelector('#editor-title').textContent=card.querySelector('h2').textContent;
  document.querySelector('#editor-back').href=(card.querySelector(params.get('view')==='app'?'.actions .secondary':'.actions .button')||card.querySelector('.actions .button')).href;
  editor.append(desired);
 }else{
  document.querySelector('#editor-back').textContent='Alle Projekte';
  for(const card of document.querySelectorAll('[data-case]')){
   const link=document.createElement('a');link.textContent=card.querySelector('h2').textContent;
   link.href='/pilot?admin='+encodeURIComponent(card.dataset.case);nav.append(link);
  }
 }
 function toggle(active){
  form.hidden=active;tools.hidden=!active;nav.hidden=!active||Boolean(desired);editor.hidden=!active;
  if(desired)desired.hidden=!active;
  out.textContent='';
 }
 let active=false;try{active=sessionStorage.getItem(key)==='yes';}catch{}
 toggle(active);
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const button=form.querySelector('button');button.disabled=true;
  const body=new URLSearchParams({login:form.elements.demoUser.value,pin:form.elements.demoCode.value});
  try{
   const r=await fetch('/api/test-admin',{method:'POST',body,credentials:'omit',cache:'no-store'});
   if(r.status===401){out.textContent='Benutzername oder PIN stimmt nicht.';return;}
   if(!r.ok||!(await r.json()).localOnly){out.textContent='Anmeldung nicht verfügbar.';return;}
   form.reset();try{sessionStorage.setItem(key,'yes');}catch{}
   toggle(true);(editor.querySelector('input,select')||nav.querySelector('a')||logout).focus();
  }catch{out.textContent='Keine Internetverbindung.';}
  finally{button.disabled=false;}
 });
 logout.addEventListener('click',()=>{try{sessionStorage.removeItem(key);}catch{}toggle(false);form.elements.demoUser.focus();});
})();
