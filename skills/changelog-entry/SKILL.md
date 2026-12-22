---
name: changelog-entry
description: Write entries for the current changes under the [Unreleased] section of the changelog, in the file's existing style, so the next release has accurate notes. Reads the diff, keeps only user-visible changes, sorts them into Added, Changed, Deprecated, Removed, Fixed, and Security, and merges them without duplicates. Use whenever the user says "add a changelog entry," "update the changelog," "log this change," or "note this in CHANGELOG."
argument-hint: <summary-or-diff>
metadata:
  category: development
---

# changelog-entry

## Purpose

Keep the changelog current as work happens, so a release never starts from a blank page. The skill reads what actually changed, describes it from the point of view of the people who use the project, and adds it under `[Unreleased]` in the style the file already uses. The `/release` skill later turns that section into a versioned release.

## Trigger

Activate this skill when the user:
- Runs the slash command `/changelog-entry`.
- Says "add a changelog entry," "update the changelog," "log this in CHANGELOG," or "write the changelog for this PR."
- Finishes a feature or fix and asks what to write in the changelog.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing anything, perform the following in order:

1. Find the changelog: `CHANGELOG.md`, `CHANGES.md`, `HISTORY.md`, or `NEWS.md` in the repository root (or the package folder in a monorepo). If none exists, offer to create `CHANGELOG.md` in the Keep a Changelog format from `REFERENCE.md`, and wait for the user's answer. If the file exists but has no `[Unreleased]` section, offer to add one directly under the header, and wait for the answer.
2. Read the changelog's header and its last two releases to learn its style: section names, bullet format, tense, prefixes such as `CLI:` or scopes, and links to issues.
3. Collect the changes: the staged and unstaged diff, and the commits on this branch that are not on the base branch (`git log <base>..HEAD` and `git diff <base>...HEAD`). If the user passed a summary, use it to focus, but check it against the diff.
4. Read `REFERENCE.md` in this skill's folder for the change types and examples.

## Workflow

### Step 1: Find the user-visible changes
- From the diff and commit messages, list each change a user, an integrator, or an operator would notice: new features or options, changed behavior or defaults, deprecations, removals, bug fixes, and security fixes.
- Leave out internal-only work (refactors, tests, CI, formatting) unless the existing changelog lists such items.

### Step 2: Classify and write
- Put each change under one type from `REFERENCE.md`. A security fix goes under Security even if it is also a bug fix.
- Write one line per change in the file's own style: what changed and why it matters to the reader, not which function was edited. Mention a breaking change plainly and say what users must do.

### Step 3: Merge into [Unreleased]
- Add the lines to the existing subsections of `[Unreleased]`, creating a subsection only if it is missing, in the order the file uses.
- Skip any change already described there; update a line instead of adding a near-duplicate.

### Step 4: Confirm and write
- Show the new or changed lines. Write them to the file once the user agrees, or right away if the user asked to write them directly.

## Rules

- **Only real changes.** Every line must be backed by the diff or the commits. Never invent features, fixes, or issue numbers.
- **Never edit released sections.** Only `[Unreleased]` changes.
- **Never bump versions or date a release.** That is the job of `/release`.
- **Follow the file's style** over the reference format when they differ.
- **Write for readers of the project**, not for its developers: no internal file names unless users interact with them.

## Output Format

1. **File**: the path of the changelog.
2. **Entries**: the lines added or updated, grouped by type.
3. **Left out**: changes found in the diff that were not added, with the reason (internal only, already listed).
