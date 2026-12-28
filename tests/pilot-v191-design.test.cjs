'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('fintech-inspired six mobile cases keep the case-local assets and real task controls',()=>{
 const expected=[
 ['schwaketenbad/app.css','--sw-ink:#0c3449','schwaketenbad/index.html','app.css?v=aqua-9'],
 ['bodensee-therme/pilot.css','--therme-ink:#143e36','bodensee-therme/index.html','pilot.css?v=9'],
 ['belegungsplan/pilot.css','--author-paper:#f8faff','belegungsplan/index.html','pilot.css?v=9'],
 ['the-salon/pilot.css','background:#71342e!important','the-salon/app/index.html','pilot.css?v=9'],
 ['freshbites/pilot.css','--market-green:#096345','freshbites/app/index.html','pilot.css?v=9'],
 ['dance4you/pilot.css','--stage-panel:#2c193d','dance4you/app/index.html','pilot.css?v=9']];
 for(const [css,marker,html,ref] of expected){assert.ok(read('dist/'+css).includes(marker),css);assert.ok(read('dist/'+html).includes(ref),html)}
 assert.doesNotMatch(read('dist/index.html'),/pilot\.css|schwaketenbad\/app\.css/);
 assert.doesNotMatch(read('styles/pilot-case-themes.css'),/@import|url\(/);
});
