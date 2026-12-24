const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const {pathToFileURL}=require('node:url');
test('Local mode marking is reproducible and does not change original source',async()=>{
 const {markLocalMode}=await import('../scripts/mark-local-mode.mjs');const dir=await fs.mkdtemp(path.join(os.tmpdir(),'dr-mode-'));
 try{await fs.mkdir(path.join(dir,'app'));const page=path.join(dir,'app','index.html');const source='<!doctype html><html lang="de"><body>Demo</body></html>';await fs.writeFile(page,source);
  const root=pathToFileURL(dir+'/');await markLocalMode(root,'static');await markLocalMode(root,'static');assert.equal(await fs.readFile(page,'utf8'),source.replace('<html lang="de">','<html lang="de" data-dr-mode="static">'));
  await markLocalMode(root,'native');assert.match(await fs.readFile(page,'utf8'),/data-dr-mode="native"/);await assert.rejects(markLocalMode(root,'live'));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
