'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function fixture(){
 const elements=new Map();let focused=null;
 const doc={documentElement:{lang:'de'},querySelectorAll:()=>[],getElementById(id){
  if(!elements.has(id)){const handlers={},attrs={};elements.set(id,{id,handlers,attrs,value:'',hidden:true,addEventListener:(kind,cb)=>handlers[kind]=cb,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],focus:()=>focused=id,scrollIntoView:()=>{}});}
  return elements.get(id);
 }};
 const ctx={document:doc,MutationObserver:class{observe(){}},console};
 vm.runInNewContext(read('dist/universal.js'),ctx);
 const el=id=>doc.getElementById(id),submit=()=>el('dr-intake-form').handlers.submit({preventDefault(){}});
 el('dr-kind').value='web';
 return {el,submit,focused:()=>focused};
}
test('Whitespace-only project idea selects the exact field and never creates a brief',()=>{
 const f=fixture();f.el('dr-idea').value='  ';f.el('dr-purpose').value='Neutral';f.submit();
 assert.equal(f.focused(),'dr-idea');assert.equal(f.el('dr-idea').attrs['aria-invalid'],'true');
 assert.equal(f.el('dr-intake-result').hidden,true);
});
test('Blank purpose focuses purpose, editing removes error state, valid input prepares a brief',()=>{
 const f=fixture();f.el('dr-idea').value='Neutral project';f.el('dr-purpose').value=' ';f.submit();
 assert.equal(f.focused(),'dr-purpose');assert.equal(f.el('dr-purpose').attrs['aria-invalid'],'true');
 f.el('dr-purpose').value='Neutral users';f.el('dr-intake-form').handlers.input();
 assert.equal(f.el('dr-purpose').attrs['aria-invalid'],undefined);
 f.submit();assert.equal(f.el('dr-intake-result').hidden,false);assert.match(f.el('dr-brief').value,/Neutral project/);
});
test('Universal brand, service caption and signature have separate grid cells at every width',()=>{
 const css=read('dist/assets/universal.css');
 const areas=selector=>[...css.matchAll(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\{[^}]*?grid-area:([^;}]*)','g'))].map(m=>m[1]);
 assert.ok(areas('html[data-dr-universal] #profil .hero-purpose').length>0);
 assert.ok(areas('html[data-dr-universal] #profil .hero-purpose').every(x=>x==='1/2'));
 assert.ok(areas('html[data-dr-universal] #profil .dr-statement').every(x=>x==='2/2'));
});
