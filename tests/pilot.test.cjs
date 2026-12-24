const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('German meeting guide includes five projects and valid demo paths',()=>{
 const html=read('pilot.html');
 assert.deepEqual([...html.matchAll(/data-case="([^"]+)"/g)].map(m=>m[1]),['guide','plan','salon','fresh','dance']);
 assert.equal((html.match(/Abnahme im Pilotbetrieb/g)||[]).length,5);
 assert.match(html,/Vorführung, kein Live-Betrieb/);
 for(const [,url] of html.matchAll(/href="(\/[^"]+)"/g)){
  if(/^\/admin\/(guide|plan|salon|fresh|dance)$/.test(url))continue;
  const rel=url.split(/[?#]/)[0].slice(1);
  assert.ok(fs.existsSync(path.join(root,rel.endsWith('/')||!rel?rel+'index.html':rel)),url);
 }
 assert.doesNotMatch(read('index.html'),/href="\/pilot.html"/);
});
test('Both Salon demos support sample and reset and do not post or launch email',()=>{
 for(const [htmlName,jsName] of [['the-salon/index.html','the-salon/salon.js'],['the-salon/app/index.html','the-salon/app/app.js']]){
  const html=read(htmlName);
  const js=read(jsName);
  assert.match(html,/form-action 'none'/);
  assert.match(html,/data-example/);
  assert.match(html,/type="reset"/);
  assert.match(js,/DEMO · Nicht versenden/);
  assert.doesNotMatch(js,/mailto:|\.submit\(|\bfetch\(/);
 }
 assert.match(read('belegungsplan/index.html'),/DEMO · LOKAL/);
});
test('Admin prototype has a dedicated workspace and no public admin rail',()=>{
 const html=read('pilot.html'), admin=html.split('<main id="pilot-editor"')[1].split('</main>')[0];
 assert.match(html,/<main id="pilot-editor" class="wrap" hidden>/);
 assert.doesNotMatch(html.split('<main id="pilot-editor"')[0],/href="\/admin\//);
 assert.match(admin,/id="local-open"[^>]*>Demo starten/);
 assert.doesNotMatch(admin,/demoUser|demoCode|type="password"/);
 assert.doesNotMatch(read('assets/pilot-demo-login.js'),/fetch\(|\/api\/test-admin/);
 assert.doesNotMatch(admin,/<input[^>]*(?:placeholder|value)=/);
 assert.doesNotMatch(admin,/Vor dem Start|Beim Termin zeigen|Abnahme/);
 assert.match(read('assets/pilot.css'),/\.pilot-admin-mode :is\(\.mast,#inhalt,footer,\.skip\)/);
});
