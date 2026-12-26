'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('case index offers exactly the six existing case anchors',()=>{
 const html=read('index.html');
 const nav=html.match(/<nav class="project-index"[^>]*>([\s\S]*?)<\/nav>/);
 assert.ok(nav);
 const links=[...nav[1].matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
 const cards=[...html.matchAll(/<article id="([^"]+)"[^>]*data-project="/g)].map(m=>m[1]);
 assert.equal(links.length,6); assert.deepEqual(links,cards);
 assert.equal(new Set(links).size,6);
 for(const id of links)assert.ok(html.includes('id="'+id+'" tabindex="-1"'));
});
test('new index and planner header styles are cache-versioned together',()=>{
 const sw=read('sw.js');
 for(const [html,pattern] of [['index.html',/href="(assets\/studio\.css\?v=[^"]+)"/],['belegungsplan/index.html',/href="(style\.css\?v=[^"]+)"/]]){
  const found=read(html).match(pattern);assert.ok(found);
  assert.ok(sw.includes(html.startsWith('belegungsplan')?'belegungsplan/'+found[1]:found[1]));
 }
 assert.match(read('assets/studio.css'),/\.project-index a\{[^}]*min-height:44px/);
 assert.match(read('belegungsplan/style.css'),/\.brand strong\{\s*font-size:clamp\(\.65rem,3\.2vw,\.9rem\);[^}]*overflow-wrap:anywhere/);
});
