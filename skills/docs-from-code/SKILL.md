---
name: docs-from-code
description: Write or update user-facing documentation (usage guides, command and option references, API references, configuration references) directly from the code's public interface, so the docs match what the software really does, and report where existing docs are out of date. Use whenever the user says "document this API," "write docs for the CLI," "update the README usage," "the docs are out of date," or "generate a reference page."
argument-hint: <module-command-or-docs-page>
metadata:
  category: support
---

# docs-from-code

## Purpose

Keep documentation honest. The skill reads the public interface of the code (exported functions, CLI commands and flags, HTTP endpoints, configuration keys), compares it with the existing docs, and writes or updates pages so every name, default, and example matches the code. Each fact in the docs can be traced to the line that defines it.

## Trigger

Activate this skill when the user:
- Runs the slash command `/docs-from-code`.
- Says "document this API," "write docs for the CLI," "update the README usage section," "the docs are out of date," "write a configuration reference," or "generate a reference page."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Decide the target: a module, command, endpoint group, or docs page the user named; otherwise ask which part to document.
2. Find the existing docs for it (README, `docs/`, the docs site source, docstrings) and the docs style: headings, tone, code block language, and how examples are written.
3. Find the source of truth for the interface: CLI definitions and `--help` text, route definitions or an OpenAPI file, exported types and signatures, config schemas, and default values.

## Workflow

### Step 1: Extract the public interface
- List every public item in scope with its name, parameters or flags, types, defaults, return values or responses, errors, and the `file:line` where it is defined.
- Leave out internal items (not exported, undocumented on purpose, prefixed as private) unless the user asks.

### Step 2: Compare with the docs
- For each item, mark it as documented and correct, documented but wrong (name, default, type, behavior), or undocumented.
- List documented items that no longer exist in the code.

### Step 3: Write
- Update wrong entries, add missing ones, and remove or mark removed ones, in the existing style.
- For a new page, use this order: what it is for, a minimal example, the reference (one entry per item), and common errors.
- Write examples from real usage: the project's tests, examples folder, or the commands themselves. Run an example only if it is read-only and quick, such as `--help` or a dry run; otherwise mark it as not run.

### Step 4: Review and save
- Show the changes as a list, then edit the files after the user agrees. Keep the change limited to the docs in scope.

## Rules

- **The code is the source of truth.** Every name, default, type, and behavior in the docs must match the code; give its `file:line` in the report.
- **No promised features.** Never document planned or unreleased behavior as available.
- **Do not change code** to match the docs. If the code looks wrong, report it.
- **Keep the existing style and structure** of the docs.
- **Ask before editing**, and never delete a docs page without confirmation.

## Output Format

1. **Scope**: what was documented and the source files read.
2. **Drift found**: a table with the columns Item, Problem (wrong, missing, removed), and Code location.
3. **Changes**: the files edited and a one-line summary of each change.
4. **Not verified**: examples that were not run, and anything that could not be confirmed from the code.
5. **Possible code issues**: behavior that looks unintended, for the user to check.
