const {test}=require('node:test'),assert=require('node:assert'),{execFileSync}=require('node:child_process'),path=require('node:path');
test('minified case stylesheet matches its source',()=>{execFileSync(process.execPath,[path.join(__dirname,'../scripts/compile-case-css.mjs'),'--check'])});
test('a comment between selectors does not add a space',async()=>{const {minify}=await import('../scripts/compile-case-css.mjs');assert.equal(minify('.a/*x*/.b {\n color: red; /* y */\n}'),'.a.b{color:red}\n')});
