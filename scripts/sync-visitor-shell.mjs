// Build a small deterministic visitor asset from the shared header and wide shell.
// A separate planner keeps the common header only; this bundle avoids duplicate gzip dictionaries.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dir=new URL('../dist/assets/',import.meta.url);
const source=(await Promise.all(['compact-case.css','landscape-case.css'].map(f=>readFile(new URL(f,dir),'utf8')))).join('\n');
const bundle=source.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.trim()).filter(Boolean).join('\n')+'\n';
await writeFile(fileURLToPath(new URL('visitor-shell.css',dir)),bundle);

for(const name of ['freshbites','the-salon','dance4you']){
 const task=name==='dance4you'?'':(await readFile(new URL('task-ui.css',dir),'utf8')).split('\n').filter(line=>{
  const isolated=line.trim();
  // Drop only whole single-case rules; combined/media rules keep original order.
  if(isolated.includes('@media')||!isolated.endsWith('}')||(isolated.match(/\{/g)||[]).length!==1)return true;
  const selector=isolated;
  if(name==='the-salon')return !(/^html\.fresh-task/.test(isolated)&&!selector.includes('salon-task'))&&!(/^html\.salon-task:not\(\.salon-app\)/.test(isolated)&&!selector.includes('fresh-task'));
  return !(/^html\.salon-task/.test(isolated)&&!selector.includes('fresh-task'));
 }).join('\n').replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.trim()).filter(Boolean).join('\n')+'\n';
 const scoped=bundle.split('\n').filter(line=>{
  if(!line.startsWith('html[')||line.includes('@media')||!line.endsWith('}')||(line.match(/\{/g)||[]).length!==1)return true;
  const selectors=line.split('{')[0].split(',');
  return !selectors.every(selector=>{const key=selector.match(/data-compact-case="([^"]+)"/);return key&&key[1]!==name;});
 }).join('\n');
 await writeFile(fileURLToPath(new URL('visitor-'+name+'.css',dir)),task+scoped);
}
