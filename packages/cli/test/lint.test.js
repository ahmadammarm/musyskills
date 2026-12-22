import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintSkill, parseFrontmatter } from '../src/lint.js';

const valid = (name, { category = 'development', extra = '' } = {}) => `---
name: ${name}
description: A demo skill used in tests.
argument-hint: <anything>
metadata:
  category: ${category}
---

# ${name}

## Purpose

Demo.

## Trigger

- Runs the slash command \`/${name}\`.

## Pre-flight Checks

If a \`SKILL.local.md\` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

1. Check things.
${extra}
## Workflow

Do things.

## Rules

- Never break things.

## Output Format

A report.
`;

const lint = (files, name = 'demo', known = [name]) => lintSkill({ name, files }, { knownSkills: new Set(known) });
const messages = (problems) => problems.map((p) => p.message);

test('valid skill has no problems', () => {
  assert.deepEqual(lint({ 'SKILL.md': valid('demo') }), []);
});

test('CRLF line endings are accepted', () => {
  assert.deepEqual(lint({ 'SKILL.md': valid('demo').replace(/\n/g, '\r\n') }), []);
});

test('parseFrontmatter reads one nested level and strips quotes', () => {
  assert.deepEqual(parseFrontmatter('---\nname: a\nmetadata:\n  category: product\n  version: "1.0"\n---\n'), {
    name: 'a',
    metadata: { category: 'product', version: '1.0' },
  });
});

test('parseFrontmatter returns null without frontmatter', () => {
  assert.equal(parseFrontmatter('# no frontmatter\n'), null);
});

test('missing category is reported', () => {
  const text = valid('demo').replace('metadata:\n  category: development\n', '');
  assert.ok(messages(lint({ 'SKILL.md': text })).some((m) => /metadata\.category/.test(m)));
});

test('unknown category is reported', () => {
  const problems = messages(lint({ 'SKILL.md': valid('demo', { category: 'sales' }) }));
  assert.ok(problems.some((m) => /must be one of development, marketing, product, support/.test(m)), problems.join('\n'));
});

test('bad name format is reported', () => {
  const problems = messages(lint({ 'SKILL.md': valid('Demo_1') }, 'Demo_1'));
  assert.ok(problems.some((m) => /name/.test(m)));
});

test('name must equal the folder name', () => {
  const problems = messages(lint({ 'SKILL.md': valid('other') }, 'demo', ['demo', 'other']));
  assert.ok(problems.some((m) => /must equal folder name/.test(m)));
});

test('missing section is reported', () => {
  const text = valid('demo').replace('## Rules\n', '');
  assert.ok(messages(lint({ 'SKILL.md': text })).includes('missing section "## Rules"'));
});

test('unknown slash command in SKILL.md is reported', () => {
  const text = valid('demo', { extra: '2. Then run `/nope`.\n' });
  assert.ok(messages(lint({ 'SKILL.md': text })).some((m) => /\/nope/.test(m)));
});

test('reference files may quote URL paths and HTTP headers', () => {
  const files = {
    'SKILL.md': valid('demo', { extra: '2. Read `REFERENCE.md`.\n' }),
    'REFERENCE.md': '# demo reference\n\nCheck the User-Agent header and that `/admin` and `/tmp` are protected.\n\n## Sources\n',
  };
  assert.deepEqual(lint(files), []);
});

test('a User-Agent header in SKILL.md is not an agent reference', () => {
  const text = valid('demo', { extra: '2. Log the user-agent header.\n' });
  assert.deepEqual(lint({ 'SKILL.md': text }), []);
});

test('agent references are reported', () => {
  const text = valid('demo', { extra: '2. Ask the code-reviewer-agent.\n' });
  assert.ok(messages(lint({ 'SKILL.md': text })).some((m) => /code-reviewer-agent/.test(m)));
});

test('orphan supporting file is reported', () => {
  const problems = lint({ 'SKILL.md': valid('demo'), 'NOTES.md': '# notes\n' });
  assert.ok(problems.some((p) => p.file === 'NOTES.md' && /not referenced from SKILL\.md/.test(p.message)));
});

test('REFERENCE.md named in backticks passes and needs a Sources section', () => {
  const skill = valid('demo', { extra: '2. Read `REFERENCE.md`.\n' });
  const without = lint({ 'SKILL.md': skill, 'REFERENCE.md': '# demo reference\n' });
  assert.ok(without.some((p) => p.file === 'REFERENCE.md' && p.message === 'missing section "## Sources"'));
  assert.deepEqual(lint({ 'SKILL.md': skill, 'REFERENCE.md': '# demo reference\n\n## Sources\n' }), []);
});

test('broken markdown link is reported', () => {
  const text = valid('demo', { extra: '2. See [the reference](REFERENCE.md).\n' });
  assert.ok(messages(lint({ 'SKILL.md': text })).includes('links to REFERENCE.md, which does not exist'));
});

test('backtick mention of a project file is not a link', () => {
  const text = valid('demo', { extra: '2. Read `CHANGELOG.md` in the project.\n' });
  assert.deepEqual(lint({ 'SKILL.md': text }), []);
});

test('SKILL.local.md is ignored', () => {
  assert.deepEqual(lint({ 'SKILL.md': valid('demo'), 'SKILL.local.md': '# local rules\n' }), []);
});

test('missing SKILL.md is reported', () => {
  assert.deepEqual(lint({}), [{ file: 'SKILL.md', message: 'missing SKILL.md' }]);
});

test('missing SKILL.local.md instruction is reported', () => {
  const text = valid('demo').replace(/^If a `SKILL\.local\.md`.*\n\n/m, '');
  assert.ok(messages(lint({ 'SKILL.md': text })).includes('does not tell the agent to read SKILL.local.md'));
});
