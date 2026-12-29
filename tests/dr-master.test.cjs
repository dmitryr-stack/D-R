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
 const js=read('portfolio.js');assert.doesNotMatch(js,/dr\.portfolio\.v1|dr\.quick\.return|knownProjects/);
 for(const name of ['portfolio.js','belegungsplan/app.js','pools/engine.js','freshbites/fresh.js','dance4you/dance.js'])assert.doesNotMatch(read(name),/window\.drFiles|window\.drGo|https:\/\/dr\.invalid/);
 for(const name of ['portfolio.js','pools/engine.js','freshbites/fresh.js','dance4you/dance.js'])assert.match(read(name),/navigator\.serviceWorker\.register/);
});
test('master keeps six project anchors and accessible native links, with each case featured in its mobile app',()=>{
 const root=read('index.html');assert.equal((root.match(/data-project="/g)||[]).length,6);
 assert.equal((root.match(/class="btn primary project-open project-app"[^>]*aria-labelledby=/g)||[]).length,6);assert.doesNotMatch(root,/class="device-link"|view=web/);
 for(const page of ['freshbites/app/index.html'])assert.match(read(page),/id="menu-query" type="search"/);
 for(const page of ['dance4you/app/index.html'])assert.match(read(page),/id="trial-calendar" hidden/);
 for(const route of ['the-salon','freshbites','dance4you'])assert.match(read(route+'/index.html'),/app\//);
 assert.match(read('dance4you/app/index.html'),/id="evening" aria-pressed="false"/);
 assert.match(read('the-salon/app/index.html'),/<details class="tariff"><summary>/);
});
test('review fixes preserve cache versioning, optional theme color and accessible full school names',()=>{
 const js=read('portfolio.js'),plan=read('belegungsplan/app.js'),sw=read('sw.js');
 assert.match(read("index.html"),/name="theme-color"/);assert.match(js,/const action=t\[link\.dataset\.label\]/);
 assert.match(plan,/short\.textContent!==x\.name\)details\.push\(x\.name\)/);assert.doesNotMatch(plan,/setAttribute\('aria-description'/);
 assert.ok(sw.includes('portfolio.js?v=classic-1'));assert.ok(sw.includes('belegungsplan/app.js?v=immersive-2'));
 assert.match(read('index.html'),/portfolio\.js\?v=classic-1/);assert.match(read('belegungsplan/index.html'),/app\.js\?v=immersive-2/);assert.match(sw,/dr-portfolio-campaign-28-/);
});

test('Retired portfolio preferences and search are absent from deployed source',()=>{const js=read('portfolio.js'),root=read('index.html');assert.doesNotMatch(js,/setupFocus|focusSearchText|knownProjects|dr\.portfolio\.v1/);assert.doesNotMatch(root,/portfolio-options|project-index|dr-intake/);});
test('Versioned styles and direct portfolio routes remain offline-capable',()=>{const root=read('index.html'),sw=read('sw.js');for(const source of [root,sw]){assert.match(source,/portfolio\.js\?v=classic-1/);assert.match(source,/studio\.css\?v=classic-1/);}});
