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
test('master keeps six project anchors and accessible native links, with each case feature in both modes',()=>{
 const root=read('index.html');const list=root.match(/<nav class="project-index"[^>]*>([\s\S]*?)<\/nav>/)[1];assert.equal((list.match(/href="#/g)||[]).length,6);
 assert.ok((root.match(/class="device-link"[^>]*aria-label=/g)||[]).length>=8);
 for(const page of ['freshbites/index.html','freshbites/app/index.html'])assert.match(read(page),/id="menu-query" type="search"/);
 for(const page of ['dance4you/index.html','dance4you/app/index.html'])assert.match(read(page),/id="trial-calendar" hidden/);
 assert.match(read('dance4you/app/index.html'),/id="evening" aria-pressed="false"/);
 assert.match(read('the-salon/app/index.html'),/<details class="tariff"><summary>/);
});
