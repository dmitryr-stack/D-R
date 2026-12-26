const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../dist/the-salon/'+f,'utf8');
const specs=[
 {html:'index.html',script:'salon.js',form:'#request',status:'#status',copy:'#copy',data:'service',time:'when'},
 {html:'app/index.html',script:'app/app.js',form:'#booking',status:'#booking-status',copy:'#copy-draft',data:'price',time:'time'}
];
function node(value=''){
 const listeners={}, attrs={};
 return {value,hidden:true,textContent:'',disabled:true,validity:'',attrs,listeners,
  addEventListener:(k,fn)=>listeners[k]=fn,
  setCustomValidity(v){this.validity=v;},
  reportValidity(){this.reported=true;},
  setAttribute(k,v){attrs[k]=v;},removeAttribute(k){delete attrs[k];},
  focus(){this.focused=true;},scrollIntoView(){this.scrolled=true;},select(){this.selected=true;},setSelectionRange(a,b){this.range=[a,b];}
 };
}
function start(spec,writeText=async()=>{},translate){
 const html=read(spec.html);
 const fields=Object.fromEntries(['name','phone','service',spec.time,'note'].map(n=>[n,node()]));
 const serviceNames=[...html.matchAll(/<option value="([^"]+)"(?=>)[^>]*>[^<]+<\/option>/g)].map(m=>m[1].replace(/&amp;/g,'&'));
 Object.defineProperty(fields.service,'selectedIndex',{set(n){this.value=serviceNames[n-1]??'';}});
 const form=node(),example=node(),panel=node(),preview=node(),hint=node(),status=node(),copy=node(),prepare=node();
 form.elements=fields;
 form.querySelector=s=>s==='[data-example]'?example:null;
 status.textContent='Ein Entwurf wird nur hier im Browser angezeigt.';
 const map={[spec.form]:form,'#draft':panel,'#draft-text':preview,'#price-hint':hint,[spec.status]:status,[spec.copy]:copy,'#prepare':prepare};
 const links=[...html.matchAll(new RegExp('data-'+spec.data+'="([^"]+)"','g'))].map(m=>({...node(),dataset:{[spec.data]:m[1].replace(/&amp;/g,'&')}}));
 const document={querySelector:s=>map[s],querySelectorAll:s=>s==='[data-'+spec.data+']'?links:[],addEventListener(){}};
 const navigator={clipboard:{writeText}};
 class FormData {constructor(form){this.form=form;}get(k){return this.form.elements[k].value;}}
 vm.runInNewContext(read(spec.script),{document,navigator,FormData,salonTranslate:translate});
 const submit=()=>{let prevented=false;form.listeners.submit({preventDefault:()=>{prevented=true;}});assert.ok(prevented);};
 const reset=()=>{form.listeners.reset();for(const f of Object.values(fields))f.value='';};
 const input=k=>form.listeners.input({target:fields[k]});
 return {form,fields,example,panel,preview,hint,status,copy,prepare,links,submit,reset,input,serviceNames};
}

test('Both Salon entry points offer equivalent services, safe local forms, and coherent installation colors',()=>{
 const [web,app]=specs.map(s=>start(s));
 assert.deepEqual(web.serviceNames,app.serviceNames);
 assert.ok(app.serviceNames.includes('Beratung'));
 for(const spec of specs){
  const html=read(spec.html);
  assert.match(html,/form-action 'none'; object-src 'none'; base-uri 'self'/);
  assert.match(html,/id="prepare" disabled/);
  assert.match(html,/noindex,nofollow/);
  assert.equal((html.match(/http-equiv="Content-Security-Policy"/g)||[]).length,1);
 }
 const manifest=JSON.parse(read('app/app.webmanifest'));
 assert.equal(manifest.theme_color,'#f5f0e9');
 assert.equal(manifest.background_color,manifest.theme_color);
 assert.match(read('media/editorial.css'),/\.booking #draft label\{color:#30231d\}/);
});
for(const spec of specs){
 test(spec.html+' preselects the exact service, validates, copies only a local draft, and resets cleanly',async()=>{
  let copied='';
  const t=start(spec,async v=>{copied=v;});
  assert.equal(t.prepare.disabled,false);
  t.links[2].listeners.click({});
  assert.equal(t.fields.service.value,'Barber & Bart');
  assert.equal(t.hint.hidden,false);
  assert.equal(t.fields.service.attrs['aria-describedby'],'price-hint');
  t.example.listeners.click();
  t.fields.phone.value='123';
  t.submit();
  assert.match(t.fields.phone.validity,/Telefonnummer/);
  assert.equal(t.panel.hidden,true);
  t.fields.phone.value='+49 7531 123456';t.input('phone');
  assert.equal(t.fields.phone.validity,'');
  t.fields.name.value='  ';t.submit();
  assert.match(t.fields.name.validity,/Namen/);
  t.fields.name.value='Demo Beispiel';t.input('name');
  t.fields.note.value='Test';t.submit();
  assert.equal(t.panel.hidden,false);
  assert.match(t.preview.value,/DEMO · Nicht versenden/);
  assert.match(t.preview.value,/Leistung: Barber & Bart/);
  assert.match(t.preview.value,/Wunschzeit: Freitag ab 15 Uhr/);
  assert.match(t.preview.value,/aktuellen Preis nennen/);
  assert.match(t.preview.value,/Hinweis: Test/);
  await t.copy.listeners.click();
  assert.equal(copied,t.preview.value);
  t.fields.service.value='Beratung';t.input('service');
  assert.equal(t.panel.hidden,true);assert.equal(t.preview.value,'');
  assert.equal(t.hint.hidden,true);
  assert.equal(t.fields.service.attrs['aria-describedby'],undefined);
  t.submit();assert.doesNotMatch(t.preview.value,/Preis nennen/);
  t.reset();
  assert.equal(t.panel.hidden,true);assert.equal(t.preview.value,'');
  assert.equal(t.fields.name.validity,'');assert.equal(t.fields.phone.validity,'');
 });
 test(spec.html+' never reports stale clipboard completion after resetting the draft',async()=>{
  let complete;
  const t=start(spec,()=>new Promise(r=>{complete=r;}));
  t.example.listeners.click();t.submit();
  const copying=t.copy.listeners.click();
  t.reset();complete();await copying;
  assert.equal(t.status.textContent,'Demo zurückgesetzt.');
  assert.equal(t.panel.hidden,true);
 });
 test(spec.html+' selects the readonly draft if browser clipboard access fails', async()=>{
  const t=start(spec,async()=>{throw Error('not allowed')});
  t.example.listeners.click();t.submit();await t.copy.listeners.click();
  assert.deepEqual(t.preview.range,[0,t.preview.value.length]);
  assert.match(t.status.textContent,/Text markiert/);
 });
}

function localeHarness(lang){
 const prices=[...read('app/index.html').matchAll(/<td[^>]*>(ab [^<]+ €)<\/td>/g)].map(m=>m[1]);
 const mkText=value=>({nodeValue:value,parentElement:{closest:()=>false}});
 const texts=['Leistungen',' Termin anfragen ','Schnitt & Styling','DEMO · Nicht versenden','THE SALON'].map(mkText);
 const picker=node(),link={href:'https://demo.test/the-salon/app/'};
 const parent={lang:null};
 const location={href:'https://demo.test/the-salon/?view=web&lang='+lang+'#termin',search:'?view=web&lang='+lang};
 const session=new Map(),storage=new Map(),events=[];
 const document={body:{},documentElement:parent,title:'THE SALON Konstanz | Friseur, Balayage & Barber',
  createTreeWalker(){let i=0;return{nextNode:()=>texts[i++]};},
  querySelector:()=>picker,
  querySelectorAll(selector){return selector.startsWith('a[')?[link]:selector==='.salon-prices td'?prices.map(textContent=>({textContent})):[];},
  dispatchEvent:e=>events.push(e.type)
 };
 const ctx={window:{},document,location,URL,URLSearchParams,NodeFilter:{SHOW_TEXT:4},Event:class{constructor(type){this.type=type;}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},
  history:{state:null,replaceState:(s,t,url)=>{location.href=url;}}
 };
 vm.runInNewContext(read('locale.js'),ctx);
 return {tr:ctx.window.salonTranslate,original:ctx.window.salonTranslateOriginal,texts,picker,parent,link,session,location,events};
}
test('Salon locales honor the incoming language, preserve deep links and do not overwrite custom administrator text',()=>{
 const t=localeHarness('en');
 assert.equal(t.parent.lang,'en');
 assert.equal(t.texts[0].nodeValue,'Services');
 assert.equal(t.texts[1].nodeValue,' Request an appointment ');
 assert.equal(t.texts[2].nodeValue,'Cut & styling');
 assert.equal(t.texts[4].nodeValue,'THE SALON');
 assert.equal(t.link.href,'/the-salon/app/?lang=en');
 t.texts[2].nodeValue='Custom client service';
 // The DOM resolves a relative internal href against the current origin.
 t.link.href='https://demo.test'+t.link.href;
 t.picker.value='ru';t.picker.listeners.change();
 assert.equal(t.parent.lang,'ru');
 assert.equal(t.texts[0].nodeValue,'Услуги');
 assert.equal(t.texts[2].nodeValue,'Custom client service');
 assert.equal(t.session.get('dr.gallery.language'),'ru');
 assert.match(t.location.href,/view=web&lang=ru#termin$/);
 assert.equal(t.link.href,'/the-salon/app/?lang=ru');
 assert.deepEqual(t.events,['dr:language']);
});
test('Both Salon booking forms generate matching localized drafts with stable service IDs',()=>{
 for(const lang of ['en','ru']){
  const t=localeHarness(lang);
  const bodies=[];
  for(const spec of specs){
   const b=start(spec,async()=>{},t.tr);
   b.links[0].listeners.click({});b.example.listeners.click();b.submit();
   assert.equal(b.fields.service.value,'Schnitt & Styling');
   assert.match(b.preview.value,lang==='en'?/Cut & styling/:/Стрижка и укладка/);
   assert.match(b.preview.value,lang==='en'?/DEMO · Do not send/:/ДЕМО · Не отправлять/);
   assert.match(b.preview.value,lang==='en'?/current price/:/актуальную цену/);
   bodies.push(b.preview.value);
  }
  assert.equal(bodies[0],bodies[1]);
 }
});

test('Managed salon offers have a separate option ID, preserve language and restore the original service',()=>{
 const source=fs.readFileSync(__dirname+'/../dist/assets/project-admin.js','utf8');
 // Exercise the real Salon-specific public renderer with an isolated DOM model.
 const tail=source.slice(source.indexOf(" if(key!=='salon')return;"),source.lastIndexOf('})();'));
 const l=localeHarness('en');
 let callback,languageChanged;
 const watched=[];
 const option={value:'Schnitt & Styling',textContent:'Cut & styling',isConnected:true,after(){}};
 const staticOption={value:'Farbe & Balayage',textContent:'Colour & balayage',isConnected:true};
 const placeholder={value:'',textContent:'Choose a service',isConnected:true};
 const choice={options:[placeholder,option,staticOption],value:'Schnitt & Styling',dispatchEvent:e=>watched.push(e.type)};
 Object.defineProperty(choice,'selectedIndex',{set(n){this.value=this.options[n].value;}});
 option.remove=()=>{option.isConnected=false;choice.options=choice.options.filter(o=>o!==option);};
 const anchor={before(o){o.isConnected=true;choice.options.splice(1,0,o);}};
 const link=node();link.dataset={price:'Schnitt & Styling'};
 link.getAttribute=k=>link.attrs[k]??null;
 link.attrs['aria-label']='Request price: Cut & styling';
 const title={textContent:'Cut & styling'},description={textContent:"Women's and men's cuts, consultation and styling for a look that suits you."};
 const article={hidden:false,querySelector:s=>s==='[data-price],[data-service]'?link:s==='h2,h3'?title:description};
 const document={documentElement:l.parent,querySelector:s=>s==='#leistungen article.service'?article:choice,
  createComment:()=>anchor,addEventListener:(k,fn)=>{if(k==='dr:language')languageChanged=fn;}};
 const window={drWatchProject:fn=>callback=fn,drDisplayOpening(){},salonTranslate:l.tr,salonTranslateOriginal:l.original};
 vm.runInNewContext('(function(){const key="salon";'+tail+'})()', {document,window,Event:class{constructor(type){this.type=type;}},Intl});
 callback(null);assert.equal(title.textContent,'Cut & styling');assert.deepEqual(watched,[]);
 const offer={service:'Farbe & Balayage',price:24,minutes:35,visible:'Sichtbar'};
 callback(offer);
 assert.equal(option.value,'salon-live-service');
 assert.equal(choice.value,'salon-live-service');
 assert.equal(link.dataset.price,'salon-live-service');
 assert.equal(title.textContent,offer.service);
 assert.match(option.textContent,/Farbe & Balayage — Pilot offer/);
 assert.equal(staticOption.value,'Farbe & Balayage');
 assert.notEqual(option.textContent,staticOption.textContent);
 assert.ok(watched.includes('salon:offerchange'));
 // The selected custom offer remains intact through an unrelated update.
 choice.value=staticOption.value;callback({...offer,price:25});
 assert.equal(choice.value,staticOption.value);
 choice.value=option.value;l.picker.value='ru';l.picker.listeners.change();languageChanged();
 assert.match(option.textContent,/Farbe & Balayage — Пилотное предложение/);
 assert.equal(title.textContent,offer.service);
 assert.equal(choice.value,'salon-live-service');
 // Hidden offers are removed and their selection cleared, not mapped to the other service.
 callback({...offer,visible:'Ausgeblendet'});assert.equal(article.hidden,true);assert.equal(choice.value,'');
 assert.ok(!choice.options.includes(option));
 callback(null);assert.equal(article.hidden,false);assert.equal(option.value,'Schnitt & Styling');
 assert.equal(title.textContent,'Стрижка и укладка');
 assert.match(description.textContent,/Женские и мужские/);
 assert.equal(link.dataset.price,'Schnitt & Styling');
});
test('Both forms use the selected managed offer caption instead of its internal ID or a translated client name',()=>{
 const lang=localeHarness('ru');
 for(const spec of specs){
  const t=start(spec,async()=>{},lang.tr);
  t.example.listeners.click();
  t.fields.service.value='salon-live-service';
  const caption='Farbe & Balayage — Пилотное предложение · от 24 € · 35 мин';
  t.fields.service.selectedOptions=[{textContent:caption}];
  t.submit();
  assert.ok(t.preview.value.includes(caption));
  assert.doesNotMatch(t.preview.value,/salon-live-service|Окрашивание и балаяж/);
 }
});
test('Salon managed opening hours retain official verification and clearly label demo settings',()=>{
 const source=fs.readFileSync(require('node:path').join(__dirname,'../dist/assets/project-admin.js'),'utf8');
 const block=source.slice(source.indexOf(' let displayedOpening='),source.indexOf(' function refreshLocale'));
 const mk=()=>({hidden:false,childNodes:[],replaceChildren(...nodes){this.childNodes=nodes},append(...nodes){this.childNodes.push(...nodes)}});
 const panel=mk(),original=mk(),demo=mk();panel.hidden=true;demo.hidden=true;const sourceNode=mk();panel.childNodes=[original];
 const window={},document={querySelector:s=>({'[data-managed-hours]':panel,'[data-opening-source]':sourceNode,'[data-salon-demo-opening]':demo})[s],createElement:mk};
 const copy={de:{demoHours:'Öffnungszeiten · Demo-Einstellungen',closed:'Geschlossen',days:['Mo','Di','Mi','Do','Fr','Sa','So']}};
 require('node:vm').runInNewContext(block,{window,document,key:'salon',publicCopy:copy,publicLang:()=> 'de'});
 window.drDisplayOpening({mon:{open:'09:00',close:'18:00'}});assert.equal(sourceNode.hidden,false);assert.equal(demo.hidden,false);assert.match(demo.textContent,/Demo-Einstellungen/);assert.equal(panel.hidden,false);
 window.drDisplayOpening(null);assert.equal(sourceNode.hidden,false);assert.equal(demo.hidden,true);assert.equal(panel.hidden,true);assert.deepEqual(panel.childNodes,[original]);
});

test('Official historical Salon catalog preserves all 31 services, dual levels and explicit date without implying confirmed booking',()=>{
 for(const page of ['index.html','app/index.html']){
  const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/the-salon',page),'utf8'),catalog=html.match(/<section class="salon-prices"[\s\S]*?Offizielle Preisinformation ↗<\/a><\/section>/)?.[0];
  assert.ok(catalog);assert.equal((catalog.match(/<th scope="row">/g)||[]).length,31);assert.match(catalog,/Salon-Preisliste · abgeglichen 26\.12\.2026\. Endpreis vor Termin bestätigen/);assert.match(catalog,/<th scope="col">Stylist<\/th><th scope="col">Master<\/th>/);assert.match(catalog,/Balayage<\/th><td>ab 150 €<\/td><td>ab 165 €/);assert.match(catalog,/Flaunt Extensions \/ Verdichtung<\/th><td>auf Anfrage/);assert.match(catalog,/https:\/\/www\.thesalon-kn\.de\/#preise/);assert.match(html,/form-action 'none'/);
 }
});

test('Salon v66 localizes every source price qualifier and catalog heading without changing amounts or German',()=>{const en=localeHarness('en'),ru=localeHarness('ru'),de=localeHarness('de'),html=read('app/index.html');const amounts=[...new Set([...html.matchAll(/<td[^>]*>(ab [^<]+ €)<\/td>/g)].map(m=>m[1]))];assert.equal(amounts.length,20);for(const amount of amounts){assert.equal(de.tr(amount),amount);assert.equal(en.tr(amount),'from €'+amount.slice(3,-2).replace(',','.'));assert.equal(ru.tr(amount),'от '+amount.slice(3));}assert.equal(ru.tr('Specials & Extensions'),'Специальные услуги и наращивание');assert.equal(ru.tr('Balayage'),'Балаяж');assert.equal(en.tr('Preisliste'),'Price list');});
