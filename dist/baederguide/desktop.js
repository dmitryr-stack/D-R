(()=>{
 const desktop=matchMedia('(min-width:861px) and (not (pointer:coarse))')
 const main=document.querySelector('#app')
 const nav=document.querySelector('body>header nav')
 nav.addEventListener('keydown',event=>{
  if(!desktop.matches||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return
  const links=Array.from(nav.querySelectorAll('a'))
  const current=links.indexOf(event.target)
  if(current<0)return
  const next={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:links.length-1}[event.key]
  if(next===undefined)return
  event.preventDefault()
  links[(next+links.length)%links.length].focus()
 })
 // Keep long pages movable from the title column without affecting native controls.
 function scrollFromMargin(event){
  if(event.ctrlKey||event.metaKey||event.shiftKey||!event.deltaY||document.querySelector('dialog[open]'))return
  if(event.target!==document.body&&!event.target.closest('#screen-title'))return
  const title=document.querySelector('#screen-title')
  if(title.contains(event.target)&&title.scrollHeight>title.clientHeight)return
  const scale=event.deltaMode===1?18:event.deltaMode===2?main.clientHeight:1
  main.scrollBy({top:event.deltaY*scale,behavior:'instant'})
 }
 function syncDesktop(){
  if(desktop.matches)document.body.addEventListener('wheel',scrollFromMargin,{passive:true})
  else document.body.removeEventListener('wheel',scrollFromMargin)
 }
 desktop.addEventListener('change',syncDesktop)
 syncDesktop()
})()
