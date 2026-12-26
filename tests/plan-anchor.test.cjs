const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/app.js'),'utf8');
const placement=vm.runInNewContext(source.match(/function dayPlacement\([^]*?\n/)[0]+';dayPlacement');
const place=(...args)=>Array.from(placement(...args));
test('day popup prefers full space below, else above, else a scrollable available side',()=>{
assert.deepEqual(place({top:100,bottom:144},52,800,400),[150,400]);
assert.deepEqual(place({top:600,bottom:644},52,800,400),[194,400]);
assert.deepEqual(place({top:360,bottom:404},52,668,550),[52,302]);
assert.deepEqual(place({top:100,bottom:144},52,300,550),[52,248]);
for(const rect of [{top:-300,bottom:-250},{top:900,bottom:950}]){const [top,height]=place(rect,52,300,550);assert.ok(top>=52&&height>0&&top+height<=300);}
});
test('day anchor follows selected date and recalculates on viewport changes without closing modal',()=>{
assert.match(source,/head\.dataset\.date=d/);assert.match(source,/showModal\(\);positionDay\(\);syncUndo/);assert.match(source,/visualViewport\?\.addEventListener\('resize'/);assert.match(source,/dayAnchor\(\)\?\.focus\(\{preventScroll:true\}\)/);
});
