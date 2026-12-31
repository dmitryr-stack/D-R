'use strict';
// CI must run this repository's own node test suite, not only CSS, Eval Engine and team checks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const quality = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'quality.yml'), 'utf8');

test('quality workflow runs npm test (build plus tests/*.test.cjs)', () => {
  assert.match(quality, /^\s+run: npm test\s*$/m);
});

test('quality workflow keeps read-only permissions and does not persist credentials', () => {
  assert.match(quality, /permissions:\n  contents: read\n/);
  assert.match(quality, /persist-credentials: false/);
});
