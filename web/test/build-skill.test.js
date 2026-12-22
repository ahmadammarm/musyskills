import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSkill, formProblems } from '../src/lib/build-skill.js';
import { lintSkill } from '../../packages/cli/src/lint.js';

const filled = {
  name: 'release-notes',
  description: 'Write release notes from the changelog. Use when the user says "write release notes."',
  hint: '<version>',
  category: 'marketing',
  purpose: 'Turn changelog entries into release notes.',
  trigger: 'write release notes\n- draft the notes',
  preflight: 'Find the changelog.\n2. Pick the version.',
  workflow: '### Step 1: Read\n- Read the changelog.',
  rules: 'Never publish.',
  output: 'The notes.\nThe file path.',
  reference: '',
};

test('a filled-in form produces a SKILL.md that passes the linter', () => {
  const skill = buildSkill(filled);
  assert.deepEqual(lintSkill({ name: 'release-notes', files: { 'SKILL.md': skill } }, { knownSkills: new Set(['release-notes']) }), []);
  assert.match(skill, /^- Runs the slash command `\/release-notes`\.$/m);
  assert.match(skill, /^- Says "draft the notes"\.$/m);
  assert.match(skill, /^2\. Pick the version\.$/m);
  assert.match(skill, /^ {2}category: marketing$/m);
});

test('an empty form names every missing part', () => {
  const problems = formProblems({ ...filled, name: '', description: '', hint: '' }, new Set());
  assert.ok(problems.some((p) => p.includes('name is empty')));
  assert.ok(problems.some((p) => p.includes('description')));
});

test('a description with ": " is flagged, because it breaks the front matter', () => {
  const problems = formProblems({ ...filled, description: 'Note: this breaks YAML' }, new Set());
  assert.ok(problems.some((p) => p.includes('": "')));
});

test('a REFERENCE.md without ## Sources is flagged', () => {
  const problems = formProblems({ ...filled, reference: '# release-notes reference\n\nA table.' }, new Set());
  assert.ok(problems.some((p) => p.startsWith('REFERENCE.md')));
});
