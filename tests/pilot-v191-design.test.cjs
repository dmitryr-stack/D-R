'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('fintech-inspired six mobile cases keep the case-local assets and real task controls',()=>{
 const expected=[
 ['schwaketenbad/app.css','--sw-ink:#151719','schwaketenbad/index.html','app.css?v=aqua-8'],
 ['bodensee-therme/pilot.css','--therme-ink:#19232f','bodensee-therme/index.html','pilot.css?v=8'],
 ['belegungsplan/pilot.css','--author-paper:#fff','belegungsplan/index.html','pilot.css?v=8'],
 ['the-salon/pilot.css','background:#161616!important','the-salon/app/index.html','pilot.css?v=8'],
 ['freshbites/pilot.css','--market-green:#14754f','freshbites/app/index.html','pilot.css?v=8'],
 ['dance4you/pilot.css','--stage-panel:#212228','dance4you/app/index.html','pilot.css?v=8']];
 for(const [css,marker,html,ref] of expected){assert.ok(read('dist/'+css).includes(marker),css);assert.ok(read('dist/'+html).includes(ref),html)}
 assert.doesNotMatch(read('dist/index.html'),/pilot\.css|schwaketenbad\/app\.css/);
 assert.doesNotMatch(read('styles/pilot-case-themes.css'),/@import|url\(/);
});
