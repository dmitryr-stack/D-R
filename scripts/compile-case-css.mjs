// Build the minified case stylesheet from its readable source (no dependencies).
// Removes comments and insignificant whitespace only; values and rule order stay untouched.
// Usage: node scripts/compile-case-css.mjs [--check]
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
const base=new URL('../',import.meta.url);
const source=new URL('styles/dr-case-immersive.css',base),output=new URL('dist/assets/dr-case-immersive.css',base);
export function minify(css){
 // Strings and url(...) are copied verbatim; everything between them is compacted.
 const tokens=css.match(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)])*\)|[\s\S]/g)||[];
 let out='',space=false;
 for(const token of tokens){
  if(token.startsWith('/*')||/^\s$/.test(token)){space=true;continue}
  // A space matters between words and before ":" in selectors, so only drop it next to { } ; , and after ":".
  if(space&&out&&!/[{};,:]$/.test(out)&&!/^[{};,]/.test(token))out+=' ';
  space=false;
  if(token==='}'&&out.endsWith(';'))out=out.slice(0,-1);
  out+=token;
 }
 return out+'\n';
}
export async function build(){return '/* Generated from styles/dr-case-immersive.css by scripts/compile-case-css.mjs */\n'+minify(await readFile(source,'utf8'))}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=await build();
 if(process.argv.includes('--check')){if(result!==await readFile(output,'utf8'))throw Error('Case CSS is stale: run node scripts/compile-case-css.mjs')}
 else await writeFile(output,result);
}
