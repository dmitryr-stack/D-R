'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../dist/the-salon/'+f,'utf8');
const html=read('app/index.html');
function harness(motion=false){
 const animations=[];
 const el=(value='')=>({value,hidden:true,textContent:'',disabled:false,attrs:{},listeners:{},addEventListener(k,fn){this.listeners[k]=fn},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},querySelector(){},setCustomValidity(){},reportValidity(){},focus(){},scrollIntoView(){}});
 const entry={...el(),dataset:{salonGo:'leistungen'}},estimateHeading={...el(),focus(){this.focused=true},scrollIntoView(){this.scrolled=true}},bookingNote=el();
 const service=el(''),name=el('Demo'),phone=el('030 23125 000'),time=el(),note=el(),form=el(),hint=el(),draft=el(),preview=el(),stat=el(),copy=el(),prepare=el(),selection=el(),example=el();
 const ids=['Schnitt & Styling','Farbe & Balayage','Barber & Bart','Beratung'];
 service.options=ids.map(value=>({value,disabled:false}));
 const consult=ids.slice(0,3).map((_,i)=>({...el(),dataset:{salonConsult:String(i)},from:el(),querySelector(q){return q==='[data-salon-from]'?this.from:el()}}));
 const source=ids.slice(0,3).map(value=>{const title=el();title.textContent=value;const article={hidden:false,querySelector:()=>title};return {...el(),tagName:'BUTTON',dataset:{price:value},closest:()=>article,article};});
 const goal=el('0'),tier=el('0'),people=el('1'),total=el(),count=el(),result=el(),confirm=el(),panel=el(),label=el();
 total.getClientRects=()=>[{}];draft.getClientRects=()=>draft.hidden?[]:[{}];
 for(const element of [total,draft]){element.getAnimations=()=>[];element.animate=(frames,duration)=>animations.push({element,frames,duration});}
 const rows=['<th scope="row">Beratung · Waschen · Schneiden · Styling</th>','<th scope="row">Balayage</th>','<th scope="row">Herrenschnitt klassisch</th>','<th scope="row">Flaunt Extensions / Verdichtung</th>'].map(head=>{
   const tail=html.slice(html.indexOf(head)+head.length).split('</tr>')[0];return {querySelectorAll:()=>[...tail.matchAll(/<td[^>]*>([^<]+)<\/td>/g)].map(x=>({textContent:x[1]}))};
 });
 let route=null;const nodes={'#leistungen':el(),'#booking':form,'#draft':draft,'#draft-text':preview,'#price-hint':hint,'#booking-status':stat,'#copy-draft':copy,'#prepare':prepare,'#service-selection':selection,'#salon-estimator':panel,'#salon-goal':goal,'#salon-tier':tier,'#salon-people':people,'#salon-total':total,'#salon-count':count,'#salon-recommendation':result,'#salon-estimate-confirm':confirm,'#salon-tier-label':label,'#salon-estimate-title':estimateHeading,'#salon-estimate-note':bookingNote,'#salon-prices-title':el()};
 const doc={documentElement:{lang:'de'},dispatchEvent:e=>{route=e.detail.hash;return false;},querySelector:s=>nodes[s],querySelectorAll:s=>s==='[data-salon-consult]'?consult:s==='[data-salon-go]'?[entry]:s==='[data-estimate]'?rows:source,addEventListener(){}};
 form.elements={name,phone,service,time,note};form.querySelector=()=>example;class FormData{constructor(form){this.form=form}get(k){return this.form.elements[k].value}}
 class CustomEvent{constructor(name,options){this.name=name;this.detail=options.detail}}
 vm.runInNewContext(read('app/app.js'),{document:doc,CustomEvent,FormData,navigator:{},matchMedia:()=>({matches:motion}),MutationObserver:class{observe(){}}});
 return {goal,tier,people,total,count,result,confirm,source,service,form,preview,entry,consult,estimateHeading,bookingNote,draft,animations,route:()=>route,change:event=>people.listeners.input(event),submit:()=>form.listeners.submit({preventDefault(){}})};
}
test('Estimator accurately multiplies published minimum and fixed prices; unknown is not zero',()=>{const t=harness();assert.match(t.total.textContent,/ab.*48/);t.people.value='3';t.change();assert.match(t.total.textContent,/ab.*144/);t.goal.value='1';t.tier.value='1';t.change();assert.match(t.total.textContent,/ab.*495/);t.goal.value='2';t.change();assert.match(t.total.textContent,/99/);assert.doesNotMatch(t.total.textContent,/ab/);t.goal.value='3';t.change();assert.equal(t.total.textContent,'auf Anfrage');});
test('Estimator confirms a real recommendation into unsent booking draft and asks for current price',()=>{const t=harness();t.goal.value='1';t.change();assert.match(t.result.textContent,/Farbe & Balayage/);t.confirm.listeners.click();assert.equal(t.route(),'#termin');assert.equal(t.service.value,'Farbe & Balayage');t.submit();assert.match(t.preview.value,/Preis nennen/);assert.match(t.preview.value,/Balayage/);});
test('Managed replacement prevents stale service recommendation',()=>{const t=harness();t.source[0].dataset.price='salon-live-service';t.service.options[0].value='salon-live-service';t.change();assert.equal(t.confirm.disabled,true);});
test('Estimator lives in the existing tariff section with labeled range and explicit local-only disclaimer',()=>{assert.match(html,/<section[^>]*id="salon-estimator"/);assert.match(html,/<input[^>]*id="salon-people"[^>]*type="range"[^>]*min="1"[^>]*max="4"/);assert.match(html,/Lokale Entscheidungshilfe · keine KI-Verbindung/);assert.match(html,/<output[^>]*id="salon-total"/);});
test('Estimator watches only managed service buttons and articles, never its own hidden output controls',()=>{const js=read('app/app.js');assert.match(js,/watch.observe\(b,\{attributes:true,attributeFilter:\['data-price'\]\}\)/);assert.match(js,/watch.observe\(b.closest\('article'\),\{attributes:true,attributeFilter:\['hidden'\]\}\)/);});

test('RC202 category-first layout puts the service choices before the alternate calculator and the live quote before controls',()=>{
 const home=html.slice(html.indexOf('<section id="start"'),html.indexOf('<section id="leistungen"'));
 assert.ok(home.indexOf('data-salon-go="leistungen"')>home.indexOf('data-salon-consult="0"'));
 const services=html.slice(html.indexOf('<section id="leistungen"'),html.indexOf('<section id="termin"'));
 assert.ok(services.indexOf('id="salon-estimator"')<services.indexOf('class="pane service"'));
 assert.ok(services.indexOf('id="salon-total"')<services.indexOf('id="salon-goal"'));
 assert.match(services,/Stand 26.12.2026 · Endpreis bestätigen/);
});
test('RC199 home price action opens and focuses the calculator, not a later tariff list',()=>{
 const t=harness();t.entry.listeners.click();assert.equal(t.route(),'#leistungen');assert.ok(t.estimateHeading.focused);assert.ok(t.estimateHeading.scrolled);
});
test('RC199 transfer shows the exact chosen estimate details in booking and clears them when service changes',()=>{
 const t=harness();t.goal.value='1';t.tier.value='1';t.people.value='3';t.change();t.confirm.listeners.click();
 assert.equal(t.bookingNote.hidden,false);assert.match(t.bookingNote.textContent,/Balayage · Master · Personen: 3/);
 t.form.listeners.input({target:t.service});assert.equal(t.bookingNote.hidden,true);assert.equal(t.bookingNote.textContent,'');
});

test('RC202 home category is the first step of one estimate-to-draft journey',()=>{
 const t=harness();t.people.value='4';t.tier.value='1';t.change();
 t.consult[1].listeners.click({preventDefault(){}});assert.equal(t.route(),'#leistungen');
 assert.equal(t.goal.value,'1');assert.equal(t.tier.value,'0');assert.equal(t.people.value,'1');
 assert.match(t.total.textContent,/ab.*150/);assert.ok(t.estimateHeading.focused);
 t.people.value='2';t.change();t.confirm.listeners.click();assert.equal(t.route(),'#termin');
 assert.equal(t.service.value,'Farbe & Balayage');assert.match(t.bookingNote.textContent,/Balayage.*Personen: 2.*ab.*300/);
 t.submit();assert.match(t.preview.value,/ab.*300/);
});
test('RC202 managed replacement does not inherit obsolete published price in staged journey',()=>{
 const t=harness();t.source[0].dataset.price='new-managed';t.service.options[0].value='new-managed';
 t.consult[0].listeners.click({preventDefault(){}});assert.equal(t.route(),'#termin');assert.equal(t.service.value,'new-managed');
 assert.equal(t.bookingNote.hidden,true);
});

test('RC208 quote shows chosen tier and real per-person basis; changed input and visible unsent draft pulse only when motion is allowed',()=>{
 const t=harness(true);assert.equal(t.animations.length,0);
 t.goal.value='1';t.tier.value='1';t.people.value='3';t.change({type:'input'});
 assert.match(t.total.textContent,/ab.*495/);assert.match(t.result.textContent,/Master.*3 × ab.*165/);
 assert.equal(t.animations.length,1);assert.equal(t.animations[0].element,t.total);assert.equal(t.animations[0].duration,160);
 t.change({type:'input'});assert.equal(t.animations.length,1,'unchanged quote does not restart motion');
 t.confirm.listeners.click();assert.equal(t.draft.hidden,true);t.submit();assert.equal(t.draft.hidden,false);assert.equal(t.animations.at(-1).element,t.draft);assert.match(t.preview.value,/ab.*495/);
 const reduced=harness(false);reduced.people.value='2';reduced.change({type:'input'});reduced.confirm.listeners.click();reduced.submit();assert.equal(reduced.animations.length,0);
});
test('Home service cards show the published starting price from the price list, never a second copy',()=>{const t=harness();assert.deepEqual(t.consult.map(c=>c.from.textContent),['ab 48 €','ab 150 €','33 €']);assert.equal((html.match(/data-salon-from><\/b>/g)||[]).length,3)});
