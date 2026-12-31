// Turns a browser export into a folder that works from any address: node scripts/preview.mjs <export> <target>
// The export expects to live at the root of a domain. The preview remembers its real folder first and loads every file from there.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, to] = process.argv.slice(2);
if (!from || !to) throw new Error('Usage: node scripts/preview.mjs <export> <target>');
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
const js = join(to, '_expo/static/js/web'), files = readdirSync(js).filter((f) => f.endsWith('.js'));
let assets = 0;
for (const f of files) {
  const code = readFileSync(join(js, f), 'utf8').replace(/(["'])\/((?:assets|_expo)\/[^"'\\]+)\1/g, (_, q, path) => { assets++; return `(globalThis.__drBase+${q}${path}${q})`; });
  writeFileSync(join(js, f), code);
}
if (!assets) throw new Error('No file paths found: the export format has changed');
const html = readFileSync(join(to, 'index.html'), 'utf8')
  .replace(/<title>.*?<\/title>/s, '<title>D | R Apps</title><meta name="claude:search" content="Preview of the D | R portfolio app: full-screen posters for six mobile apps, a live view of what each app says now, and all six apps to try. Navy to cream gradient. German, English and Russian."><script>globalThis.__drBase=new URL(".",location.href).href;try{history.replaceState(null,"","/")}catch{}</script>')
  .replace(/(src|href)="\/(?=[^/])/g, '$1="./').replace(/<script src="\.\/([^"]+)" defer><\/script>/g, '<script>document.write(\'<script src="\'+__drBase+\'$1"><\\/script>\')</script>');
writeFileSync(join(to, 'index.html'), html);
rmSync(join(to, 'metadata.json'), { force: true });
console.log(`${files.length} script, ${assets} file paths`);
