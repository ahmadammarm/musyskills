// The project file musyskills.json: which skills and tools a project uses, and
// the musyskills version that wrote it. Teams commit it so everyone (and CI)
// gets the same skills with `musyskills install` and `musyskills verify`.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOL_NAMES } from './targets.js';

export const CONFIG = 'musyskills.json';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The project's config, or null when there is none. Throws on a malformed file. */
export function readConfig(cwd) {
  const file = join(cwd, CONFIG);
  if (!existsSync(file)) return null;
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error(`${file} is not valid JSON. Fix or delete it, then retry.`);
  }
  if (!isObject(data)) throw new Error(`${file}: expected an object with "version", "tools", and "skills".`);
  const { version = '', tools = [], skills = {} } = data;
  if (!isObject(skills) || Object.values(skills).some((v) => !isObject(v))) {
    throw new Error(`${file}: "skills" must be an object of skill names, for example { "pr-draft": {} }.`);
  }
  if (!Array.isArray(tools) || tools.some((t) => typeof t !== 'string')) {
    throw new Error(`${file}: "tools" must be a list of tool names, for example ["claude"].`);
  }
  const unknownTools = tools.filter((t) => !TOOL_NAMES.includes(t));
  if (unknownTools.length) {
    throw new Error(`${file}: unknown tool ${unknownTools.join(', ')}. Use ${TOOL_NAMES.join(', ')}.`);
  }
  if (typeof version !== 'string') throw new Error(`${file}: "version" must be a string.`);
  return { ...data, version, tools, skills };
}

/** Writes the config with sorted tools and skills, or deletes it when no skills are left. */
export function writeConfig(cwd, config) {
  const file = join(cwd, CONFIG);
  const names = Object.keys(config.skills).sort();
  if (names.length === 0) {
    rmSync(file, { force: true });
    return;
  }
  const data = {
    ...config,
    version: config.version,
    tools: [...new Set(config.tools)].sort(),
    skills: Object.fromEntries(names.map((n) => [n, config.skills[n]])),
  };
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

/** -1, 0, or 1, comparing MAJOR.MINOR.PATCH numerically. */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0) ? -1 : 1;
  }
  return 0;
}
