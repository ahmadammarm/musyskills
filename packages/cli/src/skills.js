import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './lint.js';

const here = dirname(fileURLToPath(import.meta.url));

// Published package: skills are bundled next to src/. Inside the repo (tests,
// local runs) they are read straight from the top-level skills/ folder.
export function bundledSkillsDir() {
  const bundled = join(here, '..', 'skills');
  if (existsSync(bundled)) return bundled;
  return join(here, '..', '..', '..', 'skills');
}

export { parseFrontmatter };

/** Project rules a team adds to an installed skill. Never hashed, overwritten, or silently deleted. */
export const LOCAL_FILE = 'SKILL.local.md';

/** Skill templates: bundled next to src/ when published, else the repository's templates/. */
export function templatesDir() {
  const bundled = join(here, '..', 'templates');
  if (existsSync(bundled)) return bundled;
  return join(here, '..', '..', '..', 'templates');
}

export function listSkills(dir = bundledSkillsDir()) {
  return readdirSync(dir)
    .filter((name) => existsSync(join(dir, name, 'SKILL.md')))
    .sort()
    .map((name) => {
      const fm = parseFrontmatter(readFileSync(join(dir, name, 'SKILL.md'), 'utf8')) ?? {};
      return {
        name,
        description: typeof fm.description === 'string' ? fm.description : '',
        category: fm.metadata?.category ?? '',
        path: join(dir, name),
      };
    });
}

/** Every file in a skill folder as { 'relative/path': text }, with / separators. */
export function readSkillFiles(dir) {
  return Object.fromEntries(walk(dir).map((file) => [relative(dir, file).split('\\').join('/'), readFileSync(file, 'utf8')]));
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

// Hash of every file in a skill folder. Line endings are normalized so a
// checkout with CRLF does not look "modified".
export function hashDir(dir) {
  const h = createHash('sha256');
  for (const file of walk(dir)) {
    if (relative(dir, file) === LOCAL_FILE) continue;
    h.update(relative(dir, file).split('\\').join('/'));
    h.update('\0');
    h.update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    h.update('\0');
  }
  return h.digest('hex');
}
