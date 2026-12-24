(() => {
 const main=document.querySelector?.('main,[role="main"]');
 if(!main||!document.body||document.querySelector('.skip,.dr-skip-link'))return;
 if(!main.id)main.id='dr-main-content';
 if(!main.hasAttribute('tabindex'))main.tabIndex=-1;
 const link=document.createElement('a');link.className='dr-skip-link';link.href='#'+main.id;
 const label=()=>{link.textContent=({ru:'К основному содержанию',en:'Skip to content'})[document.documentElement.lang]||'Zum Inhalt springen';};
 label();link.addEventListener('focus',label);link.addEventListener('click',()=>main.focus());
 document.body.prepend(link);
})();
