const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
const cases=[
 ['baederguide/bgk-mobile-guide.css','aria-current','56','baederguide/index.html','bgk-mobile-guide.css?v=10','baederguide/sw.js'],
 ['belegungsplan/style.css','aria-pressed=true','56','belegungsplan/index.html','style.css?v=waterlight-10','sw.js'],
 ['the-salon/app/app.css','aria-current=location','52','the-salon/app/index.html','app.css?v=menu-5','the-salon/sw.js'],
 ['freshbites/fresh.css','aria-current=location','52','freshbites/app/index.html','fresh.css?v=17','freshbites/app/sw.js'],
 ['dance4you/dance.css','aria-current=location','52','dance4you/app/index.html','dance.css?v=11','dance4you/sw.js']
];
for(const [file,aria,size,html,asset,sw] of cases)test('Signature dock retains a semantic, reduced-motion-aware crest: '+file,()=>{
 const raw=read(file),css=raw.slice(raw.indexOf('/* DR signature:'));
 assert.match(css,new RegExp('min-height:'+size+'px'));
 assert.ok(css.includes('::before')&&css.includes('height:7px')&&css.includes('opacity:0')&&css.includes('transform:scaleX(.55)'));
 assert.ok(css.includes('['+aria+']::before')&&css.includes('opacity:1')&&css.includes('transform:scaleX(1)'));
 assert.match(css,/prefers-reduced-motion:reduce[^}]*transition:none/);
 assert.ok(read(html).includes(asset));assert.ok(read(sw).includes(asset));
});
test('Planner fixed phone dock leaves space for the final day and undo toast, with original three buttons',()=>{
 const css=read('belegungsplan/style.css'),html=read('belegungsplan/index.html');
 assert.match(css,/html body \.plan-screen main>nav\.calendar-views\{position:fixed;top:auto;bottom:0/);
 assert.match(css,/padding-bottom:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)/);
 assert.match(css,/\.toast\{bottom:calc\(78px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
 assert.deepEqual([...html.match(/<nav class="tabs calendar-views"[^>]*>.*?<\/nav>/s)[0].matchAll(/<button id="([^"]+)"/g)].map(x=>x[1]),['sport2Pool','coursePool','clubTab']);
});
