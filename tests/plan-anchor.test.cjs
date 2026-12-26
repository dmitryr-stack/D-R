const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/style.css'),'utf8');
test('expanded day remains adjacent to actual selected calendar row across redraw, not fixed to viewport',()=>{
 let order=[],focusCount=0;const panel={open:true,contains:x=>x===focused,close(){this.open=false}},focused={focus(){focusCount++}},body={append(d){d.parentElement=this;order=order.filter(x=>x!==d)}},calendar={querySelector(q){return q==='[aria-expanded=true]'?order.find(r=>r.expanded)?.anchor:order.find(r=>r.anchor&&q.includes(r.date))?.anchor},replaceChildren(...nodes){order=nodes;for(const x of nodes)x.parentElement=this;}};
 const row=date=>{const r={date,expanded:false,after(d){order=order.filter(x=>x!==d);order.splice(order.indexOf(this)+1,0,d);d.parentElement=calendar}};r.anchor={closest:()=>r,setAttribute(k,v){if(k==='aria-expanded')r.expanded=v==='true'}};return r};
 let days=['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25'].map(row);calendar.replaceChildren(...days);
 const context=vm.createContext({$:(id)=>id==='calendar'?calendar:panel,document:{body,activeElement:focused},dayDate:'2026-12-24'});
 vm.runInContext(source.slice(source.indexOf('function dayAnchor('),source.indexOf("$('dayDialog').addEventListener('close'")),context);
 assert.equal(vm.runInContext('placeDay()',context),true);assert.equal(order.indexOf(panel),4);assert.equal(days[3].expanded,true);
 context.dayDate='2026-12-22';vm.runInContext('placeDay()',context);assert.equal(order.indexOf(panel),2);assert.equal(days[1].expanded,true);assert.equal(days[3].expanded,false);
 days=days.map(x=>row(x.date));context.days=days;vm.runInContext('replaceWeek(days)',context);assert.equal(order.indexOf(panel),2);assert.equal(days[1].expanded,true);assert.equal(focusCount,1);
 context.days=['2026-12-28','2026-12-29'].map(row);vm.runInContext('replaceWeek(days)',context);assert.equal(panel.open,false);assert.equal(order.includes(panel),false);
});
test('day expansion has accessible state, native nonmodal opening and focus return without geometry positioning',()=>{
 assert.match(source,/head\.setAttribute\('aria-expanded','false'\)/);assert.match(source,/head\.setAttribute\('aria-controls','dayDialog'\)/);assert.match(source,/panel\.show\(\)/);assert.doesNotMatch(source,/function dayPlacement\(/);assert.match(source,/function closeDayPanel\(\).*focus\(\{preventScroll:true\}\)/);assert.match(css,/#dayDialog\{position:static;inset:auto;width:100%;max-width:none;max-height:none;overflow:visible/);
});
test('ordinary existing-tile tap opens exact inline row, long press remains distinct, empty slot goes to editor',()=>{
 const calls=[],listeners={},b={classList:{add(){},remove(){}},isConnected:true,addEventListener(k,f){listeners[k]=f}},x={id:'parallel-school-B',date:'2026-12-24',start:480};let timer;
 const c=vm.createContext({b,x,document:{hidden:false},setTimeout:f=>{timer=f;return 1},clearTimeout(){},gesturePending:false,openDay:(...a)=>calls.push(['day',...a]),openStatus:(...a)=>calls.push(['status',...a]),openEditor:(...a)=>calls.push(['edit',...a])});
 vm.runInContext(source.slice(source.indexOf('function bindSlot('),source.indexOf('function shortName(')),c);vm.runInContext("bindSlot(b,x,x.date,x.start)",c);
 listeners.click({});assert.deepEqual(calls.pop(),['day','2026-12-24',480,'parallel-school-B']);
 listeners.pointerdown({pointerType:'touch',clientX:10,clientY:20});timer();listeners.pointerup({});listeners.click({});assert.deepEqual(calls.pop(),['status',x,false]);assert.equal(calls.length,0);
 vm.runInContext("bindSlot(b,null,x.date,540,600)",c);listeners.click({});assert.deepEqual(calls.pop(),['edit',null,540,600,false]);assert.match(source,/x\.dataset\.rowId===id/);assert.match(source,/row\.dataset\.rowId=x\.id/);
});
