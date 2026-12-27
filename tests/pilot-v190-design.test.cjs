'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('six v190 visual identities are case-local; no new network dependencies',()=>{
 const aqua=read('styles/schwaketenbad-aqua.css'),shared=read('styles/pilot-case-themes.css');
 for(const [dir,token] of [['schwaketenbad','--aqua-copy:#edf9fa'],['bodensee-therme','--therme-paper:#f2eee3'],['belegungsplan','--case-identity:operations'],['the-salon','--editorial-paper:#f6eee4'],['freshbites','--market-lime:#deef95'],['dance4you','--stage-panel:#242226']]){
  const css=read('dist/'+dir+'/'+(dir==='schwaketenbad'?'app.css':'pilot.css'));
  assert.ok(css.includes(token),dir+' lost v190 design');
 }
 assert.match(aqua,/\.case-hero-orb span\{[^}]*white-space:nowrap/);
 assert.match(shared,/\.case-hero-orb span\{[^}]*white-space:nowrap/);
 assert.doesNotMatch(shared,/@import|url\(/);
 assert.doesNotMatch(read('dist/index.html'),/pilot\.css|schwaketenbad\/app\.css/);
});
