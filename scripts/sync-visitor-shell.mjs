// Build a small deterministic visitor asset from the shared header and wide shell.
// A separate planner keeps the common header only; this bundle avoids duplicate gzip dictionaries.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dir=new URL('../dist/assets/',import.meta.url);
const source=(await Promise.all(['compact-case.css','landscape-case.css'].map(f=>readFile(new URL(f,dir),'utf8')))).join('\n');
const bundle=source.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.trim()).filter(Boolean).join('\n')+'\n';
await writeFile(fileURLToPath(new URL('visitor-shell.css',dir)),bundle);
