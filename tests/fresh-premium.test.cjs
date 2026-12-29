const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const root=path.join(__dirname,'../dist/freshbites');
const drafts=require(path.join(root,'fresh.js'));
const {specialKey,extraKey}=drafts;
const live={bowl:'Saison-Bowl',extra:'Avocado',base:12,extraPrice:2,available:'Verfügbar'};
const selection={base:'Quinoa',protein:specialKey,extras:['Gurke',extraKey],dressing:'Balsamico'};
test('Fresh draft validates stable ingredients and stores the live offer snapshot',()=>{
 const saved=drafts.makeDraft(selection,live);
 assert.deepEqual(drafts.parse(JSON.stringify(saved)),saved);
 assert.deepEqual(saved.offer,{bowl:live.bowl,extra:live.extra,base:12,extraPrice:2});
 assert.equal(drafts.parse('{'),null);
 assert.equal(drafts.parse(JSON.stringify({...selection,base:'Unknown'})),null);
 const regular={...selection,protein:'Veggy',extras:['Gurke','Gurke','unknown','Karotte','Avocado','Kichererbsen',extraKey]};
 assert.deepEqual(drafts.parse(JSON.stringify(regular)).extras,['Gurke','Karotte','Avocado']);
});
test('Fresh legacy live draft has no trusted offer identity, a renamed bowl or extra is not reused',()=>{
 const old=drafts.parse(JSON.stringify(selection));
 assert.equal(old.offer,null);
 assert.equal(drafts.sameOffer(old.offer,drafts.snapshot(live)),false);
 assert.equal(drafts.sameOffer(drafts.snapshot(live),drafts.snapshot({...live,base:15})),true);
 assert.equal(drafts.sameOffer(drafts.snapshot(live),drafts.snapshot({...live,bowl:'Andere Bowl'})),false);
 assert.equal(drafts.sameExtra(drafts.snapshot(live),drafts.snapshot({...live,extra:'Feta'})),false);
});
// Exercise the actual browser script using a DOM/event model; no external calls,
// account credentials or customer orders are needed for these regressions.
function run(saved,initialLanguage='de',quick=false,flow=false){
 const inputs=[],cards=[],filters=[],nodes=new Map(),storage=new Map(),steps=[],panels=[];
 const hooks={},formHooks={},callbacks={},session=new Map(),history=[],events=[],copies=[],writes=[],window={drWatchProject(fn){callbacks.live=fn},confirm(){return true}};
 const node=(name='',tag='div')=>({name,tag,children:[],dataset:{},hidden:false,disabled:false,checked:false,textContent:'',events:{},attrs:{},classList:{toggle(){}},
  append(...x){for(const c of x){c.parent=this;this.children.push(c);if(c.dataset?.category)cards.push(c);}},prepend(c){c.parent=this;this.children.unshift(c);cards.unshift(c)},
  replaceChildren(...x){this.children=[];this.append(...x)},addEventListener(k,v){this.events[k]=v},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},removeAttribute(k){delete this.attrs[k]},closest(q){return q==='label'?this.parent:q==='.choices'?this.parent.parent:this.parent},
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);if(this.tag==='label')for(const c of this.children){const i=inputs.indexOf(c);if(i!==-1)inputs.splice(i,1)}if(this.dataset.drPilotBowl!==undefined)cards.splice(cards.indexOf(this),1)},focus(){this.focused=true},select(){},scrollIntoView(){this.scrolled=true},dispatchEvent(e){formHooks[e.type]?.({target:this,preventDefault(){}})},
  querySelector(q){if(q==='button[type=submit]')return nodes.get('#submit');const m=q.match(/input\[value="(.*)"\]/);return m?inputs.find(x=>x.value===m[1]):null},
 });
 const radio=(name,value,checked,host)=>{const label=node('','label'),i=node(name,'input');i.type='radio';i.value=value;i.checked=checked;label.append(i);host.append(label);inputs.push(i);return i};
 const defaultBase=node(),defaultProtein=node(),extrasHost=node();
 for(const a of ['Basmatireis','Quinoa','Süßkartoffel'])radio('base',a,a==='Süßkartoffel',defaultBase);
 for(const a of ['Veggy','Chicken','Pulled Beef','Mix Your Bowl'])radio('protein',a,a==='Veggy',defaultProtein);
 for(const a of ['Gurke','Kichererbsen','Karotte','Avocado']){const i=radio('extras',a,a==='Gurke',extrasHost);i.type='checkbox'}
 for(const k of ['#bowl-quantity','#bowl-quantity-count','#bowl-quantity-total','#bowl-summary','#bowl-live-total','#bowl-status','#submit','#copy-bowl','#copy-bowl-text','#copy-bowl-status','#extra-count','#mix','#mix-title','#bowl-price-note','#extra-duplicate-note','#fresh-language','#menu-selection','#menu-addons','.menu-grid'])nodes.set(k,node());
 for(const category of ['bowls','hotDrinks','drinks','smoothies','brunch','quickbites','recup'])nodes.set('[data-menu-group="'+category+'"]',node());
 for(const category of ['all','bowls','brunch','drinks']){const filter=node();filter.dataset.filter=category;filter.setAttribute('aria-pressed',String(category==='all'));filters.push(filter)}
 nodes.set('#extras',extrasHost);if(quick)nodes.set('#fresh-quick-bowls',node());
 nodes.get('#bowl-quantity').value='1';
 if(flow){
  for(const id of ['#fresh-flow','#bowl-live-label','#fresh-back','#fresh-next','#receipt-title','#fresh-current','#fresh-group-bowlStyle','#fresh-group-base','#fresh-group-dressing','#fresh-group-extras']){
   const n=node();nodes.set(id,n);
   if(id.startsWith('#fresh-group-')){const group=node('','details');group.open=false;group.append(n)}
  }
  for(const id of ['#fresh-choice-style','#fresh-choice-base','#fresh-choice-dressing'])nodes.set(id,node());
  for(const phase of ['0','1','2']){const n=node('','button');n.dataset.freshPhase=phase;steps.push(n);const panel=node();panel.dataset.freshPanel=phase;panels.push(panel)}
 }
 const form=node();form.addEventListener=(k,v)=>formHooks[k]=v;
 const group=name=>({get value(){return inputs.find(x=>x.name===name&&x.checked)?.value||''}});
 form.elements={base:group('base'),protein:group('protein'),dressing:{value:'Zitronen-Tahini'}};
 nodes.set('#bowl-form',form);
 if(saved)storage.set('freshbites-demo-bowl-v1',JSON.stringify(saved));
 const select=q=>{
  if(q==='[data-dr-pilot-bowl]')return cards.find(c=>c.dataset.drPilotBowl!==undefined)||null;
  if(q==='[name=protein]')return inputs.find(x=>x.name==='protein');
  return nodes.get(q)||null;
 };
 // Dynamic radio behaviour matches native grouped inputs, including removal.
 const createElement=tag=>{const el=node('',tag);if(tag==='input'){
  let check=false;Object.defineProperty(el,'checked',{get:()=>check,set(v){if(v&&el.type==='radio')for(const i of inputs)if(i!==el&&i.name===el.name)i.checked=false;check=v}});
  inputs.push(el);
 }return el};
 const context={window,document:{querySelector:select,querySelectorAll(q){const m=q.match(/(?:input)?\[name="?([^"\]]+)"?\]/);if(m)return inputs.filter(x=>x.name===m[1]);if(q==='[data-fresh-phase]')return steps;if(q==='[data-fresh-panel]')return panels;if(q==='[data-filter]')return filters;if(q==='[data-category]')return cards;if(q==='[data-choose-style]')return cards.flatMap(c=>c.children.filter(n=>n.dataset.chooseStyle));return []},createElement,addEventListener(k,v){hooks[k]=v},documentElement:{dataset:{layout:'app'}},dispatchEvent(e){events.push(e)}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes.push(k);storage.set(k,v)},removeItem:k=>storage.delete(k)},navigator:{clipboard:{writeText:async text=>{copies.push(text)}}},location:{hash:'',href:'https://example.test/freshbites/app/?lang='+initialLanguage+'#mix',search:'?lang='+initialLanguage},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},history:{replaceState:(state,title,url)=>history.push(url)},URL,URLSearchParams,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;this.cancelable=options.cancelable}},Event:class{constructor(type){this.type=type}},queueMicrotask,Intl};
 vm.runInNewContext(fs.readFileSync(path.join(root,'fresh.js'),'utf8'),context);
 hooks.DOMContentLoaded();
 return {steps,panels,quantity(n){const slider=nodes.get('#bowl-quantity');slider.value=String(n);formHooks.input({target:slider})},update:callbacks.live,form,inputs,nodes,filters,cards,storage,session,history,events,copies,writes,window,reset(){let prevented=false;formHooks.reset({preventDefault(){prevented=true}});return prevented},lang:()=>context.document.documentElement.lang,language(value){const select=nodes.get('#fresh-language');select.value=value;select.events.change()},find:(name,value)=>inputs.find(x=>x.name===name&&x.value===value),choose(name,value){const i=inputs.find(x=>x.name===name&&x.value===value);if(i.type==='radio')inputs.filter(x=>x.name===name).forEach(x=>x.checked=false);i.checked=true;i.dispatchEvent({type:'input'});return i},save:()=>formHooks.submit({preventDefault(){}})};
}
test('A saved special is not replaced with the default bowl while offline',()=>{
 const app=run(drafts.makeDraft(selection,live));
 assert.equal(app.form.elements.protein.value,'');
 assert.equal(app.nodes.get('#submit').disabled,true);
 assert.equal(app.nodes.get('#copy-bowl').disabled,true);
 app.save();assert.equal(JSON.parse(app.storage.get('freshbites-demo-bowl-v1')).protein,specialKey);
 app.update(live);assert.equal(app.form.elements.protein.value,specialKey);
 assert.equal(app.find('extras',extraKey).checked,true);
 assert.equal(app.nodes.get('#submit').disabled,false);
});
test('Late special restoration cannot exceed the three extras limit',()=>{
 const app=run(drafts.makeDraft(selection,live));
 app.choose('extras','Kichererbsen');app.choose('extras','Karotte');app.update(live);
 assert.equal(app.inputs.filter(x=>x.name==='extras'&&x.checked).length,3);
 assert.equal(app.find('extras',extraKey).checked,false);
});
test('Sold-out and renamed specials force an explicit new choice, price changes are visible',()=>{
 const app=run(drafts.makeDraft(selection,live));
 app.update({...live,base:15});
 assert.equal(app.form.elements.protein.value,specialKey);
 assert.match(app.nodes.get('#bowl-status').textContent,/Preise/);
 assert.equal(app.nodes.get('#bowl-price-note').hidden,false);
 app.update({...live,base:15,available:'Ausverkauft'});
 assert.equal(app.form.elements.protein.value,'');assert.equal(app.nodes.get('#submit').disabled,true);
 assert.match(app.nodes.get('#bowl-status').textContent,/ausverkauft/);
 const other=run(drafts.makeDraft(selection,live));
 other.update({...live,bowl:'Andere Bowl'});assert.equal(other.form.elements.protein.value,'');
 assert.match(other.nodes.get('#bowl-status').textContent,/geändert/);
 other.choose('protein','Chicken');other.save();assert.equal(JSON.parse(other.storage.get('freshbites-demo-bowl-v1')).protein,'Chicken');
});
test('Special extra does not duplicate a generic extra; a live rename requires a new extra choice',()=>{
 const app=run(null);app.choose('extras','Avocado');app.update(live);
 app.choose('protein',specialKey);assert.equal(app.find('extras','Avocado').checked,false);assert.equal(app.find('extras','Avocado').disabled,true);
 app.choose('extras',extraKey);app.update({...live,extra:'Feta'});assert.equal(app.form.elements.protein.value,specialKey);
 assert.equal(app.find('extras',extraKey).checked,false);assert.equal(app.find('extras','Avocado').disabled,false);
});
test('The canonical app discloses demo-only pricing and pin assets to the cache revision',()=>{
 for(const page of ['app/index.html']){
  const html=fs.readFileSync(path.join(root,page),'utf8'),sw=fs.readFileSync(path.join(root,page.replace('index.html','sw.js')),'utf8');
  for(const a of ['fresh.css?v=master-1-price198-flow202','fresh.js?v=pilot-4-price198-flow202']){assert.ok(html.includes(a));assert.ok(sw.includes(a));assert.ok(fs.readFileSync(path.join(root,'sw.js'),'utf8').includes(a))}
  assert.match(html,/id="bowl-price-note" hidden/);assert.match(html,/name="protein" value="Veggy" required/);
  assert.match(html,/Tischreservierungen laut Café nur telefonisch/);assert.match(html,/26\.12\.2026/);assert.match(html,/mylightspeed\.app\/IGHWGYIR\/C-ordering\/menu/);
 }
});

test('Language switching retains the draft values and updates navigation, receipt and copy feedback',async()=>{
 const app=run({...selection,protein:'Chicken',extras:['Gurke']},'ru');
 assert.equal(app.lang(),'ru');
 assert.equal(app.nodes.get('#bowl-status').textContent,'Сохранённый черновик загружен.');
 assert.equal(app.form.elements.protein.value,'Chicken');
 const data=()=>app.nodes.get('#bowl-summary').children.flatMap(x=>x.children.map(t=>t.textContent));
 assert.ok(data().includes('Курица'));assert.ok(data().includes('Огурец'));
 app.language('en');
 assert.equal(app.lang(),'en');assert.equal(app.session.get('dr.gallery.language'),'en');
 assert.match(app.history.at(-1),/\?lang=en#mix$/);assert.equal(app.events.at(-1).type,'dr:language');
 assert.ok(data().includes('Chicken'));assert.ok(data().includes('Cucumber'));
 await app.nodes.get('#copy-bowl').events.click();
 assert.match(app.copies.at(-1),/Style: Chicken/);assert.match(app.nodes.get('#copy-bowl-status').textContent,/No order/);
 app.save();assert.equal(JSON.parse(app.storage.get('freshbites-demo-bowl-v1')).protein,'Chicken');
 app.language('ru');assert.match(app.nodes.get('#bowl-status').textContent,/Заказ не оформлен/);
});
test('Every static language key in the mobile app has three non-empty labels and stable form values',()=>{
 for(const page of ['app/index.html']){
  const html=fs.readFileSync(path.join(root,page),'utf8');
  for(const [,key] of html.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g))assert.ok(drafts.messages[key]?.length===3&&drafts.messages[key].every(Boolean),key);
  assert.match(html,/id="fresh-language"/);
  for(const value of ['Zitronen-Tahini','Balsamico','Ohne Dressing'])assert.match(html,new RegExp('<input type="radio" name="dressing" value="'+value+'"'));
 }
 assert.equal(drafts.option('ru','Gurke'),'Огурец');assert.equal(drafts.text('en','count',{n:2}),'2 of 3');
});

test('Fresh menu provides no-JS disclosure, continuous categories and form submit, and complementary tablet navigation',()=>{
 for(const page of ['app/index.html']){const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/freshbites',page),'utf8');assert.match(html,/<noscript>[^<]*<p>Der Bowl-Konfigurator/);assert.doesNotMatch(html,/data-filter=|id="menu-results"/);for(const key of ['bowls','hotDrinks','drinks','smoothies','brunch','quickbites','recup'])assert.match(html,new RegExp('class="menu-group" aria-labelledby="menu-'+key+'"'));assert.match(html,/type="submit"[^>]*disabled data-js-disabled/);}
 const css=fs.readFileSync(require('node:path').join(__dirname,'../dist/freshbites/fresh.css'),'utf8');assert.match(css,/@media\(max-width:900px\)\{\.actions.narrow-links\{display:flex\}\}/);
});

test('Continuous menu keeps every category visible and inserts/removes the demo bowl without resetting selection or hiding other cards',()=>{
 const app=run(null);assert.ok(app.cards.every(c=>!c.hidden));
 app.update(live);assert.equal(app.cards.filter(c=>c.dataset.drPilotBowl!==undefined).length,1);assert.ok(app.cards.every(c=>!c.hidden));
 app.language('ru');assert.ok(app.cards.every(c=>!c.hidden));
 app.update(null);assert.equal(app.cards.filter(c=>c.dataset.drPilotBowl!==undefined).length,0);assert.ok(app.cards.every(c=>!c.hidden));
});

test('Verified menu catalog has 34 unique positions and exact published cents; optional positions survive local draft without pricing demo extras',()=>{
 const {menuItems,menuAddOns,publishedSubtotal,validAddOns}=drafts;assert.equal(menuItems.length,34);assert.equal(new Set(menuItems.map(x=>x.id)).size,34);assert.equal(menuAddOns.length,30);
 assert.deepEqual(menuItems.filter(x=>x.protein).map(x=>[x.name,x.cents]),[['Veggy',1290],['Chicken',1590],['Pulled Beef',1690],['Mix Your Bowl',1390]]);
 assert.equal(menuItems.find(x=>x.id==='espresso').cents,250);assert.equal(menuItems.find(x=>x.id==='rebowl').cents,500);assert.deepEqual(validAddOns(['espresso','espresso','veggy','fake']),['espresso']);assert.equal(publishedSubtotal('Veggy',['espresso','rebowl']),2040);assert.equal(publishedSubtotal(specialKey,['espresso']),250);
 const start={base:'Basmatireis',protein:'Veggy',extras:['Gurke'],dressing:'Balsamico',addOns:['espresso','rebowl']};
 const app=run(start);assert.equal(app.cards.length,34);assert.equal(app.find('menu-addon','espresso').checked,true);assert.equal(app.find('menu-addon','rebowl').checked,true);
 app.save();const saved=JSON.parse(app.storage.get('freshbites-demo-bowl-v1'));assert.deepEqual(saved.addOns,['espresso','rebowl']);assert.equal(drafts.publishedSubtotal(saved.protein,saved.addOns),2040);
 for(const page of ['app/index.html']){const html=fs.readFileSync(path.join(root,page),'utf8');assert.equal((html.match(/data-menu-group=/g)||[]).length,7);assert.match(html,/<details class="build-group" data-fresh-panel="1">/);assert.match(html,/id="menu-addons"/);assert.doesNotMatch(html,/data-filter=|Stand 2023/);}
});


test('all four upper bowl sections use single compact native rows, preserve checked defaults and verified bowl prices',()=>{for(const entry of ['app/index.html']){const html=fs.readFileSync(path.join(__dirname,'../dist/freshbites',entry),'utf8');for(const [name,type,num] of [['base','radio',3],['protein','radio',4],['extras','checkbox',4],['dressing','radio',3]]){const matches=html.match(new RegExp('<input type="'+type+'" name="'+name+'"','g'));assert.equal(matches.length,num);}assert.doesNotMatch(html,/<select name="dressing"/);assert.match(html,/name="dressing" value="Zitronen-Tahini" checked required/);}const css=fs.readFileSync(path.join(__dirname,'../dist/freshbites/fresh.css'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../dist/freshbites/fresh.js'),'utf8');assert.match(css,/build-group fieldset \.choices\{display:grid;grid-template-columns:minmax\(0,1fr\)/);assert.match(css,/choices>label>input\{appearance:auto;position:static;inset:auto;opacity:1/);assert.match(css,/choices>label\{[^}]*min-height:44px/);assert.match(css,/label:has\(input:focus-visible\)/);assert.match(js,/if\(item.protein\).*amount.dataset.menuCents=item.cents/);});


test('all 34 official Karte entries are read-only name/price rows, and changing Bowl has no menu selection state',()=>{const app=run(null);assert.equal(app.cards.length,34);for(const card of app.cards){assert.deepEqual(card.children.map(n=>n.tag),['h3','strong']);assert.equal(Object.keys(card.events).length,0);assert.equal(card.children[1].dataset.menuCents>0,true);}assert.equal(app.form.elements.protein.value,'Veggy');app.choose('protein','Chicken');assert.equal(app.form.elements.protein.value,'Chicken');for(const card of app.cards)assert.deepEqual(card.children.map(n=>n.tag),['h3','strong']);app.update(live);assert.equal(app.cards.find(c=>c.dataset.drPilotBowl!==undefined).children.some(n=>n.tag==='button'),false);const css=fs.readFileSync(path.join(root,'fresh.css'),'utf8');assert.match(css,/#karte \.menu-grid \.menu-card:has\(\.menu-price\)\{display:grid;grid-template-columns:minmax\(0,1fr\) max-content;grid-template-rows:auto/);});


test('expanded Bowl and optional menu details have a strong distinct header while native summary semantics and choices remain',()=>{const css=fs.readFileSync(path.join(root,'fresh.css'),'utf8');assert.match(css,/build-group\[open\]>summary,html \.builder #menu-addons details\[open\]>summary\{background:#245438;color:#fff/);assert.match(css,/build-group>summary,html \.builder #menu-addons details>summary\{min-height:44px/);assert.match(css,/details\[open\]>summary::after/);assert.match(css,/summary:focus-visible/);assert.match(css,/forced-colors:active.*color:HighlightText/);for(const entry of ['app/index.html']){const html=fs.readFileSync(path.join(root,entry),'utf8');assert.equal((html.match(/<details class="build-group"/g)||[]).length,4);assert.match(html,/<details class="build-group" data-fresh-panel="0" open><summary id="fresh-group-bowlStyle"/);assert.doesNotMatch(html,/aria-expanded="(?:true|false)"[^>]*id="fresh-group-/)}});


test('Bowl-Stil is the first expanded builder step, then Basis, Extras and Dressing; app layout retains choices',()=>{for(const entry of ['app/index.html']){const html=fs.readFileSync(path.join(root,entry),'utf8'),ids=[...html.matchAll(/<details class="build-group" data-fresh-panel="[01]"(?: open)?><summary id="fresh-group-([^"]+)"/g)].map(x=>x[1]);assert.deepEqual(ids,['bowlStyle','base','extras','dressing']);assert.match(html,/<details class="build-group" data-fresh-panel="0" open><summary id="fresh-group-bowlStyle"/);assert.equal((html.match(/<details class="build-group" data-fresh-panel="0" open>/g)||[]).length,1);}});


test('optional Salat Bowl category is separate from unchanged public Bowls and only contains the two salad entries',()=>{const app=run(null),details=app.nodes.get('#menu-addons').children.find(d=>d.children[0]?.dataset.i18n==='salatBowl');assert.equal(details.children[0].textContent,'Salat Bowl');assert.deepEqual(details.children.slice(1).map(row=>row.children[0].value),['small-salad','large-salad']);assert.equal(details.children[1].children[2].dataset.menuCents,490);assert.equal(details.children[2].children[2].dataset.menuCents,690);for(const entry of ['app/index.html'])assert.match(fs.readFileSync(path.join(root,entry),'utf8'),/id="menu-bowls" data-i18n="bowls">Bowls/);});

test('mobile estimate reuses published subtotal, updates with choice and does not invent a payment',()=>{
 const app=run(null),total=app.nodes.get('#bowl-live-total');assert.equal(total.textContent.replace(/\s/g,''),'12,90€');
 app.choose('protein','Chicken');assert.equal(total.textContent.replace(/\s/g,''),'15,90€');
 const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8');assert.match(html,/id="bowl-live-total" aria-labelledby="bowl-live-label"/);assert.match(html,/Keine Bestellung, keine Zahlung/);
});

const draftKey='freshbites-demo-bowl-v1';
const ordinaryDraft=protein=>({base:'Quinoa',protein,extras:['Gurke'],dressing:'Balsamico'});
test('Stale Freshbites tab cannot overwrite a newer draft from another tab',()=>{
 const app=run(ordinaryDraft('Veggy'));app.choose('protein','Chicken');
 const newer=JSON.stringify(ordinaryDraft('Pulled Beef'));app.storage.set(draftKey,newer);
 app.save();assert.equal(app.storage.get(draftKey),newer);
 assert.equal(app.form.elements.protein.value,'Chicken');assert.match(app.nodes.get('#bowl-status').textContent,/anderen (Tab|Fenster)/);
});
test('Repeated save of the same draft is idempotent',()=>{
 const app=run(null);app.choose('protein','Chicken');app.save();
 const count=app.writes.filter(k=>k===draftKey).length;app.save();
 assert.equal(app.writes.filter(k=>k===draftKey).length,count);assert.match(app.nodes.get('#bowl-status').textContent,/gespeichert/);
});
test('Stale Freshbites reset cannot delete a newer draft',()=>{
 const app=run(ordinaryDraft('Veggy')), newer=JSON.stringify(ordinaryDraft('Chicken'));
 app.storage.set(draftKey,newer);assert.equal(app.reset(),true);assert.equal(app.storage.get(draftKey),newer);
});

test('Freshbites reset rechecks the draft after confirmation',()=>{
 const app=run(ordinaryDraft('Veggy')), newer=JSON.stringify(ordinaryDraft('Chicken'));
 app.window.confirm=()=>{app.storage.set(draftKey,newer);return true};
 assert.equal(app.reset(),true);assert.equal(app.storage.get(draftKey),newer);
});
test('Retry with the exact same draft saved by another tab does not overwrite or falsely report conflict',()=>{
 const app=run(ordinaryDraft('Veggy'));app.choose('protein','Chicken');
 app.storage.set(draftKey,JSON.stringify(ordinaryDraft('Chicken')));app.save();
 assert.equal(app.writes.filter(k=>k===draftKey).length,0);assert.match(app.nodes.get('#bowl-status').textContent,/gespeichert/);
});

test('App home quick choices use existing real price rows and choose the existing draft without saving or ordering',()=>{
 const app=run(null,'de',true,true),host=app.nodes.get('#fresh-quick-bowls');
 app.steps[2].events.click();
 const options=host.children;
 assert.equal(options.length,4);
 assert.deepEqual(options.map(x=>x.children[1].dataset.menuCents),[1290,1590,1690,1390]);
 assert.equal(app.storage.get(draftKey),undefined);
 options[1].events.click();
 assert.equal(app.form.elements.protein.value,'Chicken');
 assert.equal(app.nodes.get('#bowl-live-total').textContent.replace(/\s/g,''),'15,90€');
 assert.equal(app.steps[1].attrs['aria-current'],'step');
 assert.equal(app.nodes.get('#fresh-group-base').parent.open,true);
 assert.deepEqual(app.panels.map(p=>p.hidden),[true,false,true]);
 assert.equal(app.nodes.get('#fresh-current').textContent,'Chicken');
 assert.equal(app.storage.get(draftKey),undefined);
 assert.ok(app.events.some(x=>x.type==='dr:navigate'&&x.detail.hash==='#mix'&&x.detail.focus===true));
});

test('Quantity estimate updates instantly with priced extras, but does not mutate the single-bowl draft',()=>{
 const app=run(null);
 const total=()=>app.nodes.get('#bowl-quantity-total').textContent.replace(/\s/g,'');
 assert.equal(total(),'12,90€');
 app.quantity(3);assert.equal(total(),'38,70€');
 app.choose('menu-addon','espresso');assert.equal(total(),'46,20€');
 app.save();assert.equal(JSON.parse(app.storage.get(draftKey)).quantity,undefined);
 const writes=app.writes.length;app.quantity(6);assert.equal(total(),'92,40€');assert.equal(app.writes.length,writes);
 app.language('en');assert.equal(total(),'€92.40');
});
test('Quantity estimate includes demo special price and disables when special is unavailable',()=>{
 const app=run(drafts.makeDraft(selection,live));
 const slider=app.nodes.get('#bowl-quantity'),total=()=>app.nodes.get('#bowl-quantity-total').textContent.replace(/\s/g,'');
 assert.equal(total(),'—');assert.equal(slider.disabled,true);
 app.update(live);assert.equal(slider.disabled,false);app.quantity(2);assert.equal(total(),'28,00€');
 app.update({...live,available:'Ausverkauft'});assert.equal(total(),'—');assert.equal(slider.disabled,true);
});

test('RC199 guided mobile journey opens real controls, never writes draft on navigation and keeps a unit/party distinction',()=>{
 const app=run(null,'de',false,true),n=id=>app.nodes.get(id),draftKey='freshbites-demo-bowl-v1';
 const next=n('#fresh-next');
 assert.equal(n('#fresh-flow').hidden,false);
 assert.equal(app.steps[0].attrs['aria-current'],'step');
 assert.deepEqual(app.panels.map(p=>p.hidden),[false,true,true]);
 assert.match(n('#fresh-current').textContent,/Veggy/);
 assert.equal(n('#fresh-choice-base').textContent,'Süßkartoffel');
 next.events.click();
 assert.equal(n('#fresh-group-base').parent.open,true);
 assert.equal(n('#fresh-group-base').focused,true);
 assert.equal(app.steps[1].attrs['aria-current'],'step');
 assert.deepEqual(app.panels.map(p=>p.hidden),[true,false,true]);
 app.choose('base','Quinoa');
 assert.equal(n('#fresh-choice-base').textContent,'Quinoa');
 app.quantity(3);
 assert.equal(n('#bowl-quantity-total').textContent.replace(/\s/g,''),'38,70€');
 next.events.click();
 assert.equal(app.steps[2].attrs['aria-current'],'step');
 assert.equal(n('#receipt-title').focused,true);
 assert.deepEqual(app.panels.map(p=>p.hidden),[true,true,false]);
 assert.equal(app.storage.has(draftKey),false);
 app.save();
 assert.equal(JSON.parse(app.storage.get(draftKey)).quantity,undefined);
 app.language('ru');
 assert.match(next.textContent,/Изменить/);
 assert.equal(app.steps[2].attrs['aria-current'],'step');
});
test('RC199 pending or sold-out special never presents a zero estimate, review redirects to valid bowl selection',()=>{
 const app=run(drafts.makeDraft(selection,live),'de',false,true),n=id=>app.nodes.get(id);
 assert.equal(n('#bowl-live-total').textContent,'—');
 assert.equal(n('#bowl-quantity-total').textContent,'—');
 app.steps[2].events.click();
 assert.equal(app.steps[0].attrs['aria-current'],'step');
 assert.equal(n('#fresh-group-bowlStyle').focused,true);
 assert.equal(n('#submit').disabled,true);
 app.update(live);
 assert.equal(n('#bowl-live-total').textContent.replace(/\s/g,''),'14,00€');
 app.update({...live,available:'Ausverkauft'});
 assert.equal(n('#bowl-live-total').textContent,'—');
 assert.equal(n('#bowl-quantity').disabled,true);
});

test('RC200 review is integrated into the form before its explicit save and home presents the illustrative food first',()=>{
 const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8');
 assert.ok(html.indexOf('<figure class="hero-media"')<html.indexOf('<div class="hero-copy"'));
 assert.ok(html.indexOf('<aside class="receipt"')<html.indexOf('type="submit" class="button primary"'));
 assert.ok(html.indexOf('type="submit" class="button primary"')<html.indexOf('</form>'));
 assert.match(html,/data-i18n="caption">Symbolbild/);
});

test('RC202 Back reopens only the previous step, preserves choices and estimates, and never saves',()=>{
 const app=run(null,'de',false,true),n=id=>app.nodes.get(id);
 n('#fresh-next').events.click();app.choose('base','Quinoa');app.quantity(3);
 n('#fresh-next').events.click();assert.deepEqual(app.panels.map(p=>p.hidden),[true,true,false]);
 assert.equal(n('#fresh-next').hidden,true);
 n('#fresh-back').events.click();assert.deepEqual(app.panels.map(p=>p.hidden),[true,false,true]);
 assert.equal(app.form.elements.base.value,'Quinoa');
 assert.equal(n('#bowl-quantity-total').textContent.replace(/\s/g,''),'38,70€');
 n('#fresh-back').events.click();assert.deepEqual(app.panels.map(p=>p.hidden),[false,true,true]);
 assert.equal(n('#fresh-back').disabled,true);assert.equal(app.storage.has(draftKey),false);
});

test('RC208 quantity planning and one-bowl save remain explicit, with localized allergen and non-order limits',()=>{
 const m=drafts.messages;
 for(const [i,bowl,allergy,order] of [[0,/1 Bowl/i,/Allergene/i,/Bestellung/i],[1,/1 bowl/i,/allergens/i,/order/i],[2,/1 боул/i,/аллерген/i,/заказ/i]]){
  assert.match(m.quantityNote[i],bowl);assert.match(m.savedDevice[i],bowl);assert.match(m.savedDevice[i],order);assert.match(m.draftNote[i],allergy);assert.match(m.draftNote[i],order);
 }
 const app=run(null,'de',false,true);app.quantity(3);assert.equal(app.nodes.get('#bowl-quantity-total').textContent.replace(/\s/g,''),'38,70€');
 assert.equal(app.storage.has(draftKey),false);
});
test('RC210 compact menu keeps all seven native disclosure groups and actual search expansion',()=>{
 const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8'),js=fs.readFileSync(path.join(root,'fresh.js'),'utf8');
 assert.equal((html.match(/<details class="menu-group"/g)||[]).length,7);
 assert.equal((html.match(/<details class="menu-group"[^>]+ open>/g)||[]).length,1);
 assert.match(js,/if\(words.length\)group.open=any;else if\(beforeSearch\)group.open=beforeSearch.get\(group\)/);
 assert.match(html,/id="menu-query"/);
});
