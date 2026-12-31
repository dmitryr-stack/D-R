'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const cases={
 'the-salon':['start','leistungen','termin','kontakt'],
 freshbites:['start','karte','mix','besuch'],
 dance4you:['start','kurse','probe','preise','besuch']
};
function redirect(name,search,hash){
 const html=read(name+'/index.html'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1],calls=[];
 vm.runInNewContext(script,{URLSearchParams,location:{search,hash,replace:target=>calls.push(target)}});
 assert.equal(calls.length,1);
 return calls[0];
}
test('Legacy visitor URLs resolve only to their own canonical app, retaining supported language and tabs',()=>{
 for(const [name,tabs] of Object.entries(cases)){
  const old=read(name+'/index.html'),app=read(name+'/app/index.html');
  assert.match(old,/data-dr-redirect="app"/);
  assert.doesNotMatch(old,/<nav\b|<form\b|<section\b|data-project-tabs|data-layout="web"/);
  assert.ok(old.includes('href="/'+name+'/app/"'));
  assert.ok(app.includes('data-visitor-app'));
  for(const lang of ['de','en','ru'])for(const tab of tabs)assert.equal(redirect(name,'?view=web&lang='+lang,'#'+tab),'/'+name+'/app/?lang='+lang+'#'+tab);
  assert.equal(redirect(name,'?view=web&lang=xx&next=https://example.com','#//evil.example'),'/'+name+'/app/#start');
  assert.equal(redirect(name,'?lang=de&token=secret','#main'),'/'+name+'/app/?lang=de#start');
 }
 assert.equal(redirect('the-salon','?lang=ru','#team'),'/the-salon/app/?lang=ru#start');
});
test('Legacy workers cache the redirect and canonical app, not an independent old website',()=>{
 for(const name of Object.keys(cases)){
  const sw=read(name+'/sw.js');
  assert.match(sw,/mobile-only197/);
  assert.ok(sw.includes('/'+name+'/'));
  if(name!=='dance4you')assert.ok(sw.includes('/'+name+'/app/'));
  assert.doesNotMatch(sw,/\/the-salon\/salon\.(?:js|css)\?v=/);
 }
});
