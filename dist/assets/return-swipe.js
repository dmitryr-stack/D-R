(() => {
 const project=location.pathname?.split('/')[1];
 const cards=new Map([['belegungsplan','plan'],['the-salon','salon'],['freshbites','fresh'],['dance4you','dance']]);
 const card=cards.get(project);
 function language(){
  let requested='',saved='';
  try{requested=new URLSearchParams(location.search).get('lang')}catch{}
  try{saved=sessionStorage.getItem('dr.gallery.language')}catch{}
  return [requested,saved,document.documentElement?.lang].find(v=>['ru','de','en'].includes(v))||'';
 }
 function back(){const lang=language();return card?'/'+(lang?'?lang='+lang:'')+'#'+card+'Project':'/';}
 function label(){return ({ru:'Вернуться к проекту в D | R',en:'Back to project in D | R'})[language()]||'Zurück zum Projekt in D | R';}
 let start=null;
 const gesture=()=>window.matchMedia('(pointer:coarse)').matches;
 const excluded='input,select,textarea,[contenteditable],[role=slider],dialog,[data-no-swipe],iframe,video';
 function scrollsSideways(target){
  for(let n=target;n&&n!==document.body;n=n.parentElement){
   if(n.scrollWidth>n.clientWidth+4&&/^(auto|scroll)$/.test(getComputedStyle(n).overflowX))return true;
  }
  return false;
 }
 document.addEventListener('touchstart',event=>{
  start=null;
  if(!gesture()||event.touches.length!==1||document.querySelector('dialog[open]'))return;
  const target=event.target?.closest?event.target:null;
  if(!target||target.closest(excluded)||scrollsSideways(target))return;
  const t=event.touches[0];
  // Leave Safari's system back and forward gestures at the very edges untouched.
  if(t.clientX<22||t.clientX>innerWidth-22)return;
  start={id:t.identifier,x:t.clientX,y:t.clientY,at:performance.now()};
 },{passive:true});
 document.addEventListener('touchcancel',()=>{start=null;},{passive:true});
 document.addEventListener('touchend',event=>{
  if(!start)return;
  const from=start;start=null;
  if(event.touches.length||document.querySelector('dialog[open]'))return;
  const t=Array.from(event.changedTouches).find(x=>x.identifier===from.id);
  if(!t)return;
  const dx=t.clientX-from.x,dy=Math.abs(t.clientY-from.y);
  if(dx<Math.max(72,Math.min(innerWidth*.25,104))||dx<dy*2||performance.now()-from.at>760)return;
  if(event.cancelable)event.preventDefault();
  location.assign(back());
 },{passive:false});
 const home=document.createElement('a');
 home.href=back();
 const row=card&&document.querySelector('[data-case-row]');
 let otherLinks=[];
 if(row){
  home.className='dr-case-return';
  home.setAttribute('aria-label',label());
  home.title=label();
  home.innerHTML='<span aria-hidden="true">D<i></i>R</span>';
  if(document.documentElement?.dataset?.compactCase)row.prepend(home);else row.append(home);
  otherLinks=Array.from(document.querySelectorAll('.dr-return a[href="/"], footer a.dr-return-mark[href="/"]'));
  for(const a of otherLinks){
   a.href=back();a.title=label();a.setAttribute('aria-label',label());
  }
 }else{
  home.className='dr-mobile-keyboard-home';home.textContent=label();
  document.body.prepend(home);
 }
 function updateReturn(){
  home.href=back();
  if(row){home.title=label();home.setAttribute('aria-label',label());}
  else home.textContent=label();
  for(const a of otherLinks){a.href=back();a.title=label();a.setAttribute('aria-label',label());}
 }
 document.addEventListener('dr:language',updateReturn);
 if(typeof MutationObserver!=='undefined'&&document.documentElement){
  new MutationObserver(updateReturn).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
})();
