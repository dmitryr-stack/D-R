'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const Dance=require('../dist/dance4you/dance-data.js');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('master calendar export is tentative, locale-aware, UTC-correct and does not invent a class',()=>{
 const course=Dance.courses.find(c=>c.day===4&&c.hour===15);assert.ok(course);
 const winter=Dance.calendarEvent(course.id,'ru',new Date('2027-01-11T08:00:00Z'));
 assert.match(winter,/DTSTART:20270114T140000Z/);assert.match(winter,/STATUS:TENTATIVE/);assert.match(winter,/Участие не подтверждено/);
 const summer=Dance.calendarEvent(course.id,'en',new Date('2027-07-12T08:00:00Z'));
 assert.match(summer,/DTSTART:20270715T130000Z/);assert.doesNotMatch(summer,/DTEND:|ATTENDEE:|ORGANIZER:|CONFIRMED/);
 assert.equal(Dance.calendarEvent('unknown','de'),null);assert.ok(winter.split('\r\n').every(x=>Buffer.byteLength(x)<=75));
});
test('master keeps native routing, offline registration, local preferences and never includes bundled fake origins',()=>{
 const js=read('portfolio.js');assert.match(js,/dr\.portfolio\.v1/);assert.match(js,/dr\.quick\.return/);assert.match(js,/knownProjects/);
 for(const name of ['portfolio.js','belegungsplan/app.js','pools/engine.js','freshbites/fresh.js','dance4you/dance.js'])assert.doesNotMatch(read(name),/window\.drFiles|window\.drGo|https:\/\/dr\.invalid/);
 for(const name of ['portfolio.js','pools/engine.js','freshbites/fresh.js','dance4you/dance.js'])assert.match(read(name),/navigator\.serviceWorker\.register/);
});
test('master keeps six project anchors and accessible native links, with each case featured in its mobile app',()=>{
 const root=read('index.html');const list=root.match(/<nav class="project-index"[^>]*>([\s\S]*?)<\/nav>/)[1];assert.equal((list.match(/href="#/g)||[]).length,6);
 assert.equal((root.match(/class="btn primary project-open project-app"[^>]*aria-labelledby=/g)||[]).length,6);assert.doesNotMatch(root,/class="device-link"|view=web/);
 for(const page of ['freshbites/app/index.html'])assert.match(read(page),/id="menu-query" type="search"/);
 for(const page of ['dance4you/app/index.html'])assert.match(read(page),/id="trial-calendar" hidden/);
 for(const route of ['the-salon','freshbites','dance4you'])assert.match(read(route+'/index.html'),/app\//);
 assert.match(read('dance4you/app/index.html'),/id="evening" aria-pressed="false"/);
 assert.match(read('the-salon/app/index.html'),/<details class="tariff"><summary>/);
});
test('review fixes preserve cache versioning, optional theme color and accessible full school names',()=>{
 const js=read('portfolio.js'),plan=read('belegungsplan/app.js'),sw=read('sw.js');
 assert.match(js,/if\(themeColor\)themeColor\.content/);assert.match(js,/const action=t\[link\.dataset\.label\]/);
 assert.match(plan,/short\.textContent!==x\.name\)details\.push\(x\.name\)/);assert.doesNotMatch(plan,/setAttribute\('aria-description'/);
 assert.ok(sw.includes('portfolio.js?v=classic-1'));assert.ok(sw.includes('belegungsplan/app.js?v=immersive-2'));
 assert.match(read('index.html'),/portfolio\.js\?v=classic-1/);assert.match(read('belegungsplan/index.html'),/app\.js\?v=immersive-2/);assert.match(sw,/dr-portfolio-campaign-22-/);
});

test('Grok review preserves hidden status text, localized close label and current stylesheet cache',()=>{
 const css=read('assets/studio.css'),js=read('portfolio.js'),root=read('index.html'),sw=read('sw.js');
 const rule=css.match(/\.focus-row \.seen-label span\{([^}]+)\}/)[1];
 for(const part of ['position:absolute','width:1px','height:1px','padding:0','margin:-1px','overflow:hidden','clip:rect(0,0,0,0)','clip-path:inset(50%)','white-space:nowrap','border:0'])assert.ok(rule.includes(part),part);
 assert.match(js,/profile\.querySelector\('form button'\)\.setAttribute\('aria-label',labels\.close\)/);
 for(const label of ['Schließen','Close','Закрыть'])assert.ok(js.includes("close:'"+label+"'"));
 assert.match(root,/assets\/studio\.css\?v=classic-1/);assert.match(sw,/assets\/studio\.css\?v=classic-1/);
});

test('flagship hub search is local, accent insensitive and versioned for offline use',()=>{
 const js=read('portfolio.js'),root=read('index.html'),sw=read('sw.js');
 const fn=js.match(/function focusSearchText\([^)]*\)\{[^\n]*\}/)[0];
 const search=require('node:vm').runInNewContext(fn+';focusSearchText');
 assert.equal(search(' Café '),'cafe');assert.equal(search('ТАНЦЫ'),'танцы');
 assert.match(js,/type="search" id="focus-query"/);assert.match(js,/searchInput\.addEventListener\('input',render\)/);
 assert.match(js,/JSON\.stringify\(\{theme,seen,saved:\[\.\.\.saved\]\}\)/);
 for(const source of [root,sw]){assert.match(source,/portfolio\.js\?v=classic-1/);assert.match(source,/studio\.css\?v=classic-1/);}
});
