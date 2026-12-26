'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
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
  assert.throws(() => manualChecks(data,'rev',false), /clean worktree/);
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


test('regression command cannot PASS a skipped, todo or missing TAP test result', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dr-eval-tap-'));
  try {
    const testFile=path.join(dir,'sample.test.cjs');
    const run=source=>{fs.writeFileSync(testFile,source);return commandCheck(['regression-tests',process.execPath,['--test','--test-reporter=tap',testFile]],dir,dir);};
    const complete=run('const t=require("node:test"); t("real",()=>{});');
    assert.equal(complete.status,'PASS',JSON.stringify(complete)+' '+fs.readFileSync(path.join(dir,complete.evidence),'utf8').slice(0,2000)); assert.equal(complete.testPass,1);
    const skipped=run('const t=require("node:test"); t.skip("skip",()=>{});');
    assert.equal(skipped.exitCode,0); assert.equal(skipped.status,'FAIL'); assert.equal(skipped.testSkipped,1);
    const todo=run('const t=require("node:test"); t.todo("todo");');
    assert.equal(todo.exitCode,0); assert.equal(todo.status,'FAIL'); assert.equal(todo.testTodo,1);
    const absent=commandCheck(['regression-tests',process.execPath,['-e','console.log("no report")']],dir,dir);
    assert.equal(absent.status,'FAIL'); assert.equal(absent.error,'INCOMPLETE_TEST_EVIDENCE');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('CLI rejects revision-bound evidence if untracked inputs exist', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dr-eval-git-'));
  try {
    const repo=path.join(dir,'repo');fs.mkdirSync(path.join(repo,'scripts'),{recursive:true});fs.mkdirSync(path.join(repo,'tests'));
    fs.copyFileSync(path.resolve(__dirname,'../scripts/eval-engine.cjs'),path.join(repo,'scripts/eval-engine.cjs'));
    const git=args=>{const r=spawnSync('git',args,{cwd:repo,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
    git(['init','-q']);git(['add','.']);git(['-c','user.name=Eval Fixture','-c','user.email=qa@invalid.example','commit','-qm','fixture']);
    const proof=path.join(dir,'review.json');fs.writeFileSync(proof,JSON.stringify({revision:git(['rev-parse','HEAD']),checks:{}}));
    fs.writeFileSync(path.join(repo,'tests','untracked.test.cjs'),'// not in the reviewed revision');
    const result=spawnSync(process.execPath,['scripts/eval-engine.cjs','--release','--manual',proof],{cwd:repo,encoding:'utf8'});
    assert.equal(result.status,1);assert.match(result.stderr,/clean worktree and exact git revision/);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('release also blocks if a build changes reviewed tracked inputs', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dr-eval-mutate-'));
  try {
    const repo=path.join(dir,'repo');fs.mkdirSync(path.join(repo,'scripts'),{recursive:true});fs.mkdirSync(path.join(repo,'tests'));
    fs.copyFileSync(path.resolve(__dirname,'../scripts/eval-engine.cjs'),path.join(repo,'scripts/eval-engine.cjs'));
    fs.writeFileSync(path.join(repo,'scripts','build-admin.mjs'), 'import {appendFileSync} from "node:fs"; appendFileSync("tests/sample.test.cjs", "\\n// changed during build\\n");');
    for (const name of ['check-budgets','build-preview','prepare-mobile']) fs.writeFileSync(path.join(repo,'scripts',name+'.mjs'),'// synthetic check');
    fs.writeFileSync(path.join(repo,'tests','sample.test.cjs'),'const t=require("node:test"); t("real",()=>{});');
    fs.writeFileSync(path.join(repo,'tests','check-project-paths.py'),'// synthetic path check (executed with Node in this fixture)');
    const git=args=>{const r=spawnSync('git',args,{cwd:repo,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
    git(['init','-q']);git(['add','.']);git(['-c','user.name=Eval Fixture','-c','user.email=qa@invalid.example','commit','-qm','fixture']);
    const proof=path.join(dir,'review.json');const checks=Object.fromEntries(['mobile','browser','security','review'].map(k=>[k,{status:'PASS',evidence:'synthetic only'}]));
    fs.writeFileSync(proof,JSON.stringify({revision:git(['rev-parse','HEAD']),checks}));
    const result=spawnSync(process.execPath,['scripts/eval-engine.cjs','--release','--manual',proof],{cwd:repo,encoding:'utf8',env:{...process.env,PYTHON:process.execPath}});
    assert.equal(result.status,2,result.stdout+' '+result.stderr);assert.match(result.stdout,/Automatic checks: PASS/);assert.match(result.stdout,/Release gate .*: BLOCKED/);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
