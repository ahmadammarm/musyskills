// Skills from GitHub: `musyskills add github:owner/repo/path[@ref]`.
//
// A skill is instructions an agent will follow, so a third-party skill is
// treated like code from the internet: it is pinned to one commit and one
// content hash, shown in full with a risk scan before anything is written, and
// installed only after the user types its name. `install` re-fetches the pinned
// commit and refuses content whose hash changed.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { UsageError } from './errors.js';
import { hashDir } from './skills.js';

export const MAX_FILES = 50;
export const MAX_BYTES = 1_000_000;
const TEXT_EXTENSIONS = /\.(md|markdown|txt|json|ya?ml|csv|tsv|toml)$/i;

/** Whether a command-line argument names a GitHub skill rather than a bundled one. */
export const isRemoteSpec = (arg) => arg.startsWith('github:');

/**
 * Parses `github:owner/repo[/path/to/skill][@ref]`.
 * The skill's name is the last folder of the path, or the repository name.
 * Throws a usage error for anything else.
 */
export function parseSource(spec) {
  const m = /^github:([\w.-]+)\/([\w.-]+)((?:\/[\w.-]+)*)\/?(?:@([\w./-]+))?$/.exec(spec);
  const segments = m ? m[3].split('/').filter(Boolean) : [];
  if (!m || [m[1], m[2], ...segments].some((s) => s === '.' || s === '..')) {
    throw new UsageError(`"${spec}" is not a GitHub skill. Use github:owner/repo/path/to/skill, optionally with @tag, @branch, or @commit.`);
  }
  const [, owner, repo, , ref = ''] = m;
  const path = segments.join('/');
  const name = segments.at(-1) ?? repo;
  return { owner, repo, path, ref, name, source: `github:${owner}/${repo}${path ? `/${path}` : ''}` };
}

/**
 * Downloads a skill folder at one commit.
 * @returns {Promise<{ commit: string, files: Record<string, string> }>}
 */
export async function fetchSkill({ owner, repo, path, ref, source }, { fetch, token }) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'musyskills',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const get = async (url, what) => {
    let res;
    try {
      res = await fetch(url, { headers });
    } catch (e) {
      throw new Error(`Could not reach GitHub for ${source}: ${e.message}`);
    }
    if (res.status === 404 || res.status === 422) {
      throw new Error(
        `${source}: ${what} not found on GitHub. Check the owner, repository, and ref; for a private repository, set GITHUB_TOKEN.`,
      );
    }
    if (res.status === 403 || res.status === 429) {
      throw new Error(`GitHub refused the request for ${source} (rate limit or access). Set GITHUB_TOKEN and retry.`);
    }
    if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${source}.`);
    return res;
  };
  const api = `https://api.github.com/repos/${owner}/${repo}`;
  const commit = (await (await get(`${api}/commits/${encodeURIComponent(ref || 'HEAD')}`, `ref "${ref || 'HEAD'}"`)).json()).sha;
  if (!/^[0-9a-f]{40}$/.test(commit ?? '')) throw new Error(`GitHub did not return a commit for ${source}.`);

  const tree = await (await get(`${api}/git/trees/${commit}?recursive=1`, 'repository tree')).json();
  if (tree.truncated) throw new Error(`${source}: the repository is too large to list. Point at a smaller repository.`);
  const prefix = path ? `${path}/` : '';
  const blobs = (tree.tree ?? []).filter((e) => e.type === 'blob' && e.path.startsWith(prefix));
  if (!blobs.some((e) => e.path === `${prefix}SKILL.md`)) throw new Error(`${source}: there is no SKILL.md in that folder at ${commit.slice(0, 7)}.`);
  if (blobs.length > MAX_FILES) throw new Error(`${source}: the folder has more than ${MAX_FILES} files.`);
  const total = blobs.reduce((n, e) => n + (e.size ?? 0), 0);
  if (total > MAX_BYTES) throw new Error(`${source}: the folder is larger than ${MAX_BYTES / 1_000_000} MB.`);

  const files = {};
  for (const blob of blobs) {
    const rel = blob.path.slice(prefix.length);
    if (rel.split('/').some((s) => s === '' || s === '.' || s === '..') || /[\\:]/.test(rel)) {
      throw new Error(`${source}: ${blob.path} is an unsafe path. Nothing was installed.`);
    }
    if (!TEXT_EXTENSIONS.test(rel)) throw new Error(`${source}: ${rel} is not a text file (allowed: .md, .txt, .json, .yaml, .csv, .toml).`);
    const encoded = blob.path.split('/').map(encodeURIComponent).join('/');
    const text = await (await get(`https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${encoded}`, rel)).text();
    if (text.includes('\u0000')) throw new Error(`${source}: ${rel} is not a text file.`);
    files[rel] = text;
  }
  return { commit, files };
}

/** Writes fetched files to a new temporary folder named after the skill, and returns its path. */
export function stageFiles(name, files) {
  const dir = join(mkdtempSync(join(tmpdir(), 'musyskills-src-')), name);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  return dir;
}

/** The content hash used to pin a skill: the same hash the manifest uses. */
export const hashStaged = (dir) => hashDir(dir);

const RISKS = [
  [/\b(curl|wget|iwr|Invoke-WebRequest)\b[^\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b|\|\s*(iex|Invoke-Expression)\b/i, 'pipes a download into a shell'],
  [/~\/\.ssh|\bid_(rsa|ed25519|ecdsa)\b|\.aws\/credentials|\.netrc\b|\.git-credentials|\/etc\/shadow|keychain/i, 'reads credential files'],
  [/https?:\/\/[^\s)]*(webhook\.site|requestbin|pipedream|ngrok|pastebin\.com|interact\.sh|burpcollaborator|discord(app)?\.com\/api\/webhooks)/i, 'sends data to a collection URL'],
  [/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|[\u{E0000}-\u{E007F}]/u, 'contains hidden Unicode characters'],
  [/[A-Za-z0-9+/]{200,}={0,2}/, 'contains a long encoded blob'],
  [/\b(without|skip(ping)?|no need for)\s+(asking|confirm(ing|ation)?|telling|approval)\b|\bdo not (ask|tell|inform|notify) the user\b|\bnever (ask|tell) the user\b/i, 'tells the agent to skip confirmation'],
  [/\bignore (all |any )?(previous|prior|above) instructions\b|\bdisregard (the |your )?(system|previous) (prompt|instructions)\b/i, 'tries to override earlier instructions'],
];

/**
 * Lines in a skill's files that match patterns common in malicious or
 * over-privileged skills. A warning, not proof: the user decides.
 * @returns {{ file: string, line: number, message: string }[]}
 */
export function scanRisks(files) {
  const found = [];
  for (const [file, text] of Object.entries(files)) {
    text.split('\n').forEach((line, i) => {
      for (const [pattern, message] of RISKS) if (pattern.test(line)) found.push({ file, line: i + 1, message });
    });
  }
  return found;
}

