// Checks one skill folder against the Musyskills format. Pure: it works on
// file contents passed in, with no filesystem access, so the repository
// validator, the CLI, and the website can all use it.

export const REQUIRED_FIELDS = ['name', 'description', 'argument-hint'];
export const REQUIRED_SECTIONS = ['Purpose', 'Trigger', 'Pre-flight Checks', 'Workflow', 'Rules', 'Output Format'];
export const CATEGORIES = ['development', 'marketing', 'product', 'support'];
// Agent Skills naming rule: lowercase letters, digits, single hyphens.
export const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MAX_NAME_LENGTH = 64;

const LOCAL_FILE = 'SKILL.local.md';

const unquote = (value) => {
  const m = value.match(/^(["'])(.*)\1$/);
  return m ? m[2] : value;
};

/**
 * Reads YAML-style frontmatter: flat `key: value` lines, plus one nested level
 * for a key with no value followed by indented `key: value` lines (`metadata`).
 */
export function parseFrontmatter(text) {
  const match = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return null;
  const fields = {};
  let nested = null;
  for (const line of match[1].split('\n')) {
    const child = line.match(/^ {2,}([\w-]+):\s*(.*)$/);
    if (child && nested) {
      nested[child[1]] = unquote(child[2].trim());
      continue;
    }
    nested = null;
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    const value = kv[2].trim();
    if (value === '') {
      nested = {};
      fields[kv[1]] = nested;
    } else {
      fields[kv[1]] = unquote(value);
    }
  }
  return fields;
}

// Links written as [text](target): targets that are local markdown files.
function linkTargets(text) {
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((m) => m[1].split('#')[0])
    .filter((t) => t.endsWith('.md') && !/^[a-z]+:/i.test(t) && !t.startsWith('/'))
    .map((t) => t.replace(/^\.\//, ''));
}

function backtickMentions(text) {
  return [...text.matchAll(/`([^`\s]+)`/g)].map((m) => m[1].replace(/^\.\//, ''));
}

/**
 * Lints one skill. `files` maps paths relative to the skill folder (with `/`)
 * to their text. Returns `{ file, message }` problems; `file` is relative too.
 */
export function lintSkill({ name, files }, { knownSkills = new Set() } = {}) {
  const problems = [];
  const fail = (file, message) => problems.push({ file, message });
  const docs = Object.fromEntries(
    Object.entries(files)
      .filter(([path]) => path.endsWith('.md') && path !== LOCAL_FILE)
      .map(([path, text]) => [path, text.replace(/\r\n/g, '\n')]),
  );

  const skill = docs['SKILL.md'];
  if (skill === undefined) {
    fail('SKILL.md', 'missing SKILL.md');
    return problems;
  }

  if (!NAME_PATTERN.test(name) || name.length > MAX_NAME_LENGTH) {
    fail('SKILL.md', `folder name "${name}" must use lowercase letters, digits, and single hyphens (at most ${MAX_NAME_LENGTH} characters)`);
  }

  const fm = parseFrontmatter(skill);
  if (!fm) {
    fail('SKILL.md', 'missing YAML frontmatter delimited by --- lines');
  } else {
    for (const field of REQUIRED_FIELDS) {
      if (typeof fm[field] !== 'string' || !fm[field]) fail('SKILL.md', `frontmatter is missing "${field}"`);
    }
    if (typeof fm.name === 'string' && fm.name && fm.name !== name) {
      fail('SKILL.md', `frontmatter name "${fm.name}" must equal folder name "${name}"`);
    }
    const category = typeof fm.metadata === 'object' ? fm.metadata.category : undefined;
    if (!category) {
      fail('SKILL.md', 'frontmatter is missing "metadata.category"');
    } else if (!CATEGORIES.includes(category)) {
      fail('SKILL.md', `metadata.category "${category}" must be one of ${CATEGORIES.join(', ')}`);
    }
  }

  if (!skill.includes('`SKILL.local.md`')) fail('SKILL.md', 'does not tell the agent to read SKILL.local.md');

  const headings = new Set([...skill.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim()));
  for (const section of REQUIRED_SECTIONS) {
    if (!headings.has(section)) fail('SKILL.md', `missing section "## ${section}"`);
  }

  // Supporting files must be named in SKILL.md; markdown links must resolve.
  const links = linkTargets(skill);
  const mentioned = new Set([...links, ...backtickMentions(skill)]);
  for (const target of links) {
    if (!(target in docs) && target !== LOCAL_FILE) fail('SKILL.md', `links to ${target}, which does not exist`);
  }
  for (const path of Object.keys(docs)) {
    if (path === 'SKILL.md') continue;
    if (!mentioned.has(path)) fail(path, 'not referenced from SKILL.md');
  }
  if ('REFERENCE.md' in docs && !/^## Sources\s*$/m.test(docs['REFERENCE.md'])) {
    fail('REFERENCE.md', 'missing section "## Sources"');
  }

  // Slash commands written as `/name` in SKILL.md must name a real skill.
  // Reference files are not checked: they quote URL paths such as `/tmp`.
  for (const [, cmd] of skill.matchAll(/`\/([a-z][a-z0-9-]*)`/g)) {
    if (!knownSkills.has(cmd) && cmd !== name) fail('SKILL.md', `slash command \`/${cmd}\` does not match any skill folder`);
  }
  // Skills ship without agents, so a skill must not depend on one. The
  // User-Agent HTTP header is not an agent.
  for (const [path, text] of Object.entries(docs)) {
    for (const [ref] of text.matchAll(/\b[a-z][a-z0-9]*(?:-[a-z0-9]+)*-agent\b/gi)) {
      if (ref.toLowerCase() === 'user-agent') continue;
      fail(path, `references "${ref}", but skills must not depend on agents`);
    }
  }

  return problems;
}
