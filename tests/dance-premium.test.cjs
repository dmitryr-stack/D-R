const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'../dist/dance4you');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {courses,nextRegular}=require('../dist/dance4you/dance-data.js');
const I=require('../dist/dance4you/dance-i18n.js');

test('Trial suggestions respect Konstanz local time, holidays and same-day classes',()=>{
 const mon=courses.find(c=>c.id==='modernkids');
 const tue=courses.find(c=>c.id==='tanzmini');
 const wed=courses.find(c=>c.id==='tanzkinder');
 assert.equal(nextRegular(mon,new Date('2026-12-21T13:59:00Z')),'2026-12-21');
 assert.equal(nextRegular(mon,new Date('2026-12-21T14:00:00Z')),'2027-01-11');
 assert.equal(nextRegular(tue,new Date('2026-12-22T13:59:00Z')),'2026-12-22');
 assert.equal(nextRegular(wed,new Date('2026-12-22T23:10:00Z')),'2027-01-13');
 assert.equal(nextRegular(mon,new Date('2027-01-11T13:50:00Z')),'2027-01-11');
 assert.equal(nextRegular(mon,new Date('2027-03-29T12:59:00Z')),'2027-03-29');
 assert.equal(nextRegular(mon,new Date('2027-03-29T13:00:00Z')),'2027-04-05');
 assert.equal(nextRegular(null),null);
});
test('Both entry points load the locale before the app and support offline assets',()=>{
 for(const page of ['index.html','app/index.html']){
  const html=read(page);
  assert.match(html,/id="dance-language"[^>]*>\s*<option value="de">DE<\/option><option value="en">EN<\/option><option value="ru">RU<\/option>/);
  assert.ok(html.indexOf('dance-i18n.js?v=5')<html.indexOf('dance.js?v=master-2'));
  assert.match(html,/id="trial-next"[^>]*aria-live="polite"/);
 }
 assert.match(read('sw.js'),/dance-i18n\.js\?v=5/);
 assert.equal(I.tr('en','Probetraining'),'Trial class');
 assert.equal(I.tr('ru','Probetraining'),'Пробное занятие');
 assert.equal(I.count('ru',1),'1 занятие');
 assert.equal(I.count('ru',3),'3 занятия');
 assert.equal(I.count('ru',11),'11 занятий');
 assert.equal(I.count('en',0),'0 classes');
 assert.equal(I.normalize('fr'),'de');
});
test('Actual dance script keeps language, filters, trial draft and demo availability consistent',async()=>{
 // Exercise browser event handlers with a minimal DOM fixture. Layout and
 // service worker behavior remain separate browser/offline checks.
 class El{
  constructor(tag='div',text='',value=''){this.tag=tag;this.textContent=text;this.value=value;this.children=[];this.attrs={};this.events={};this.dataset={};this.hidden=false;this.selectedIndex=0;}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  get firstElementChild(){return this.children[0]}
  get lastElementChild(){return this.children.at(-1)}
  get options(){return this.children}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k];if(k==='href')delete this.href}
  addEventListener(k,f){this.events[k]=f}
  remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
  focus(){} select(){} scrollIntoView(){}
 }
 const ids=['dance-language','language-label','trial-form','trial-course','draft','draft-text','form-status','open-mail','holiday','regular-schedule-note','prepare','filters','week-rail','clear-filters','style','audience','course-count','course-list','copy-draft','trial-next'];
 const el=Object.fromEntries(ids.map(id=>[id,new El()]));
 const course=el['trial-course'];course.append(new El('option','default',''));
 const form=el['trial-form'];form.elements={name:{value:'Test user'},level:{value:'Noch keine Tanzerfahrung'}};
 const documentEvents={};let watch,updatedUrl,finishCopy,now=new Date("2027-01-11T13:59:00Z");
 const ctx={
  DanceData:{...require('../dist/dance4you/dance-data.js'),nextRegular:c=>nextRegular(c,now)},
  DanceI18n:{...I,bind:()=>()=>{}},
  document:{documentElement:{dataset:{compactCase:'dance4you'}},getElementById:id=>el[id],createElement:tag=>new El(tag),querySelectorAll:()=>[],addEventListener:(k,fn)=>documentEvents[k]=fn},
  location:{search:'?lang=ru',href:'https://example.test/dance4you/app/?lang=ru'},URLSearchParams,URL,
  history:{replaceState:(state,title,url)=>updatedUrl=String(url)},Option:class extends El{constructor(text,value){super('option',text,value)}},
  addEventListener(){},matchMedia:()=>({matches:true}),navigator:{clipboard:{writeText:()=>new Promise(resolve=>finishCopy=resolve)}},window:{drWatchProject:fn=>watch=fn},
 };
 vm.runInNewContext(read('dance.js'),ctx);
 assert.equal(el['course-count'].textContent,'27 занятий');
 el['style'].value='street';el['audience'].value='kids';el['week-rail'].children[4].onclick();
 assert.equal(el['course-count'].textContent,'1 занятие');
 const link=el['course-list'].children[0].children[1].children[2];
 assert.equal(link.tag,'button');assert.equal(link.href,undefined);link.events.click();
 assert.equal(course.value,'hiphop8');
 assert.match(el['trial-next'].textContent,/Следующее занятие/);
 form.events.submit({preventDefault(){}});
 assert.match(el['draft-text'].value,/Hip Hop Kids · Donnerstag 15:00/);
 assert.match(el['draft-text'].value,/Möglicher regulärer Termin/);
 assert.match(el['open-mail'].href,/^mailto:/);
 assert.equal(el['form-status'].textContent,'Черновик готов. Ничего не отправлено.');
 const copying=el['copy-draft'].events.click();form.events.input();finishCopy();await copying;
 assert.equal(el['draft'].hidden,true);assert.equal(el['form-status'].textContent,'');form.events.submit({preventDefault(){}});
 el['dance-language'].value='en';el['dance-language'].events.change();
 assert.match(updatedUrl,/lang=en/);
 assert.equal(course.value,'hiphop8');
 assert.equal(el['course-count'].textContent,'1 class');
 assert.match(el['course-list'].children[0].children[1].children[1].children[1].textContent,/8–11 years/);
 course.value='modernkids';form.events.submit({preventDefault(){}});
 assert.match(el['draft-text'].value,/11\.01\.2027/);
 now=new Date('2027-01-11T14:01:00Z');documentEvents.visibilitychange();
 assert.equal(el['draft'].hidden,true);assert.equal(el['open-mail'].href,undefined);assert.equal(form.elements.name.value,'Test user');assert.equal(course.value,'modernkids');
 form.events.submit({preventDefault(){}});assert.match(el['draft-text'].value,/18\.01\.2027/);
 documentEvents.DOMContentLoaded();
 el['clear-filters'].onclick();
 watch({course:'Sample',day:'Samstag',time:'13:00',slots:4,running:'Findet statt',effectiveDate:'2027-01-09'});
 assert.equal(el['course-count'].textContent,'28 classes');
 assert.ok(course.options.some(o=>o.value==='pilot-managed'&&o.textContent.startsWith('Demo ·')));
 course.value='pilot-managed';form.events.submit({preventDefault(){}});
 assert.equal(el['open-mail'].hidden,true);
 assert.match(el['draft-text'].value,/Demo – nicht versenden/);
 watch({course:'Sample',day:'Samstag',time:'13:00',slots:0,running:'Findet statt'});
 assert.ok(!course.options.some(o=>o.value==='pilot-managed'));
 assert.equal(el['draft'].hidden,true);
});

test('Dance language gives explicit query precedence and restores gallery or persisted language on PWA launch',()=>{
 const src=fs.readFileSync(require('node:path').join(__dirname,'../dist/dance4you/dance.js'),'utf8');
 const code=src.slice(src.indexOf('const languageKey='),src.indexOf(' const tr=key'));
 const vm=require('node:vm');for(const [query,session,local,expected] of [['?lang=de','ru','en','de'],['','ru','en','ru'],['',null,'en','en'],['?lang=invalid',null,null,'de']]){
  const box=vm.createContext({URLSearchParams,location:{search:query},sessionStorage:{getItem:()=>session},localStorage:{getItem:()=>local}});vm.runInContext(code,box);assert.equal(vm.runInContext('lang',box),expected);
 }
});

test('Mobile bottom navigation includes direct prices, in document order and all languages',()=>{
 const html=read('app/index.html'),nav=html.match(/<nav class="app-tabs"[^>]*>(.*?)<\/nav>/s)[1];
 assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(x=>x[1]),['start','kurse','probe','preise','besuch']);
 assert.equal(I.tr('en','Preise'),'Prices');assert.equal(I.tr('ru','Preise'),'Цены');
});

test('Compact mobile trial destination keeps original accessible description in all three languages',()=>{
 assert.match(read('index.html'),/<a href="#probe" aria-label="Probetraining">Probe<\/a>/);assert.match(read('app/index.html'),/<a href="#probe" aria-label="Probetraining">[\s\S]*?<span>Probe<\/span><\/a>/);
 assert.equal(I.tr('de','Probe'),'Probe');assert.equal(I.tr('en','Probe'),'Trial');assert.equal(I.tr('ru','Probe'),'Пробное');
 assert.equal(I.tr('ru','Probetraining'),'Пробное занятие');
});

test('Dance app skip link has one focusable target and age terms retain plus/range meaning',()=>{assert.match(read('app/index.html'),/class="skip" href="#main"/);assert.equal((read('app/index.html').match(/id="main"/g)||[]).length,1);assert.match(read('app/index.html'),/id="main" tabindex="-1"/);const line=read('dance.js').split('\n').find(l=>l.includes('const sourceAge='));for(const c of courses){const age=c.age||'';const en=vm.runInNewContext(line+'\n;age',{c,lang:'en'}),ru=vm.runInNewContext(line+'\n;age',{c,lang:'ru'});assert.doesNotMatch(en,/Jahr/);assert.doesNotMatch(ru,/Jahr/);if(age.startsWith('ab ')){assert.match(en,/\+$/);assert.match(ru,/^от /);}}});
