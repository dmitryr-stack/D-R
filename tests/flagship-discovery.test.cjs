'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('six unique direct case routes, no duplicated index',()=>{const html=read('index.html');const cards=[...html.matchAll(/<article id="([^"]+)"[^>]*data-project="/g)].map(m=>m[1]);assert.equal(cards.length,6);assert.equal(new Set(cards).size,6);assert.doesNotMatch(html,/class="project-index"/);for(const id of cards)assert.ok(html.includes('id="'+id+'" tabindex="-1"'));});
test('new index and planner header styles are cache-versioned together',()=>{
 const sw=read('sw.js');
 for(const [html,pattern] of [['index.html',/href="(assets\/studio\.css\?v=[^"]+)"/],['belegungsplan/index.html',/href="(style\.css\?v=[^"]+)"/]]){
  const found=read(html).match(pattern);assert.ok(found);
  assert.ok(sw.includes(html.startsWith('belegungsplan')?'belegungsplan/'+found[1]:found[1]));
 }
 assert.match(read('assets/studio.css'),/\.project-app\{[^}]*min-height:44px/);
 assert.match(read('belegungsplan/style.css'),/\.brand strong\{\s*font-size:clamp\(\.65rem,3\.2vw,\.9rem\);[^}]*overflow-wrap:anywhere/);
});
