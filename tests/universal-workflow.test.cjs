'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {normalize,makeBrief,categories,routes}=require('../dist/universal.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const input={idea:'A workflow for a team',purpose:'People in logistics',scope:'Test on mobile',kind:'workflow'};
test('Universal workflow routes every explicit work type without model or delivery claims',()=>{
 for(const kind of categories)for(const lang of ['de','en','ru']){
  const b=makeBrief({...input,kind},lang);assert.ok(b.text.includes(input.idea));assert.ok(b.text.includes(input.purpose));assert.ok(b.text.includes(input.scope));assert.equal(b.role,routes[kind].role);assert.equal(b.example,routes[kind].example);assert.match(b.text,/- \[ \]/);assert.equal(b.text,makeBrief({...input,kind},lang).text);
 }
});
test('Reject empty unknown oversized or control-character input and preserve literal text',()=>{
 for(const bad of [{idea:' '},{purpose:''},{kind:'bad'},{idea:'x'.repeat(501)},{scope:'\u0000'},{scope:null}])assert.equal(normalize({...input,...bad}),null);
 const b=makeBrief({...input,idea:'<script>alert(1)</script>'},'en');assert.ok(b.text.includes('<script>alert(1)</script>'));assert.match(b.text,/Not sent · Not tested/);
});
test('Universal brief is integrated, native, offline-cached and never uses an external provider',()=>{
 const html=read('dist/index.html'),sw=read('dist/sw.js'),js=read('dist/universal.js');assert.match(html,/id="dr-intake"/);assert.match(html,/method="dialog"/);assert.match(html,/id="dr-brief"[^>]+readonly/);assert.match(html,/universal.js\?v=1/);assert.match(sw,/universal.js\?v=1/);assert.match(sw,/assets\/universal.css\?v=1/);assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|innerHTML\s*=/);
 for(const id of ['schwakProject','thermeProject','planProject','salonProject','freshProject','danceProject'])assert.ok(html.includes('id="'+id+'"'));
});
