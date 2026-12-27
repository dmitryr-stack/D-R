'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('optical finish is versioned across six case palettes, all nine routes and offline caches',()=>{
 const routes={'schwaketenbad/index.html':'schwak','bodensee-therme/index.html':'therme','belegungsplan/index.html':'plan','the-salon/index.html':'salon','the-salon/app/index.html':'salon','freshbites/index.html':'fresh','freshbites/app/index.html':'fresh','dance4you/index.html':'dance','dance4you/app/index.html':'dance'};
 for(const [route,theme] of Object.entries(routes)){const html=read(route);assert.ok(html.includes('data-dr-finish="'+theme+'"'));assert.ok(html.includes('/assets/dr-finish.css?v=1'))}
 for(const sw of ['sw.js','schwaketenbad/sw.js','bodensee-therme/sw.js','the-salon/sw.js','freshbites/sw.js','freshbites/app/sw.js','dance4you/sw.js'])assert.ok(read(sw).includes('assets/dr-finish.css?v=1'),sw);
 const css=read('assets/dr-finish.css');assert.match(css,/forced-colors:none/);assert.match(css,/prefers-reduced-transparency:reduce/);assert.match(css,/background-clip:text/);assert.match(css,/linear-gradient/);
 assert.doesNotMatch(css,/animation\s*:/);
});
