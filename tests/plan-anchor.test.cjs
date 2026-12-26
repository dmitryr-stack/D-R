const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../dist/belegungsplan'),source=fs.readFileSync(path.join(root,'app.js'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('anchored context placement follows the pressed contact and stays inside visual viewport on portrait and landscape',()=>{
 const ctx=vm.createContext({});vm.runInContext(source.slice(source.indexOf('function contextPlacement('),source.indexOf('function contextViewport(')),ctx);
 const a={left:20,right:70,top:200,bottom:260},v={left:0,top:0,width:390,height:700};const p=ctx.contextPlacement(a,v,280,130,{x:40,y:210});assert.equal(p.x,8);assert.equal(p.y,217);
 const away=ctx.contextPlacement({left:310,right:365,top:610,bottom:670},v,280,130,{x:350,y:640});assert.equal(away.x,102);assert.equal(away.y,503);
 const landscape={left:24,top:30,width:620,height:300};const q=ctx.contextPlacement({left:550,right:600,top:270,bottom:310},landscape,280,150,{x:589,y:280});assert.ok(q.x>=32&&q.x+280<=636);assert.ok(q.y>=38&&q.y+150<=322);assert.equal(q.y,123);
 const day=ctx.contextPlacement({left:20,right:370,top:150,bottom:194},v,176,62,null);assert.equal(day.y,201);
});
test('day tap shows only the day action, no inline expansion or automatic editor; explicit action opens selected day batch',()=>{
 const calls=[],button={focus:o=>calls.push(['focus',o.preventScroll])},dialog={},ctx=vm.createContext({$:id=>id==='dayContext'?dialog:button,showContext:(...a)=>calls.push(a),dayDate:null,selectedHour:123,selectedRowId:'x'});
 vm.runInContext(source.slice(source.indexOf('function openDayContext('),source.indexOf('function closeDayContext(')),ctx);ctx.openDayContext('2026-12-24','trigger');assert.equal(ctx.dayDate,'2026-12-24');assert.equal(ctx.selectedHour,null);assert.equal(ctx.selectedRowId,null);assert.deepEqual(calls.map(x=>x[0]),[dialog,'focus']);
 const body=html.match(/<dialog id="dayContext"[^>]*>(.*?)<\/dialog>/s)[1];assert.equal((body.match(/<button/g)||[]).length,1);assert.match(body,/>Tagesplan bearbeiten<\/button>$/);assert.match(source,/dayContextAction'\)\.addEventListener\('click',\(\)=>\{closeContext\(\$\('dayContext'\),false\);openBatch\(\);\}/);assert.match(source,/head=btn\(null,e=>openDayContext\(d,e.currentTarget\)/);assert.doesNotMatch(source,/row\.after\(d\)/);assert.match(source,/batchReturnDay\)openDay\(dayDate,selectedHour\);else restoreContextFocus/);assert.match(css,/#dayContext\.plan-context,#statusDialog\.plan-context\{position:fixed;inset:auto;left:var\(--context-x/);assert.match(source,/visualViewport\?\.addEventListener\('resize'/);
});
test('school tap and long press open the same context at exact slot/finger; generated click suppressed, empty editor remains',()=>{
 const calls=[],listeners={},b={classList:{add(){},remove(){}},isConnected:true,addEventListener(k,f){listeners[k]=f}},x={id:'parallel-school-B',date:'2026-12-24',start:480};let timer;
 const c=vm.createContext({b,x,document:{hidden:false},setTimeout:f=>{timer=f;return 1},clearTimeout(){},gesturePending:false,openStatus:(...a)=>calls.push(['status',...a]),openEditor:(...a)=>calls.push(['edit',...a])});
 vm.runInContext(source.slice(source.indexOf('function bindSlot('),source.indexOf('function shortName(')),c);vm.runInContext("bindSlot(b,x,x.date,x.start)",c);
 listeners.click({});assert.deepEqual(calls.pop(),['status',x,false,b]);
 listeners.pointerdown({pointerType:'touch',clientX:10,clientY:20});timer();listeners.pointerup({});listeners.click({});const call=calls.pop();assert.deepEqual(call.slice(0,4),['status',x,false,b]);assert.equal(call[4].x,10);assert.equal(call[4].y,20);assert.equal(calls.length,0);
 vm.runInContext("bindSlot(b,null,x.date,540,600)",c);listeners.click({});assert.deepEqual(calls.pop(),['edit',null,540,600,false]);assert.match(source,/slot\.dataset\.lessonId=x\.id/);assert.match(source,/x\.dataset\.rowId===id/);
});
