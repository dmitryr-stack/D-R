const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {match,days,courses,berlinDay,holiday,clock}=require('../dist/dance4you/dance-data.js');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'../dist/',f),'utf8');

test('Published selection filters by day, style and audience without guessing conflicting classes',()=>{
 const hits=match({day:'4',audience:'kids',style:'street'});
 assert.deepEqual(hits.map(c=>[c.name,days[c.day],clock(c),c.age]),[['Hip Hop Kids','Donnerstag','15:00','8–11 Jahre']]);
 assert.equal(new Set(courses.map(c=>c.id)).size,courses.length);
 assert.ok(courses.length>=20);assert.equal(match({day:'7'}).length,0);
 assert.ok(!courses.some(c=>/house|showgruppe|popping/i.test(c.name)));
});
test('Holiday reminder uses Konstanz dates and turns off at regular restart',()=>{
 assert.equal(berlinDay(new Date('2026-12-22T23:10:00Z')),'2026-12-23');
 for(const d of ['2026-12-23','2027-01-09','2027-01-10']) assert.ok(holiday(d));
 for(const d of ['2026-12-22','2027-01-11']) assert.ok(!holiday(d));
});
test('Dance app is installable and trial remains a local draft',()=>{
 const app=read('dance4you/app/index.html'),web=read('dance4you/index.html'),js=read('dance4you/dance.js');
 assert.match(app,/data-layout="app"/);assert.match(web,/data-dr-redirect="app"/);
 assert.match(app,/form-action 'none'/);assert.match(js,/mailto:D4Y-konstanz@yogaforall\.eu/);
 assert.match(js,/drWatchProject/);
 assert.doesNotMatch(js,/fetch\(/);
 assert.doesNotMatch(js,/sendBeacon/);
 assert.deepEqual([...js.matchAll(/localStorage\.setItem\(([^)]*)\)/g)].map(m=>m[1]).sort(),['courseKey,course.value','languageKey,lang']);
 assert.match(read('dance4you/sw.js'),/scope|\/dance4you\//);
 assert.equal(JSON.parse(read('dance4you/manifest.webmanifest')).start_url,'/dance4you/app/');
 assert.match(read('index.html'),/href="\/dance4you\/app\/(?:\?view=app)?"/);
 assert.match(read('portfolio.js'),/#projekt article\[data-project\] a\[href\]/);
});
