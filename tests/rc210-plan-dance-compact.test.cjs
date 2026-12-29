const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
test('mobile planner keeps total and duration once while preserving three semantic status metrics',()=>{
 const css=read('assets/dr-finish-plan.css'),js=read('belegungsplan/app.js');
 assert.match(css,/@media\(max-width:860px\) and \(orientation:portrait\)/);
 assert.match(css,/\.plan-week-overview\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/);
 assert.match(css,/\.plan-week-overview>div:first-child\{display:none!important\}/);
 assert.match(js,/total\+' '\+tr\('Termine'\)\+' · '\+minutes/);
});
test('dance compact task routes respect hidden home, use one actual action and dedicated contact and price content',()=>{
 const css=read('assets/dr-finish-dance.css'),html=read('dance4you/app/index.html'),js=read('dance4you/dance.js'),I=require('../dist/dance4you/dance-i18n.js');
 assert.match(css,/section\.hero\.wrap\[data-mobile-home\]\[hidden\][^\{]*\{display:none!important\}/);
 assert.match(js,/homeToday\.hidden=!!next/);
 assert.match(js,/homeToday\.onclick=\(\)=>\{todayMode=false/);
 assert.match(html,/id="course-selection-next"[^>]+>Gewählte Anfrage öffnen/);
 assert.match(html,/id="besuch"[\s\S]*Offizielle Website der Tanzschule/);
 assert.equal((html.match(/Offizielle Website der Tanzschule/g)||[]).length,1);
 assert.match(html,/Einzelstunden für Gäste · 60 Min\./);assert.doesNotMatch(html,/Einzelstunde für Gäste · 60 Min\.<\/dt>/);
 assert.match(css,/\.guest-price\{display:grid!important;grid-template-columns:minmax\(0,1fr\)!important/);
 for(const l of ['en','ru'])for(const key of ['Gewählte Anfrage öffnen','Kontakt & Anfahrt','Einzelstunden für Gäste · 60 Min.'])assert.notEqual(I.tr(l,key),key);
});
