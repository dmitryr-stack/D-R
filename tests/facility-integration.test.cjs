const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const root=path.join(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('Retired umbrella is absent from active client, native and root registry; all six customer cases resolve',()=>{
 for(const location of ['','client/'])assert.ok(!fs.existsSync(path.join(root,location,'baederguide')));
 for(const f of ['index.html','portfolio.js','pilot.html','assets/return-swipe.js'])assert.doesNotMatch(read(f),/baederguide|guideProject|Konstanzer Bäder|Rheinstrandbad/i,f);
 const expected=['schwak','therme','plan','salon','fresh','dance'];assert.deepEqual([...read('index.html').matchAll(/data-project="([^"]+)"/g)].map(x=>x[1]),expected);
 for(const route of ['schwaketenbad','bodensee-therme'])assert.ok(fs.existsSync(path.join(root,route,'index.html')));
 assert.match(read('sw.js'),/dr-baederguide-/);assert.doesNotMatch(read('sw.js'),/assets\/konstanzer-baeder|rhein-card|fares\.js/);
});
test('Pool case UI is task-first, does not include decorative background images, and return is scoped',()=>{
 const s=read('pools/engine.js');assert.match(s,/function renderHome\(\)\{return panel\(/);assert.match(s,/exit.href='\/\?lang='\+language\+'#'\+\(isTherme\?'therme':'schwak'\)\+'Project'/);
 assert.match(s,/dataset.drMode!=='native'/);for(const route of ['schwaketenbad','bodensee-therme'])assert.doesNotMatch(read(route+'/index.html'),/project-admin|data-project=/);
 const rootHtml=read('index.html');for(const key of ['schwak','therme']){const card=rootHtml.split('id="'+key+'Project"')[1].split('</article>')[0];assert.equal((card.match(/class="btn primary project-open"/g)||[]).length,1);assert.equal((card.match(/class="btn outline project-app"/g)||[]).length,1);assert.match(card,/data-t="poolIllustration">Symbolbild/);}
});
test('Gallery language initialization uses only current local project paths, no stale base URL',()=>{const s=read('portfolio.js');assert.ok(!s.includes("const url=new URL('/schwaketenbad/'"));assert.ok(s.includes("const localizedProjectPaths=new Set(['/schwaketenbad/','/bodensee-therme/'"));});
