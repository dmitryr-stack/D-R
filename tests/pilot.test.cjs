const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../dist');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('German meeting guide includes six projects and valid demo paths',()=>{
 const html=read('pilot.html');
 assert.deepEqual([...html.matchAll(/data-case="([^"]+)"/g)].map(m=>m[1]),['schwak','therme','plan','salon','fresh','dance']);
 assert.equal((html.match(/Abnahme im Pilotbetrieb/g)||[]).length,6);
 assert.match(html,/Vorführung, kein Live-Betrieb/);
 for(const [,url] of html.matchAll(/href="(\/[^"]+)"/g)){
  if(/^\/admin\/(plan|salon|fresh|dance)$/.test(url))continue;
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
 assert.match(read('belegungsplan/index.html'),/Beispieldaten · Änderungen bleiben in diesem Browser/);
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

test('Starting a demo focuses non-editable context, not a keyboard input',()=>{
 const vm=require('node:vm');
 const js=read('assets/pilot-demo-login.js'), html=read('pilot.html');
 function launch(search, hash, saved=false){
  const events={},focused=[];
  const node=name=>({name,hidden:false,textContent:'',addEventListener(type,fn){events[name+':'+type]=fn},querySelector(){return null},append(){},focus(options){focused.push({name,options})}});
  const title=node('title'),back=node('back'),start=node('start'),open=node('open'),out=node('status'),shell=node('shell'),tools=node('tools'),nav=node('nav'),editor=node('editor'),logout=node('logout'),input=node('input'),link=node('link');
  const panel=node('panel'),card=node('card'),workbench=node('workbench'),heading={textContent:'Belegungsplan'},action={href:'/belegungsplan/'};
  workbench.dataset={workbench:'plan'};workbench.closest=()=>card;
  card.dataset={case:'plan'};card.querySelector=s=>s==='h2'?heading:action;
  panel.querySelector=s=>({'#local-start':start,'#local-open':open,'[role=status]':out})[s];
  editor.querySelector=s=>s==='input,select'&&search?input:null;nav.querySelector=s=>s==='a'&&!search?link:null;
  const nodes={'#local-login':panel,'#pilot-editor':shell,'#editor-tools':tools,'#editor-cases':nav,'#editor-fields':editor,'#local-logout':logout,'#editor-title':title,'#editor-back':back};
  const document={querySelector:s=>nodes[s],querySelectorAll:s=>s==='[data-workbench]'?[workbench]:[card],createElement:()=>link,body:{classList:{add(){}}}};
  const sessionStorage={getItem:()=>saved?'yes':null,setItem(){},removeItem(){}};
  vm.runInNewContext(js,{document,sessionStorage,URLSearchParams,location:{search,hash}});
  assert.equal(focused.length,0,'page load must never proactively focus a text field');
  events['open:click']();
  assert.equal(focused.length,1);
  assert.equal(focused[0].name,search?'title':'link');
  assert.equal(focused[0].options.preventScroll,true);
  assert.equal(editor.hidden,false);
  events['logout:click']();
  assert.equal(focused.at(-1).name,'open');
 }
 launch('?admin=plan','');launch('','#local-login');launch('?admin=plan','',true);
 assert.match(html,/<h1 id="editor-title" tabindex="-1">/);
});
