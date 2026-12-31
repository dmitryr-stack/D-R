'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const data=require('../dist/dance4you/dance-data.js');
const i18n=require('../dist/dance4you/dance-i18n.js');
const root=path.join(__dirname,'../dist/dance4you');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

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
 const ids=['dance-language','language-label','trial-form','trial-course','draft','draft-text','form-status','open-mail','holiday','regular-schedule-note','prepare','filters','week-rail','clear-filters','style','audience','course-count','course-list','copy-draft','trial-next','trial-calendar'];
 const el=Object.fromEntries(ids.map(id=>[id,new El()]));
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
  DanceData:{...data,berlinDay:date=>data.berlinDay(date||now),nextRegular:(c,date)=>data.nextRegular(c,date||now),calendarEvent:(id,l,date)=>data.calendarEvent(id,l,date||now)},
  DanceI18n:{...i18n,bind:()=>()=>{}},
  document:{documentElement:{dataset:{compactCase:'dance4you'}},body:new El(),getElementById:id=>el[id],createElement:tag=>new El(tag),querySelectorAll:()=>[],addEventListener(){}},
  location:{search:'?lang='+lang,href:'https://example.test/dance4you/app/?lang='+lang},URLSearchParams,URL:LocalURL,Blob,
  history:{replaceState(){}},Option:class extends El{constructor(text,value){super('option',text,value)}},
  addEventListener(){},matchMedia:()=>({matches:true}),navigator:{},window:{},setTimeout(){},
 };
 vm.runInNewContext(read('dance.js'),context);
 el['trial-course'].value='modernkids';
 el['trial-form'].events.input();
 return {el,downloads,advance:()=>{now=new Date('2027-01-11T14:01:00Z')}};
}

test('A calendar action never silently exports a different date from the suggestion on screen',async()=>{
 const {el,downloads,advance}=start();
 assert.match(el['trial-next'].textContent,/11\.01\.2027/);
 advance();
 el['trial-calendar'].events.click();
 assert.equal(downloads.length,0,'date changed before the click; do not download another date without confirmation');
 assert.match(el['trial-next'].textContent,/18\.01\.2027/);
 assert.match(el['form-status'].textContent,/Termin hat sich geändert/);
 el['trial-calendar'].events.click();
 assert.equal(downloads.length,1);
 assert.match(await downloads[0].text(),/DTSTART:20270118T140000Z/);
});

test('Calendar-date rollover invalidates an already prepared mail draft before export',async()=>{
 const {el,downloads,advance}=start('en');
 el['trial-form'].events.submit({preventDefault(){}});
 assert.equal(el.draft.hidden,false);
 assert.match(el['draft-text'].value,/11\.01\.2027/);
 advance();
 el['trial-calendar'].events.click();
 assert.equal(downloads.length,0);
 assert.equal(el.draft.hidden,true);
 assert.equal(el['open-mail'].href,undefined);
 assert.match(el['form-status'].textContent,/suggested date has changed/i);
});
