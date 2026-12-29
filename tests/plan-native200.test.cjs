const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('dist/assets/dr-finish-plan.css','utf8'),html=fs.readFileSync('dist/belegungsplan/index.html','utf8');
const lum=h=>h.match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
test('native workspace uses an explicit quiet paper surface and selection colors with WCAG AA contrast',()=>{
 assert.match(css,/--operator-paper:#f3f6f4/);assert.match(css,/--operator-action:#205b52/);
 for(const [a,b] of [['172e2d','f3f6f4'],['fffFFF','205b52'],['526b65','f3f6f4'],['173c36','a9e3ce'],['ffffff','172e2d']])assert.ok((Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)>4.5);
 assert.match(css,/#plan-workspace\{[^}]*background:#e2f0eb!important/);
 assert.match(css,/#plan-review\{[^}]*background:#fff!important/);
});
test('date selection and real next task appear before attendance table while all existing modes remain',()=>{
 assert.ok(html.indexOf('id="plan-focus-days"')<html.indexOf('id="plan-review-button"'));
 assert.ok(html.indexOf('id="plan-review-button"')<html.indexOf('id="calendar"'));
 for(const id of ['sport2Pool','coursePool','clubTab','plan-focus-week','plan-review-button'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(css,/#plan-review-button\{[^}]*min-height:44px/);assert.match(css,/forced-colors:none/);
 assert.match(html,/dr-finish-plan\.css\?v=foundation-1-native200/);
});
test('today marker is independent of selected focus and pending indicator never changes attendance',()=>{
 const js=fs.readFileSync('dist/belegungsplan/app.js','utf8'),vm=require('node:vm');
 const buttons=Array.from({length:5},()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v},querySelector:()=>({})}));
 const calendar={dataset:{},removeAttribute(){}};const fields={'plan-workspace':{},calendar,'plan-focus-week':{setAttribute(){}},'plan-focus-days':{querySelectorAll:()=>buttons},'plan-focus-note':{},'plan-review':{setAttribute(k,v){this[k]=v}},'plan-review-label':{},'plan-review-detail':{},'plan-review-button':{}};
 const rows=[{id:'p',date:'2027-01-11',start:500,end:560,status:'planned',name:'Test'}],Plan=require('../dist/belegungsplan/logic.js');
 const ctx=vm.createContext({$:id=>fields[id],Plan:{...Plan,berlin:()=>({date:'2027-01-12',day:1,minute:610})},week:'2027-01-11',weekOf:()=> '2027-01-11',planFocusDay:0,formatDate:s=>s,tr:s=>s,locale:'de',Intl,Date,rowsFor:()=>rows});
 vm.runInContext(js.slice(js.indexOf('function reviewDate('),js.indexOf('function openReviewDay('))+js.slice(js.indexOf('function syncPlanFocus('),js.indexOf('function setPlanFocus(')),ctx);
 ctx.syncPlanFocus(Array.from({length:5},()=>({querySelectorAll:()=>[]})));
 assert.equal(buttons[0].attrs['aria-pressed'],'true');assert.equal(buttons[0].attrs['aria-current'],'false');assert.equal(buttons[1].attrs['aria-current'],'date');assert.equal(fields['plan-review']['data-review-state'],'overdue');assert.equal(rows[0].status,'planned');
});

test('weekday date and disclosure use dark accessible ink on light surfaces',()=>{assert.match(css,/\.dayhead :is\(small,\.day-chevron\)\{color:var\(--operator-muted\)!important/);assert.match(css,/\.dayhead\[aria-current=date\] :is\(small,\.day-chevron\)\{color:var\(--operator-action\)!important/);assert.ok((lum('dff0e9')+.05)/(lum('205b52')+.05)>4.5)});
