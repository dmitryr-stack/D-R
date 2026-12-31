'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Three visitor apps expose root-tab destinations only in the dock; legacy roots redirect to the sole canonical app',()=>{
 for(const [name,ids] of [['freshbites',['start','karte','mix','besuch']],['the-salon',['start','leistungen','termin','kontakt']],['dance4you',['start','kurse','probe','preise','besuch']]]){
  const page=read(name+'/app/index.html'),dock=page.match(/<nav[^>]*data-project-tabs[^>]*>[\s\S]*?<\/nav>/)[0],body=page.replace(dock,'');
  for(const id of ids){assert.equal((dock.match(new RegExp('href="#'+id+'"','g'))||[]).length,1);assert.doesNotMatch(body,new RegExp('href="#'+id+'"'));}
  assert.match(page,/dr-return|return-swipe\.js/);assert.match(read(name+'/index.html'),/data-dr-redirect="app"/);
 }
 assert.equal((read('the-salon/app/index.html').match(/<button type="button" data-price=/g)||[]).length,3);
});
test('Contextual actions preserve local selection without app navigation, while preserving the actual draft',()=>{
 const fresh=read('freshbites/fresh.js'),salon=read('the-salon/app/app.js'),dance=read('dance4you/dance.js');
 assert.doesNotMatch(fresh,/connectBowl|data-choose-style|menu-selection/);assert.match(fresh,/form.addEventListener\('input'/);
 assert.match(salon,/service.value=a.dataset.price;setPriceQuestion\(enable\)/);assert.match(salon,/service-selection/);
 assert.match(dance,/el\(independentApp\?'button':'a'/);assert.match(dance,/else link.href='#probe'/);assert.match(dance,/course.value=c.id;resetDraft\(\)/);assert.match(dance,/course-selection/);
});
