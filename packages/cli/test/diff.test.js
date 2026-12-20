import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unifiedDiff } from '../src/diff.js';

const labels = { oldLabel: 'old', newLabel: 'new' };

test('equal texts give an empty diff, also across CRLF', () => {
  assert.equal(unifiedDiff('a\nb\n', 'a\nb\n', labels), '');
  assert.equal(unifiedDiff('a\r\nb\r\n', 'a\nb\n', labels), '');
});

test('one changed line gives one hunk', () => {
  assert.equal(
    unifiedDiff('a\nb\nc\n', 'a\nB\nc\n', labels),
    ['--- old', '+++ new', '@@ -1,3 +1,3 @@', ' a', '-b', '+B', ' c', ''].join('\n'),
  );
});

test('distant changes give separate hunks with 3 context lines', () => {
  const lines = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`);
  const changed = [...lines];
  changed[1] = 'LINE 2';
  changed[17] = 'LINE 18';
  const out = unifiedDiff(lines.join('\n') + '\n', changed.join('\n') + '\n', labels);
  assert.equal(out.match(/^@@/gm).length, 2);
  assert.match(out, /^@@ -1,5 \+1,5 @@$/m);
  assert.match(out, /^@@ -15,6 \+15,6 @@$/m);
});

test('a file added from nothing shows every line as added', () => {
  assert.equal(unifiedDiff('', 'x\ny\n', labels), ['--- old', '+++ new', '@@ -0,0 +1,2 @@', '+x', '+y', ''].join('\n'));
});
