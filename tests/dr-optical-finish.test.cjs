'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('optical finish is versioned across six case palettes, all nine routes and offline caches',()=>{
 const routes={'schwaketenbad/index.html':'schwak','bodensee-therme/index.html':'therme','belegungsplan/index.html':'plan','the-salon/index.html':'salon','the-salon/app/index.html':'salon','freshbites/index.html':'fresh','freshbites/app/index.html':'fresh','dance4you/index.html':'dance','dance4you/app/index.html':'dance'};
 for(const [route,theme] of Object.entries(routes)){const html=read(route),bundle=['schwak','therme'].includes(theme)?'pools':theme;assert.ok(html.includes('data-dr-finish="'+theme+'"'));assert.ok(html.includes('/assets/dr-finish-'+bundle+'.css?v='+(bundle==='dance'?'master-1':'2')))}
 for(const sw of ['sw.js','schwaketenbad/sw.js','bodensee-therme/sw.js','the-salon/sw.js','freshbites/sw.js','freshbites/app/sw.js','dance4you/sw.js'])assert.match(read(sw),/assets\/dr-finish-(?:pools|plan|salon|fresh|dance)\.css\?v=(?:2|master-1)/);
 for(const bundle of ['pools','plan','salon','fresh','dance']){const css=read('assets/dr-finish-'+bundle+'.css');assert.match(css,/forced-colors:none/);assert.match(css,/prefers-reduced-transparency:reduce/);assert.match(css,/background-clip:text/);assert.match(css,/linear-gradient/);assert.doesNotMatch(css,/animation\s*:/);}
});
