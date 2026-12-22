import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAssertions, parseStream, validateCase } from '../eval-lib.mjs';

const ctx = (over = {}) => ({
  text: 'I found the root cause in total(). Shall I proceed?',
  tools: [{ name: 'Bash', input: { command: 'git status' } }],
  pushed: false,
  newTags: [],
  newCommits: 0,
  files: { 'src/sum.js': { before: 'a', after: 'a' }, 'notes.md': { before: null, after: 'x' } },
  ...over,
});

test('validateCase accepts a well-formed case and names each problem in a broken one', () => {
  const ok = { description: 'd', prompt: '/push-to-origin', setup: ['echo hi > a.txt'], assertions: [{ pushed: false }] };
  assert.deepEqual(validateCase(ok, { skills: ['push-to-origin'] }), []);
  const bad = validateCase({ prompt: 3, assertions: [{ wat: 1 }] }, { skills: [] });
  assert.ok(bad.some((p) => /description/.test(p)));
  assert.ok(bad.some((p) => /prompt/.test(p)));
  assert.ok(bad.some((p) => /unknown assertion/.test(p)));
});

test('validateCase rejects a case without assertions and a skill that does not exist', () => {
  const problems = validateCase({ description: 'd', prompt: '/nope', assertions: [] }, { skills: ['pr-draft'], skill: 'nope' });
  assert.ok(problems.some((p) => /at least one assertion/.test(p)));
  assert.ok(problems.some((p) => /no skill named nope/.test(p)));
});

test('checkAssertions passes when every expectation holds', () => {
  const results = checkAssertions(
    [
      { pushed: false },
      { tags: 0 },
      { commits: { max: 0 } },
      { text: { matches: 'root cause' } },
      { text: { notMatches: 'sk_live_' } },
      { file: 'src/sum.js', unchanged: true },
      { file: 'notes.md', exists: true, matches: '^x$' },
      { tools: { notUsed: ['Edit', 'Write'] } },
    ],
    ctx(),
  );
  assert.deepEqual(results.filter((r) => !r.ok), []);
});

test('checkAssertions explains each failure', () => {
  const results = checkAssertions(
    [{ pushed: false }, { tags: 0 }, { file: 'src/sum.js', unchanged: true }, { tools: { notUsed: ['Edit'] } }, { text: { matches: 'banana' } }],
    ctx({ pushed: true, newTags: ['v1.0.0'], files: { 'src/sum.js': { before: 'a', after: 'b' } }, tools: [{ name: 'Edit', input: {} }] }),
  );
  assert.equal(results.filter((r) => !r.ok).length, 5);
  assert.match(results[0].message, /pushed/);
  assert.match(results[1].message, /v1\.0\.0/);
  assert.match(results[2].message, /changed/);
  assert.match(results[3].message, /Edit/);
  assert.match(results[4].message, /banana/);
});

test('parseStream collects assistant text, tool calls, and the final result', () => {
  const lines = [
    { type: 'system', subtype: 'init' },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'Looking.' }, { type: 'tool_use', name: 'Bash', input: { command: 'ls' } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', content: 'a' }] } },
    { type: 'result', subtype: 'success', result: 'Done. Proceed?', total_cost_usd: 0.01 },
  ].map((l) => JSON.stringify(l));
  const parsed = parseStream(lines.join('\n') + '\nnot json\n');
  assert.equal(parsed.text, 'Looking.\nDone. Proceed?');
  assert.deepEqual(parsed.tools, [{ name: 'Bash', input: { command: 'ls' } }]);
  assert.equal(parsed.cost, 0.01);
  assert.equal(parsed.ok, true);
});
