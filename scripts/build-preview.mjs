import {cp,mkdir,readdir,rm} from 'node:fs/promises';
import {markLocalMode} from './mark-local-mode.mjs';
const root=new URL('../',import.meta.url), src=new URL('dist/',root), out=new URL('preview/',root);
const excluded=new Set(['client','server','.openai','pilot.html','drizzle']);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const name of await readdir(src))if(!excluded.has(name))await cp(new URL(name,src),new URL(name,out),{recursive:true});
await markLocalMode(out,'static');
console.log('Static preview built: five cases and app routes, no live admin or polling.');
