'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const data=require('../dist/dance4you/dance-data.js');
const {nextScheduled}=data;
const i18n=require('../dist/dance4you/dance-i18n.js');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'../dist/dance4you',f),'utf8');

test('Discovery home chooses the next actual published class and respects Berlin time and holidays',()=>{
 for(const [stamp,id,date] of [
 ['2026-12-29T10:00:00Z','modernkids','2027-01-11'],
 ['2027-01-11T13:59:00Z','modernkids','2027-01-11'],
 ['2027-01-11T14:00:00Z','contemporaryteens','2027-01-11'],
 ['2027-01-15T20:01:00Z','modernkids','2027-01-18']
 ]){const next=nextScheduled(new Date(stamp));assert.equal(next.course.id,id);assert.equal(next.date,date);}
});
test('Home card selects a real course and hands off into the existing local trial draft without a fabricated booking',()=>{
 const app=read('app/index.html'),js=read('dance.js');
 assert.match(app, /id="home-next"[^>]+hidden/);
 assert.match(app, /<button type="button" id="home-pick"/);
 assert.ok(app.indexOf('id="home-next"')<app.indexOf('class="poster"'));
 assert.match(js,/nextScheduled\(/);
 assert.match(js,/course\.value=next\.course\.id;resetDraft\(\);location.hash="#probe"/);
 assert.match(js,/active\.date!==next\.date/);
 assert.doesNotMatch(js,/fetch\(/);
});

function start(lang='de'){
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
  querySelector(){return this.children[0]}
  focus(){} select(){} scrollIntoView(){}
  click(){this.events.click?.();}
 }
 const ids=['dance-language','language-label','trial-form','trial-course','draft','draft-text','form-status','open-mail','holiday','regular-schedule-note','prepare','filters','week-rail','clear-filters','style','audience','course-count','course-list','copy-draft','trial-next','trial-calendar','home-next','home-next-title','home-date','home-pick','guest-sessions','guest-total','matching-next','matching-detail','matching-pick'];
 const el=Object.fromEntries(ids.map(id=>[id,new El()]));
 el['guest-sessions'].value='1';
 el['trial-calendar'].append(new El('span'));
 el['trial-course'].append(new El('option','default',''));
 el['trial-form'].elements={name:{value:''},level:{value:'Noch keine Tanzerfahrung'}};
 const downloads=[];let now=new Date('2027-01-11T13:59:00Z');
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now.getTime()]))}}
 class LocalURL extends URL{
  static createObjectURL(blob){downloads.push(blob);return 'blob:test'}
  static revokeObjectURL(){}
 }
 const context={
  Date:Clock,
  DanceData:{...data,nextScheduled:date=>data.nextScheduled(date||now),nextMatching:(filters,date)=>data.nextMatching(filters,date||now),berlinDay:date=>data.berlinDay(date||now),nextRegular:(c,date)=>data.nextRegular(c,date||now),calendarEvent:(id,l,date)=>data.calendarEvent(id,l,date||now)},
  DanceI18n:{...i18n,bind:()=>()=>{}},
  document:{documentElement:{dataset:{compactCase:'dance4you'}},body:new El(),getElementById:id=>el[id],createElement:tag=>new El(tag),querySelectorAll:()=>[],addEventListener(){}},
  location:{search:'?lang='+lang,href:'https://example.test/dance4you/app/?lang='+lang},URLSearchParams,URL:LocalURL,Blob,
  history:{replaceState(){}},Option:class extends El{constructor(text,value){super('option',text,value)}},
  addEventListener(){},matchMedia:()=>({matches:true}),navigator:{},window:{},setTimeout(){},
 };
 vm.runInNewContext(read('dance.js'),context);
 return {el,downloads,advance:()=>{now=new Date('2027-01-11T14:01:00Z')}};
}


test('Real mobile home click hands off exact course to draft; rollover is blocked until shown again',()=>{
 const {el,advance}=start('de');
 assert.match(el['home-next-title'].textContent,/Move in Modern/);
 assert.match(el['home-date'].textContent,/11\.01\.2027.*15:00/);
 let prevented=false;
 el['home-pick'].events.click({preventDefault(){prevented=true}});
 assert.equal(prevented,false);
 assert.equal(el['trial-course'].value,'modernkids');
 el['trial-form'].events.submit({preventDefault(){}});
 assert.equal(el.draft.hidden,false);
 assert.match(el['draft-text'].value,/Move in Modern/);
 advance();
 el['home-pick'].events.click({preventDefault(){prevented=true}});
 assert.equal(prevented,true);
 assert.match(el['home-next-title'].textContent,/Contemporary Teens/);
 assert.equal(el['trial-course'].value,'modernkids');
 prevented=false;
 el['home-pick'].events.click({preventDefault(){prevented=true}});
 assert.equal(prevented,false);
 assert.equal(el['trial-course'].value,'contemporaryteens');
 assert.equal(el.draft.hidden,true);
});

 test('Guest-only pricing changes instantly on user input and leaves draft state untouched',()=>{
 for(const lang of ['de','en','ru']){
  const {el}=start(lang);const slider=el['guest-sessions'];const draftHidden=el.draft.hidden;
  assert.equal(el['guest-total'].textContent,'1 × 15 € = 15 €');
  slider.value='10';slider.events.input();
  assert.equal(el['guest-total'].textContent,'10 × 15 € = 150 €');
  slider.value='0';slider.events.input();
  assert.equal(el['guest-total'].textContent,'10 × 15 € = 150 €');
  slider.value='3';slider.events.input();
  assert.equal(el['guest-total'].textContent,'3 × 15 € = 45 €');
  assert.equal(el['trial-course'].value,'');
  assert.equal(el.draft.hidden,draftHidden);
 }
 });

test('Real filtered suggestion hands off to the same draft, excludes mismatches and refreshes on rollover',()=>{
 const {el,advance}=start('de');assert.equal(el['matching-next'].hidden,false);
 assert.match(el['matching-detail'].textContent,/Move in Modern/);advance();
 let stale=false;el['matching-pick'].events.click({preventDefault(){stale=true}});
 assert.equal(stale,true);assert.match(el['matching-detail'].textContent,/Contemporary Teens/);assert.equal(el['trial-course'].value,'');
 el['style'].value='street';el['audience'].value='open';el['week-rail'].children[2].onclick();assert.match(el['matching-detail'].textContent,/Afro Fusion/);
 stale=false;el['matching-pick'].events.click({preventDefault(){stale=true}});assert.equal(stale,false);assert.equal(el['trial-course'].value,'afrofusion');assert.equal(el.draft.hidden,true);
 el['style'].value='kids';el['audience'].value='open';el['style'].events.change();assert.equal(el['matching-next'].hidden,true);
});
