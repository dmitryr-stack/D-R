const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'../dist',f),'utf8');

test('Editorial finish follows legacy pilot and keeps next action ahead of artwork in accessible source order',()=>{
 const h=read('dance4you/app/index.html');
 assert.ok(h.indexOf('/dance4you/pilot.css')<h.indexOf('/assets/dr-finish-dance.css'));
 assert.ok(h.indexOf('id="home-next"')<h.indexOf('class="poster"'));
 assert.match(h,/data-dance-stage="200"/);
 assert.match(h,/id="home-pick"[^>]*aria-describedby="home-date"/);
});
test('Filter controls are before the resulting schedule recommendation and trial handoff',()=>{
 const h=read('dance4you/app/index.html');
 assert.ok(h.indexOf('id="evening"')<h.indexOf('id="matching-next"'));
 assert.ok(h.indexOf('id="matching-next"')<h.indexOf('id="course-list"'));
});
test('Stage finish switches to dark plum editorial surfaces with real course panels, hides redundant trial link only when there is a specific upcoming class',()=>{
 const css=read('assets/dr-finish-dance.css');
 assert.match(css,/:has\(#home-next:not\(\[hidden\]\)\).*\[data-quick-target=probe\]\{display:none!important\}/);
 assert.match(css,/--stage-200:#160f24/);
 assert.match(css,/--stage-cta:#ffc18d/);
 assert.match(css,/\.course\{background:#2a1b37 linear-gradient/);
 assert.match(css,/forced-colors:none/);
 assert.match(read('dance4you/sw.js'),/dr-finish-dance.css\?v=foundation-1-stage200/);
});
