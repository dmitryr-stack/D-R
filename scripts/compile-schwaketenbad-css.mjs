// Build the case-local CSS from the versioned shared source and Aqua overrides.
// Conservatively prune only explicit incompatible top-level html attributes.
// Keep unknown selectors, nested :is/:not selectors and all global rules.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const base=new URL('../',import.meta.url);
const shared=new URL('dist/assets/dr-case-immersive.css',base),theme=new URL('styles/schwaketenbad-aqua.css',base),output=new URL('dist/schwaketenbad/app.css',base);
function splitTop(s,separator){let start=0,quote='',depth=0,parts=[];for(let i=0;i<s.length;i++){const c=s[i];if(c==='\\'){i++;continue}if(quote){if(c===quote)quote='';continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(c===separator&&depth===0){parts.push(s.slice(start,i));start=i+1}}parts.push(s.slice(start));return parts;}
// Each page carries exactly one static app flag on <html>; rules for another flag can never match there.
const shell={schwak:'[data-pool-app=true]',therme:'[data-pool-app=true]',plan:'[data-plan-app=true]',salon:'[data-visitor-app]',fresh:'[data-visitor-app]',dance:'[data-visitor-app]'};
export function prune(css,identity="schwak",motionOnly=false){
 // The shared source has only blocks, no top-level @import; comments do not
 // carry functional CSS. Preserve all declaration blocks verbatim.
 css=css.replace(/\/\*[\s\S]*?\*\//g,'');
 function rules(input){let result='',start=0;while(start<input.length){const open=input.indexOf('{',start);if(open<0){if(input.slice(start).trim())throw Error('Unexpected shared CSS tail');break}const header=input.slice(start,open).trim();let depth=1,quote='',end=open+1;for(;end<input.length&&depth;end++){const c=input[end];if(c==='\\'){end++;continue}if(quote){if(c===quote)quote='';continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='{')depth++;else if(c==='}')depth--}if(depth)throw Error('Unclosed shared CSS rule');const body=input.slice(open+1,end-1);start=end;
  if(/^@(media|supports|layer|container)\b/.test(header)){const nested=rules(body);if(nested.trim())result+=header+'{\n'+nested+'}\n';continue}
  if(header.startsWith('@')){const family=motionOnly?header.match(/^@keyframes dr-(aqua|therme|salon|dance)-/)?.[1]:null;if(family&&(family==='aqua'?'schwak':family)!==identity)continue;result+=header+'{'+body+'}\n';continue}
  const keep=splitTop(header,',').filter(s=>{const prefix=s.trim().match(/^html(?:\[[^\]]+\])*/)?.[0]||'';const id=prefix.match(/\[data-dr-finish=(?:"|')?([\w-]+)(?:"|')?\]/)?.[1];return (!id||id===identity)&&!(shell[identity]&&Object.values(shell).some(own=>own!==shell[identity]&&prefix.includes(own)))});
  if(keep.length)result+=keep.join(',')+'{'+body+'}\n';
 }return result}
 return rules(css)
}
export async function build(){return '/* Generated: scripts/compile-schwaketenbad-css.mjs; edit styles/schwaketenbad-aqua.css. */\n'+prune(await readFile(shared,'utf8'))+'\n'+await readFile(theme,'utf8')+'\n'+prune(await readFile(new URL('styles/pilot-motion.css',base),'utf8'),'schwak',true)}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const result=await build();if(process.argv.includes('--check')){if(result!==await readFile(output,'utf8'))throw Error('Aqua CSS is stale; regenerate')}else await writeFile(output,result)}
