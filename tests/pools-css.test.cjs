const test=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
test('minified pools stylesheet matches its readable source',()=>{execFileSync(process.execPath,[path.join(__dirname,'../scripts/compile-pools-css.mjs'),'--check'])});
test('minifier keeps selectors, strings and calc spacing intact',async()=>{const {minify}=await import('../scripts/compile-pools-css.mjs');
 assert.equal(minify('.a/*x*/.b {\n color: red; /* y */\n}'),'.a.b{color:red}\n');
 assert.equal(minify('.a :hover{width:calc(1px + 2px);content:"a ; b"}'),'.a :hover{width:calc(1px + 2px);content:"a ; b"}\n');});
