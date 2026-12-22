// Turns the skill builder's form values into SKILL.md text, and checks the
// result with the CLI's own linter. Plain JavaScript so Node can test it.
import { lintSkill } from '../../../packages/cli/src/lint.js';

const LOCAL_LINE =
  "If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.";

/**
 * A front matter value that YAML reads back exactly: plain when that is safe,
 * otherwise quoted. Plain text breaks on ": ", " #", a trailing colon, or a
 * leading indicator such as [ or ".
 */
export function yamlScalar(text) {
  const plain = !/:\s|\s#|:$|^[-?:,[\]{}#&*!|>'"%@`]|^\s|\s$/.test(text);
  if (plain) return text;
  if (!/["\\]/.test(text)) return `"${text}"`;
  return `'${text.replaceAll("'", "''")}'`;
}

/** Non-empty lines, without a leading bullet or number. */
const lines = (text = '') =>
  text
    .split('\n')
    .map((l) => l.trim().replace(/^([-*]|\d+[.)])\s+/, ''))
    .filter(Boolean);

/**
 * @param {Record<string, string>} v form values: name, description, hint, category,
 *   purpose, trigger, preflight, workflow, rules, output
 */
export function buildSkill(v) {
  const name = (v.name ?? '').trim() || 'skill-name';
  const checks = lines(v.preflight).map((c, i) => `${i + 1}. ${c}`);
  return [
    '---',
    `name: ${name}`,
    `description: ${yamlScalar((v.description ?? '').trim().replace(/\s+/g, ' '))}`,
    `argument-hint: ${yamlScalar((v.hint ?? '').trim().replace(/\s+/g, ' '))}`,
    'metadata:',
    `  category: ${v.category}`,
    '---',
    '',
    `# ${name}`,
    '',
    '## Purpose',
    '',
    (v.purpose ?? '').trim(),
    '',
    '## Trigger',
    '',
    'Activate this skill when the user:',
    `- Runs the slash command \`/${name}\`.`,
    ...lines(v.trigger).map((p) => `- Says "${p.replace(/^"|"$/g, '')}".`),
    '',
    '## Pre-flight Checks',
    '',
    LOCAL_LINE,
    '',
    ...(checks.length ? ['Before doing anything, perform the following in order:', '', ...checks] : []),
    '',
    '## Workflow',
    '',
    (v.workflow ?? '').trim(),
    '',
    '## Rules',
    '',
    ...lines(v.rules).map((r) => `- ${r}`),
    '',
    '## Output Format',
    '',
    ...lines(v.output).map((o, i) => `${i + 1}. ${o}`),
    '',
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

/** The files the form produces: SKILL.md, plus REFERENCE.md when it was filled in. */
export function buildFiles(v) {
  const files = { 'SKILL.md': buildSkill(v) };
  if ((v.reference ?? '').trim()) files['REFERENCE.md'] = v.reference.trim() + '\n';
  return files;
}

/**
 * Every problem with the form's output, as "FILE: message" lines.
 * @param {Record<string, string>} v
 * @param {Set<string>} known names of existing skills, for slash command checks
 */
export function formProblems(v, known) {
  const name = (v.name ?? '').trim() || 'skill-name';
  const problems = lintSkill({ name, files: buildFiles(v) }, { knownSkills: new Set([...known, name]) }).map(
    (p) => `${p.file}: ${p.message}`,
  );
  if (!(v.name ?? '').trim()) problems.unshift('SKILL.md: name is empty');
  return problems;
}
