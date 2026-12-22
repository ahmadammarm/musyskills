---
name: dependency-upgrade
description: Upgrade outdated or named dependencies safely. Lists what is outdated, groups patch and minor updates, handles each major update on its own after reading its release notes for breaking changes, and runs the tests and the build after every group. Use whenever the user says "update dependencies," "upgrade X," "bump packages," "we're behind on versions," or "fix the outdated warnings."
argument-hint: <package-or-all>
metadata:
  category: development
---

# dependency-upgrade

## Purpose

Bring dependencies up to date without breaking the project. Updating everything at once makes failures hard to trace; this skill upgrades in small groups, reads what changed before each major upgrade, adapts the code where an API changed, and proves each step with the project's own tests and build.

## Trigger

Activate this skill when the user:
- Runs the slash command `/dependency-upgrade`.
- Says "update dependencies," "upgrade packages," "bump X to the latest," "we're behind on versions," or "upgrade to the new major of X."
- Asks to act on outdated-package or deprecation warnings.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before changing anything, perform the following in order:

1. Run `git status`. If there are uncommitted changes, stop and ask the user to commit or stash them first, so every upgrade can be reviewed and reverted on its own.
2. Detect the package manager from the lockfile, using the table in `REFERENCE.md`. If there are several (a monorepo, or front end and back end), ask which to upgrade unless the user already said.
3. Find the test and build commands (package scripts, `Makefile`, CI workflow) and run them once. If they fail before any upgrade, stop and report it: upgrades cannot be verified on a broken baseline.
4. Read `REFERENCE.md` in this skill's folder for the commands per ecosystem and the semantic versioning rules.

## Workflow

### Step 1: List what is outdated
- Run the "outdated" command for the ecosystem. If the user named packages, limit the list to them.
- Classify each update as patch, minor, or major using the rules in `REFERENCE.md`, including the `0.x` caveat.

### Step 2: Plan the groups
- Group all patch and minor updates of runtime dependencies together, and all patch and minor updates of development tooling together.
- Put each major update in its own group. Keep packages that must move together (a framework and its plugins, `react` and `react-dom`) in one group.
- Show the plan as a table and **wait for the user's confirmation of every major update.** The user may drop any group.

### Step 3: Read what changed (major updates)
- For each confirmed major update, read the package's changelog, release notes, or migration guide between the current and the target version.
- Search the code for every API listed as removed, renamed, or changed, and note each place to adapt.

### Step 4: Upgrade one group
- Before touching the group, save a copy of the manifest and the lockfile (or, if the user wants commits, start from the previous group's commit), so this group can be undone without losing earlier groups.
- Update the group with the package manager's own command, which also updates the lockfile.
- Adapt the code for the breaking changes found in Step 3.

### Step 5: Verify
- Run the tests and the build. Also run the linter and the type checker if the project has them.
- If something fails and the fix is small and clearly caused by the upgrade, fix it. Otherwise revert this group only: restore the manifest and the lockfile from the copy saved in Step 4, undo the code changes made for this group, and record why. Never restore them from git when earlier groups are still uncommitted, because that would also undo those groups.
- If the user wants commits, commit each successful group on its own with a message naming the packages and versions.

### Step 6: Repeat and summarize
- Go back to Step 4 for the next group, then write the report.

## Rules

- **Never apply a major update without the user's confirmation.**
- **Never edit a lockfile by hand.** Only the package manager changes it.
- **No forcing.** Do not use flags that override peer-dependency or resolution checks (such as `--force` or `--legacy-peer-deps`) unless the user asks.
- **One group at a time.** Never start the next group while the current one fails.
- **Do not change the runtime or toolchain** (Node, Python, Go, Java versions, the package manager itself) unless asked.
- **Do not silence what breaks.** No disabling tests, adding type ignores, or pinning around a failure to get a green run; revert the group instead.
- **No commits or pushes unless the user wants them.**
- **Do not install tools.** If a command needs a tool or plugin that is not available (for example `cargo outdated`), report it and check versions another way, such as the package registry page.

## Output Format

1. **Upgraded**: a table with the columns Package, From, To, Type (patch, minor, major), and Result (upgraded, reverted, skipped).
2. **Code changes**: each place adapted for a breaking change, with `file:line` and the reason.
3. **Reverted or skipped**: each group not applied and why.
4. **Verification**: the commands run after the last group and their results.
5. **Left for later**: remaining outdated packages and the reason (major not confirmed, blocked by another package).
