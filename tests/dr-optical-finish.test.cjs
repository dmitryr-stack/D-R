'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('optical finish is versioned across six case palettes, all nine routes and offline caches',()=>{
 const routes={'schwaketenbad/index.html':'schwak','bodensee-therme/index.html':'therme','belegungsplan/index.html':'plan','the-salon/index.html':'salon','the-salon/app/index.html':'salon','freshbites/index.html':'fresh','freshbites/app/index.html':'fresh','dance4you/index.html':'dance','dance4you/app/index.html':'dance'};
 for(const [route,theme] of Object.entries(routes)){const html=read(route),bundle=['schwak','therme'].includes(theme)?'pools':theme;assert.ok(html.includes('data-dr-finish="'+theme+'"'));assert.ok(html.includes('/assets/dr-native-foundation.css?v=1'));assert.ok(html.includes('/assets/dr-finish-'+bundle+'.css?v='+'foundation-1'));assert.ok(html.indexOf('dr-native-foundation.css')<html.indexOf('dr-finish-'+bundle+'.css'))}
 for(const sw of ['sw.js','schwaketenbad/sw.js','bodensee-therme/sw.js','the-salon/sw.js','freshbites/sw.js','freshbites/app/sw.js','dance4you/sw.js']){assert.match(read(sw),/assets\/dr-native-foundation\.css\?v=1/);assert.match(read(sw),/assets\/dr-finish-(?:pools|plan|salon|fresh|dance)\.css\?v=foundation-1/);}
 for(const bundle of ['pools','plan','salon','fresh','dance']){const css=read('assets/dr-finish-'+bundle+'.css');assert.match(css,/forced-colors:none/);assert.match(css,/linear-gradient/);assert.doesNotMatch(css,/animation\s*:/);}
});

test('shared native foundation preserves contrast fallback, 44 px targets and motion preferences',()=>{const css=read('assets/dr-native-foundation.css');assert.match(css,/--dr-native-tap:44px/);assert.match(css,/--dr-native-motion:220ms/);assert.match(css,/prefers-reduced-transparency:reduce/);assert.match(css,/prefers-reduced-motion:no-preference/);assert.match(css,/background-clip:text/);assert.match(css,/forced-colors:none/);assert.match(css,/inset:auto 0 0/);assert.match(css,/env\(safe-area-inset-bottom/);assert.match(read('index.html'),/dr-native-foundation\.css\?v=1/);});
