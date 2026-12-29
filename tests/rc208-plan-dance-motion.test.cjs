const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('planner visible scheduled duration excludes cancelled and hidden rows, without storage mutations',()=>{
 const js=fs.readFileSync('dist/belegungsplan/app.js','utf8'),Plan=require('../dist/belegungsplan/logic.js'),week='2027-01-11';
 const buttons=Array.from({length:5},()=>({setAttribute(){},querySelector:()=>({})})),fields={'plan-workspace':{},calendar:{dataset:{},removeAttribute(){}},'plan-focus-week':{setAttribute(){}},'plan-focus-days':{querySelectorAll:()=>buttons},'plan-focus-note':{}};
 const slot=(start,end)=>({dataset:{start,end}}),live=slot(480,540),cancelled=slot(540,600);
 const rows=Array.from({length:5},(_,i)=>({querySelectorAll:s=>s.includes(':not')?[live]:[live,cancelled]}));
 const ctx=vm.createContext({$:id=>fields[id],Plan,week,planFocusDay:1,formatDate:s=>s,tr:s=>s,locale:'de',Intl,Date});
 vm.runInContext(js.slice(js.indexOf('function syncPlanFocus('),js.indexOf('function setPlanFocus(')),ctx);
 ctx.syncPlanFocus(rows);assert.match(fields['plan-focus-note'].textContent,/2 Termine · 60 Min\. Terminzeit/);assert.equal(rows.filter(x=>!x.hidden).length,1);
 ctx.planFocusDay=null;ctx.syncPlanFocus(rows);assert.match(fields['plan-focus-note'].textContent,/10 Termine · 300 Min\. Terminzeit/);
 assert.match(js,/prefers-reduced-motion:no-preference\) and \(forced-colors:none/);
});
test('dance selected course exposes explicit enquiry step, no automatic booking or motion on initial render',()=>{
 const js=fs.readFileSync('dist/dance4you/dance.js','utf8'),html=fs.readFileSync('dist/dance4you/app/index.html','utf8');
 assert.match(html,/<button id="course-selection-next" type="button" class="action primary" hidden>/);
 assert.match(js,/\$\('course-selection-next'\)\.hidden=!chosen/);assert.match(js,/matchCard\.hidden=!next\|\|selectionVisible/);
 assert.match(js,/render\(animate=false\)/);assert.match(js,/if\(animate\)motion\(\$\('course-list'\)\)/);
 assert.match(js,/!media\.matches&&!matchMedia\('\(forced-colors:active\)'\)\.matches/);
});

test('dance retains chosen course outside filter, labels it and restores the matching suggestion',()=>{
 const js=fs.readFileSync('dist/dance4you/dance.js','utf8'),course={value:'monday'},notice={},action={},detail={},matchCard={},monday={id:'monday',name:'Afro'},tuesday={id:'tuesday',name:'Afro Fusion'};
 let rows=[{dataset:{selectCourse:'monday',courseLabel:'Afro'},setAttribute(){}}];
 const ctx=vm.createContext({independentApp:true,course,selectionVisible:false,document:{querySelectorAll:()=>rows},$:id=>({'course-selection':notice,'course-selection-next':action,'matching-detail':detail})[id],selectedCourse:()=>monday,tr:x=>x,localFormat:c=>c.name,localName:c=>c.name,lang:'de',matchCard,shownMatch:null,i18n:{date:()=> '12.01.'},timeOf:()=> '18:00'});
 vm.runInContext(js.slice(js.indexOf('function syncCourseChoice('),js.indexOf('function resetDraft('))+js.slice(js.indexOf('function renderMatch('),js.indexOf('matchingPick?.addEventListener(')),ctx);
 const next={course:tuesday,date:'2027-01-12'};
 ctx.syncCourseChoice();ctx.renderMatch(next);assert.equal(matchCard.hidden,true);assert.doesNotMatch(notice.textContent,/Nicht im Filter/);
 rows=[{dataset:{selectCourse:'tuesday',courseLabel:'Afro Fusion'},setAttribute(){}}];
 ctx.syncCourseChoice();ctx.renderMatch(next);assert.equal(course.value,'monday');assert.equal(action.hidden,false);assert.match(notice.textContent,/Afro.*Nicht im Filter/);assert.equal(matchCard.hidden,false);assert.match(detail.textContent,/Afro Fusion/);
});
