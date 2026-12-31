// Run after build-preview.mjs. This explicitly separate private package is never
// copied into the canonical public dist, native output, or deployment pipeline.
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
if(!process.argv[2])throw new Error('Provide a fresh owner-only output directory');
const target=resolve(process.argv[2]);
for(const name of ['dist','preview','mobile','owner-preview']){
 const r=relative(resolve(root,name),target);
 if(!r||(!r.startsWith('..')&&!isAbsolute(r)))throw new Error('Owner output must be outside normal build directories');
}
const src=resolve(root,'preview'),privateSrc=resolve(root,'owner-preview'),out=resolve(target,'dist');
await mkdir(target);await cp(src,out,{recursive:true,errorOnExist:true,force:false});
const index=resolve(out,'index.html');let html=await readFile(index,'utf8');
const marker='<section id="projekt" class="section" data-label="project">';
if(!html.includes(marker)||html.includes('flowdeskPreview'))throw new Error('Unexpected root preview markup');
html=html.replace('</head>','<style>'+await readFile(resolve(privateSrc,'card.css'),'utf8')+'</style>\n</head>');
html=html.replace(marker,marker+'\n'+await readFile(resolve(privateSrc,'card.html'),'utf8'));
await writeFile(index,html);await cp(resolve(privateSrc,'flowdesk-demo'),resolve(out,'flowdesk-demo'),{recursive:true});
await cp(resolve(privateSrc,'workflow.svg'),resolve(out,'assets/qr/workflow.svg'));
await mkdir(resolve(target,'.openai'));await writeFile(resolve(target,'.openai/hosting.json'),'{"static":{"directory":"dist"}}\n');
console.log('Owner-only review package assembled; do not publish publicly.');
