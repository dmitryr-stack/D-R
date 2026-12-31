(() => {
 const key=document.currentScript?.dataset.project;
 if(!key)return;
 try{localStorage.setItem('dr-project-saved:'+key,String(Date.now()));}catch{}
})();
