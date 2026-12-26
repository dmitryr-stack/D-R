const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/style.css'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../dist/belegungsplan/index.html'),'utf8');
const rgb=x=>x.match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
const luminance=x=>rgb(x).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
test('planner active tile has an instantly selected teal schedule marker with readable text in each orientation',()=>{
assert.match(html,/style\.css\?v=waterlight-63/);assert.match(css,/button\[aria-pressed=true\]\{background:linear-gradient\(145deg,#c3e6df,#b5dce1\);color:#144d56;border-radius:12px;box-shadow:inset 0 3px #277f82;transition:none\}/);
assert.match(css,/button\[aria-pressed=true\]\{box-shadow:inset 3px 0 #277f82\}/);
for(const bg of ['c3e6df','b5dce1'])assert.ok((luminance(bg)+.05)/(luminance('144d56')+.05)>=4.5);
});

test('portrait dock spans safe-area with feathered no-rim surface and enlarged symbols',()=>{assert.match(css,/calendar-views\{isolation:isolate;border-radius:0;background:none;padding-top:2px;padding-bottom:calc\(1px \+ env\(safe-area-inset-bottom,0px\)\)/);assert.match(css,/calendar-views::before\{content:"";position:absolute;inset:-7px 0 0;z-index:-1;pointer-events:none;.*mask-image:linear-gradient\(transparent,#000 9px\)/);assert.match(css,/calendar-views button svg\{width:26px;height:26px\}/);});

test("portrait planner actual min target is 44px without projecting marker",()=>{assert.match(css,/calendar-views button\{min-height:44px;padding:1px 3px\}/);assert.match(css,/calendar-views button>span\{grid-template-rows:27px auto\}/);});
