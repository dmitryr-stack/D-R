const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=fs.existsSync(path.join(__dirname,'../dist/baederguide/rocket.js'))?'../dist/baederguide':'../public';
const read=n=>fs.readFileSync(path.join(__dirname,root,n),'utf8');
const RocketIntent=vm.runInNewContext(read('rocket-intent.js')+'\nRocketIntent');
const venues=vm.runInNewContext(read('venues.js')+'\nvenues');
const today='2026-12-21';
function ask(text){
 const p=RocketIntent.visitDetails(text),day=RocketIntent.resolveVisitDate(p.date,today);
 return {day,age:p.age,father:p.father,...venues.saunaEligibility(day,false,p.age,p.father)};
}
test('22 December: father is restricted; 29 December: supervision applies on school holiday',()=>{
 const q=d=>'Kann ich als Vater mit meinem siebenjährigen Kind am '+d+'. Dezember in die Sauna?';
 assert.deepEqual(ask(q(22)),{day:'2026-12-22',age:7,father:true,rule:'women',access:'father-restricted'});
 assert.deepEqual(ask(q(29)),{day:'2026-12-29',age:7,father:true,rule:'exception',access:'adult-supervision'});
});
test('Five-year-olds cannot enter even during school break; Russian date and age are parsed',()=>{
 assert.deepEqual(ask('Могу ли я как отцу пойти в сауну с ребёнком 5 лет 29 декабря?'),
  {day:'2026-12-29',age:5,father:true,rule:'exception',access:'too-young'});
 assert.equal(ask('Sauna mit meinem fünfjährigen Kind am 22.12.2026?').access,'too-young');
});
test('Date validation, cross-year date handling, calendar horizon and English ages',()=>{
 assert.equal(RocketIntent.resolveVisitDate({month:2,day:31,year:2027},today),null);
 assert.equal(ask('Sauna on January 5 with my 16-year-old?').access,'unaccompanied');
 assert.equal(ask('Sauna on January 5 with my 16-year-old?').day,'2027-01-05');
 assert.equal(venues.saunaDay('2028-01-04',false),'unconfirmed');
 assert.equal(venues.saunaDay('2027-01-12',false),'women');
 assert.equal(venues.saunaDay('2028-01-04',true),'exception');
});
test('The appointment view and both chat input paths use the same venue rule',()=>{
 const app=read('app.js'),js=read('rocket.js');
 assert.match(app,/venues\.saunaDay\(spaDate,hours\(spaDate\)\.holiday\)/);
 assert.match(js,/respond\(intent,intent==='sauna'\?RocketIntent\.visitDetails\(raw\):undefined\)/);
 assert.match(js,/venues\.saunaEligibility\(day,h\.holiday,age,father\)/);
 assert.match(js,/function submitQuestion\(q\)\{bubble\(q,true\);ask\(q\);bottom\(\)\}/);
});
