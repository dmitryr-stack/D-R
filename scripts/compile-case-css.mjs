// Build minified case stylesheets from their readable sources (no dependencies).
// Removes comments and insignificant whitespace only; values and rule order stay untouched.
// Usage: node scripts/compile-case-css.mjs [--check]
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const base=new URL('../',import.meta.url);

export const targets=[
 ['styles/dr-case-immersive.css','dist/assets/dr-case-immersive.css'],
 ['styles/pools.css','dist/pools/style.css'],
];
export function minify(css){
 // Strings and url(...) are copied verbatim; everything between them is compacted.
 const tokens=css.match(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)])*\)|[\s\S]/g)||[];
 let out='',space=false;
 for(const token of tokens){
  // A comment is not a space: ".a/*x*/.b" must stay one compound selector.
  if(token.startsWith('/*'))continue;
  if(/^\s$/.test(token)){space=true;continue}
  // A space matters between words and before ":" in selectors, so only drop it next to { } ; , and after ":".
  if(space&&out&&!/[{};,:]$/.test(out)&&!/^[{};,]/.test(token))out+=' ';
  space=false;
  if(token==='}'&&out.endsWith(';'))out=out.slice(0,-1);
  out+=token;
 }
 return out+'\n';
}
export async function build(source){return `/* Generated from ${source} by scripts/compile-case-css.mjs */\n`+minify(await readFile(new URL(source,base),'utf8'))}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 for(const [source,output] of targets){
  const result=await build(source),file=new URL(output,base);
  if(!process.argv.includes('--check'))await writeFile(file,result);
  else if(result!==await readFile(file,'utf8'))throw Error(`${output} is stale: run node scripts/compile-case-css.mjs`);
 }
}
