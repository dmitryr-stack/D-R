'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const files=[
 ['assets/pool-schw-3d.svg','schwaketenbad/sw.js'],
 ['assets/pool-therme-3d.svg','bodensee-therme/sw.js'],
 ['assets/dr-plan-depth.svg','sw.js'],
 ['assets/dr-dance-depth.svg','dance4you/sw.js'],
 ['the-salon/media/scissor-relief.svg','the-salon/sw.js'],
 ['freshbites/assets/bowl-relief.svg','freshbites/app/sw.js','freshbites/sw.js']
];
test('six original local relief illustrations are small self-contained and cached',()=>{
 let total=0;
 for(const [asset,...workers] of files){
  const b=fs.readFileSync('dist/'+asset);total+=b.length;
  assert.ok(b.length<3072,asset+' exceeds 3 KiB');
  const svg=b.toString('utf8');assert.match(svg,/<svg\b/);assert.doesNotMatch(svg,/<(?:script|foreignObject)\b|\bon[a-z]+\s*=|(?:href\s*=\s*['"]|url\(\s*['"]?)https?:/i);
  for(const worker of workers)assert.ok(fs.readFileSync('dist/'+worker,'utf8').includes(asset),worker+' offline cache missing '+asset);
 }
 assert.ok(total<14336,'asset suite exceeds 14 KiB');
});
