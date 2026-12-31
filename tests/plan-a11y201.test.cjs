const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/belegungsplan/index.html','utf8'),js=fs.readFileSync('dist/belegungsplan/app.js','utf8');
test('weekly controls keep visible date text in their programmatic label and retain full date context',()=>{
 assert.match(html,/<b id="kw"><\/b> <span id="range"><\/span>/);
 assert.equal([...html.matchAll(/data-day="[0-4]"[^>]*><span><\/span> <b><\/b>/g)].length,5);
 const Plan=require('../dist/belegungsplan/logic.js'),week='2027-01-11';
 for(const locale of ['de','en','ru']){
 const buttons=Array.from({length:5},()=>{const span={},b={};return {span,b,attrs:{},setAttribute(k,v){this.attrs[k]=v},querySelector(s){return s==='span'?span:b}}});
 const fields={'plan-workspace':{},calendar:{dataset:{},removeAttribute(){}},'plan-focus-week':{setAttribute(){}},'plan-focus-days':{querySelectorAll:()=>buttons},'plan-focus-note':{}};
 const ctx=vm.createContext({$:id=>fields[id],Plan,week,planFocusDay:null,formatDate:(d,short=false)=>new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',day:'2-digit',month:'2-digit',...(short?{}:{year:'numeric'})}).format(new Date(d+'T12:00Z')),tr:x=>x,locale,Intl,Date});
 vm.runInContext(js.slice(js.indexOf('function syncPlanFocus('),js.indexOf('function setPlanFocus(')),ctx);
 ctx.syncPlanFocus(Array.from({length:5},()=>({querySelectorAll:()=>[]})));
 for(const b of buttons){assert.ok(b.attrs['aria-label'].startsWith(b.span.textContent+' '+b.b.textContent));assert.match(b.attrs['aria-label'],/2027/);assert.match(b.attrs['aria-label'],new RegExp({de:'0 Termine',en:'0 sessions',ru:'0 занятий'}[locale]))}
 }
});
