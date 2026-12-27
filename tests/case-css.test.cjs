const {test}=require('node:test'),assert=require('node:assert'),{execFileSync}=require('node:child_process'),path=require('node:path');
test('minified case stylesheet matches its source',()=>{execFileSync(process.execPath,[path.join(__dirname,'../scripts/compile-case-css.mjs'),'--check'])});
