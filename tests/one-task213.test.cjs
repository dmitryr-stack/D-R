'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Workflow figure is local, licensed, optional and tied to the four real middle steps',()=>{
 const js=read('dist/assets/dr-layers.js'),html=read('dist/index.html'),texts=read('dist/portfolio.js');
 assert.match(js,/MIT License\. Copyright \(c\) 2026 Lucas Marques/);assert.match(js,/hairline 0\.5\.1/);
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|import\(|https?:\/\/(?!www\.w3\.org)/);assert.match(js,/prefers-reduced-motion/);
 assert.match(html,/<figure id="work-layers" hidden><div aria-hidden="true"><\/div><figcaption>/);
 assert.ok(html.indexOf('assets/dr-layers.js')>html.indexOf('portfolio.js?v='));
 assert.equal((texts.match(/"layersHint": /g)||[]).length,3);assert.match(read('dist/sw.js'),/assets\/dr-layers\.js\?v=1/);
});
test('Salon tier is one tap, keeps the select as its single source and shows whole euros plainly',()=>{
 const html=read('dist/the-salon/app/index.html'),js=read('dist/the-salon/app/app.js');
 assert.match(html,/id="salon-tier-choice"/);assert.match(html,/<select[^>]*id="salon-tier"[^>]*hidden/);
 assert.match(js,/minimumFractionDigits:Number\.isInteger\(amount\)\?0:2/);
});
test('Freshbites offers the saved draft again without a second navigation link',()=>{
 const html=read('dist/freshbites/app/index.html');
 assert.match(html,/<button type="button" id="fresh-resume" hidden>/);assert.equal((html.match(/href="#mix"/g)||[]).length,1);
 assert.match(read('dist/freshbites/fresh.js'),/savedDraft/);
});
test('Dance start lists the next real courses and the plan shows the reviewed share of the day',()=>{
 assert.match(read('dist/dance4you/app/index.html'),/id="home-more"/);assert.match(read('dist/dance4you/dance.js'),/renderMore\(next\)/);
 assert.match(read('dist/belegungsplan/app.js'),/--done/);
});
test('Small print stays at 12px or more, without tracking or capitals, and page changes stay plain',()=>{
 const css=read('dist/assets/dr-native-foundation.css');
 for(const m of css.slice(css.indexOf('/* Kleinschrift')).matchAll(/font-size:([\d.]+)rem/g))assert.ok(Number(m[1])*16>=12,m[0]);
 assert.match(css,/letter-spacing:0!important;text-transform:none!important/);
 assert.doesNotMatch(css,/@view-transition/,'cross-document transitions abort with a console error in Chromium');
 assert.match(read('docs/dr-design-references-ui213.md'),/CC BY 4\.0/);
});
test('Owner criteria run in CI for all six apps',()=>{
 const qa=read('scripts/one-task-qa.cjs');for(const app of ['schwaketenbad','bodensee-therme','belegungsplan','the-salon','freshbites','dance4you'])assert.ok(qa.includes('/'+app+'/'));
 assert.match(read('.github/workflows/eval-browser-qa.yml'),/QA_RESPONSE_MS=500 node scripts\/one-task-qa\.cjs preview/);
});
test('Scrolled portfolio header keeps white controls on a dark ground',()=>{
 const css=read('dist/assets/universal.css');assert.match(css,/#bar\.scrolled:not\(\.open\)::before\{background:linear-gradient\(180deg,#071a33 0,#0a2140 62%/);
});
test('Every app is measured for sideways overflow at nine phone widths including 360px',()=>{
 const qa=read('scripts/width-qa.cjs');assert.match(qa,/widths=\[320,344,360,375,384,390,393,412,430\]/);
 assert.match(read('.github/workflows/eval-browser-qa.yml'),/node scripts\/width-qa\.cjs preview/);
});
test('A saved Freshbites bowl is named in the chosen language and its price stays on one line',()=>{
 const js=read('dist/freshbites/fresh.js'),css=read('dist/freshbites/pilot.css');
 assert.match(js,/resume\.lastElementChild\.textContent=savedDraft\?bowlName\(savedDraft\)/);assert.match(js,/render\(\);showResume\(\);/);
 assert.match(css,/\.receipt dl>div:last-child dd\{flex:none;white-space:nowrap\}/);assert.match(css,/body #bowl-status\{color:#e9f7cf\}/);
});
test('The owner standard is measured in CI and only choices stay on the device',()=>{
 assert.match(read('.github/workflows/eval-browser-qa.yml'),/node scripts\/standard-qa\.cjs preview/);
 const salon=read('dist/the-salon/app/app.js'),dance=read('dist/dance4you/dance.js');
 assert.deepEqual([...salon.matchAll(/localStorage\.setItem\(([^)]*)\)/g)].map(m=>m[1]),['choiceKey,[goal.value,tier.value,people.value]']);
 assert.ok(dance.indexOf("courseKey='dr.dance.course'")<dance.indexOf('localStorage.getItem(courseKey)'),'key must exist before it is read');
 for(const [html,sw,file] of [['the-salon/app/index.html','the-salon/sw.js','/the-salon/media/balayage-m.webp'],['freshbites/app/index.html','freshbites/app/sw.js','/freshbites/assets/hero-m.webp']]){assert.ok(read('dist/'+html).includes(file));assert.ok(read('dist/'+sw).includes(file))}
});
