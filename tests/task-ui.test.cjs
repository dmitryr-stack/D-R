const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
test('Fresh and Salon task surfaces are available on web and app and fully versioned offline',()=>{
 for(const root of ['freshbites','the-salon'])for(const page of ['index.html','app/index.html']){
  const html=read(root+'/'+page),app=page.startsWith('app/'),asset=app?'/assets/visitor-'+root+'.css?v=2':'/assets/task-ui.css?v=2';
  assert.ok(html.includes(asset));const sw=read(root+(root==='freshbites'&&app?'/app/sw.js':'/sw.js'));assert.ok(sw.includes(asset));
  if(app){assert.match(html,/visitor-picker\.js\?v=master-1/);assert.match(sw,/visitor-picker\.js\?v=master-1/);assert.match(read('assets/visitor-'+root+'.css'),/--task-paper:/);}

  if(page.startsWith('app/'))assert.equal((html.match(/data-home-tab/g)||[]).length,1);
 }
 const css=read('assets/task-ui.css');assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);assert.match(css,/min-height:55px/);assert.match(css,/border-radius:50%/);
});
test('Salon optional details stay in the local draft form and no hidden photo wallpaper returns',()=>{
 for(const page of ['the-salon/index.html','the-salon/app/index.html']){const html=read(page);assert.match(html,/<details class="task-optional"><summary>Weitere Angaben \(optional\)<\/summary>[\s\S]*?name="note"[\s\S]*?<\/details>/);assert.match(html,/form-action 'none'/);assert.doesNotMatch(html,/\bautofocus\b/);}
 assert.match(read('assets/task-ui.css'),/body \.hero\{min-height:0;[^}]*background:none/);
});
test('Dance has one persistent dated notice and an explicit Home plus four icon tasks',()=>{
 const html=read('dance4you/app/index.html'),dock=html.match(/<nav class="app-tabs"[^>]*>(.*?)<\/nav>/s)[1];assert.equal((dock.match(/<svg /g)||[]).length,5);assert.equal((html.match(/data-dated-notice/g)||[]).length,1);assert.match(html,/<main id="start"><span id="main" tabindex="-1"><\/span><div class="wrap task-notice"><aside data-dated-notice/);assert.match(html,/<footer class="wrap footer" data-mobile-home>/);
});
