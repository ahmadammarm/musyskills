# musyskills

Install [Musyskills](https://github.com/ahmadammarm/musyskills) AI agent skills into Claude Code, Codex, Cursor, and Antigravity with one command. Requires Node.js 24 or later.

```
npx musyskills list
npx musyskills add pr-draft push-to-origin
npx musyskills add --all
```

## Commands

| Command | What it does |
|---|---|
| `list` | List the available skills |
| `add <skill...>` / `add --all` | Install skills, or update ones already installed by musyskills. With no names in a terminal, pick from a numbered list |
| `remove <skill...>` | Remove skills that musyskills installed |
| `update` | Update every skill musyskills installed to this CLI's version |
| `install` | Install the skills and tools listed in the project's `musyskills.json` |
| `verify` | Check that installed skills match `musyskills.json`; exits 1 on any difference (for CI) |
| `diff <skill>` | Show how an installed skill differs from the copy in this version |
| `doctor` | Show which tools were detected, where skills are, and their state |
| `new <name>` | Start a new skill in `./<name>` from the template (`--category`, `--reference`) |
| `lint [path...]` | Check skills you wrote: one skill folder, or a folder of them (`--known <dir>`) |
| `add github:owner/repo/path[@ref]` | Install a skill from GitHub after you review it, pinned to one commit and a content hash |
| `mcp` | Serve the installed skills (or, if none, every skill) as MCP prompts over stdio |

## Options

- `--tool <name>` (`-t`): `claude`, `codex`, `cursor`, or `antigravity`. Repeat it, or separate with commas, for several tools. Without it, musyskills detects tools from the project (`.claude/`, `AGENTS.md`, `.cursor/`, `.gemini/`, and similar). If nothing is found, it asks in an interactive terminal, and otherwise uses `claude`.
- `--global` (`-g`): install for your user instead of the current project.
- `--profile <name>` (`-p`): with `--global`, the Claude Code profile to install into: `work` for `~/.claude-work`, `default` for `~/.claude`. Repeat it, or separate with commas, for several. See [Claude Code profiles](#claude-code-profiles).
- `--force` (`-f`): overwrite or remove a skill that you edited, or that musyskills did not install.
- `--pack <name>`: with `add` or `list`, every skill in a category (`development`, `marketing`, `product`, `support`).
- `--no-save`: with `add` or `remove`, leave `musyskills.json` as it is.
- `--category <c>`: with `new`, the skill's category: `development` (default), `marketing`, `product`, or `support`.
- `--reference`: with `new`, also create `REFERENCE.md` for checklists, tables, and their sources.
- `--known <dir>`: with `lint`, a folder of other skills that slash commands may name.

## Where skills go

| Tool | Project | Global (`--global`) |
|---|---|---|
| claude | `.claude/skills/` | `~/.claude/skills/` |
| codex | `.agents/skills/` | `~/.agents/skills/` |
| cursor | `.cursor/skills/` | `~/.cursor/skills/` |
| antigravity | `.agents/skills/` | `~/.gemini/config/skills/` |

## Claude Code profiles

If you keep several Claude Code setups, such as `~/.claude-work` and `~/.claude-personal` started with `CLAUDE_CONFIG_DIR`, a global Claude install asks:

```
Do you use more than the default Claude (~/.claude)? (y/N) y
Claude profiles in your home folder:
  1) claude           ~/.claude
  2) claude-personal  ~/.claude-personal
  3) claude-work      ~/.claude-work
Pick numbers, or type the name after "claude-". Separate several with commas.
claude-work,personal
```

Answer `n` to use `~/.claude`. In scripts, pass `--profile work,personal` instead. Without a terminal and without `--profile`, skills go into `~/.claude`. When `CLAUDE_CONFIG_DIR` is set, that folder is used without asking. `update --global` and `doctor --global` cover every profile. Project installs are not affected.

musyskills records what it installed in a `.musyskills.json` file in each skills folder. It uses that record to update or remove only its own skills, and it never overwrites a skill you changed unless you pass `--force`.

## Teams

In a project, `add` writes `musyskills.json` (skills, tools, and the musyskills version). Commit it. Teammates and CI then run:

```
npx musyskills@<version> install   # install everything listed
npx musyskills@<version> verify    # fail if a skill is missing, outdated, or edited
```

If the version in `musyskills.json` differs from the CLI, musyskills stops and prints the exact command to use.

To fit a skill to your project, put your rules in `SKILL.local.md` next to its `SKILL.md`. Every skill reads that file first. musyskills never counts it as an edit, keeps it on update, and does not remove a skill that has one without `--force`. `musyskills diff <skill>` shows any direct edits.

## Write your own skill

```
npx musyskills new release-notes --category marketing --reference
npx musyskills lint release-notes
```

`new` copies the template; `lint` runs the same checks as the Musyskills repository (frontmatter and category, required sections, reference files, slash commands) and exits with `1` on any problem.

## Skills from GitHub

```
npx musyskills add github:acme/skills/skills/haiku-commit@v1.0.0
```

musyskills resolves the ref to one commit, downloads only text files (50 files, 1 MB at most), scans them for warning signs (pipe-to-shell, credential reads, collection URLs, hidden Unicode, encoded blobs, instructions to skip confirmation), prints `SKILL.md`, and installs only after you type the skill's name. In a project, `musyskills.json` records the source, commit, and content hash; `install` refuses files that no longer match, and `update` never moves the pin. Set `GITHUB_TOKEN` for private repositories or a higher rate limit.

## MCP server

```
claude mcp add musyskills -- npx -y musyskills mcp
```

`musyskills mcp` serves the skills installed in the project (or for your user, with `--global`) as MCP prompts, and each skill file as a resource, over stdio. Edits, `SKILL.local.md`, and skills from GitHub are included; when nothing is installed, it serves every bundled skill. Other clients use `{ "command": "npx", "args": ["-y", "musyskills", "mcp"] }`.

## GitHub Action

```yaml
- uses: ahmadammarm/musyskills@v2
  with:
    path: skills      # lint these skill folders
    verify: true      # and check musyskills.json
```

## License

MIT
