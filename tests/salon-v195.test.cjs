'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../dist/the-salon/'+f,'utf8');
const ids=[['app/app.js','#booking','#booking-status','#copy-draft','price','time']];
function el(value=''){
 const listeners={}, attrs={};
 return {value,hidden:true,textContent:'',disabled:true,attrs,listeners,
  addEventListener:(k,fn)=>listeners[k]=fn,setCustomValidity(){},reportValidity(){},
  setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],focus(){},scrollIntoView(){}};
}
function start([script,selector,statusId,copyId,kind,timeField]){
 const fields={name:el('Demo'),phone:el('030 23125 000'),service:el(''),[timeField]:el(''),note:el('')};
 const form=el(),hint=el(),panel=el(),preview=el(),copy=el(),status=el(),prepare=el(),example=el(),selection=el();
 const link={...el(),tagName:kind==='price'?'BUTTON':'A',dataset:{[kind]:'Schnitt & Styling'}};
 form.elements=fields; form.querySelector=s=>s==='[data-example]'?example:null;
 const map={[selector]:form,'#draft':panel,'#draft-text':preview,'#price-hint':hint,[statusId]:status,[copyId]:copy,'#prepare':prepare,'#service-selection':selection};
 const document={querySelector:s=>map[s],querySelectorAll:s=>[link],addEventListener(){}};
 class FormData {constructor(form){this.form=form;}get(k){return this.form.elements[k].value;}}
 vm.runInNewContext(read(script),{document,navigator:{clipboard:{writeText:async()=>{}}},FormData});
 return {fields,form,hint,panel,preview,link,selection,click:()=>link.listeners.click({preventDefault(){}}),submit:()=>form.listeners.submit({preventDefault(){}})};
}
for(const spec of ids){
 test(`${spec[0]} does not silently transfer an explicit price request to a newly assigned managed offer`,()=>{
  const t=start(spec);t.click();t.submit();assert.equal(t.hint.hidden,false);assert.match(t.preview.value,/aktuellen Preis nennen/);
  t.fields.service.value='salon-live-service';t.link.dataset[spec[4]]='salon-live-service';
  t.form.listeners['salon:offerchange']();
  assert.equal(t.panel.hidden,true);assert.equal(t.hint.hidden,true);assert.equal(t.fields.service.attrs['aria-describedby'],undefined);
  if(spec[4]==='price')assert.equal(t.link.attrs['aria-pressed'],'false');
  t.submit();assert.doesNotMatch(t.preview.value,/aktuellen Preis nennen/);
  t.click();t.submit();assert.match(t.preview.value,/aktuellen Preis nennen/);
 });
 test(`${spec[0]} keeps a price request when the original service only changes description`,()=>{
  const t=start(spec);t.click();t.submit();t.form.listeners['salon:offerchange']();
  assert.equal(t.panel.hidden,true);assert.equal(t.hint.hidden,false);t.submit();assert.match(t.preview.value,/aktuellen Preis nennen/);
 });
}
test('The Salon app gives its visible editorial image an explicit fast first-render path',()=>{
 const img=read('app/index.html').match(/<figure class="task-editorial"><img[^>]+>/)?.[0];
 assert.ok(img);assert.match(img,/fetchpriority="high"/);assert.match(img,/loading="eager"/);assert.doesNotMatch(img,/decoding="async"/);
 assert.match(read('media/editorial.css'),/html\.salon-app\[data-dr-finish=salon\]\[data-visitor-app\] body #start \.task-editorial\s*\{[^}]*background:[^}]*!important/);
 assert.ok(fs.statSync(__dirname+'/../dist/the-salon/media/balayage.webp').size>1000);
});

test('Retired standalone Salon page no longer loads its separate scripts or stylesheet',()=>{
 assert.match(read('index.html'),/data-dr-redirect="app"/);
 assert.doesNotMatch(read('index.html'),/salon\.(?:js|css)/);
 assert.equal(fs.existsSync(__dirname+'/../dist/the-salon/salon.js'),false);
 assert.equal(fs.existsSync(__dirname+'/../dist/the-salon/salon.css'),false);
});
test('Only the canonical Salon app exposes a booking form; the legacy entry offers an app link',()=>{
 assert.match(read('app/index.html'),/id="booking"/);
 assert.doesNotMatch(read('index.html'),/<form\b/);
 assert.match(read('index.html'),/href="\/the-salon\/app\/"/);
});
