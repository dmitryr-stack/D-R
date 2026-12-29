// Reproducible *estimated* initial HTML, directly referenced JS/CSS and preloaded font budget.
// This is an asset-size regression gate, not network speed, Lighthouse, or runtime metrics.
import {readFile} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
// The planner now includes a single anchored attendance/day action and two
// accessible, scroll-snap time wheels (v51: ~52.2 KiB estimated gzip).
// Salon app v66: full multilingual price catalogue adds ~1.4 KiB gzip (46.4/47).
// The shared offline glass foundation adds less than 1 KiB gzip per case.
// Immersive mobile case CSS + local task shortcuts add about 5.6 KiB gzip; no new photo downloads.
// Immersive v2: glass icon and navigation-state observer add 0.4 KiB to pool apps.
// Reference mockup translation: ~1.6 KiB gzip, existing photographs reused; root and desktop budgets unchanged.
// Internal interactions: 3.5 KiB gzip, planner loads shared sheet script; no external assets, root unchanged.
// Neo-minimal tokens: ~1.2 KiB gzip, two offline Inter subsets (~39 KiB transferred only in case apps), root HTML/CSS/JS unchanged.
// Six author art directions + real weekly summary: ~4 KiB gzip, existing assets reused and desktop/root budgets unchanged.
// V190 AQUA full contrast redesign and responsive hero capsule: measured 52.3 KiB, cap 53 KiB.
// V191 15 bounded native motion patterns, no new requests: Aqua measured 53.6 KiB, cap 54 KiB.
// RC209: six distinct palette/contrast layers and shared 3D touch feedback; each mobile-task cap increases at most 1 KiB (gzip). No added runtime dependencies.
export const budgets=Object.freeze({'/':140,'/catalog/':60,'/schwaketenbad/':55,'/bodensee-therme/':53,'/belegungsplan/':73,'/the-salon/':45,'/the-salon/app/':66,'/freshbites/':45,'/freshbites/app/':64,'/dance4you/':45,'/dance4you/app/':62});
export function routeAssets(html,route){
 const files=new Set([resolve(root,'.'+route,'index.html')]);
 for(const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)){
  const url=new URL(match[1],'https://dr.local'+route);
  if(url.origin!=='https://dr.local'||!['.css','.js','.mjs','.woff','.woff2'].includes(extname(url.pathname)))continue;
  files.add(resolve(root,'.'+url.pathname));
 }
 return [...files];
}
export async function inspectBudget(route){
 const html=await readFile(resolve(root,'.'+route,'index.html'),'utf8');
 let bytes=0,raw=0;const files=routeAssets(html,route);
 for(const path of files){
  const data=await readFile(path);raw+=data.length;
  bytes+=['.js','.mjs','.css','.html'].includes(extname(path))?gzipSync(data,{level:9}).length:data.length;
 }
 return {route,files:files.length,kib:Math.round(bytes/1024*10)/10,rawKib:Math.round(raw/1024*10)/10,budget:budgets[route],pass:bytes<=budgets[route]*1024};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 let ok=true;for(const route of Object.keys(budgets)){const r=await inspectBudget(route);console.log(`${r.pass?'PASS':'FAIL'} ${r.route.padEnd(21)} ${r.kib.toFixed(1)} / ${r.budget} KiB (${r.files} files)`);ok&&=r.pass;}
 if(!ok)process.exitCode=1;
}
