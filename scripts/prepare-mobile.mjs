// Build a bundled demonstration shell; do not copy credentials, DBs or Worker code.
import {cp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {markLocalMode} from './mark-local-mode.mjs';
const root=new URL('../',import.meta.url), src=new URL('dist/',root), out=new URL('mobile/www/',root);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const forbidden=new Set(['client','server','.openai','pilot.html','drizzle']);
for(const name of await readdir(src))if(!forbidden.has(name))await cp(new URL(name,src),new URL(name,out),{recursive:true});
// Native sample data never contact a live administrative backend.
await markLocalMode(out,'native');
const indexFile=new URL('index.html',out);let index=await readFile(indexFile,'utf8');
const marker='<section id="projekt" class="section" data-label="project">';if(!index.includes(marker))throw new Error('Gallery entry missing');
index=index.replace(marker,marker+'\n <p class="native-sample-note" role="note">Offline pilot · lokale Beispieldaten / local sample data / локальные примеры</p>');
await writeFile(indexFile,index);
console.log('Native presentation assets built in mobile/www (read-only sample data).');
