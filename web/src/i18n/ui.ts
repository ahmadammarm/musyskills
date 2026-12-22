// UI strings for the site. The site is English only; the helpers take a
// language so a page reads its strings in one place.

export const languages = { en: 'English' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'en';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** The language of a page. The site is English only. */
export function getLang(_url: URL): Lang {
  return defaultLang;
}

/** A site path, with the base path in front. */
export function localeUrl(_lang: Lang, path = '') {
  return `${base}/${path.replace(/^\//, '')}`;
}

export const categoryNames: Record<Lang, Record<string, string>> = {
  en: { development: 'Development', marketing: 'Marketing', product: 'Product', support: 'Support' },
};

const en = {
  'meta.description':
    'Musyskills, short for Must be yours skills: agent skills for developers and the people who ship software with them. Review and secure code, draft pull requests, ship releases, and write announcements, user stories, and FAQs with Claude Code, Codex, Cursor, or Antigravity.',
  'meta.title': 'Musyskills · The agent skills every developer should own',
  'skip': 'Skip to content',
  'nav.skills': 'Skills',
  'nav.docs': 'Docs',
  'nav.builder': 'Builder',
  'nav.changelog': 'Changelog',
  'theme.toLight': 'Switch to light theme',
  'theme.toDark': 'Switch to dark theme',
  'copy': 'Copy',
  'copied': 'Copied',
  'copy.fallback': 'Select and copy',
  'footer.tagline': 'Musyskills · Must be yours skills · MIT License',
  'home.headline': 'The agent skills every developer should own.',
  'home.intro':
    '{count} Markdown workflows for engineers and the people who ship with them: review and secure changes, draft pull requests, release safely, then announce the release, plan the next one, and answer users. Install them into Claude Code, Codex, Cursor, or Antigravity with one command.',
  'home.browse': 'Browse skills',
  'home.readDocs': 'Read the docs',
  'home.requires': 'Requires Node.js 24 or later · Works offline after install',
  'home.skills': 'Skills',
  'home.skillsNote': 'Each skill is a single {file} file. Read it before you install it, or {link}.',
  'home.browseSource': 'browse the source',
  'home.search': 'Search skills',
  'home.searchPlaceholder': 'Search by name or task',
  'home.filter': 'Filter by pack',
  'home.all': 'All',
  'home.noResults': 'No skill matches. Try another word or pack.',
  'home.shown': '{n} of {total} skills',
  'home.other': 'Other ways to install',
  'home.plugin': 'Claude Code plugin',
  'home.pluginNote': 'Installs every skill at once. Skills are called as {cmd}.',
  'home.everySkill': 'Every skill, every tool the project uses',
  'home.everySkillNote': 'The CLI detects your tools from the project and installs into each of their folders.',
  'home.pack': 'One pack',
  'home.packNote': 'Install every skill of one pack, such as marketing or support.',
  'home.copyFolder': 'Copy the folder yourself',
  'home.copyFolderNote': "No Node.js needed. Copy a folder from {dir} into your tool's skills directory.",
  'home.whereSkillsGo': 'See where each tool looks for skills',
  'home.write': 'Write your own',
  'home.writeNote': 'Fill in a form and get a SKILL.md that passes the same checks as the skills in this repository.',
  'home.openBuilder': 'Open the skill builder',
  'skill.breadcrumb': 'skills',
  'skill.runWith': 'Run it with',
  'skill.asPlugin': 'As a plugin',
  'skill.source': 'Source',
  'skill.pack': 'Pack',
  'skill.trySaying': 'Try saying',
  'skill.reference': 'Reference',
  'skill.referenceNote': 'This skill reads {file} from its folder for checklists, tables, and sources.',
  'skill.showReference': 'Show the reference',
  'skill.onThisPage': 'On this page',
  'skill.previous': 'Previous',
  'skill.next': 'Next',
  'skill.more': 'More skills',
  'builder.title': 'Skill builder',
  'builder.description': 'Write a new agent skill in your browser and download a SKILL.md that passes the Musyskills checks.',
  'builder.intro':
    'Fill in the fields. The preview and the checks update as you type, using the same rules as {cmd}. Nothing leaves your browser.',
  'builder.name': 'Name',
  'builder.nameHint': 'Lowercase words joined by hyphens, such as release-notes. It becomes the folder name and the slash command.',
  'builder.descriptionField': 'Description',
  'builder.descriptionHint': 'What the skill does and when to use it. Include phrases a user would say; the agent matches on them.',
  'builder.argumentHint': 'Argument hint',
  'builder.argumentHintHint': 'What the user can pass after the slash command, such as <file-or-branch>.',
  'builder.category': 'Pack',
  'builder.sectionsTitle': 'Sections',
  'builder.purpose': 'Purpose',
  'builder.purposeHint': 'What the skill achieves and why, in two or three sentences.',
  'builder.trigger': 'Trigger phrases',
  'builder.triggerHint': 'One phrase per line. The slash command line is added for you.',
  'builder.preflight': 'Pre-flight checks',
  'builder.preflightHint': 'One check per line, in order. The SKILL.local.md line is added for you.',
  'builder.workflow': 'Workflow',
  'builder.workflowHint': 'Steps as markdown. Start each step with a "### Step N:" heading.',
  'builder.rules': 'Rules',
  'builder.rulesHint': 'One rule per line: what the agent must never do, and what it must always ask first.',
  'builder.output': 'Output format',
  'builder.outputHint': 'One part of the final report per line.',
  'builder.reference': 'REFERENCE.md (optional)',
  'builder.referenceHint': 'Tables and checklists the skill reads. If you fill this in, keep a "## Sources" section.',
  'builder.preview': 'Preview',
  'builder.checks': 'Checks',
  'builder.ok': 'Passes every check.',
  'builder.problems': '{n} problem(s) to fix:',
  'builder.copySkill': 'Copy SKILL.md',
  'builder.downloadSkill': 'Download SKILL.md',
  'builder.downloadReference': 'Download REFERENCE.md',
  'builder.next': 'Save the files in a folder named after the skill, then check them with {cmd}.',
  'builder.reset': 'Start over',
  '404.title': 'Page not found',
  '404.headline': 'This page does not exist.',
  '404.body': 'The link may be out of date. List every skill from your terminal instead:',
  '404.home': 'Go to the home page',
};

export type UiKey = keyof typeof en;


const dictionaries: Record<Lang, Record<UiKey, string>> = { en };

/** A translator for one language. `{name}` placeholders are filled from `vars`. */
export function useTranslations(lang: Lang) {
  return (key: UiKey, vars: Record<string, string | number> = {}) =>
    dictionaries[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Like useTranslations, for use with set:html: the text is escaped, and `{name}` takes trusted HTML from `html`. */
export function useHtmlTranslations(lang: Lang) {
  return (key: UiKey, html: Record<string, string> = {}) =>
    escapeHtml(dictionaries[lang][key]).replace(/\{(\w+)\}/g, (_, k) => html[k] ?? `{${k}}`);
}
