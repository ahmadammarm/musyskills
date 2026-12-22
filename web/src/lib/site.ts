import cliPkg from '../../../packages/cli/package.json';
import { TOOLS, TOOL_NAMES } from '../../../packages/cli/src/targets.js';

export const VERSION: string = cliPkg.version;
export const REPO = 'https://github.com/ahmadammarm/musyskills';
export const NPM = 'https://www.npmjs.com/package/musyskills';

export type ToolName = 'claude' | 'codex' | 'cursor' | 'antigravity';
export const tools = TOOLS as Record<ToolName, { project: string; global: string; markers: string[] }>;
export const toolNames = TOOL_NAMES as ToolName[];

export const toolLabels: Record<ToolName, string> = {
  claude: 'Claude Code',
  codex: 'Codex',
  cursor: 'Cursor',
  antigravity: 'Antigravity',
};

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path = '') => `${base}/${path.replace(/^\//, '')}`;

/** First sentence of a skill description, for cards and meta tags. */
export function summary(description: string) {
  return description.split(/(?<=\.)\s/)[0];
}

/** The packs, in display order. */
export const CATEGORY_ORDER = ['development', 'marketing', 'product', 'support'] as const;

/** Phrases a user would say, taken from the quoted examples in a skill's description. */
export function triggerPhrases(description: string): string[] {
  // Skip a quoted word that names a word rather than a request (`even without the word "push"`).
  return [...description.matchAll(/(?<!\bword )["\u201C]([^"\u201D]{3,80})["\u201D]/g)]
    .map((m) => m[1].trim().replace(/[,.;:]$/, ''))
    .filter((p, i, all) => all.indexOf(p) === i)
    .slice(0, 6);
}
