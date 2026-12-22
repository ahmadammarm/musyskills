import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { main, UsageError, pickFromList } from '../src/cli.js';
import { listSkills } from '../src/skills.js';
import { CATEGORIES } from '../src/lint.js';

let root, cwd, home, out;
const opts = (extra = {}) => ({ cwd, home, env: {}, log: (s = '') => out.push(String(s)), stdin: { isTTY: false }, ...extra });
const run = (...argv) => main(argv, opts());
/** Runs with a terminal that answers the questions in order. */
const runAsking = (answers, ...argv) => {
  const asked = [];
  const ask = async (q) => (asked.push(q), answers.shift() ?? '');
  return main(argv, opts({ ask })).then(() => asked);
};
const skillFile = (dir, name) => join(dir, name, 'SKILL.md');
const manifest = (dir) => JSON.parse(readFileSync(join(dir, '.musyskills.json'), 'utf8'));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'musyskills-'));
  cwd = join(root, 'project');
  home = join(root, 'home');
  mkdirSync(cwd);
  mkdirSync(home);
  out = [];
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('list shows every bundled skill', async () => {
  await run('list');
  const names = listSkills().map((s) => s.name);
  assert.ok(names.length >= 8);
  for (const n of names) assert.ok(out.some((l) => l.startsWith(n)), `missing ${n}`);
});

test('add defaults to claude in the project when nothing is detected', async () => {
  await run('add', 'pr-draft');
  const dir = join(cwd, '.claude', 'skills');
  assert.ok(existsSync(skillFile(dir, 'pr-draft')));
  assert.deepEqual(Object.keys(manifest(dir).skills), ['pr-draft']);
});

test('add detects tools from project markers', async () => {
  mkdirSync(join(cwd, '.cursor'));
  writeFileSync(join(cwd, 'AGENTS.md'), '');
  await run('add', 'release');
  assert.ok(existsSync(skillFile(join(cwd, '.cursor', 'skills'), 'release')));
  assert.ok(existsSync(skillFile(join(cwd, '.agents', 'skills'), 'release')));
  assert.ok(!existsSync(join(cwd, '.claude')));
});

test('codex and antigravity share one project folder', async () => {
  await run('add', 'pr-draft', '--tool', 'codex,antigravity');
  assert.equal(out.filter((l) => l.includes('installed pr-draft')).length, 1);
});

test('--global installs under the home directory', async () => {
  await run('add', '--all', '--global', '--tool', 'antigravity');
  const dir = join(home, '.gemini', 'config', 'skills');
  assert.equal(Object.keys(manifest(dir).skills).length, listSkills().length);
  assert.ok(!existsSync(join(cwd, '.agents')));
});

test('add skips a skill the user edited unless --force', async () => {
  await run('add', 'pr-draft');
  const file = skillFile(join(cwd, '.claude', 'skills'), 'pr-draft');
  appendFileSync(file, '\nmy local note\n');
  out = [];
  await run('add', 'pr-draft');
  assert.ok(out.some((l) => l.includes('skipped pr-draft') && l.includes('edited')));
  assert.match(readFileSync(file, 'utf8'), /my local note/);
  await run('add', 'pr-draft', '--force');
  assert.doesNotMatch(readFileSync(file, 'utf8'), /my local note/);
});

test('add never overwrites a skill musyskills did not install', async () => {
  const dir = join(cwd, '.claude', 'skills', 'pr-draft');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), 'mine');
  await run('add', 'pr-draft');
  assert.equal(readFileSync(join(dir, 'SKILL.md'), 'utf8'), 'mine');
  assert.ok(out.some((l) => l.includes('not installed by musyskills')));
});

test('update refreshes outdated skills and leaves others alone', async () => {
  await run('add', 'pr-draft', 'release');
  const dir = join(cwd, '.claude', 'skills');
  // Simulate an older install: content and recorded hash both differ from the bundle.
  writeFileSync(skillFile(dir, 'pr-draft'), 'old version');
  const m = manifest(dir);
  const { hashDir } = await import('../src/skills.js');
  m.skills['pr-draft'].hash = hashDir(join(dir, 'pr-draft'));
  writeFileSync(join(dir, '.musyskills.json'), JSON.stringify(m));
  out = [];
  await run('update');
  assert.ok(out.some((l) => l.includes('updated pr-draft')));
  assert.ok(out.some((l) => l.includes('unchanged release')));
  assert.notEqual(readFileSync(skillFile(dir, 'pr-draft'), 'utf8'), 'old version');
});

test('remove deletes only skills musyskills installed', async () => {
  await run('add', 'pr-draft');
  const dir = join(cwd, '.claude', 'skills');
  mkdirSync(join(dir, 'mine'));
  writeFileSync(join(dir, 'mine', 'SKILL.md'), 'x');
  await run('remove', 'pr-draft', 'mine');
  assert.ok(!existsSync(join(dir, 'pr-draft')));
  assert.ok(existsSync(join(dir, 'mine')));
  assert.ok(!existsSync(join(dir, '.musyskills.json')), 'empty manifest is removed');
});

test('doctor reports installed skills and their state', async () => {
  await run('add', 'pr-draft');
  appendFileSync(skillFile(join(cwd, '.claude', 'skills'), 'pr-draft'), 'edit');
  out = [];
  await run('doctor');
  assert.ok(out.some((l) => l.includes('pr-draft: modified')));
});

test('unknown skill, tool, and command are usage errors', async () => {
  await assert.rejects(run('add', 'nope'), UsageError);
  await assert.rejects(run('add', 'pr-draft', '--tool', 'vim'), UsageError);
  await assert.rejects(run('frobnicate'), UsageError);
  await assert.rejects(run('add'), UsageError);
});

test('global claude install asks about profiles and defaults to ~/.claude on "no"', async () => {
  const asked = await runAsking(['n'], 'add', 'pr-draft', '--global', '--tool', 'claude');
  assert.match(asked[0], /more than the default Claude/);
  assert.ok(existsSync(skillFile(join(home, '.claude', 'skills'), 'pr-draft')));
});

test('answering yes picks profiles by number or by name after claude-', async () => {
  mkdirSync(join(home, '.claude'));
  mkdirSync(join(home, '.claude-personal'));
  mkdirSync(join(home, '.claude-work'));
  writeFileSync(join(home, '.claude.json'), '{}'); // a file, not a profile
  const asked = await runAsking(['y', '3, personal'], 'add', 'pr-draft', '--global', '--tool', 'claude');
  assert.equal(asked[1], 'claude-');
  assert.ok(out.some((l) => l.includes('1) claude ')));
  assert.ok(!out.some((l) => l.includes('claude.json')));
  assert.ok(existsSync(skillFile(join(home, '.claude-work', 'skills'), 'pr-draft')));
  assert.ok(existsSync(skillFile(join(home, '.claude-personal', 'skills'), 'pr-draft')));
  assert.ok(!existsSync(join(home, '.claude', 'skills')));
});

test('a bad answer is asked again', async () => {
  const asked = await runAsking(['yes', 'bad name!', 'work'], 'add', 'pr-draft', '--global', '--tool', 'claude');
  assert.equal(asked.filter((q) => q === 'claude-').length, 2);
  assert.ok(existsSync(skillFile(join(home, '.claude-work', 'skills'), 'pr-draft')));
  assert.ok(out.some((l) => l.includes('does not exist yet')));
});

test('project installs never ask about profiles', async () => {
  const asked = await runAsking([], 'add', 'pr-draft', '--tool', 'claude');
  assert.deepEqual(asked, []);
});

test('--profile installs into several profiles without asking', async () => {
  const asked = await runAsking([], 'add', 'release', '--global', '--profile', 'work,claude-personal', '-p', 'default');
  assert.deepEqual(asked, []);
  for (const p of ['.claude-work', '.claude-personal', '.claude']) {
    assert.ok(existsSync(skillFile(join(home, p, 'skills'), 'release')), p);
  }
});

test('--profile needs --global and claude', async () => {
  await assert.rejects(run('add', 'pr-draft', '--profile', 'work'), /only works with --global/);
  await assert.rejects(run('add', 'pr-draft', '-g', '--tool', 'cursor', '--profile', 'work'), /for Claude Code/);
  await assert.rejects(run('add', 'pr-draft', '-g', '--profile', '../x'), UsageError);
});

test('CLAUDE_CONFIG_DIR is used without asking', async () => {
  const dir = join(root, 'custom-claude');
  const asked = [];
  await main(['add', 'pr-draft', '--global', '--tool', 'claude'], opts({ env: { CLAUDE_CONFIG_DIR: dir }, ask: async (q) => (asked.push(q), '') }));
  assert.deepEqual(asked, []);
  assert.ok(existsSync(skillFile(join(dir, 'skills'), 'pr-draft')));
});

test('update and doctor cover every Claude profile', async () => {
  await run('add', 'pr-draft', '--global', '--profile', 'work');
  await run('add', 'release', '--global', '--profile', 'default');
  out = [];
  await run('update', '--global');
  assert.ok(out.some((l) => l.includes('(claude-work)')));
  assert.ok(out.some((l) => l.includes('(claude)')));
  out = [];
  await run('doctor', '--global');
  assert.ok(out.some((l) => l.startsWith('Claude profiles: claude, claude-work')));
  assert.ok(out.some((l) => l.includes('pr-draft: current')));
});

test('a home with only ~/.claude-work counts as Claude Code', async () => {
  mkdirSync(join(home, '.claude-work'));
  await runAsking(['y', '1'], 'add', 'pr-draft', '--global');
  assert.ok(existsSync(skillFile(join(home, '.claude-work', 'skills'), 'pr-draft')));
});

test('bin prints help and exits 2 on usage errors', () => {
  const bin = fileURLToPath(new URL('../bin/musyskills.js', import.meta.url));
  const help = spawnSync(process.execPath, [bin, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);
  const bad = spawnSync(process.execPath, [bin, 'add', 'nope'], { encoding: 'utf8', cwd });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /Unknown skill/);
});

// --- Authoring: lint and new -------------------------------------------------

const validSkill = (name, extra = '') => `---
name: ${name}
description: A demo skill used in tests.
argument-hint: <anything>
metadata:
  category: development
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
const writeSkill = (dir, name, text = validSkill(name)) => {
  mkdirSync(join(dir, name), { recursive: true });
  writeFileSync(join(dir, name, 'SKILL.md'), text);
};

test('lint passes a valid skill folder', async () => {
  writeSkill(cwd, 'demo');
  await run('lint', 'demo');
  assert.ok(out.includes('OK: 1 skill checked.'), out.join('\n'));
});

test('lint checks every skill folder below a path', async () => {
  writeSkill(join(cwd, 'skills'), 'one');
  writeSkill(join(cwd, 'skills'), 'two');
  await run('lint', 'skills');
  assert.ok(out.includes('OK: 2 skills checked.'), out.join('\n'));
});

test('lint reports problems and fails', async () => {
  writeSkill(cwd, 'demo', validSkill('demo').replace('## Rules\n', ''));
  await assert.rejects(run('lint', 'demo'), /1 problem/);
  assert.ok(out.some((l) => l.includes('demo/SKILL.md: missing section "## Rules"')), out.join('\n'));
});

test('lint lets slash commands name bundled skills', async () => {
  writeSkill(cwd, 'demo', validSkill('demo', '2. Then run `/pr-draft`.\n'));
  await run('lint', 'demo');
  assert.ok(out.includes('OK: 1 skill checked.'), out.join('\n'));
});

test('lint with no skills is a usage error', async () => {
  mkdirSync(join(cwd, 'empty'));
  await assert.rejects(run('lint', 'empty'), UsageError);
});

test('new scaffolds a skill that passes lint', async () => {
  await run('new', 'my-skill');
  const text = readFileSync(join(cwd, 'my-skill', 'SKILL.md'), 'utf8');
  assert.match(text, /^name: my-skill$/m);
  assert.match(text, /^  category: development$/m);
  out = [];
  await run('lint', 'my-skill');
  assert.ok(out.includes('OK: 1 skill checked.'), out.join('\n'));
});

test('new --reference --category marketing also passes lint', async () => {
  await run('new', 'launch-post', '--reference', '--category', 'marketing');
  const text = readFileSync(join(cwd, 'launch-post', 'SKILL.md'), 'utf8');
  assert.ok(existsSync(join(cwd, 'launch-post', 'REFERENCE.md')));
  assert.match(text, /`REFERENCE\.md`/);
  assert.match(text, /^  category: marketing$/m);
  out = [];
  await run('lint', 'launch-post');
  assert.ok(out.includes('OK: 1 skill checked.'), out.join('\n'));
});

test('new refuses bad names and existing folders', async () => {
  for (const name of ['My Skill', '../x', 'a--b']) {
    await assert.rejects(run('new', name), UsageError, name);
  }
  assert.deepEqual(readdirSync(cwd), []);
  await run('new', 'dup');
  await assert.rejects(run('new', 'dup'), UsageError);
});

test('new rejects an unknown category', async () => {
  await assert.rejects(run('new', 'x', '--category', 'sales'), (e) => e instanceof UsageError && /development, marketing, product, support/.test(e.message));
  assert.deepEqual(readdirSync(cwd), []);
});

// --- Interactive picker and categories --------------------------------------

const fake = [
  { name: 'a', category: 'development' },
  { name: 'b', category: 'development' },
  { name: 'c', category: 'marketing' },
];
const names = (list) => list.map((s) => s.name);

test('pickFromList understands numbers, ranges, names, categories, all', () => {
  assert.deepEqual(names(pickFromList('1,3', fake)), ['a', 'c']);
  assert.deepEqual(names(pickFromList('1-2', fake)), ['a', 'b']);
  assert.deepEqual(names(pickFromList('c, a', fake)), ['a', 'c']);
  assert.deepEqual(names(pickFromList('marketing', fake)), ['c']);
  assert.deepEqual(names(pickFromList('all', fake)), ['a', 'b', 'c']);
  assert.deepEqual(pickFromList('', fake), []);
});

test('pickFromList rejects bad input', () => {
  for (const bad of ['9', '0', '3-1', 'zzz']) assert.throws(() => pickFromList(bad, fake), Error, bad);
});

test('add with no names asks which skills in a terminal', async () => {
  const asked = await runAsking(['1'], 'add');
  assert.ok(asked.some((q) => /Skills to install/.test(q)), asked.join('\n'));
  const first = listSkills().filter((s) => s.category === 'development').sort((x, y) => x.name.localeCompare(y.name))[0];
  assert.deepEqual(Object.keys(manifest(join(cwd, '.claude', 'skills')).skills), [first.name]);
});

test('a bad picker answer is asked again, then fails', async () => {
  await assert.rejects(runAsking(['9', 'zzz', '3-1'], 'add'), UsageError);
  assert.ok(!existsSync(join(cwd, '.claude')));
});

test('list shows the category', async () => {
  await run('list');
  assert.ok(out.some((l) => l.startsWith('pr-draft') && l.includes('development')), out.join('\n'));
});

// --- SKILL.local.md project rules ---------------------------------------------

const claudeDir = () => join(cwd, '.claude', 'skills');
const localFile = (name = 'pr-draft') => join(claudeDir(), name, 'SKILL.local.md');
/** Makes an installed skill look like an older, untouched install. */
const makeOutdated = async (name) => {
  const { hashDir } = await import('../src/skills.js');
  writeFileSync(skillFile(claudeDir(), name), 'old version');
  const m = manifest(claudeDir());
  m.skills[name].hash = hashDir(join(claudeDir(), name));
  writeFileSync(join(claudeDir(), '.musyskills.json'), JSON.stringify(m));
};

test('SKILL.local.md does not mark a skill modified', async () => {
  await run('add', 'pr-draft');
  writeFileSync(localFile(), 'Use our PR template.\n');
  out = [];
  await run('doctor');
  assert.ok(out.some((l) => l.includes('pr-draft: current')), out.join('\n'));
});

test('SKILL.local.md survives an update', async () => {
  await run('add', 'pr-draft');
  await makeOutdated('pr-draft');
  writeFileSync(localFile(), 'Use our PR template.\n');
  out = [];
  await run('update');
  assert.ok(out.some((l) => l.includes('updated pr-draft')), out.join('\n'));
  assert.notEqual(readFileSync(skillFile(claudeDir(), 'pr-draft'), 'utf8'), 'old version');
  assert.equal(readFileSync(localFile(), 'utf8'), 'Use our PR template.\n');
});

test('SKILL.local.md survives add --force on an edited skill', async () => {
  await run('add', 'pr-draft');
  writeFileSync(localFile(), 'Use our PR template.\n');
  appendFileSync(skillFile(claudeDir(), 'pr-draft'), '\nmy edit\n');
  await run('add', 'pr-draft', '--force');
  assert.doesNotMatch(readFileSync(skillFile(claudeDir(), 'pr-draft'), 'utf8'), /my edit/);
  assert.equal(readFileSync(localFile(), 'utf8'), 'Use our PR template.\n');
});

test('remove keeps a skill that has SKILL.local.md unless --force', async () => {
  await run('add', 'pr-draft');
  writeFileSync(localFile(), 'rules\n');
  out = [];
  await run('remove', 'pr-draft');
  assert.ok(existsSync(localFile()));
  assert.ok(out.some((l) => l.includes('skipped pr-draft: has SKILL.local.md')), out.join('\n'));
  await run('remove', 'pr-draft', '--force');
  assert.ok(!existsSync(join(claudeDir(), 'pr-draft')));
});

test('a folder with only SKILL.local.md counts as missing', async () => {
  mkdirSync(join(claudeDir(), 'pr-draft'), { recursive: true });
  writeFileSync(localFile(), 'team rules\n');
  await run('add', 'pr-draft');
  assert.ok(out.some((l) => l.includes('installed pr-draft')), out.join('\n'));
  assert.ok(existsSync(skillFile(claudeDir(), 'pr-draft')));
  assert.equal(readFileSync(localFile(), 'utf8'), 'team rules\n');
});

// --- Project config: musyskills.json ----------------------------------------------

const cliVersion = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const configPath = () => join(cwd, 'musyskills.json');
const readConfigFile = () => JSON.parse(readFileSync(configPath(), 'utf8'));
const writeConfigFile = (data) => writeFileSync(configPath(), typeof data === 'string' ? data : JSON.stringify(data));

test('add writes musyskills.json for project installs', async () => {
  await run('add', 'pr-draft', '--tool', 'claude,cursor');
  assert.deepEqual(readConfigFile(), { version: cliVersion, tools: ['claude', 'cursor'], skills: { 'pr-draft': {} } });
  assert.ok(readFileSync(configPath(), 'utf8').endsWith('}\n'));
});

test('add merges into an existing config', async () => {
  await run('add', 'pr-draft', '--tool', 'claude,cursor');
  await run('add', 'release', '--tool', 'claude');
  const config = readConfigFile();
  assert.deepEqual(Object.keys(config.skills), ['pr-draft', 'release']);
  assert.deepEqual(config.tools, ['claude', 'cursor']);
});

test('add --no-save and --global do not write the config', async () => {
  await run('add', 'pr-draft', '--no-save');
  await run('add', 'pr-draft', '--global', '--tool', 'cursor');
  assert.ok(!existsSync(configPath()));
});

test('remove drops the skill from the config and deletes an empty config', async () => {
  await run('add', 'pr-draft', 'release');
  await run('remove', 'release');
  assert.deepEqual(Object.keys(readConfigFile().skills), ['pr-draft']);
  await run('remove', 'pr-draft');
  assert.ok(!existsSync(configPath()));
});

test('a broken config is a clear error', async () => {
  writeConfigFile('{');
  await assert.rejects(run('add', 'pr-draft'), /musyskills\.json is not valid JSON/);
  writeConfigFile({ skills: [] });
  await assert.rejects(run('add', 'pr-draft'), /"skills" must be an object/);
});

test('install sets up every skill and tool from musyskills.json', async () => {
  writeConfigFile({ version: cliVersion, tools: ['claude', 'cursor'], skills: { 'pr-draft': {}, release: {} } });
  await run('install');
  for (const dir of [join(cwd, '.claude', 'skills'), join(cwd, '.cursor', 'skills')]) {
    assert.ok(existsSync(skillFile(dir, 'pr-draft')), dir);
    assert.ok(existsSync(skillFile(dir, 'release')), dir);
  }
});

test('install without a config is a usage error', async () => {
  await assert.rejects(run('install'), (e) => e instanceof UsageError && /No musyskills\.json/.test(e.message));
});

test('install refuses a different version with the exact command', async () => {
  for (const version of ['1.0.0', '99.0.0']) {
    writeConfigFile({ version, tools: ['claude'], skills: { 'pr-draft': {} } });
    await assert.rejects(run('install'), new RegExp(`Run: npx musyskills@${version.replace(/\./g, '\\.')} install`));
  }
  assert.ok(!existsSync(join(cwd, '.claude')));
});

test('install reports a skill this version does not have', async () => {
  writeConfigFile({ version: cliVersion, tools: ['claude'], skills: { nope: {} } });
  await assert.rejects(run('install'), (e) => /nope/.test(e.message) && /musyskills\.json/.test(e.message));
});

test('update rewrites the config version', async () => {
  await run('add', 'pr-draft');
  writeConfigFile({ ...readConfigFile(), version: '0.0.1' });
  await run('update');
  assert.equal(readConfigFile().version, cliVersion);
});

test('install with empty tools falls back to detection', async () => {
  mkdirSync(join(cwd, '.cursor'));
  writeConfigFile({ version: cliVersion, tools: [], skills: { 'pr-draft': {} } });
  await run('install');
  assert.ok(existsSync(skillFile(join(cwd, '.cursor', 'skills'), 'pr-draft')));
});

test('verify passes when the project matches its config', async () => {
  await run('add', 'pr-draft');
  out = [];
  await run('verify');
  assert.ok(out.some((l) => /OK: 1 skill match/.test(l)), out.join('\n'));
});

test('verify fails on a missing skill', async () => {
  await run('add', 'pr-draft');
  writeConfigFile({ ...readConfigFile(), skills: { 'pr-draft': {}, release: {} } });
  out = [];
  await assert.rejects(run('verify'), /1 problem/);
  assert.ok(out.some((l) => l.includes('release is missing')), out.join('\n'));
});

test('verify fails on an edited skill and suggests diff', async () => {
  await run('add', 'pr-draft');
  appendFileSync(skillFile(claudeDir(), 'pr-draft'), '\nedit\n');
  await assert.rejects(run('verify'), /musyskills diff pr-draft/);
  assert.ok(out.some((l) => l.includes('pr-draft was edited after install')), out.join('\n'));
});

test('verify ignores SKILL.local.md', async () => {
  await run('add', 'pr-draft');
  writeFileSync(localFile(), 'rules\n');
  await run('verify');
});

test('verify refuses a different version', async () => {
  await run('add', 'pr-draft');
  writeConfigFile({ ...readConfigFile(), version: '1.0.0' });
  await assert.rejects(run('verify'), /Run: npx musyskills@1\.0\.0 verify/);
});

test('diff shows the edit against the bundled copy', async () => {
  await run('add', 'pr-draft');
  appendFileSync(skillFile(claudeDir(), 'pr-draft'), '\nmy note\n');
  out = [];
  await run('diff', 'pr-draft');
  assert.ok(out.join('\n').split('\n').includes('-my note'), out.join('\n'));
});

test('diff of an unchanged skill says it matches', async () => {
  await run('add', 'pr-draft');
  out = [];
  await run('diff', 'pr-draft');
  assert.ok(out.some((l) => /pr-draft in .* matches musyskills/.test(l)), out.join('\n'));
});

test('diff of a skill that is not installed is a usage error', async () => {
  await assert.rejects(run('diff', 'pr-draft'), UsageError);
  await assert.rejects(run('diff', 'nope'), UsageError);
});

test('the edited-skill skip message points to diff', async () => {
  await run('add', 'pr-draft');
  appendFileSync(skillFile(claudeDir(), 'pr-draft'), 'x\n');
  out = [];
  await run('add', 'pr-draft');
  assert.ok(out.some((l) => l.includes('skipped pr-draft') && l.includes('musyskills diff pr-draft')), out.join('\n'));
});

// --- Packs --------------------------------------------------------------------

test('add --pack development installs every development skill', async () => {
  await run('add', '--pack', 'development');
  const expected = listSkills().filter((s) => s.category === 'development').map((s) => s.name).sort();
  assert.deepEqual(Object.keys(manifest(claudeDir()).skills).sort(), expected);
});

test('list --pack development shows only that category', async () => {
  await run('list', '--pack', 'development');
  const expected = listSkills().filter((s) => s.category === 'development');
  assert.equal(out.length, expected.length);
  assert.ok(out.every((l) => l.includes('development')));
});

test('--pack with an unknown name is a usage error', async () => {
  await assert.rejects(run('add', '--pack', 'sales'), (e) => e instanceof UsageError && /Unknown pack "sales"/.test(e.message));
  await assert.rejects(run('list', '--pack', 'sales'), UsageError);
});

test('every category ships at least one skill', () => {
  for (const category of CATEGORIES) {
    assert.ok(listSkills().some((s) => s.category === category), `no ${category} skills`);
  }
});

test('add --pack with two packs installs both, and only them', async () => {
  await run('add', '--pack', 'marketing', '--pack', 'support');
  const expected = listSkills().filter((s) => ['marketing', 'support'].includes(s.category)).map((s) => s.name).sort();
  assert.deepEqual(Object.keys(manifest(claudeDir()).skills).sort(), expected);
});

// --- Review fixes: team config edge cases --------------------------------------

test('a config with an unknown tool names the file and exits as a file error', async () => {
  writeConfigFile({ version: cliVersion, tools: ['foo'], skills: { 'pr-draft': {} } });
  for (const argv of [['install'], ['verify'], ['add', 'release']]) {
    await assert.rejects(main(argv, opts()), (e) => !(e instanceof UsageError) && /musyskills\.json/.test(e.message) && /foo/.test(e.message), argv.join(' '));
  }
  assert.deepEqual(readConfigFile().tools, ['foo']);
});

test('add refuses to change the version pinned in musyskills.json', async () => {
  writeConfigFile({ version: '9.0.0', tools: ['claude'], skills: { 'pr-draft': {} } });
  await assert.rejects(run('add', 'release'), /npx musyskills@9\.0\.0 add/);
  assert.equal(readConfigFile().version, '9.0.0');
  assert.ok(!existsSync(join(cwd, '.claude')));
});

test('update refuses to move musyskills.json to an older version', async () => {
  await run('add', 'pr-draft');
  writeConfigFile({ ...readConfigFile(), version: '9.0.0' });
  await assert.rejects(run('update'), /npx musyskills@9\.0\.0 update/);
  assert.equal(readConfigFile().version, '9.0.0');
});

test('remove takes a skill out of the config even when it is not installed here', async () => {
  writeConfigFile({ version: cliVersion, tools: ['claude'], skills: { 'pr-draft': {}, release: {} } });
  mkdirSync(join(cwd, '.claude'));
  await run('remove', 'release');
  assert.deepEqual(Object.keys(readConfigFile().skills), ['pr-draft']);
});

test('add installs into the tools listed in musyskills.json', async () => {
  await run('add', 'pr-draft', '--tool', 'claude,cursor');
  rmSync(join(cwd, '.cursor'), { recursive: true });
  await run('add', 'release');
  assert.ok(existsSync(skillFile(join(cwd, '.cursor', 'skills'), 'release')));
  assert.ok(existsSync(skillFile(claudeDir(), 'release')));
});

test('verify points to the version musyskills.json pins', async () => {
  await run('add', 'pr-draft');
  rmSync(join(cwd, '.claude', 'skills', 'pr-draft'), { recursive: true });
  const { version } = JSON.parse(readFileSync(join(cwd, 'musyskills.json'), 'utf8'));
  await assert.rejects(run('verify'), new RegExp(`Run: npx musyskills@${version.replaceAll('.', '\\.')} install`));
});

test('install refuses --tool, because musyskills.json lists the tools', async () => {
  await run('add', 'pr-draft');
  await assert.rejects(run('install', '--tool', 'cursor'), UsageError);
});

test('update --tool for some of the project tools leaves the version in musyskills.json', async () => {
  await run('add', 'pr-draft', '--tool', 'claude,cursor');
  const file = join(cwd, 'musyskills.json');
  const old = { ...JSON.parse(readFileSync(file, 'utf8')), version: '2.1.0' };
  writeFileSync(file, JSON.stringify(old, null, 2) + '\n');
  out = [];
  await run('update', '--tool', 'claude');
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).version, '2.1.0');
  assert.ok(out.some((l) => /still pins 2\.1\.0/.test(l) && /cursor/.test(l)));

  await run('update', '--tool', 'claude,cursor');
  assert.notEqual(JSON.parse(readFileSync(file, 'utf8')).version, '2.1.0');
});
