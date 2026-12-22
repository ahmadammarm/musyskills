import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { TOOLS, TOOL_NAMES, targetDir, normalizeProfile, profileSkillsDir, findProfiles } from './targets.js';
import { LOCAL_FILE, listSkills, readSkillFiles, templatesDir } from './skills.js';
import { unifiedDiff } from './diff.js';
import { CATEGORIES, MAX_NAME_LENGTH, NAME_PATTERN, lintSkill } from './lint.js';
import { installSkills, pinnedState, readManifest, removeSkills, skillState } from './install.js';
import { CONFIG, compareVersions, readConfig, writeConfig } from './config.js';
import { createMcpServer, serveStdio } from './mcp.js';
import { UsageError } from './errors.js';
import { fetchSkill, hashStaged, isRemoteSpec, parseSource, scanRisks, stageFiles } from './remote.js';

const pkg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'));

const HELP = `musyskills ${pkg.version} - install AI agent skills

Usage:
  musyskills list                      List available skills
  musyskills add <skill...> [--all]    Install skills (with no names, pick from a list)
  musyskills add github:owner/repo/path[@ref]
                                       Install a skill from GitHub, pinned to one commit
  musyskills remove <skill...>         Remove skills installed by musyskills
  musyskills update                    Update installed skills to this version
  musyskills install                   Install the skills and tools listed in musyskills.json
  musyskills verify                    Check that installed skills match musyskills.json (for CI)
  musyskills diff <skill>              Show how an installed skill differs from this version
  musyskills doctor                    Show where skills are installed and their state
  musyskills new <name>                Start a new skill in ./<name> from the template
  musyskills lint [path...]            Check skills you wrote (a skill folder or a folder of them)
  musyskills mcp [--global]            Serve the installed skills (or, if none, every skill) as MCP prompts over stdio

Options:
  -t, --tool <name>     claude, codex, cursor, antigravity (repeatable).
                        Default: detected from the project, otherwise claude.
  -g, --global          Install for your user instead of the current project
  -p, --profile <name>  With --global: the Claude Code profile to use, such as
                        work for ~/.claude-work (repeatable). Without it, an
                        interactive terminal asks; otherwise ~/.claude is used.
  -a, --all             With add: install every skill
      --pack <name>     With add or list: every skill in a category
                        (development, marketing, product, support)
      --known <dir>     With lint: a folder of other skills that slash commands may name
      --category <c>    With new: development, marketing, product, or support
      --reference       With new: also create REFERENCE.md
  -f, --force           Overwrite or remove skills you edited or did not install
                        with musyskills
      --no-save         With add or remove: leave musyskills.json as it is
  -h, --help            Show this help
  -v, --version         Show the version

Examples:
  npx musyskills add pr-draft push-to-origin
  npx musyskills add --all --tool cursor
  npx musyskills add --all --global --profile work,personal
  npx musyskills update --global`;

const REASONS = {
  foreign: 'exists but was not installed by musyskills (use --force to overwrite)',
  modified: 'was edited after install (see: musyskills diff <name>; use --force to overwrite)',
  missing: 'is not installed',
  local: 'has SKILL.local.md with your project rules (use --force to delete it too)',
};

export async function main(
  argv,
  {
    cwd = process.cwd(),
    home = process.env.MUSYSKILLS_HOME || homedir(),
    env = process.env,
    log = console.log,
    stdin = process.stdin,
    stdout = process.stdout,
    ask = makeAsk(stdin),
    fetch = globalThis.fetch,
  } = {},
) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      allowNegative: true,
      options: {
        tool: { type: 'string', short: 't', multiple: true },
        global: { type: 'boolean', short: 'g' },
        profile: { type: 'string', short: 'p', multiple: true },
        all: { type: 'boolean', short: 'a' },
        force: { type: 'boolean', short: 'f' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        known: { type: 'string', multiple: true },
        category: { type: 'string' },
        reference: { type: 'boolean' },
        save: { type: 'boolean', default: true },
        pack: { type: 'string', multiple: true },
      },
    });
  } catch (e) {
    throw new UsageError(e.message);
  }
  const { values: opts, positionals } = parsed;
  const [command, ...args] = positionals;

  if (opts.version) return log(pkg.version);
  if (opts.help || !command) return log(HELP);

  const skills = listSkills();
  const ctx = { cwd, home, global: Boolean(opts.global) };
  const profiles = parseProfiles(opts, ctx);
  const io = { log, ask, env, fetch };

  switch (command) {
    case 'list': {
      const packs = parsePacks(opts.pack);
      if (packs) {
        const inPacks = skills.filter((s) => packs.includes(s.category));
        // Defensive: every category ships skills today, but a new category may start empty.
        if (inPacks.length === 0) return log(`No skills in the ${packs.join(', ')} pack yet.`);
        const w = Math.max(...inPacks.map((s) => s.name.length));
        for (const s of displayOrder(inPacks)) log(`${s.name.padEnd(w)}  ${s.category.padEnd(11)}  ${firstSentence(s.description)}`);
        return;
      }
      const width = Math.max(...skills.map((s) => s.name.length));
      for (const s of displayOrder(skills)) log(`${s.name.padEnd(width)}  ${(s.category || '-').padEnd(11)}  ${firstSentence(s.description)}`);
      return;
    }
    case 'add': {
      const remoteSpecs = args.filter(isRemoteSpec);
      const names = args.filter((a) => !isRemoteSpec(a));
      const packs = parsePacks(opts.pack);
      let chosen;
      if (opts.all) chosen = skills;
      else if (remoteSpecs.length && names.length === 0 && !packs) chosen = [];
      else if (packs) {
        const fromPacks = skills.filter((s) => packs.includes(s.category));
        // Defensive, as in list: a new category may start empty.
        if (fromPacks.length === 0) throw new UsageError(`No skills in the ${packs.join(', ')} pack yet.`);
        const named = new Set(pickSkills(skills, names).map((s) => s.name));
        chosen = skills.filter((s) => named.has(s.name) || packs.includes(s.category));
      } else chosen = names.length === 0 && ask ? await askSkills(skills, ask, log) : pickSkills(skills, names);
      if (chosen.length === 0 && remoteSpecs.length === 0) throw new UsageError('Name at least one skill, or use --all. Run "musyskills list" to see them.');
      const saving = !ctx.global && opts.save;
      const existing = !ctx.global ? readConfig(cwd) : null;
      if (existing?.version && existing.version !== pkg.version) {
        throw new Error(
          `${CONFIG} pins musyskills ${existing.version}; this is ${pkg.version}. Run: npx musyskills@${existing.version} add ${args.join(' ')}`.trimEnd() +
            ` (or move the project with: npx musyskills@${pkg.version} update)`,
        );
      }
      const config = saving ? (existing ?? { version: pkg.version, tools: [], skills: {} }) : null;
      if (remoteSpecs.length && !ask) {
        throw new UsageError('Installing a skill from GitHub asks you to review and confirm it. Run this command in an interactive terminal.');
      }
      const remote = [];
      try {
        for (const spec of remoteSpecs) remote.push(await prepareRemote(spec, skills, io));
        const tools =
          !opts.tool && !profiles && existing?.tools.length ? existing.tools : await resolveTools(opts.tool, profiles, ctx, io);
        for (const dir of await resolveDirs(tools, ctx, { ...io, profiles, mode: 'ask' })) {
          report(log, dir, installSkills(dir.path, [...chosen, ...remote], { version: pkg.version, force: opts.force }));
        }
        if (config) {
          for (const s of chosen) config.skills[s.name] ??= {};
          for (const s of remote) config.skills[s.name] = { source: s.source, commit: s.commit, hash: s.hash };
          writeConfig(cwd, { ...config, version: pkg.version, tools: [...config.tools, ...tools] });
        }
      } finally {
        cleanupRemote(remote);
      }
      return;
    }
    case 'remove': {
      if (args.length === 0) throw new UsageError('Name at least one skill to remove.');
      const config = !ctx.global && opts.save ? readConfig(cwd) : null;
      const tools = await resolveTools(opts.tool, profiles, ctx, io);
      const removed = new Set();
      const kept = new Set();
      for (const dir of await resolveDirs(tools, ctx, { ...io, profiles, mode: 'ask' })) {
        const results = removeSkills(dir.path, args, { force: opts.force });
        for (const r of results) {
          if (r.action === 'removed') removed.add(r.name);
          else if (r.reason !== 'missing') kept.add(r.name);
        }
        report(log, dir, results);
      }
      // A skill not installed in any folder here can still be taken off the team's list.
      for (const name of args) if (!kept.has(name) && config?.skills[name]) removed.add(name);
      if (config && removed.size) {
        for (const name of removed) delete config.skills[name];
        writeConfig(cwd, config);
      }
      return;
    }
    case 'update': {
      const pinned = !ctx.global ? readConfig(cwd) : null;
      if (pinned?.version && compareVersions(pkg.version, pinned.version) < 0) {
        throw new Error(
          `${CONFIG} pins musyskills ${pinned.version}, newer than this ${pkg.version}. Run: npx musyskills@${pinned.version} update`,
        );
      }
      const tools = opts.tool ? validateTools(opts.tool) : profiles ? ['claude'] : TOOL_NAMES;
      let any = false;
      for (const dir of await resolveDirs(tools, ctx, { ...io, profiles, mode: 'all' })) {
        const installed = Object.keys(readManifest(dir.path).skills);
        if (installed.length === 0) continue;
        any = true;
        const chosen = skills.filter((s) => installed.includes(s.name));
        report(log, dir, installSkills(dir.path, chosen, { version: pkg.version, force: opts.force }));
      }
      if (!any) log('No skills installed by musyskills were found. Use "musyskills add" first.');
      // One version covers every tool in musyskills.json: move it only when all of them were updated.
      const left = pinned ? pinned.tools.filter((t) => !tools.includes(t)) : [];
      if (pinned && any && left.length === 0) writeConfig(cwd, { ...pinned, version: pkg.version });
      else if (pinned && any && pinned.version !== pkg.version) {
        log(`\n${CONFIG} still pins ${pinned.version}, because ${left.join(', ')} ${left.length === 1 ? 'was' : 'were'} not updated. Run "musyskills update" without --tool to move it.`);
      }
      return;
    }
    case 'doctor': {
      log(`musyskills ${pkg.version} (${ctx.global ? 'global' : 'project'}: ${ctx.global ? home : cwd})`);
      const detected = detectTools(ctx);
      log(`Detected tools: ${detected.length ? detected.join(', ') : 'none'}`);
      if (ctx.global) {
        const found = findProfiles(home);
        if (found.length) log(`Claude profiles: ${found.join(', ')}`);
      }
      for (const dir of await resolveDirs(TOOL_NAMES, ctx, { ...io, profiles, mode: 'all' })) {
        if (!existsSync(dir.path)) continue;
        const manifest = readManifest(dir.path);
        const rows = skills
          .map((s) => [s.name, skillState(dir.path, s, manifest)])
          .filter(([, state]) => state !== 'missing');
        const fromGitHub = Object.entries(manifest.skills).filter(([, e]) => e.source);
        if (rows.length === 0 && fromGitHub.length === 0) continue;
        log(`\n${dir.path} (${dir.labels.join(', ')})`);
        for (const [name, state] of rows) log(`  ${name}: ${state}`);
        for (const [name, e] of fromGitHub) log(`  ${name}: from ${e.source} at ${e.commit.slice(0, 7)}`);
      }
      return;
    }
    case 'install': {
      if (ctx.global) throw new UsageError("install works on a project's musyskills.json; run it without --global.");
      if (opts.tool) throw new UsageError(`install uses the tools listed in ${CONFIG}. To add a tool, run: musyskills add <skill...> --tool <name>`);
      const config = loadProjectConfig(cwd, 'install', skills);
      const chosen = skills.filter((s) => s.name in config.skills && !config.skills[s.name].source);
      const remote = [];
      try {
        for (const [name, pin] of Object.entries(config.skills)) {
          if (pin.source) remote.push(await fetchPinned(name, pin, io));
        }
        const tools = config.tools.length ? validateTools(config.tools) : await resolveTools(undefined, null, ctx, io);
        for (const dir of await resolveDirs(tools, ctx, { ...io, profiles: null, mode: 'ask' })) {
          report(log, dir, installSkills(dir.path, [...chosen, ...remote], { version: pkg.version, force: opts.force }));
        }
      } finally {
        cleanupRemote(remote);
      }
      return;
    }
    case 'verify': {
      if (ctx.global) throw new UsageError("verify works on a project's musyskills.json; run it without --global.");
      const config = loadProjectConfig(cwd, 'verify', skills);
      const chosen = skills.filter((s) => s.name in config.skills && !config.skills[s.name].source);
      const pinned = Object.entries(config.skills).filter(([, pin]) => pin.source);
      const detected = detectTools(ctx);
      const tools = config.tools.length ? validateTools(config.tools) : detected.length ? detected : ['claude'];
      const LABELS = { missing: 'is missing', outdated: 'is outdated', modified: 'was edited after install', foreign: 'was not installed by musyskills' };
      const problems = [];
      const dirs = await resolveDirs(tools, ctx, { ...io, profiles: null, mode: 'all' });
      for (const dir of dirs) {
        const manifest = readManifest(dir.path);
        for (const s of chosen) {
          const state = skillState(dir.path, s, manifest);
          if (state === 'current') continue;
          problems.push({ name: s.name, state });
          log(`${dir.path}: ${s.name} ${LABELS[state]}`);
        }
        for (const [name, pin] of pinned) {
          const state = pinnedState(dir.path, name, pin, manifest);
          if (state === 'current') continue;
          problems.push({ name, state });
          log(`${dir.path}: ${name} ${state === 'outdated' ? `is not at the commit ${CONFIG} pins` : LABELS[state]}`);
        }
      }
      if (problems.length) {
        const first = problems[0];
        const hint = first.state === 'modified' ? `musyskills diff ${first.name}` : `npx musyskills@${config.version || pkg.version} install`;
        throw new Error(`${problems.length} problem${problems.length === 1 ? '' : 's'} found. Run: ${hint}`);
      }
      const n = chosen.length + pinned.length;
      log(`OK: ${n} ${n === 1 ? 'skill matches' : 'skills match'} ${CONFIG} in ${dirs.length} folder${dirs.length === 1 ? '' : 's'}.`);
      return;
    }
    case 'diff': {
      if (args.length !== 1) throw new UsageError('Name one skill, for example: musyskills diff pr-draft');
      const [skill] = pickSkills(skills, args);
      const detected = detectTools(ctx);
      const tools = opts.tool ? validateTools(opts.tool) : detected.length ? detected : TOOL_NAMES;
      let found = 0;
      for (const dir of await resolveDirs(tools, ctx, { ...io, profiles, mode: 'all' })) {
        const dest = join(dir.path, skill.name);
        if (skillState(dir.path, skill, readManifest(dir.path)) === 'missing') continue;
        found++;
        const mine = readSkillFiles(dest);
        delete mine[LOCAL_FILE];
        const theirs = readSkillFiles(skill.path);
        const files = [...new Set([...Object.keys(mine), ...Object.keys(theirs)])].sort();
        const diffs = files
          .map((f) => unifiedDiff(mine[f] ?? '', theirs[f] ?? '', { oldLabel: `installed/${f}`, newLabel: `musyskills ${pkg.version}/${f}` }))
          .filter(Boolean);
        if (diffs.length === 0) log(`${skill.name} in ${dir.path} matches musyskills ${pkg.version}.`);
        else log(`${dir.path}\n${diffs.join('').trimEnd()}`);
      }
      if (!found) throw new UsageError(`${skill.name} is not installed here. Run "musyskills doctor" to see where skills are.`);
      return;
    }
    case 'new':
      return newCommand(args, opts, { cwd, log });
    case 'lint':
      return lintCommand(args, opts.known, { cwd, log, bundled: skills });
    case 'mcp': {
      // stdout carries protocol messages only, so nothing here may log or ask.
      const served = await installedSkills(ctx, { ...io, ask: null, profiles });
      return serveStdio(createMcpServer({ skills: served.length ? served : skills, version: pkg.version }), stdin, stdout);
    }
    default:
      throw new UsageError(`Unknown command "${command}". Run "musyskills --help".`);
  }
}

export { UsageError };

/** The project's musyskills.json, checked against this CLI's version and skills. */
function loadProjectConfig(cwd, command, skills) {
  const config = readConfig(cwd);
  if (!config) throw new UsageError(`No ${CONFIG} in this project. Create one with "musyskills add <skill...>".`);
  if (config.version && config.version !== pkg.version) {
    throw new Error(
      `${CONFIG} was written by musyskills ${config.version}; this is ${pkg.version}. Run: npx musyskills@${config.version} ${command}`,
    );
  }
  const known = new Set(skills.map((s) => s.name));
  const unknown = Object.keys(config.skills).filter((n) => !known.has(n) && !config.skills[n].source);
  for (const [name, pin] of Object.entries(config.skills)) {
    if (!pin.source) continue;
    if (parseSource(pin.source).name !== name || !/^[0-9a-f]{40}$/.test(pin.commit ?? '') || !/^[0-9a-f]{64}$/.test(pin.hash ?? '')) {
      throw new Error(`${join(cwd, CONFIG)}: "${name}" needs a source whose folder is ${name}, a 40-character commit, and a 64-character hash.`);
    }
  }
  if (unknown.length) {
    throw new Error(`${join(cwd, CONFIG)} lists ${unknown.join(', ')}, which musyskills ${pkg.version} does not have.`);
  }
  return config;
}

function newCommand(args, { category = 'development', reference = false }, { cwd, log }) {
  const [name, ...rest] = args;
  if (!name || rest.length) throw new UsageError('Give one skill name, for example: musyskills new release-notes');
  if (!NAME_PATTERN.test(name) || name.length > MAX_NAME_LENGTH) {
    throw new UsageError(`"${name}" is not a valid skill name. Use lowercase letters, digits, and single hyphens, for example release-notes.`);
  }
  if (!CATEGORIES.includes(category)) {
    throw new UsageError(`Unknown category "${category}". Use one of: ${CATEGORIES.join(', ')}.`);
  }
  const dir = join(cwd, name);
  if (existsSync(dir)) throw new UsageError(`${name} already exists. Choose another name or remove the folder.`);

  const fill = (file) => readFileSync(join(templatesDir(), file), 'utf8').replace(/\r\n/g, '\n').replaceAll('skill-name', name);
  let skill = fill('SKILL.md').replace(/^( +category: )development$/m, `$1${category}`);
  if (reference) {
    skill = skill.replace(/^(2\. .*)$/m, "$1\n3. Read `REFERENCE.md` in this skill's folder before starting the Workflow.");
  }
  mkdirSync(dir);
  writeFileSync(join(dir, 'SKILL.md'), skill);
  log(`Created ${name}/SKILL.md`);
  if (reference) {
    writeFileSync(join(dir, 'REFERENCE.md'), fill('REFERENCE.md'));
    log(`Created ${name}/REFERENCE.md`);
  }
  log(`Next: edit SKILL.md, then run \`musyskills lint ${name}\`.`);
}

const hasSkill = (dir) => existsSync(join(dir, 'SKILL.md'));
const subfolders = (dir) =>
  existsSync(dir) && statSync(dir).isDirectory()
    ? readdirSync(dir).filter((d) => statSync(join(dir, d)).isDirectory()).sort().map((d) => join(dir, d))
    : [];

/** Skill folders to lint: a path that is a skill, or the skill folders right below it. */
function findSkillDirs(path) {
  if (hasSkill(path)) return [path];
  return subfolders(path).filter(hasSkill);
}

function lintCommand(paths, known = [], { cwd, log, bundled }) {
  const dirs = [];
  for (const p of paths.length ? paths : ['.']) {
    const found = findSkillDirs(resolve(cwd, p));
    if (found.length === 0) throw new UsageError(`No SKILL.md found in ${p}.`);
    dirs.push(...found);
  }
  const knownSkills = new Set([
    ...dirs.map((d) => basename(d)),
    ...bundled.map((s) => s.name),
    ...known.flatMap((k) => subfolders(resolve(cwd, k)).map((d) => basename(d))),
  ]);
  let problems = 0;
  for (const dir of dirs) {
    const name = basename(dir);
    for (const p of lintSkill({ name, files: readSkillFiles(dir) }, { knownSkills })) {
      problems++;
      log(`${name}/${p.file}: ${p.message}`);
    }
  }
  if (problems) throw new Error(`${problems} problem${problems === 1 ? '' : 's'} found.`);
  log(`OK: ${dirs.length} skill${dirs.length === 1 ? '' : 's'} checked.`);
}

/** A question-asker over the terminal, or null when there is no terminal. */
function makeAsk(stdin) {
  if (!stdin.isTTY) return null;
  return async (question) => {
    const rl = createInterface({ input: stdin, output: process.stdout });
    try {
      return await rl.question(question);
    } finally {
      rl.close();
    }
  };
}

/** Skills grouped by category (in CATEGORIES order), then by name: the order the picker numbers. */
function displayOrder(skills) {
  const rank = (s) => (CATEGORIES.includes(s.category) ? CATEGORIES.indexOf(s.category) : CATEGORIES.length);
  return [...skills].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

async function askSkills(skills, ask, log) {
  const ordered = displayOrder(skills);
  const width = Math.max(...ordered.map((s) => s.name.length));
  let group;
  ordered.forEach((s, i) => {
    if (s.category !== group) {
      group = s.category;
      log(`${group || 'other'}:`);
    }
    log(`  ${String(i + 1).padStart(2)}) ${s.name.padEnd(width)}  ${firstSentence(s.description)}`);
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const picked = pickFromList(await ask('Skills to install (numbers, ranges, names, a category, or all): '), ordered);
      if (picked.length) return picked;
      log('Pick at least one skill.');
    } catch (e) {
      log(e.message);
    }
  }
  throw new UsageError('No skills chosen. Run again, or name them: musyskills add <skill...>');
}

/** "1,3-4, pr-draft, marketing" against the numbered list -> skills, in list order. */
export function pickFromList(answer, ordered) {
  const picked = new Set();
  const byNumber = (n, part) => {
    if (!Number.isInteger(n) || n < 1 || n > ordered.length) throw new Error(`There is no skill number ${part}.`);
    return ordered[n - 1];
  };
  for (const part of String(answer).split(',').map((p) => p.trim().toLowerCase()).filter(Boolean)) {
    const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (part === 'all') ordered.forEach((s) => picked.add(s));
    else if (/^\d+$/.test(part)) picked.add(byNumber(Number(part), part));
    else if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])];
      if (from > to) throw new Error(`The range ${part} runs backwards; write it as ${to}-${from}.`);
      for (let n = from; n <= to; n++) picked.add(byNumber(n, String(n)));
    } else if (CATEGORIES.includes(part)) ordered.filter((s) => s.category === part).forEach((s) => picked.add(s));
    else {
      const skill = ordered.find((s) => s.name === part);
      if (!skill) throw new Error(`Unknown choice "${part}". Use a number, a skill name, a category, or all.`);
      picked.add(skill);
    }
  }
  return ordered.filter((s) => picked.has(s));
}

function firstSentence(text) {
  const s = text.split(/(?<=\.)\s/)[0];
  return s.length > 90 ? s.slice(0, 87) + '...' : s;
}

function pickSkills(skills, names) {
  const byName = new Map(skills.map((s) => [s.name, s]));
  const unknown = names.filter((n) => !byName.has(n));
  if (unknown.length) throw new UsageError(`Unknown skill: ${unknown.join(', ')}. Run "musyskills list" to see them.`);
  return [...new Set(names)].map((n) => byName.get(n));
}

/** --pack values as category names, or null when the flag is not used. */
function parsePacks(values) {
  if (!values) return null;
  const list = [...new Set(values.flatMap((v) => v.split(',')).map((v) => v.trim().toLowerCase()).filter(Boolean))];
  for (const p of list) {
    if (!CATEGORIES.includes(p)) throw new UsageError(`Unknown pack "${p}". Use one of: ${CATEGORIES.join(', ')}.`);
  }
  return list;
}

function validateTools(tools) {
  const list = tools.flatMap((t) => t.split(',')).map((t) => t.trim().toLowerCase()).filter(Boolean);
  const unknown = list.filter((t) => !TOOLS[t]);
  if (unknown.length) throw new UsageError(`Unknown tool: ${unknown.join(', ')}. Use one of: ${TOOL_NAMES.join(', ')}.`);
  return [...new Set(list)];
}

/** --profile values as profile names, or null when the flag is not used. */
function parseProfiles(opts, ctx) {
  if (!opts.profile) return null;
  if (!ctx.global) {
    throw new UsageError('--profile only works with --global. Project installs always go to .claude/skills in the project.');
  }
  if (opts.tool && !validateTools(opts.tool).includes('claude')) {
    throw new UsageError('--profile is for Claude Code. Add --tool claude, or drop --profile.');
  }
  const names = opts.profile.flatMap((p) => p.split(',')).map((p) => p.trim()).filter(Boolean);
  if (names.length === 0) throw new UsageError('--profile needs a name, for example --profile work.');
  try {
    return [...new Set(names.map(normalizeProfile))];
  } catch (e) {
    throw new UsageError(e.message);
  }
}

export function detectTools({ cwd, home, global }) {
  const base = global ? home : cwd;
  const found = TOOL_NAMES.filter((t) => TOOLS[t].markers.some((m) => existsSync(join(base, m))));
  // Someone who only uses profiles such as ~/.claude-work still uses Claude Code.
  if (global && !found.includes('claude') && findProfiles(home).length) found.unshift('claude');
  return found;
}

async function resolveTools(flag, profiles, ctx, { log, ask }) {
  if (flag) return validateTools(flag);
  if (profiles) return ['claude'];
  const detected = detectTools(ctx);
  if (detected.length) {
    log(`Detected: ${detected.join(', ')}`);
    return detected;
  }
  if (ask) {
    const answer = await ask(`No agent tool detected. Install for which tool? (${TOOL_NAMES.join('/')}) [claude] `);
    return validateTools([answer.trim() || 'claude']);
  }
  log('No agent tool detected; installing for claude. Use --tool to choose another.');
  return ['claude'];
}

/**
 * The skills folders to work on, one entry per folder with the tools (or Claude
 * profiles) that read it. Several tools can share a folder (codex and
 * antigravity both use .agents/skills in a project), so each folder appears once.
 * For a global Claude install, `mode` decides the profiles: "ask" (add, remove)
 * asks in a terminal, "all" (update, doctor) covers every profile found.
 */
async function resolveDirs(tools, ctx, io) {
  const dirs = new Map();
  const add = (path, label) => {
    if (!dirs.has(path)) dirs.set(path, { path, labels: [] });
    dirs.get(path).labels.push(label);
  };
  for (const tool of tools) {
    if (tool !== 'claude' || !ctx.global) {
      add(targetDir(tool, ctx), tool);
      continue;
    }
    for (const target of await claudeTargets(ctx, io)) add(target.path, target.label);
  }
  return [...dirs.values()];
}

async function claudeTargets({ home }, { profiles, mode, env, ask, log }) {
  const toTargets = (names) => names.map((p) => ({ path: profileSkillsDir(home, p), label: p }));
  if (profiles) {
    if (mode === 'ask') warnMissingProfiles(home, profiles, log);
    return toTargets(profiles);
  }
  // CLAUDE_CONFIG_DIR is set when running inside a Claude Code profile, or by
  // someone who keeps their profile somewhere else.
  const fromEnv = env.CLAUDE_CONFIG_DIR
    ? [{ path: join(resolve(env.CLAUDE_CONFIG_DIR), 'skills'), label: 'claude (CLAUDE_CONFIG_DIR)' }]
    : [];
  if (mode === 'all') {
    const found = findProfiles(home);
    return [...toTargets(found.includes('claude') ? found : ['claude', ...found]), ...fromEnv];
  }
  if (fromEnv.length) return fromEnv;
  if (!ask) return toTargets(['claude']);
  const chosen = await askClaudeProfiles(home, ask, log);
  warnMissingProfiles(home, chosen, log);
  return toTargets(chosen);
}

async function askClaudeProfiles(home, ask, log) {
  const answer = (await ask('Do you use more than the default Claude (~/.claude)? (y/N) ')).trim().toLowerCase();
  if (answer !== 'y' && answer !== 'yes') return ['claude'];

  const found = findProfiles(home);
  if (found.length) {
    log('Claude profiles in your home folder:');
    found.forEach((p, i) => log(`  ${i + 1}) ${p.padEnd(Math.max(...found.map((f) => f.length)))}  ~/.${p}`));
    log('Pick numbers, or type the name after "claude-". Separate several with commas.');
  } else {
    log('Type the profile name after "claude-", for example work. Separate several with commas.');
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const picked = pickProfiles(await ask('claude-'), found);
      if (picked.length) return picked;
      log('Pick at least one profile.');
    } catch (e) {
      log(e.message);
    }
  }
  throw new UsageError('No Claude profile chosen. Run again, or pass --profile <name>.');
}

/** "2,work" with found ["claude","claude-personal"] -> ["claude-personal","claude-work"]. */
export function pickProfiles(answer, found) {
  const parts = String(answer).split(',').map((p) => p.trim()).filter(Boolean);
  return [
    ...new Set(
      parts.map((part) => {
        if (/^\d+$/.test(part)) {
          const n = Number(part);
          if (n >= 1 && n <= found.length) return found[n - 1];
          throw new Error(`There is no profile number ${part}.`);
        }
        return normalizeProfile(part);
      }),
    ),
  ];
}

function warnMissingProfiles(home, profiles, log) {
  for (const p of profiles) {
    if (!existsSync(join(home, `.${p}`))) {
      log(`Note: ~/.${p} does not exist yet. Claude Code reads it only when started with CLAUDE_CONFIG_DIR=~/.${p}.`);
    }
  }
}

function report(log, dir, results) {
  log(`\n${dir.path} (${dir.labels.join(', ')})`);
  for (const r of results) {
    log(r.action === 'skipped' ? `  skipped ${r.name}: ${REASONS[r.reason].replace('<name>', r.name)}` : `  ${r.action} ${r.name}`);
  }
}

/**
 * Skills installed in the project (or, with --global, for the user), in any
 * tool's folder, as they are on disk: edits, SKILL.local.md, and skills from
 * GitHub included. The first folder wins when two hold the same skill.
 */
async function installedSkills(ctx, io) {
  const found = new Map();
  for (const dir of await resolveDirs(TOOL_NAMES, ctx, { ...io, mode: 'all' })) {
    if (!existsSync(dir.path)) continue;
    for (const s of listSkills(dir.path)) if (!found.has(s.name)) found.set(s.name, s);
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Fetches a GitHub skill, shows it with a risk scan, and asks the user to type
 * its name. Returns a skill ready for installSkills, staged in a temp folder.
 */
async function prepareRemote(spec, bundled, { log, ask, env, fetch }) {
  const src = parseSource(spec);
  if (bundled.some((s) => s.name === src.name)) {
    throw new UsageError(`${src.source} is named "${src.name}", like a bundled skill. Install the bundled one, or rename the folder.`);
  }
  if (!NAME_PATTERN.test(src.name) || src.name.length > MAX_NAME_LENGTH) {
    throw new UsageError(`"${src.name}" is not a valid skill name. Skill folders use lowercase letters, digits, and single hyphens.`);
  }
  const { commit, files } = await fetchSkill(src, { fetch, token: env.GITHUB_TOKEN });
  const notes = lintSkill({ name: src.name, files }, { knownSkills: new Set([...bundled.map((s) => s.name), src.name]) });
  const risks = scanRisks(files);

  log(`\n${src.source} at commit ${commit.slice(0, 7)} (${commit})`);
  log(`Files: ${Object.entries(files).map(([f, t]) => `${f} (${Buffer.byteLength(t)} bytes)`).join(', ')}`);
  if (risks.length) {
    log(`\nWarnings (${risks.length}): read these lines before you install.`);
    for (const r of risks) log(`  ${r.file}:${r.line} ${r.message}`);
  } else {
    log('\nWarnings: none from the quick scan. That is not a review: read the skill below.');
  }
  if (notes.length) log(`Format notes: ${notes.length} difference(s) from the Musyskills format, for example: ${notes[0].message}`);
  log(`\n----- ${src.name}/SKILL.md -----\n${files['SKILL.md'].trimEnd()}\n----- end of SKILL.md -----`);
  const others = Object.keys(files).filter((f) => f !== 'SKILL.md');
  if (others.length) log(`The other files (${others.join(', ')}) will be installed too; read them on GitHub at this commit.`);

  const answer = (await ask(`\nThis skill will guide your agent. Type "${src.name}" to install it, or press Enter to cancel: `)) ?? '';
  if (answer.trim() !== src.name) throw new Error('Cancelled: nothing was installed.');
  const path = stageFiles(src.name, files);
  return { name: src.name, description: '', category: '', path, source: src.source, commit, hash: hashStaged(path) };
}

/** Re-fetches a pinned GitHub skill and checks it still has the pinned hash. */
async function fetchPinned(name, pin, { env, fetch }) {
  const src = parseSource(`${pin.source}@${pin.commit}`);
  const { commit, files } = await fetchSkill(src, { fetch, token: env.GITHUB_TOKEN });
  const path = stageFiles(name, files);
  const hash = hashStaged(path);
  if (commit !== pin.commit || hash !== pin.hash) {
    rmSync(dirname(path), { recursive: true, force: true });
    throw new Error(
      `${name} from ${pin.source} at ${pin.commit.slice(0, 7)} does not match the hash in ${CONFIG}. Nothing was installed. ` +
        `If you trust the new content, review it and run: musyskills add ${pin.source}@${pin.commit}`,
    );
  }
  return { name, description: '', category: '', path, source: pin.source, commit, hash };
}

function cleanupRemote(remote) {
  for (const s of remote) rmSync(dirname(s.path), { recursive: true, force: true });
}
