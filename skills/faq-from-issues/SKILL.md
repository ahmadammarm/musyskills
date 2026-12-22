---
name: faq-from-issues
description: Build or update an FAQ from questions users really ask in closed GitHub issues, discussions, or support threads, with answers checked against the current code and docs, and links back to the source threads. Use whenever the user says "write an FAQ," "turn our issues into an FAQ," "what do users keep asking," or "update the FAQ."
argument-hint: <source-or-label>
metadata:
  category: support
---

# faq-from-issues

## Purpose

Answer the questions users keep asking, once, in the docs. The skill collects questions from resolved issues, discussions, or support threads, groups the ones that ask the same thing, writes a short answer for each that is still true for the current version, and links the threads where it came from.

## Trigger

Activate this skill when the user:
- Runs the slash command `/faq-from-issues`.
- Says "write an FAQ," "turn our issues into an FAQ," "what do users keep asking," "update the FAQ," or "reduce repeated support questions."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Get the sources:
   - GitHub, if `gh` is installed and signed in: closed issues (`gh issue list --state closed --limit <n> --json number,title,body,labels,url,comments`), filtered by a label such as `question` if the project uses one; and Discussions, if the user asks (`gh` has no discussion command; use `gh api graphql` with the repository's `discussions` field, read-only, or a file the user exports).
   - Files or pasted support threads the user provides.
   Ask before reading more than a few hundred threads.
2. Find the existing FAQ (`FAQ.md`, a docs page, or a README section) and read it, so existing entries are updated rather than duplicated.
3. Note the current version of the project, so answers match it.

## Workflow

### Step 1: Collect real questions
- From each thread, extract the question the user was really asking and the answer that resolved it (a maintainer reply, a linked fix, or a docs link).
- Skip threads with no clear resolution, and bug reports whose answer was "fixed in version X" unless users on older versions still ask.

### Step 2: Group and rank
- Group threads asking the same thing. Rank groups by how many threads ask it and how recently.
- Keep groups with at least two threads, plus single questions the user marks as important.

### Step 3: Verify each answer
- Check each answer against the current code and docs: commands, options, file names, and behavior. If the answer changed since the thread, write the current answer.
- If an answer cannot be verified, mark it "(needs maintainer check)" instead of guessing.

### Step 4: Write the entries
- Write each entry as a question in the user's words, an answer of a few sentences or steps, any command or setting needed, and links to the docs and the source threads.
- Group entries by topic (installation, configuration, errors, billing, and so on) following the existing FAQ's structure if there is one.

### Step 5: Save
- Show the new and changed entries. Write them to the FAQ file after the user agrees, merging into existing sections. Ask before overwriting.

## Rules

- **Answers must be true today.** Verify against the current code and docs; mark anything unverified.
- **Real questions only.** Every entry comes from at least one real thread (linked as its source when the thread is public), unless the user asks for it directly.
- **No personal data.** Do not copy usernames, emails, or private details from threads into the FAQ.
- **Link only public sources.** Link a thread in the FAQ only if readers of the FAQ can open it. For a private repository or an internal support ticket, list it in your report instead, and leave it out of the FAQ file.
- **Read-only on the tracker.** Never comment on, label, close, or reopen issues or discussions.
- **Do not change docs outside the FAQ** without asking; suggest those changes instead.

## Output Format

1. **Sources**: what was read and how many threads.
2. **Entries**: new and updated entries grouped by topic, each with its source threads.
3. **Needs maintainer check**: entries whose answer could not be verified.
4. **Docs gaps**: questions that suggest a missing or unclear docs page.
5. **File**: the path written.
