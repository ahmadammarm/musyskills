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

/** The front matter value of a key, read the way a YAML parser would for these simple cases. */
const yamlValue = (skill, key) => {
  const raw = new RegExp(`^${key}: (.*)$`, 'm').exec(skill)[1];
  if (raw.startsWith('"')) return JSON.parse(raw);
  if (raw.startsWith("'")) return raw.slice(1, -1).replaceAll("''", "'");
  return raw;
};

test('a description or hint that YAML would misread is quoted, so it reads back unchanged', () => {
  const risky = ['Note: this has a colon', 'Closes issue #12 for good', '[draft] notes', '"quoted" start', 'Ends with a colon:', "It's 'mixed' and \"both\": ok"];
  for (const text of risky) {
    const skill = buildSkill({ ...filled, description: text, hint: text });
    assert.equal(yamlValue(skill, 'description'), text, text);
    assert.equal(yamlValue(skill, 'argument-hint'), text, text);
    assert.match(yamlValue(skill, 'description'), /\S/);
  }
  assert.equal(yamlValue(buildSkill(filled), 'description'), filled.description);
  assert.match(buildSkill(filled), /^description: Write release notes/m, 'plain text stays unquoted');
  assert.deepEqual(formProblems({ ...filled, description: 'Note: a colon is fine now' }, new Set()), []);
});

test('a REFERENCE.md without ## Sources is flagged', () => {
  const problems = formProblems({ ...filled, reference: '# release-notes reference\n\nA table.' }, new Set());
  assert.ok(problems.some((p) => p.startsWith('REFERENCE.md')));
});
