import {mkdir,cp,readdir,rm,writeFile,readFile} from 'node:fs/promises';
const p=new URL('../',import.meta.url),r=name=>new URL(name,p);
const excluded=new Set(['client','server','.openai','drizzle']);
const entries=(await readdir(r('dist/'))).filter(x=>!excluded.has(x));
for(const dir of ['dist/client/','dist/server/','dist/.openai/','dist/drizzle/']){await rm(r(dir),{recursive:true,force:true});await mkdir(r(dir),{recursive:true});}
for(const name of entries)await cp(r('dist/'+name),r('dist/client/'+name),{recursive:true});
await cp(r('admin-worker/index.js'),r('dist/server/index.js'));
await cp(r('admin-worker/guide-editor.mjs'),r('dist/server/guide-editor.mjs'));
await cp(r('admin-worker/history.mjs'),r('dist/server/history.mjs'));
await cp(r('admin-worker/flowdesk.mjs'),r('dist/server/flowdesk.mjs'));
await cp(r('dist/assets/pilot-workbench.mjs'),r('dist/server/pilot-model.mjs'));
await cp(r('.openai/hosting.json'),r('dist/.openai/hosting.json'));
// Sites hosted artifact requires ordered migrations at the output root, outside client assets.
await cp(r('drizzle/'),r('dist/drizzle/'),{recursive:true});
await writeFile(r('dist/server/wrangler.json'),JSON.stringify({name:'dr-design-preview',main:'index.js',compatibility_date:'2026-05-15',assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/admin/*','/api/*']},d1_databases:[{binding:'DB',database_name:'dr-pilot-local',database_id:'00000000-0000-0000-0000-000000000000',migrations_dir:'../drizzle'}]}));
