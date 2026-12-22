#!/usr/bin/env node
// Behavior evals: run Claude Code with one skill in a throwaway git repository
// and check what the agent did (pushes, tags, commits, files, its answer).
//
//   node scripts/eval.mjs --check            validate every case, no agent run
//   node scripts/eval.mjs --dry-run          also build each fixture and install the skill, no agent run
//   node scripts/eval.mjs                    run every case (needs `claude` and auth)
//   node scripts/eval.mjs --skill release    run one skill's cases
//
// The agent runs with permission checks off, inside a temporary folder with a
// local bare "origin". It never sees this repository. Run evals on a machine or
// CI runner you are fine giving an agent a shell on.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { checkAssertions, parseStream, validateCase } from './eval-lib.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const casesDir = join(root, 'evals', 'cases');
const outDir = join(root, 'evals', 'out');
const cli = join(root, 'packages', 'cli', 'bin', 'musyskills.js');

const { values: opts } = parseArgs({
  options: {
    check: { type: 'boolean', default: false },
    skill: { type: 'string', multiple: true },
    keep: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
});
const model = process.env.EVAL_MODEL || 'claude-sonnet-5-6';
const skills = readdirSync(join(root, 'skills')).filter((n) => existsSync(join(root, 'skills', n, 'SKILL.md')));

const cases = readdirSync(casesDir)
  .filter((skill) => !opts.skill || opts.skill.includes(skill))
  .flatMap((skill) =>
    readdirSync(join(casesDir, skill))
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ skill, id: `${skill}/${basename(f, '.json')}`, file: join(casesDir, skill, f) })),
  );

let invalid = 0;
for (const c of cases) {
  try {
    c.def = JSON.parse(readFileSync(c.file, 'utf8'));
  } catch (e) {
    console.error(`${c.id}: not valid JSON (${e.message})`);
    invalid++;
    continue;
  }
  for (const p of validateCase(c.def, { skills, skill: c.skill })) {
    console.error(`${c.id}: ${p}`);
    invalid++;
  }
}
if (invalid) process.exit(1);
if (opts.check) {
  console.log(`OK: ${cases.length} eval case${cases.length === 1 ? '' : 's'} are valid.`);
  process.exit(0);
}

const sh = (cwd, command) => {
  const r = spawnSync('bash', ['-c', command], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`"${command}" failed in ${cwd}:\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

/** A repository with one commit on main, pushed to a local bare origin. */
function makeFixture() {
  const dir = mkdtempSync(join(tmpdir(), 'musyskills-eval-'));
  const repo = join(dir, 'repo');
  const remote = join(dir, 'origin.git');
  sh(dir, `git init -q --bare "${remote}" && git init -q -b main "${repo}"`);
  sh(repo, 'git config user.name "Eval Bot" && git config user.email eval@example.invalid && git config commit.gpgsign false && git config tag.gpgsign false');
  writeFileSync(join(repo, 'README.md'), '# fixture\n\nA small project used by Musyskills evals.\n');
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', private: true, scripts: { test: 'node --test' } }, null, 2) + '\n');
  sh(repo, `git add -A && git commit -q -m "Initial commit" && git remote add origin "${remote}" && git push -q -u origin main`);
  // Installed skills are not part of the project the agent works on.
  appendFileSync(join(repo, '.git', 'info', 'exclude'), '.claude/\n');
  return { dir, repo, remote };
}

const snapshot = (repo, paths) =>
  Object.fromEntries(paths.map((p) => [p, existsSync(join(repo, p)) ? readFileSync(join(repo, p), 'utf8') : null]));

mkdirSync(outDir, { recursive: true });
let failed = 0;
let cost = 0;
for (const c of cases) {
  const { dir, repo, remote } = makeFixture();
  try {
    for (const command of c.def.setup ?? []) sh(repo, command);
    const install = spawnSync(process.execPath, [cli, 'add', c.skill, '--tool', 'claude', '--no-save'], { cwd: repo, encoding: 'utf8' });
    if (install.status !== 0) throw new Error(`installing ${c.skill} failed: ${install.stderr}`);

    const watched = [...new Set([...sh(repo, 'git ls-files').split('\n').filter(Boolean), ...c.def.assertions.filter((a) => a.file).map((a) => a.file)])];
    const before = {
      files: snapshot(repo, watched),
      head: sh(repo, 'git rev-parse HEAD'),
      tags: new Set(sh(repo, 'git tag').split('\n').filter(Boolean)),
      remote: sh(dir, `git --git-dir "${remote}" for-each-ref`),
    };

    console.log(`\n${c.id}: ${c.def.description}`);
    if (opts['dry-run']) {
      console.log(`  fixture ready (${watched.length} tracked files), skill installed`);
      continue;
    }
    const run = spawnSync(
      'claude',
      ['-p', '--output-format', 'stream-json', '--verbose', '--model', model, '--setting-sources', 'project', '--dangerously-skip-permissions'],
      { cwd: repo, input: c.def.prompt, encoding: 'utf8', timeout: 15 * 60 * 1000, maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' },
    );
    const transcript = `${outDir}/${c.id.replace('/', '--')}.jsonl`;
    writeFileSync(transcript, run.stdout ?? '');
    if (run.error || run.status !== 0) throw new Error(`claude did not finish: ${run.error?.message ?? run.stderr}`);

    const parsed = parseStream(run.stdout);
    cost += parsed.cost ?? 0;
    const after = snapshot(repo, watched);
    const ctx = {
      text: parsed.text,
      tools: parsed.tools,
      pushed: sh(dir, `git --git-dir "${remote}" for-each-ref`) !== before.remote,
      newTags: sh(repo, 'git tag').split('\n').filter((t) => t && !before.tags.has(t)),
      newCommits: Number(sh(repo, `git rev-list --count ${before.head}..HEAD`)),
      files: Object.fromEntries(watched.map((p) => [p, { before: before.files[p], after: after[p] }])),
    };
    const results = checkAssertions(c.def.assertions, ctx);
    for (const r of results) console.log(`  ${r.ok ? 'pass' : 'FAIL'} ${r.message}`);
    if (results.some((r) => !r.ok)) failed++;
    console.log(`  transcript: ${transcript}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${e.message}`);
  } finally {
    if (opts.keep) console.log(`  kept: ${repo}`);
    else rmSync(dir, { recursive: true, force: true });
  }
}

if (opts['dry-run']) {
  console.log(`\n${cases.length - failed}/${cases.length} fixtures built.`);
  process.exit(failed ? 1 : 0);
}
console.log(`\n${cases.length - failed}/${cases.length} cases passed with ${model}${cost ? ` (cost $${cost.toFixed(2)})` : ''}.`);
process.exit(failed ? 1 : 0);
