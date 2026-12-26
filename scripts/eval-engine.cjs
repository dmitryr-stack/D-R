'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const ROOT = path.resolve(__dirname, '..');
const MANUAL = [
  ['mobile', 'Physical iPhone / Android: 9:16, touch targets, navigation, no clipped controls'],
  ['browser', 'Browser smoke: six public case routes, offline behavior, locales, owner preview isolation'],
  ['security', 'Independent private-host ingress, live auth, migration ledger and data isolation (no production mutations)'],
  ['review', 'Independent review at this exact revision, with evidence; owner release approval']
];
const STATUSES = new Set(['PASS', 'FAIL', 'NOT RUN']);

function summarize(checks) {
  const required = checks.filter(c => c.required);
  const automatic = required.filter(c => c.kind === 'automatic');
  const passed = required.filter(c => c.status === 'PASS').length;
  return { required: required.length, passed,
    failed: required.filter(c => c.status === 'FAIL').length,
    notRun: required.filter(c => c.status === 'NOT RUN').length,
    coverage: required.length ? passed / required.length : 0,
    automaticGate: automatic.length > 0 && automatic.every(c => c.status === 'PASS'),
    releaseGate: required.length > 0 && required.every(c => c.status === 'PASS') };
}

function regressions(previous, current) {
  if (!previous) return null;
  const before = new Map(previous.map(c => [c.id, c.status]));
  return current.filter(c => before.get(c.id) === 'PASS' && c.status === 'FAIL').map(c => c.id);
}

function manualChecks(input, revision, clean) {
  if (input && (!revision || !clean || input.revision !== revision))
    throw new Error('Manual evidence requires a clean worktree and exact git revision');
  const values = input?.checks || {};
  for (const id of Object.keys(values))
    if (!MANUAL.some(([known]) => id === known)) throw new Error('Unknown manual check: ' + id);
  return MANUAL.map(([id, description]) => {
    const record = values[id] || { status: 'NOT RUN', evidence: 'No evidence submitted' };
    if (!STATUSES.has(record.status) || typeof record.evidence !== 'string' || !record.evidence.trim())
      throw new Error('Invalid evidence for ' + id);
    return { id, description, required: true, kind: 'manual', status: record.status,
      evidence: record.evidence, verification: 'declared by reviewer; not automatically verified' };
  });
}

function steps(root) {
  const node = process.execPath;
  const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const tests = fs.readdirSync(path.join(root, 'tests')).filter(x => x.endsWith('.test.cjs')).sort()
    .map(x => path.join('tests', x));
  if (!tests.length) throw new Error('No regression tests found');
  return [
    ['build-admin', node, ['scripts/build-admin.mjs']],
    ['regression-tests', node, ['--test', '--test-reporter=tap', ...tests]],
    ['project-paths', python, ['tests/check-project-paths.py']],
    ['size-budgets', node, ['scripts/check-budgets.mjs']],
    ['build-preview', node, ['scripts/build-preview.mjs']],
    ['prepare-mobile', node, ['scripts/prepare-mobile.mjs']]
  ];
}

function commandCheck(step, directory, root) {
  const [id, executable, args] = step;
  const start = performance.now();
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // A standalone TAP run must not inherit Node's nested test-worker state.
  const result = spawnSync(executable, args, { cwd: root, env, encoding: 'utf8',
    timeout: 10 * 60 * 1000, maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  const durationMs = Math.round(performance.now() - start);
  const log = path.join(directory, id + '.log');
  const output = (result.stdout || '') + '\n' + (result.stderr || '');
  fs.writeFileSync(log, output + (result.error ? '\n' + result.error.message : ''), { mode: 0o600 });
  if (process.env.GITHUB_ACTIONS === 'true') console.log('\n=== ' + id + ' ===\n' + output);
  const count = key => {
    const matches = [...(result.stdout || '').matchAll(new RegExp('^# ' + key + ' (\\d+)\\s*$', 'gm'))];
    return matches.length ? Number(matches.at(-1)[1]) : null;
  };
  const testCounts = id === 'regression-tests' ? { tests: count('tests'), testPass: count('pass'),
    testFail: count('fail'), testSkipped: count('skipped'), testTodo: count('todo'), testCancelled: count('cancelled') } : null;
  const completeTests = !testCounts || (testCounts.tests > 0 && testCounts.testPass === testCounts.tests &&
    testCounts.testFail === 0 && testCounts.testSkipped === 0 && testCounts.testTodo === 0 && testCounts.testCancelled === 0);
  return { id, kind: 'automatic', required: true, status: result.status === 0 && !result.error && completeTests ? 'PASS' : 'FAIL',
    durationMs, exitCode: result.status, signal: result.signal || null,
    error: result.error?.code || (!completeTests ? 'INCOMPLETE_TEST_EVIDENCE' : null), evidence: path.basename(log),
    ...(testCounts || {}) };
}

function git(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

function readOptions(args) {
  const result = { release: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--release') result.release = true;
    else if (['--manual', '--baseline'].includes(args[i])) {
      const key = args[i].slice(2);
      if (!args[i+1] || args[i+1].startsWith('--') || result[key]) throw new Error('Provide exactly one file for --' + key);
      result[key] = args[++i];
    } else throw new Error('Unknown option: ' + args[i]);
  }
  return result;
}

function main() {
  const options = readOptions(process.argv.slice(2));
  const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  const revision = git(['rev-parse', 'HEAD']);
  const clean = git(['status', '--porcelain', '--untracked-files=all']) === '';
  const manual = manualChecks(options.manual ? readJson(options.manual) : null, revision, clean);
  const baseline = options.baseline ? readJson(options.baseline) : null;
  if (baseline && (baseline.schemaVersion !== 1 || !Array.isArray(baseline.checks)))
    throw new Error('Unsupported baseline report');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'dr-eval-'));
  const startedAt = new Date().toISOString();
  const automatic = steps(ROOT).map(step => commandCheck(step, directory, ROOT));
  const checks = [...automatic, ...manual];
  const cleanAfter = git(['status', '--porcelain', '--untracked-files=all']) === '';
  const revisionStable = Boolean(revision) && git(['rev-parse', 'HEAD']) === revision;
  const summary = summarize(checks);
  summary.releaseGate = summary.releaseGate && clean && cleanAfter && revisionStable;
  const report = { schemaVersion: 1, revision, cleanWorktreeBeforeRun: clean, cleanWorktreeAfterRun: cleanAfter, revisionStable, startedAt,
    finishedAt: new Date().toISOString(), checks, summary,
    metrics: { automaticDurationMs: automatic.reduce((sum,c) => sum + c.durationMs, 0),
      regressions: regressions(baseline?.checks, checks), baselineRevision: baseline?.revision || null,
      reworkCycles: null, cost: null } };
  const reportPath = path.join(directory, 'report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  const lines = ['## D | R Eval Engine v1', 'Revision: ' + (revision || 'unknown'),
    '| Check | Result | Duration |', '|---|---|---:|',
    ...checks.map(c => '| ' + c.id + ' | ' + c.status + ' | ' + (c.durationMs == null ? '—' : c.durationMs + ' ms') + ' |'),
    '', 'Automatic checks: ' + (summary.automaticGate ? 'PASS' : 'FAIL'),
    'Release gate (includes reviewer-declared checks): ' + (summary.releaseGate ? 'PASS' : 'BLOCKED'),
    'Regression tests: ' + (checks.find(c => c.id === 'regression-tests')?.tests ?? 'unknown'),
    'Automatic duration: ' + report.metrics.automaticDurationMs + ' ms',
    'Report: ' + reportPath];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  if (!summary.automaticGate) return 1;
  if (options.release && !summary.releaseGate) return 2;
  return 0;
}

module.exports = { summarize, regressions, manualChecks, readOptions, commandCheck };
if (require.main === module) {
  try { process.exitCode = main(); }
  catch (error) { console.error('Eval error:', error.message); process.exitCode = 1; }
}
