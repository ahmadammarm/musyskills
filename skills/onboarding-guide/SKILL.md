---
name: onboarding-guide
description: Explore a codebase and write ONBOARDING.md for new contributors, covering prerequisites, setup, how to run and test, an architecture map, key flows traced through the code, conventions, and good first tasks. Every command and path in the guide is checked against the repository. Use whenever the user says "write an onboarding guide," "help new developers get started," "document how to start on this repo," or "create ONBOARDING.md."
argument-hint: <audience-or-focus>
metadata:
  category: development
---

# onboarding-guide

## Purpose

Give a new contributor one document that takes them from a fresh clone to their first useful change. Unlike `/project-explanation`, which explains a project in the conversation, this skill writes a lasting `ONBOARDING.md` to the repository, grounded in the actual code, with every command and path checked.

## Trigger

Activate this skill when the user:
- Runs the slash command `/onboarding-guide`.
- Says "write an onboarding guide," "create ONBOARDING.md," "help new developers get started," or "document how to get started on this repo."
- Prepares for a new team member or open-source contributors.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before exploring, perform the following in order:

1. Run `git status` and note the default branch.
2. Read the README, CONTRIBUTING, any existing docs folder, and the package manifests and lockfiles.
3. If the user named an audience or focus (for example, "front-end contributors" or "the billing service"), narrow the guide to it.
4. If `ONBOARDING.md` already exists, read it and ask whether to update it in place or replace it. Wait for the answer.

## Workflow

### Step 1: Map the project
- Identify the languages, frameworks, and runtime versions (version files such as `.nvmrc`, `.python-version`, `go.mod`, `rust-toolchain.toml`, or engine fields).
- List the top-level folders and what each is responsible for. In a monorepo, list the packages and how they depend on each other.
- Find the entry points: the server start, the CLI binary, the app root, the job runners.

### Step 2: Find the commands
- Collect the commands to install, run, test, lint, and build from package scripts, `Makefile`, task runners, CI workflows, and container files.
- Note required services (database, queue, cache) and how the project starts them (compose files, scripts).
- List required environment variables from example env files (`.env.example`) and config loaders. Record variable names only, never values from real env files.

### Step 3: Trace the key flows
- Pick three to five flows a new contributor will touch first (for example: a request from route to database, a background job, the build pipeline, authentication).
- For each, follow the code and write the path as a short list of steps with `file:line` anchors.

### Step 4: Collect the conventions
- Read the lint and format config, the test layout, the branch and commit conventions (CONTRIBUTING, commit history, PR templates), and patterns repeated across the code (error handling, logging, folder structure for a new feature).

### Step 5: Verify
- Check that every command and path you plan to include exists.
- Run read-only commands (for example, `--help`, listing tests, a type check that writes no output, such as `tsc --noEmit`) to confirm they work. Run install, build, or test commands only if the user agrees, since they can be slow or change files.
- Mark anything you could not verify as "(not verified)" in the guide.

### Step 6: Write the guide
- Draft `ONBOARDING.md` in the repository root (or the docs folder, if the project keeps guides there) with these sections, skipping any that do not apply:
  1. Prerequisites
  2. Setup
  3. Run and test
  4. Architecture map
  5. Key flows
  6. Conventions
  7. Where to find things
  8. Good first tasks
  9. Getting help
- For "Good first tasks," suggest small, real starting points: open issues labeled for beginners, missing tests, or TODOs, with paths.
- Show a short outline and write the file once the user agrees.

## Rules

- **Grounded only.** Every command, path, and version in the guide must exist in the repository. Mark anything unverified.
- **No secrets.** Never copy values from real env files, credentials, or internal URLs that appear only in local config. Variable names are fine.
- **No overwriting without asking.** Never replace an existing `ONBOARDING.md` or other doc without the user's confirmation.
- **No slow or changing commands without consent.** Install, build, migrate, and test runs need the user's go-ahead.
- **Write for a newcomer.** Explain project-specific terms the first time they appear.

## Output Format

1. **File**: the path written or updated.
2. **Sections**: the sections included, with one line each on what they cover.
3. **Not verified**: the commands or facts marked "(not verified)" and why.
4. **Suggestions**: gaps found while writing (for example, a missing `.env.example` or an undocumented setup step), and a pointer to `/project-explanation` for interactive questions.
