const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');
const html=readFileSync('dist/index.html','utf8'),js=readFileSync('dist/portfolio.js','utf8'),css=readFileSync('dist/assets/studio.css','utf8'),sw=readFileSync('dist/sw.js','utf8');
const ids=['schwak','therme','plan','salon','fresh','dance'],stages=ids.map(id=>'catalog'+id[0].toUpperCase()+id.slice(1));
test('mobile catalogue introduces six localized task outcomes without adding duplicate launch destinations',()=>{
 const T=runInNewContext(js.slice(0,js.indexOf('\n};')+3)+'\nT');
 for(const lang of ['de','en','ru'])for(const key of ['catalogTitle','catalogHint','catalogSearch','catalogSaved',...stages])assert.ok(T[lang][key]?.trim(),`${lang}/${key}`);
 assert.equal([...html.matchAll(/class="app-stage-tag"/g)].length,6);
 assert.equal([...html.matchAll(/class="[^"]*project-app[^"]*"/g)].length,6);
 assert.equal((html.match(/data-catalog-quick=/g)||[]).length,0); // one inline website toolbar, no duplicate quick buttons
 for(const stage of stages)assert.match(html,new RegExp(`data-t="${stage}"`));
 assert.ok(html.indexOf('class="catalog-head"')<html.indexOf('id="schwakProject"'));
});
test('gallery saves are keyboard-reachable native buttons sharing persistent state with workspace',()=>{
 assert.match(js,/cardSave\.type='button';cardSave\.className='catalog-save'/);
 assert.match(js,/cardSave\.onclick=toggleSaved/);
 assert.match(js,/saveButton\.onclick=\(\)=>\{toggleSaved\(\)/);
 assert.match(js,/cardSave\.setAttribute\('aria-pressed',String\(saved\.has\(id\)\)\)/);
 assert.match(js,/cardSave\.setAttribute\('aria-label',labels\.save/);
});
test('inline toolbar opens native search and saved filters, with restored focus',()=>{
 assert.match(js,/searchTrigger\.onclick=\(\)=>\{setFilter\('projects'\);searchInput\.value='';openSearch\(searchTrigger\)\}/);
 assert.match(js,/index\.hidden=!listMode/);assert.match(js,/card\.hidden=listMode/);
 assert.match(js,/searchReturn=trigger/);assert.match(js,/searchReturn\.focus\(\{preventScroll:true\}\)/);
 assert.doesNotMatch(html,/data-catalog-quick=/);
});
test('portfolio stage cache and native controls respect touch, reduced motion and forced colors',()=>{
 assert.match(css,/\.catalog-tools button,\.catalog-save\{[^}]*min-width:44px;min-height:44px/);
 assert.match(css,/\(prefers-reduced-motion:reduce\)\{\.catalog-save,\.catalog-tools button\{transition:none;transform:none/);
 assert.match(css,/\(forced-colors:active\)\{\.catalog-tools button,\.catalog-save\{border:1px solid ButtonText/);
 for(const asset of ['studio.css','portfolio.js','universal.css']){
  const url=[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1]).find(v=>v.includes(asset)&&v.includes('campaign203-graphite3'));
  assert.ok(url,asset);assert.ok(sw.includes(url),url);
 }
});
