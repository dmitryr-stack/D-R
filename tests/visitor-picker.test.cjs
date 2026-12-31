'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../dist/assets/visitor-picker.js'),'utf8');
function fixture(app=true){
 let focused;const events=[],observers=[],handlers={},root={lang:'de',hasAttribute:()=>app};
 function node(tag=''){
  return {tag,attrs:{},children:[],handlers:{},hidden:false,disabled:false,textContent:'',classList:{add(x){this.added=x}},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]||null},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(s){return this.children.find(x=>!x.disabled&&(!s.includes('aria-pressed')||x.attrs['aria-pressed']==='true'))||null},contains(x){return x===this},addEventListener(k,f){this.handlers[k]=f},focus(){focused=this},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()},before(b){this.trigger=b},dispatchEvent(e){events.push(e.type)}};
 }
 function select(id,options,index=0){const s=node('select');s.id=id;s.options=options.map(([value,text,disabled])=>({value,textContent:text,disabled:!!disabled,parentElement:{disabled:false}}));s.selectedIndex=index;Object.defineProperty(s,'selectedOptions',{get(){return [s.options[s.selectedIndex]]}});const label=node('label');label.firstChild={textContent:id};s.labels=[label];return s;}
 const a=select('Leistung',[['','Auswählen',true],['cut','Schnitt'],['colour','Farbe']],0),b=select('Kurs',[['none','Keine Auswahl'],['x','Kurs A']]);b.disabled=true;const body=node('body');
 const document={documentElement:root,querySelectorAll:()=>[a,b],createElement:node,body,addEventListener(k,f){handlers[k]=f}};
 class HTMLDialogElement{showModal(){}}
 vm.runInNewContext(src,{document,HTMLDialogElement,MutationObserver:class{constructor(f){this.f=f}observe(){observers.push(this.f)}},Event:class{constructor(t,opts){this.type=t;this.opts=opts}},queueMicrotask:f=>f()});
 return {a,b,body,events,observers,handlers,get focus(){return focused}};
}
test('Visitor picker is app-only, preserves backing select, accessible modal selection and cancel',()=>{
 const web=fixture(false);assert.equal(web.body.children.length,0);assert.equal(web.a.trigger,undefined);
 const f=fixture(),{a,b}=f,dialog=f.body.children[0],choices=dialog.children[2],close=dialog.children[1];
 assert.equal(a.classList.added,'dr-picker-source');assert.equal(a.attrs['aria-hidden'],'true');assert.equal(a.tabIndex,-1);assert.equal(a.trigger.attrs['aria-haspopup'],'dialog');assert.equal(b.trigger.disabled,true);
 a.trigger.onclick();assert.equal(dialog.open,true);assert.equal(choices.children.length,3);assert.equal(choices.children[0].disabled,true);assert.equal(f.focus,choices.children[1]);
 choices.children[2].onclick();assert.equal(a.selectedIndex,2);assert.deepEqual(f.events,['input','change']);assert.equal(dialog.open,false);assert.equal(a.trigger.textContent,'Farbe');assert.equal(f.focus,a.trigger);
 a.trigger.onclick();assert.equal(f.focus,choices.children[2]);close.onclick();assert.equal(a.selectedIndex,2);assert.deepEqual(f.events,['input','change']);assert.equal(f.focus,a.trigger);
 a.trigger.onclick();choices.children[2].onclick();assert.deepEqual(f.events,['input','change']);
});
test('Disabled, localized, reset, invalid, stale-option and gesture behavior stays backed by original control',()=>{
 const f=fixture(),{a,b}=f,dialog=f.body.children[0],choices=dialog.children[2];
 b.trigger.onclick();assert.notEqual(dialog.open,true);b.disabled=false;f.observers[1]();assert.equal(b.trigger.disabled,false);b.trigger.onclick();assert.equal(dialog.open,true);dialog.close();
 a.trigger.onclick();const stale=choices.children[1];a.options[1]={value:'changed',textContent:'Neu',disabled:false,parentElement:{disabled:false}};stale.onclick();assert.equal(dialog.open,false);assert.equal(a.selectedIndex,0);assert.deepEqual(f.events,[]);
 a.selectedIndex=1;f.handlers.reset();assert.equal(a.trigger.textContent,'Neu');a.options[1].textContent='New';f.observers[0]();assert.equal(a.trigger.textContent,'New');
 a.selectedIndex=0;let prevented=false;a.handlers.invalid({preventDefault(){prevented=true}});assert.equal(prevented,true);assert.equal(dialog.open,true);assert.equal(a.trigger.attrs['data-no-swipe'],'');dialog.close();
});

test('Picker keyboard movement skips disabled options and wraps without changing a selection',()=>{
 const f=fixture(),{a}=f,dialog=f.body.children[0],choices=dialog.children[2];
 assert.equal(a.trigger.attrs['aria-controls'],'dr-visitor-picker');
 assert.equal(choices.attrs.role,'group');
 a.trigger.onclick();let prevented=0;
 function press(key){dialog.handlers.keydown({key,target:f.focus,preventDefault(){prevented++}})}
 assert.equal(f.focus,choices.children[1]);
 press('ArrowDown');assert.equal(f.focus,choices.children[2]);
 press('ArrowDown');assert.equal(f.focus,choices.children[1]);
 press('End');assert.equal(f.focus,choices.children[2]);
 press('Home');assert.equal(f.focus,choices.children[1]);
 press('ArrowUp');assert.equal(f.focus,choices.children[2]);
 assert.equal(prevented,5);assert.equal(a.selectedIndex,0);assert.deepEqual(f.events,[]);
 choices.children[2].onclick();assert.equal(a.selectedIndex,2);assert.equal(f.focus,a.trigger);
});
