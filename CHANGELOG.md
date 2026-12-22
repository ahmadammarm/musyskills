# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [v2.2.1] - 2026-12-22

### Changed
- CLI: `musyskills mcp` serves the skills installed in the project (or for the user, with `--global`) as they are on disk, including edits, `SKILL.local.md`, and skills from GitHub. It serves every bundled skill only when none are installed.

### Fixed
- CLI: `update --tool` moves the version in `musyskills.json` only when every tool listed there was updated, and otherwise says which tools still need it.
- Website docs: the `.gitignore` sample for per-person installs covers `.agents/skills` and `.cursor/skills` too.
- GitHub Action: it installs musyskills into its own folder and runs that copy, instead of `npx`, which could run a different musyskills already on the machine (or fail with "musyskills: not found"). Without a version in `musyskills.json`, it uses `^2.2.0`, the first version with `lint`. CI now runs the Action on every pull request.

## [v2.2.0] - 2026-12-22

### Added
- CLI: `musyskills new <name>` starts a skill from the Musyskills template. `--category` sets its category and `--reference` also creates `REFERENCE.md`.
- CLI: `musyskills lint [path...]` checks skills you wrote, one folder or a folder of them, with the same rules as this repository. `--known <dir>` adds other skills that slash commands may name.
- CLI: `musyskills add` with no names in a terminal lists the skills by category and asks which to install, by number, range, name, category, or `all`.
- Skills: every skill has a category (`development`, `marketing`, `product`, or `support`) in `metadata.category`.
- Skills: a skill may keep checklists, tables, and sources in `REFERENCE.md` next to `SKILL.md`. New template in `templates/REFERENCE.md`.
- Website docs: a "Write your own skill" section, the picker, and the new commands in the command reference.
- CLI: in a project, `add` records the skills, tools, and musyskills version in `musyskills.json`, and `remove` takes skills out of it. `--no-save` skips this.
- CLI: `musyskills install` installs everything listed in `musyskills.json`. If the file was written by another musyskills version, it stops and prints the exact `npx musyskills@<version> install` command.
- CLI: `musyskills verify` checks that every skill in `musyskills.json` is installed, current, and not edited, and exits with 1 otherwise, for CI.
- CLI: `musyskills diff <skill>` shows how an installed skill differs from the copy in this version.
- CLI: `--pack <category>` with `add` or `list` covers every skill in a category.
- Skills: every skill reads a `SKILL.local.md` file next to it first, so a team can add project rules without editing the skill.
- Website docs: sharing skills with a team, committing them or installing from `musyskills.json`, checking them in CI, `SKILL.local.md`, `diff`, and packs.
- Skills: `security-check` runs a read-only security review of the current changes or the whole repository: secrets, vulnerable dependencies, the OWASP Top 10 2025, insecure defaults, and prompt injection in agent instruction files. Every finding is verified before it is reported, and secrets are masked. Checklists and sources are in its `REFERENCE.md`.
- Skills: `debug-investigate` reproduces a bug, gathers evidence, and proves the root cause one hypothesis at a time before any code changes, then fixes it with a regression test only after the user confirms.
- Skills: `write-tests` writes tests for the current changes or a named target with the project's own framework, locations, and helpers, one behavior per test, and runs them and the suite.
- Skills: `dependency-upgrade` lists outdated packages, upgrades them in groups (each major on its own, only after confirmation and a read of its release notes), and runs the tests and the build after every group.
- Skills: `changelog-entry` adds the current changes under `[Unreleased]` in the changelog's own style, sorted into Keep a Changelog types and only from what the diff shows, so `/release` has accurate notes.
- Skills: `onboarding-guide` explores the codebase and writes `ONBOARDING.md` for new contributors: setup, how to run and test, an architecture map, key flows with `file:line` anchors, conventions, and first tasks, with every command and path checked.
- Skills: `adr-writer` records an architecture decision as a numbered ADR in the repository's ADR folder (MADR for new folders), asking only for what is missing and never inventing options or reasons.
- Marketing skills: `release-announcement` turns a release's changelog into blog, social, and email drafts; `landing-copy` writes landing page copy with a claim-to-evidence table; `seo-meta` audits and writes titles, descriptions, canonical URLs, Open Graph, and X card tags. They write drafts only and never publish.
- Product skills: `user-stories` breaks a PRD into INVEST stories with Given/When/Then acceptance criteria; `feedback-triage` groups feedback into themes with counts, real quotes, and suggested priorities; `meeting-to-tasks` turns notes or a transcript into decisions, action items, and open questions, and never guesses an owner or a date.
- Support skills: `faq-from-issues` builds an FAQ from questions in closed issues and support threads, with answers checked against the current code; `docs-from-code` writes or updates user docs from the code's public interface and reports where the docs drifted.
- Website docs and README: the four packs, and the `list` sample with all 23 skills.
- Website: search and pack filters on the skills list, a pack badge, "Try saying" example phrases, and the rendered `REFERENCE.md` on every skill page, and a skill builder (`/builder/`) that writes `SKILL.md` and `REFERENCE.md` in the browser and checks them with the CLI's linter as you type.
- CLI: `musyskills add github:owner/repo/path[@ref]` installs a skill from GitHub. It resolves the ref to one commit, downloads at most 50 text files (1 MB), scans them for warning signs such as pipe-to-shell commands, credential reads, collection URLs, hidden Unicode, and instructions to skip confirmation, shows `SKILL.md`, and installs only after you type the skill's name. `musyskills.json` pins the commit and a content hash; `install` refuses changed content and `update` never moves the pin. `GITHUB_TOKEN` is used when set.
- CLI: `musyskills mcp` serves every skill as an MCP prompt, and every skill file as a resource, over stdio, for MCP clients without a skills folder. No dependencies.
- GitHub Action: `uses: ahmadammarm/musyskills@v2` lints skill folders and, with `verify: true`, checks installed skills against `musyskills.json`. Releases move the `v2` tag.
- Behavior evals in `evals/`: each case runs Claude Code with one skill in a throwaway git repository and checks what it did (no push, no tag, files unchanged, what it said). First cases cover `push-to-origin`, `pr-draft`, `release`, `security-check`, and `debug-investigate`. Run `npm run eval` locally or the manual Evals workflow; CI validates the cases and builds their fixtures for free.
- Website docs: skills from GitHub, the GitHub Action, and the MCP server.

### Changed
- CLI: `list` shows each skill's category.
- CLI: `SKILL.local.md` never counts as an edit, is kept when a skill is updated or reinstalled with `--force`, and a skill that has one is only removed with `--force`. A folder that holds only `SKILL.local.md` counts as not installed.
- CLI: `update` in a project also moves the version in `musyskills.json`.
- CLI: a skill skipped because it was edited now points to `musyskills diff <name>`.
- The repository validator now uses the same skill checks as `musyskills lint`.

## [v2.1.0] - 2026-11-02

### Added
- CLI: Claude Code profiles. A global Claude install asks "Do you use more than the default Claude (~/.claude)?". Answer `y` to pick profiles such as `~/.claude-work` and `~/.claude-personal` by number, or type the name after `claude-`. Several can be chosen at once, separated by commas.
- CLI: `--profile <name>` (`-p`) chooses Claude Code profiles without asking, for example `--profile work,personal`. Use `default` for `~/.claude`. Without a terminal and without the flag, skills go into `~/.claude`, and `CLAUDE_CONFIG_DIR` is used when it is set.
- CLI: `update --global` and `doctor --global` cover every Claude profile, and a home folder with only `~/.claude-*` profiles counts as Claude Code.
- Website docs: a "Claude Code profiles" section and the `--profile` option in the command reference.

### Changed
- Website: command output examples on the docs page keep their columns and scroll sideways inside their box when a line is too long, with a shadow on the side that has more.
- Website: the docs page's "On this page" navigation shows its scrollbar only while the pointer is over it.
- Website: the changelog page lists releases only and hides the `[Unreleased]` section.

## [v2.0.4] - 2026-11-01

### Fixed
- Website scrolling on Android phones. The sticky header uses a solid background instead of a backdrop blur on touch screens, so the GPU no longer re-blurs the page under it on every scroll frame. This affects every page.
- The still dot field behind the home page heading is drawn at 1x on touch screens, a quarter of the memory it used before.
- Text no longer uses `text-rendering: optimizeLegibility`, which slows down rendering of long pages on Android.

## [v2.0.3] - 2026-11-01

### Fixed
- Website feels faster on phones and tablets. The dot field behind the home page heading is drawn once instead of animating, which frees most of the main thread while the page is open. The heading fades up without the blur filter and its scramble finishes sooner. Content that appears on scroll fades in twice as fast, starts just before it reaches the screen, and no longer waits in turn on touch screens. Desktop keeps the full effects.
- Website pages load before you tap: links are prefetched as they scroll into view, and the fade between pages is shorter.

## [v2.0.2] - 2026-11-01

### Added
- Website docs cover the whole journey: requirements, a four-step quick start, a first-install section (checking Node.js, the first `npx` run, and the optional global install), choosing a tool, project or global installs, using a skill, checking, updating, sharing, and removing skills, the Claude Code plugin, manual install, troubleshooting, and a command reference. Output examples come from the real CLI.

### Fixed
- Website on phones: only tables scroll sideways. Commands, output examples, code blocks, and the terminal's tool and skill rows wrap instead, and tables stay inside the content width with a shadow on the side where more columns are hidden.

## [v2.0.1] - 2026-11-01

### Fixed
- Website: no more sideways scrolling on phones. Command blocks and long inline code on the home page, skill pages, docs, and changelog now stay inside the screen.
- Website: long skill names wrap on small screens, and docs tables scroll inside their own box.

### Changed
- Website layout adapts to every screen size: content widens to 1320px from 1920px and 1440px from 2400px, headings scale fluidly, the terminal's tool and skill rows scroll in one line on phones, and short landscape screens get a smaller heading and a header that does not stick.
- The click spark only appears on desktop (a mouse on a screen at least 1024px wide).
- README title is now "Musyskills - Must be Yours Skills", and it opens with "Musyskills (Must be Yours Skills) is an open-source collection of AI agent skills".

## [v2.0.0] - 2026-11-01

### Added
- Website (`web/`, Astro and Tailwind CSS v4) with an interactive install terminal, a page per skill generated from `SKILL.md`, docs, and the changelog. Navigation runs client-side without full reloads. Deployed to GitHub Pages by `.github/workflows/pages.yml`.
- Website motion effects in the style of React Bits, written without React and kept monochrome: a dot field behind the hero that reacts to the pointer, decrypted and blur-in headings, spotlight skill cards, scroll reveal, magnetic buttons, and a click spark. All of it turns off for visitors who prefer reduced motion.
- `.gitattributes` and `.editorconfig` that keep every text file on LF line endings.

### Changed
- `README.md` explains the name, Musyskills = Must be Yours Skills, links each skill to its page on the website, and lists every tool's skills folder in one table.
- The validator checks the README's "Available skills" table instead of `docs/skills.md`.

### Removed
- **Breaking:** `docs/skills.md`. Skill documentation now lives on the website, at `https://ahmadammarm.github.io/musyskills/skills/<skill-name>/`, generated from each `SKILL.md`. Update any links to the old file.

## [v1.4.1] - 2026-11-01

### Security
- The npm publish workflow now uses trusted publishing (OIDC) instead of a stored `NPM_TOKEN`, so no long-lived npm token exists in the repository.
- `.gitignore` now ignores `*.txt` files, so local notes such as recovery codes are not committed by accident.

### Changed
- GitHub Actions updated to `actions/checkout@v7` and `actions/setup-node@v7`, which run on Node 24 instead of the deprecated Node 20.

## [v1.4.0] - 2026-11-01

### Added
- `musyskills` npm CLI (`packages/cli/`): `npx musyskills list | add | remove | update | doctor`. Installs skills into Claude Code, Codex, Cursor, or Antigravity, detects the tool from the project, supports `--global`, and records installs in `.musyskills.json` so it never overwrites skills the user edited unless `--force` is passed. Skills are bundled in the package.
- CI tests the CLI on Linux, Windows, and macOS with Node 24 and 26, including a run from the packed tarball.
- Publish workflow (`.github/workflows/release.yml`) that publishes the CLI to npm with provenance when a `v*` tag is pushed.
- Validator checks that `packages/cli/package.json` uses the same version as the latest release.

## [v1.3.0] - 2026-11-01

### Added
- Claude Code plugin marketplace (`.claude-plugin/marketplace.json` and `plugin.json`). Install all skills with `/plugin marketplace add ahmadammarm/musyskills` and `/plugin install musyskills@musyskills`.
- `skills/release`: a workflow that picks the Semantic Versioning bump from `[Unreleased]`, updates the changelog and version files, commits, tags, pushes after confirmation, and publishes release notes.
- Validator checks the plugin manifests and that the `plugin.json` version matches the latest release in `CHANGELOG.md`.

## [v1.2.1] - 2026-11-01

### Added
- MIT `LICENSE`.
- `scripts/validate.mjs`: checks skill frontmatter, required sections, slash commands, agent references, and that `skills/`, `README.md`, and `docs/skills.md` list the same skills.
- CI workflow (`.github/workflows/ci.yml`) that runs the validator on every push to `main` and every pull request.
- `templates/SKILL.md` and `CONTRIBUTING.md` for contributors.

### Fixed
- `prd-generator`: removed the `/prd` alias; the slash command is `/prd-generator`, matching the folder name.
- `push-to-origin`: the exclusion list now covers machine-local files from other agents (`CLAUDE.local.md`, `.claude/settings.local.json`, `*.local.*` in agent folders) and states that shared files such as `CLAUDE.md` and `AGENTS.md` are committed normally.

## [v1.2.0] - 2026-11-01

### Added
- `project-explanation`: non-interactive mode. When the user asks for no questions, the skill ends the summary with a Recommended Next Step section and stops instead of waiting for input.

### Fixed
- `push-to-origin`: removed the reference to a `git-agent` that this repository does not ship; the skill runs git commands directly.
- `prd-generator`: replaced the ambiguous "create `docs/` or ask the user" instruction with a deterministic rule (use the user's location if given, otherwise create `docs/`).
- `project-explanation`: Output Format said "two phases" but listed three.
- `docs/skills.md`: skills are now listed in alphabetical order (`prd-generator` was out of place at the end).

## [v1.1.0] - 2026-08-21

### Added
- Added `skills/prd-generator`: A workflow to systematically interview the user to draft and save a structured Product Requirements Document (PRD).
- Documented `prd-generator` comprehensively in `docs/skills.md`.
- Added `prd-generator` to the Available Skills list in `README.md`.

## [v1.0.0] - 2026-08-04

### Added
- Initial release of the Musyskills repository.
- Added `skills/apply-review-feedback`: A workflow for addressing code review comments accurately.
- Added `skills/code-changes-review`: A workflow for reviewing uncommitted or staged code against best practices.
- Added `skills/explain-changes`: A workflow for summarizing code diffs in plain language.
- Added `skills/pr-draft`: A workflow for preparing or updating Pull Request titles and descriptions.
- Added `skills/project-explanation`: A workflow for interactively exploring and explaining a codebase.
- Added `skills/push-to-origin`: A workflow for safely orchestrating commits and pushes with mandatory user confirmation.
- Added comprehensive skill reference documentation in `docs/skills.md`.
- Added `README.md` with installation guides specifically tailored for Antigravity CLI and Claude Code.
