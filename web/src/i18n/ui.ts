// UI strings for the two site languages. Skill text (SKILL.md and
// REFERENCE.md) and the changelog stay in English in both languages.

export const languages = { en: 'English', id: 'Bahasa Indonesia' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'en';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** The language of a page, from its URL: pages under /id/ are Indonesian. */
export function getLang(url: URL): Lang {
  const path = url.pathname.slice(base.length);
  return path === '/id' || path.startsWith('/id/') ? 'id' : 'en';
}

/** A site path in the given language. Pages that exist only in English (the changelog) stay unprefixed. */
export function localeUrl(lang: Lang, path = '') {
  const clean = path.replace(/^\//, '');
  if (lang === defaultLang || clean.startsWith('changelog')) return `${base}/${clean}`;
  return `${base}/id/${clean}`;
}

/** The same page in the other language, for the language switcher. */
export function switchUrl(url: URL, to: Lang) {
  let path = url.pathname.slice(base.length).replace(/^\/id(\/|$)/, '/');
  if (path.startsWith('/changelog')) return `${base}${path}`;
  return to === defaultLang ? `${base}${path}` : `${base}/id${path}`;
}

export const categoryNames: Record<Lang, Record<string, string>> = {
  en: { development: 'Development', marketing: 'Marketing', product: 'Product', support: 'Support' },
  id: { development: 'Pengembangan', marketing: 'Pemasaran', product: 'Produk', support: 'Dukungan' },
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
  'nav.language': 'Language',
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
  'skill.englishOnly': 'Skill text is in English, the language the agent reads.',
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

const id: Record<UiKey, string> = {
  'meta.description':
    'Musyskills, singkatan dari Must be yours skills: skill agent untuk developer dan orang-orang yang merilis software bersama mereka. Review dan amankan kode, buat pull request, rilis dengan aman, lalu tulis pengumuman, user story, dan FAQ dengan Claude Code, Codex, Cursor, atau Antigravity.',
  'meta.title': 'Musyskills · Skill agent yang wajib dimiliki setiap developer',
  'skip': 'Langsung ke konten',
  'nav.skills': 'Skill',
  'nav.docs': 'Dokumentasi',
  'nav.builder': 'Builder',
  'nav.changelog': 'Changelog',
  'nav.language': 'Bahasa',
  'theme.toLight': 'Ganti ke tema terang',
  'theme.toDark': 'Ganti ke tema gelap',
  'copy': 'Salin',
  'copied': 'Tersalin',
  'copy.fallback': 'Pilih lalu salin',
  'footer.tagline': 'Musyskills · Must be yours skills · Lisensi MIT',
  'home.headline': 'Skill agent yang wajib dimiliki setiap developer.',
  'home.intro':
    '{count} alur kerja Markdown untuk engineer dan tim yang merilis bersama mereka: review dan amankan perubahan, buat pull request, rilis dengan aman, lalu umumkan rilisnya, rencanakan rilis berikutnya, dan jawab pertanyaan pengguna. Pasang ke Claude Code, Codex, Cursor, atau Antigravity dengan satu perintah.',
  'home.browse': 'Lihat skill',
  'home.readDocs': 'Baca dokumentasi',
  'home.requires': 'Butuh Node.js 24 atau lebih baru · Bisa offline setelah terpasang',
  'home.skills': 'Skill',
  'home.skillsNote': 'Setiap skill adalah satu file {file}. Baca dulu sebelum memasang, atau {link}.',
  'home.browseSource': 'lihat kode sumbernya',
  'home.search': 'Cari skill',
  'home.searchPlaceholder': 'Cari berdasarkan nama atau tugas',
  'home.filter': 'Saring per paket',
  'home.all': 'Semua',
  'home.noResults': 'Tidak ada skill yang cocok. Coba kata atau paket lain.',
  'home.shown': '{n} dari {total} skill',
  'home.other': 'Cara lain memasang',
  'home.plugin': 'Plugin Claude Code',
  'home.pluginNote': 'Memasang semua skill sekaligus. Skill dipanggil sebagai {cmd}.',
  'home.everySkill': 'Semua skill, ke semua tool di proyek',
  'home.everySkillNote': 'CLI mendeteksi tool dari proyek Anda dan memasang ke folder masing-masing.',
  'home.pack': 'Satu paket',
  'home.packNote': 'Pasang semua skill dari satu paket, misalnya marketing atau support.',
  'home.copyFolder': 'Salin foldernya sendiri',
  'home.copyFolderNote': 'Tanpa Node.js. Salin satu folder dari {dir} ke direktori skill milik tool Anda.',
  'home.whereSkillsGo': 'Lihat di mana setiap tool mencari skill',
  'home.write': 'Tulis skill sendiri',
  'home.writeNote': 'Isi formulir dan dapatkan SKILL.md yang lolos pemeriksaan yang sama dengan skill di repositori ini.',
  'home.openBuilder': 'Buka skill builder',
  'skill.breadcrumb': 'skill',
  'skill.runWith': 'Jalankan dengan',
  'skill.asPlugin': 'Sebagai plugin',
  'skill.source': 'Sumber',
  'skill.pack': 'Paket',
  'skill.trySaying': 'Coba ucapkan',
  'skill.reference': 'Referensi',
  'skill.referenceNote': 'Skill ini membaca {file} dari foldernya untuk checklist, tabel, dan sumber.',
  'skill.showReference': 'Tampilkan referensi',
  'skill.onThisPage': 'Di halaman ini',
  'skill.previous': 'Sebelumnya',
  'skill.next': 'Berikutnya',
  'skill.more': 'Skill lainnya',
  'skill.englishOnly': 'Teks skill ditulis dalam bahasa Inggris, bahasa yang dibaca agent.',
  'builder.title': 'Skill builder',
  'builder.description': 'Tulis skill agent baru di browser dan unduh SKILL.md yang lolos pemeriksaan Musyskills.',
  'builder.intro':
    'Isi kolom-kolom berikut. Pratinjau dan hasil pemeriksaan diperbarui saat Anda mengetik, dengan aturan yang sama seperti {cmd}. Tidak ada data yang keluar dari browser Anda.',
  'builder.name': 'Nama',
  'builder.nameHint': 'Kata huruf kecil yang disambung tanda hubung, misalnya release-notes. Nama ini menjadi nama folder dan slash command.',
  'builder.descriptionField': 'Deskripsi',
  'builder.descriptionHint': 'Apa yang dilakukan skill dan kapan dipakai. Sertakan frasa yang biasa diucapkan pengguna; agent mencocokkan frasa itu.',
  'builder.argumentHint': 'Argument hint',
  'builder.argumentHintHint': 'Apa yang bisa diberikan pengguna setelah slash command, misalnya <file-or-branch>.',
  'builder.category': 'Paket',
  'builder.sectionsTitle': 'Bagian',
  'builder.purpose': 'Tujuan (Purpose)',
  'builder.purposeHint': 'Apa yang dicapai skill dan alasannya, dalam dua atau tiga kalimat.',
  'builder.trigger': 'Frasa pemicu (Trigger)',
  'builder.triggerHint': 'Satu frasa per baris. Baris slash command ditambahkan otomatis.',
  'builder.preflight': 'Pemeriksaan awal (Pre-flight Checks)',
  'builder.preflightHint': 'Satu pemeriksaan per baris, berurutan. Baris SKILL.local.md ditambahkan otomatis.',
  'builder.workflow': 'Alur kerja (Workflow)',
  'builder.workflowHint': 'Langkah dalam markdown. Awali setiap langkah dengan heading "### Step N:".',
  'builder.rules': 'Aturan (Rules)',
  'builder.rulesHint': 'Satu aturan per baris: apa yang tidak boleh dilakukan agent, dan apa yang harus ditanyakan dulu.',
  'builder.output': 'Format output (Output Format)',
  'builder.outputHint': 'Satu bagian laporan akhir per baris.',
  'builder.reference': 'REFERENCE.md (opsional)',
  'builder.referenceHint': 'Tabel dan checklist yang dibaca skill. Jika diisi, sertakan bagian "## Sources".',
  'builder.preview': 'Pratinjau',
  'builder.checks': 'Pemeriksaan',
  'builder.ok': 'Lolos semua pemeriksaan.',
  'builder.problems': '{n} masalah perlu diperbaiki:',
  'builder.copySkill': 'Salin SKILL.md',
  'builder.downloadSkill': 'Unduh SKILL.md',
  'builder.downloadReference': 'Unduh REFERENCE.md',
  'builder.next': 'Simpan file di folder yang namanya sama dengan skill, lalu periksa dengan {cmd}.',
  'builder.reset': 'Mulai ulang',
  '404.title': 'Halaman tidak ditemukan',
  '404.headline': 'Halaman ini tidak ada.',
  '404.body': 'Tautannya mungkin sudah usang. Tampilkan semua skill dari terminal Anda:',
  '404.home': 'Ke halaman utama',
};

const dictionaries: Record<Lang, Record<UiKey, string>> = { en, id };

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
