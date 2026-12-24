import {readdir,readFile,writeFile} from 'node:fs/promises';

// A build target, not a query-string switch: never disable the live backend from URL input.
export async function markLocalMode(root,mode){
 if(!['static','native'].includes(mode))throw new Error('Unsupported local mode');
 async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const file=new URL(entry.name+(entry.isDirectory()?'/':''),dir);
   if(entry.isDirectory())await walk(file);
   else if(entry.name.endsWith('.html')){
    const source=await readFile(file,'utf8');
    const html=source.replace(/<html\b([^>]*)>/i,(_,attrs)=>`<html${attrs.replace(/\sdata-dr-mode="[^"]*"/i,'')} data-dr-mode="${mode}">`);
    if(html===source&&!source.includes(`data-dr-mode="${mode}"`))throw new Error('HTML root missing: '+file.pathname);
    await writeFile(file,html);
   }
  }
 }
 await walk(root);
}
