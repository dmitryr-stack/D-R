'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { summarize, regressions, manualChecks, readOptions, commandCheck } = require('../scripts/eval-engine.cjs');
const check = (id, status, kind = 'automatic', required = true) => ({ id, status, kind, required });

test('mandatory failure and unrun checks block release; optional results do not inflate coverage', () => {
  const summary = summarize([check('test','PASS'), check('build','FAIL'), check('mobile','NOT RUN','manual'),check('extra','PASS','manual',false)]);
  assert.deepEqual(summary, { required:3, passed:1, failed:1, notRun:1, coverage:1/3, automaticGate:false, releaseGate:false });
});
test('successful automation does not mean release approved', () => {
  const pending = summarize([check('test','PASS'), check('review','NOT RUN','manual')]);
  assert.equal(pending.automaticGate,true); assert.equal(pending.releaseGate,false);
  assert.equal(summarize([check('test','PASS'),check('review','PASS','manual')]).releaseGate,true);
  assert.equal(summarize([]).releaseGate,false);
});
test('regression metric detects only previously passed checks now failing', () => {
  assert.equal(regressions(null,[]),null);
  assert.deepEqual(regressions([check('a','PASS'),check('b','NOT RUN'),check('c','PASS')],
    [check('a','FAIL'),check('b','FAIL'),check('c','NOT RUN'),check('d','FAIL')]), ['a']);
});
test('manual evidence is revision-bound and missing checks cannot pass', () => {
  const data = {revision:'rev',checks:{mobile:{status:'PASS',evidence:'device recording #1'}}};
  assert.throws(() => manualChecks(data,'other',true), /exact git revision/);
  assert.throws(() => manualChecks(data,'rev',false), /clean tracked/);
  assert.equal(manualChecks(data,'rev',true).filter(c=>c.status==='PASS').length,1);
  assert.equal(manualChecks(null,null,false).every(c=>c.status==='NOT RUN'),true);
  assert.throws(() => manualChecks({revision:'rev',checks:{mobile:{status:'PASS',evidence:''}}},'rev',true), /Invalid evidence/);
  assert.throws(() => manualChecks({revision:'rev',checks:{fake:{status:'PASS',evidence:'x'}}},'rev',true), /Unknown manual/);
});
test('runner writes evidence and distinguishes zero/nonzero/missing executables', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dr-eval-test-'));
  try {
    const ok=commandCheck(['good',process.execPath,['-e','console.log("proof")']],dir,dir);
    assert.equal(ok.status,'PASS'); assert.equal(ok.exitCode,0);
    assert.match(fs.readFileSync(path.join(dir,ok.evidence),'utf8'), /proof/);
    const bad=commandCheck(['bad',process.execPath,['-e','process.exit(7)']],dir,dir);
    assert.equal(bad.status,'FAIL'); assert.equal(bad.exitCode,7);
    const missing=commandCheck(['missing',path.join(dir,'not-an-executable'),[]],dir,dir);
    assert.equal(missing.status,'FAIL'); assert.equal(missing.error,'ENOENT');
    assert.ok(ok.durationMs>=0);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
test('CLI validates options', () => {
  assert.deepEqual(readOptions(['--release','--manual','proof.json','--baseline','prior.json']), {release:true,manual:'proof.json',baseline:'prior.json'});
  assert.throws(()=>readOptions(['--manual']),/Provide exactly one/);
  assert.throws(()=>readOptions(['--unknown']),/Unknown option/);
});
