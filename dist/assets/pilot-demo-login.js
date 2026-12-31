(() => {
 const panel=document.querySelector('#local-login'), start=panel.querySelector('#local-start'), open=panel.querySelector('#local-open'), out=panel.querySelector('[role=status]');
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
  start.hidden=active;tools.hidden=!active;nav.hidden=!active||Boolean(desired);editor.hidden=!active;
  if(desired)desired.hidden=!active;
  out.textContent='';
 }
 let active=false;try{active=sessionStorage.getItem(key)==='yes';}catch{}
 toggle(active);
 open.addEventListener('click',()=>{
  try{sessionStorage.setItem(key,'yes');}catch{}
  toggle(true);(desired?document.querySelector('#editor-title'):(nav.querySelector('a')||logout)).focus({preventScroll:true});
 });
 logout.addEventListener('click',()=>{try{sessionStorage.removeItem(key);}catch{}toggle(false);open.focus();});
})();
