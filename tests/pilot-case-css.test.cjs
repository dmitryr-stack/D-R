'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{gzipSync}=require('node:zlib');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('five pilot assets are deterministic, case-scoped, smaller than the shared bundle and cached',async()=>{
 const {cases,buildCase}=await import('../scripts/compile-pilot-case-css.mjs');
 const shared=read('dist/assets/dr-case-immersive.css'),oldSize=gzipSync(shared,{level:9}).length;
 const refs={therme:['bodensee-therme/index.html','bodensee-therme/sw.js'],plan:['belegungsplan/index.html','sw.js'],salon:['the-salon/app/index.html','the-salon/sw.js'],fresh:['freshbites/app/index.html','freshbites/app/sw.js'],dance:['dance4you/app/index.html','dance4you/sw.js']};
 for(const [identity,dir] of Object.entries(cases)){
  const css=read('dist/'+dir+'/pilot.css');assert.equal(css,await buildCase(identity));assert.ok(gzipSync(css,{level:9}).length<oldSize,identity);
  assert.match(css,/forced-colors:none/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/safe-area-inset-bottom/);
  assert.ok(css.includes('html[data-dr-finish='+identity+']'));
  for(const other of ['schwak',...Object.keys(cases)].filter(x=>x!==identity)){
    assert.doesNotMatch(css,new RegExp('^\\s*html(?:\\[[^\\]]+\\])*\\[data-dr-finish='+other+'\\]','m'),identity+' inherited '+other);
  }
  const page=read('dist/'+refs[identity][0]).match(/<html[^>]*>/)[0],flags=['data-pool-app','data-plan-app','data-visitor-app'];
  assert.equal(flags.filter(f=>page.includes(f)).length,1,identity+' carries one app flag');
  for(const f of flags.filter(f=>!page.includes(f)))assert.doesNotMatch(css,new RegExp('^\\s*html(?:\\[[^\\]]+\\])*\\['+f+'(?:=true)?\\]','m'),identity+' ships unreachable '+f);
  for(const f of refs[identity])assert.ok(read('dist/'+f).includes(dir+'/pilot.css?v=9'),f);
 }
 assert.doesNotMatch(read('dist/index.html'),/pilot\.css/);
 assert.doesNotMatch(read('dist/schwaketenbad/index.html'),/pilot\.css/);
 await assert.rejects(buildCase('invalid'));
});
test('pilot styling keeps label/state semantics and does not add network dependencies',()=>{
 const css=read('styles/pilot-case-themes.css');assert.match(css,/forced-colors:none/);assert.match(css,/aria-pressed=true/);assert.match(css,/data-schedule=closed/);
 assert.doesNotMatch(css,/@import|url\(|animation\s*:/);
});
