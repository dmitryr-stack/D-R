(()=>{
 const root=document.documentElement;if(!root.hasAttribute('data-visitor-app')||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 const d=document,fields=[...d.querySelectorAll('select')],pairs=new Map(),labels=new Map(fields.map(s=>[s,s.labels[0]]));
 const dialog=d.createElement('dialog'),heading=d.createElement('h2'),choices=d.createElement('div'),close=d.createElement('button');
dialog.className='dr-picker-dialog';dialog.id='dr-visitor-picker';dialog.setAttribute('aria-labelledby','dr-picker-title');choices.setAttribute('role','group');choices.setAttribute('aria-labelledby','dr-picker-title');heading.id='dr-picker-title';close.type='button';close.className='dr-picker-close';close.textContent='×';dialog.append(heading,close,choices);d.body.append(dialog);
let anchor=null,refresh=null;
function openPicker(s,b,label,language,sync){
 if(s.disabled||s.hidden||dialog.open)return;anchor=b;refresh=sync;b.setAttribute('aria-expanded','true');heading.textContent=label(s);close.setAttribute('aria-label',language()[1]);
 choices.replaceChildren(...Array.from(s.options).map((o,i)=>{const a=d.createElement('button'),value=o.value;a.type='button';a.textContent=o.textContent;a.disabled=o.disabled||o.parentElement.disabled;a.setAttribute('aria-pressed',String(i===s.selectedIndex));a.onclick=()=>{if(s.disabled||s.hidden||s.options[i]!==o||o.value!==value||o.disabled||o.parentElement.disabled){dialog.close();return;}const changed=s.selectedIndex!==i;s.selectedIndex=i;dialog.close();if(changed){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));}sync();};return a;}));
 dialog.showModal();const active=choices.querySelector('button[aria-pressed=true]:not(:disabled)')||choices.querySelector('button:not(:disabled)')||close;
 active.focus({preventScroll:true});
 active.scrollIntoView?.({block:'nearest',behavior:'instant'});
}
close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{anchor?.setAttribute('aria-expanded','false');refresh?.();anchor?.focus({preventScroll:true});anchor=null;refresh=null;});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 // The custom select keeps native-style keyboard movement; skip unavailable options.
 dialog.addEventListener('keydown',e=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const options=Array.from(choices.children).filter(b=>!b.disabled),i=options.indexOf(e.target);
  if(i<0||!options.length)return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?options.length-1:(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
  options[next].focus({preventScroll:true});
  options[next].scrollIntoView?.({block:'nearest'});
 });

 const language=()=>({de:['Auswählen','Schließen','Sprache'],en:['Choose','Close','Language'],ru:['Выбрать','Закрыть','Язык']})[root.lang]||['Auswählen','Schließen','Sprache'];
 const label=s=>s.getAttribute('aria-label')||labels.get(s)?.firstChild?.textContent.trim()||(/lang/.test(s.id)?language()[2]:language()[0]);
 function sync(){for(const [s,b] of pairs){const value=s.selectedOptions[0]?.textContent.trim()||language()[0];b.hidden=s.hidden;b.disabled=s.disabled;b.textContent=value;b.setAttribute('aria-label',label(s)+': '+value);}}
 function open(s){openPicker(s,pairs.get(s),label,language,sync)}
 for(const s of fields){const b=d.createElement('button');b.type='button';b.className='dr-picker';b.setAttribute('data-no-swipe','');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',dialog.id);b.setAttribute('aria-expanded','false');s.before(b);s.classList.add('dr-picker-source');s.tabIndex=-1;s.setAttribute('aria-hidden','true');pairs.set(s,b);b.onclick=()=>open(s);labels.get(s)?.addEventListener('click',e=>{if(!b.contains(e.target)){e.preventDefault();open(s);}});s.addEventListener('invalid',e=>{e.preventDefault();open(s);});}
 for(const type of ['click','input','change','reset','dr:language'])d.addEventListener(type,()=>queueMicrotask(sync));for(const s of fields)new MutationObserver(sync).observe(s,{attributes:true,childList:true,subtree:true,characterData:true});sync();
})();
