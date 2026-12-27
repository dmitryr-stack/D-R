// Case bundles are generated, not hand-edited. Keep the existing shared source
// for Aqua and unknown predicates; only drop explicitly incompatible root IDs.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {prune} from './compile-schwaketenbad-css.mjs';
const root=new URL('../',import.meta.url);
export const cases=Object.freeze({therme:'bodensee-therme',plan:'belegungsplan',salon:'the-salon',fresh:'freshbites',dance:'dance4you'});
export async function buildCase(identity){
 if(!Object.hasOwn(cases,identity))throw Error('Unknown pilot case');
 const [shared,theme,motion]=await Promise.all(['dist/assets/dr-case-immersive.css','styles/pilot-case-themes.css','styles/pilot-motion.css'].map(p=>readFile(new URL(p,root),'utf8')));
 return '/* Generated pilot case CSS; edit styles/pilot-case-themes.css. */\n'+prune(shared,identity)+'\n'+prune(theme,identity)+'\n'+prune(motion,identity,true);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 for(const [identity,dir] of Object.entries(cases)){
  const target=new URL('dist/'+dir+'/pilot.css',root),css=await buildCase(identity);
  if(process.argv.includes('--check')){if(css!==await readFile(target,'utf8'))throw Error('Stale pilot CSS: '+dir)}
  else await writeFile(target,css);
 }
}
