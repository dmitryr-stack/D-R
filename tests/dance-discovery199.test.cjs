const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../dist/dance4you/dance-data.js'),I=require('../dist/dance4you/dance-i18n.js');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'../dist/dance4you',f),'utf8');
test('Next filter match is a published class, follows selected preferences and respects studio Berlin holidays',()=>{
 const next=D.nextMatching({style:'street',audience:'open',day:2,evening:true},new Date('2026-12-29T10:00:00Z'));assert.equal(next.course.id,'afrofusion');assert.equal(next.date,'2027-01-12');
 assert.equal(D.nextMatching({style:'kids',audience:'open'},new Date('2027-01-11T13:00Z')),null);
 assert.equal(D.nextMatching({day:1,style:'modern'},new Date('2027-01-11T14:00:00Z')).course.id,'contemporaryteens');
});
test('Filter preview provides direct local inquiry and recalculates before handoff; guest calculator precedes tariff comparison',()=>{
 const h=read('app/index.html'),js=read('dance.js');assert.ok(h.indexOf('id="matching-next"')<h.indexOf('id="course-list"'));assert.ok(h.indexOf('id="guest-sessions"')<h.indexOf('<dl class="tariffs">'));assert.match(js,/function nextMatch\(/);assert.match(js,/matchingPick\?\.addEventListener\('click'/);assert.match(js,/shownMatch\.date!==next\.date/);assert.match(js,/course\.value=next\.course\.id;resetDraft\(\);location\.hash="#probe"/);assert.doesNotMatch(js,/fetch\(/);for(const l of ['en','ru'])assert.notEqual(I.tr(l,'Passender nächster Termin (unverbindlich)'), 'Passender nächster Termin (unverbindlich)');
});
