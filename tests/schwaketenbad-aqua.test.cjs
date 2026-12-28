'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {KEY,DEFAULT,normalize,load,persist}=require('../dist/schwaketenbad/visit.js');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Aqua visit preferences validate bounds and versioned private local storage',()=>{
 let record=null;const store={getItem:k=>{assert.equal(k,KEY);return record},setItem:(k,v)=>{assert.equal(k,KEY);record=v}};
 assert.equal(load(store),null);assert.deepEqual(normalize(DEFAULT),DEFAULT);assert.equal(persist(store,{adult:2,reduced:3,duration:2,family:true}),true);assert.deepEqual(load(store),{adult:2,reduced:3,duration:2,family:true});
 for(const val of [null,[],{}, {...DEFAULT,adult:-1},{...DEFAULT,adult:6},{...DEFAULT,reduced:11},{...DEFAULT,duration:3},{...DEFAULT,family:'true'},{...DEFAULT,adult:1.2},{...DEFAULT,adult:'1'}])assert.equal(normalize(val),null);
 record='bad json';assert.equal(load(store),null);assert.equal(persist(null,DEFAULT),false);assert.equal(load(null),null);assert.equal(persist({setItem(){throw Error('quota')}},DEFAULT),false);
});
test('Aqua generated stylesheet matches source and preserves conservative selector semantics',async()=>{
 const {build,prune}=await import('../scripts/compile-schwaketenbad-css.mjs');assert.equal(await build(),read('dist/schwaketenbad/app.css'));assert.match(prune('html[data-dr-finish=therme],html[data-dr-finish=schwak]{color:red}@media(max-width:500px){html[data-dr-finish=salon]{color:blue}html:is([data-dr-finish=salon],[data-dr-finish=schwak]){color:green}}'),/html\[data-dr-finish=schwak\]\{color:red\}.*html:is\(\[data-dr-finish=salon\],\[data-dr-finish=schwak\]\)\{color:green\}/s);assert.doesNotMatch(prune('html[data-dr-finish=therme]{color:red}'),/red/);
});
test('Aqua route and service worker use both versioned case-local assets; other routes unchanged',()=>{
 const html=read('dist/schwaketenbad/index.html'),sw=read('dist/schwaketenbad/sw.js');assert.match(html,/app\.css\?v=aqua-9/);assert.match(html,/visit\.js\?v=aqua-2/);assert.match(sw,/dr-schwaketenbad-aqua-10/);assert.match(sw,/app\.css\?v=aqua-9/);assert.match(sw,/visit\.js\?v=aqua-2/);assert.doesNotMatch(html,/dr-case-immersive\.css/);assert.doesNotMatch(read('dist/bodensee-therme/index.html'),/aqua-2/);assert.doesNotMatch(read('dist/index.html'),/aqua-2/);assert.doesNotMatch(read('dist/schwaketenbad/visit.js'),/fetch\(|XMLHttpRequest|sendBeacon/);
});
