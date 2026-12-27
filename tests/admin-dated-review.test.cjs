'use strict';
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
let dir,datedChange;
const root=path.join(__dirname,'..');
before(async()=>{
 dir=await fs.mkdtemp(path.join(os.tmpdir(),'dr-dated-qa-'));
 for(const [from,to] of [['admin-worker/index.js','index.mjs'],['admin-worker/history.mjs','history.mjs'],['admin-worker/flowdesk.mjs','flowdesk.mjs'],['dist/assets/pilot-workbench.mjs','pilot-model.mjs']])await fs.copyFile(path.join(root,from),path.join(dir,to));
 ({datedChange}=await import(pathToFileURL(path.join(dir,'index.mjs')).href));
});
after(async()=>{if(dir)await fs.rm(dir,{recursive:true,force:true})});
const dateAt=(start,offset)=>{const d=new Date(start+'T12:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)};
const records=(start,n,note='Historischer Hinweis')=>Object.fromEntries(Array.from({length:n},(_,i)=>[dateAt(start,i),{note}]));
const change=(base,date,note='Neuer Hinweis',today='2026-12-27')=>datedChange('salon',base,{mode:'dated-save',date,note},today);
test('Claude: 200 past dates do not block a future date, and history stays intact',()=>{
 const old={dated:records('2025-01-01',200),price:45};
 const result=change(old,'2027-01-01');
 assert.ok(!result.error);assert.equal(Object.keys(result.data.dated).length,201);assert.equal(result.data.price,45);
 assert.deepEqual(Object.fromEntries(Object.entries(result.data.dated).filter(([date])=>date<'2026-12-27')),old.dated);
 assert.equal(Object.keys(old.dated).length,200);assert.equal(result.data.dated['2027-01-01'].note,'Neuer Hinweis');
});
test('Claude: 200 upcoming days are capped separately; existing dates remain editable',()=>{
 const base={dated:records('2026-12-27',200)};
 assert.equal(change(base,'2028-01-01').error,'date-limit');
 assert.ok(!change(base,'2026-12-27','Edit').error);
 assert.ok(!change(base,'2026-12-26','Past note').error);
 const reset=datedChange('salon',base,{mode:'dated-reset',date:'2026-12-27'},'2026-12-27');
 assert.equal(Object.keys(reset.data.dated).length,199);
 assert.ok(!change(reset.data,'2028-01-01').error);
});
test('Claude: browser CRLF is normalized before the 350-character limit',()=>{
 const note='a'.repeat(175)+'\r\n'+'b'.repeat(174);
 assert.equal(note.length,351);
 const result=change({},'2027-01-01',note);
 assert.equal(result.data.dated['2027-01-01'].note.length,350);
 assert.equal(result.data.dated['2027-01-01'].note.includes('\r'),false);
 assert.equal(change({},'2027-01-01','a'.repeat(351)).error,true);
});
test('Claude: storage guard rejects growth and never deletes historical records',()=>{
 const base={dated:records('2001-01-01',1600,'a'.repeat(350))};
 assert.equal(change(base,'2027-01-01').error,'storage-limit');
 assert.equal(Object.keys(base.dated).length,1600);
 const reset=datedChange('salon',base,{mode:'dated-reset',date:'2001-01-01'},'2026-12-27');
 assert.equal(Object.keys(reset.data.dated).length,1599);
 assert.equal(Object.keys(base.dated).length,1600);
});
