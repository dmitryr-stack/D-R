const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../dist/dance4you/dance-data.js');
const I=require('../dist/dance4you/dance-i18n.js');
test('Today only lists real published future Berlin start times and excludes holidays, weekends and mismatches',()=>{
 const stamp=s=>new Date(s);
 assert.equal(D.todayClasses({},stamp('2026-12-29T10:00:00Z')).length,0);
 assert.equal(D.todayClasses({},stamp('2027-01-16T10:00:00Z')).length,0);
 const mon=stamp('2027-01-11T13:59:00Z');
 assert.equal(D.todayClasses({},mon).length,7);
 assert.equal(D.todayClasses({},stamp('2027-01-11T14:00:00Z')).length,6);
 assert.equal(D.todayClasses({style:'kids',audience:'open'},mon).length,0);
 assert.ok(D.todayClasses({evening:true},mon).every(c=>c.hour>=18));
 assert.equal(D.nextMatching({today:true},mon).course.id,'modernkids');
 assert.equal(D.nextMatching({today:true},stamp('2027-01-16T10:00:00Z')),null);
 assert.equal(D.match({}).length,27);
});
test('Today labels are localized in all supported app languages',()=>{
 for(const lang of ['en','ru'])assert.notEqual(I.tr(lang,'Heute noch'), 'Heute noch');
});
