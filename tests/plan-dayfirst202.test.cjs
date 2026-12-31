const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync('dist/belegungsplan/app.js','utf8'),shared=fs.readFileSync('dist/assets/dr-case-immersive.js','utf8');
test('mobile opens the real current weekday, historic weeks start Monday and week mode remains an explicit choice',()=>{
 assert.match(js,/if\(matchMedia\('\(max-width:860px\) and \(orientation:portrait\)'\)\.matches\)planFocusDay=week===monday\?Math\.min\(initial\.day,4\):0/);
 assert.match(js,/plan-focus-week'\)\.addEventListener\('click',\(\)=>setPlanFocus\(null\)\)/);
 assert.match(js,/query\.get\('day'\)/);assert.match(js,/searchParams\.set\('day',planFocusDay\?\?'week'\)/);
});
test('metrics are derived only from currently visible real rows and refresh on either attendance or focus changes',()=>{
 assert.match(shared,/querySelectorAll\('\.day:not\(\[hidden\]\) \.lesson-slot'\)/);
 assert.match(shared,/attributeFilter:\['class','hidden'\]/);
 assert.match(shared,/calendar\.hasAttribute\('data-focus-day'\)/);
});
