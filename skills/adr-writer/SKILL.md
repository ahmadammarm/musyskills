---
name: adr-writer
description: Record an architecture decision as a numbered Architecture Decision Record (ADR) in the repository's ADR folder. Interviews the user only for what is missing (context, decision drivers, options considered, the choice and why, consequences), grounds the context in the code, and follows the folder's existing format and numbering. Use whenever the user says "write an ADR," "record this decision," "document why we chose X," or "add an architecture decision record."
argument-hint: <decision-title>
metadata:
  category: development
---

# adr-writer

## Purpose

Capture why a technical decision was made, while the reasons are still fresh. Code shows what was built, not which alternatives were rejected or what trade-offs were accepted. This skill turns a conversation into a short, numbered record that future contributors can find next to the code.

## Trigger

Activate this skill when the user:
- Runs the slash command `/adr-writer`.
- Says "write an ADR," "record this decision," "document why we chose X over Y," or "add an architecture decision record."
- Has just settled a significant technical choice (a database, a framework, an API style, a deployment model) and wants it written down.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Look for an existing ADR folder: `docs/adr/`, `doc/adr/`, `docs/decisions/`, `docs/architecture/decisions/`, or `adr/`. Note the file naming, the numbering width, and the template the existing records use.
2. If no folder exists, propose `docs/adr/` with the MADR format from `REFERENCE.md`, and wait for the user's answer before creating anything.
3. Read one or two existing ADRs to match their style and level of detail.
4. Read `REFERENCE.md` in this skill's folder for the templates, status values, and numbering rules.

## Workflow

### Step 1: Gather what is already known
- Take the title from the argument or the conversation.
- Collect the context, options, and reasons the user has already given in this conversation.
- Read the code, configuration, or documents the decision concerns, so the context section describes the real situation.

### Step 2: Interview for the gaps
- Ask only for what is still missing, one question at a time, in this order:
  1. The problem or need that forced a decision.
  2. The decision drivers: the qualities or constraints that mattered most.
  3. The options that were seriously considered.
  4. The chosen option and the main reason for it.
  5. The consequences: what gets better, what gets worse, and what follow-up work it creates.
  6. The status: proposed or accepted.
- If the user does not know an answer, leave that part out or mark it, rather than filling it in.

### Step 3: Number and name the file
- Take the highest existing number and add one, padded to the same width (for example `0007`).
- Build the filename from the number and a short kebab-case title, matching the existing pattern (for example `0007-use-postgresql-for-event-storage.md`).

### Step 4: Draft, confirm, and write
- Draft the record in the folder's format: MADR for a new folder, as listed in `REFERENCE.md`.
- Show the draft and write the file after the user confirms.

### Step 5: Link related records
- If the new decision replaces an earlier ADR, offer to change only that record's status line to "Superseded by" with a link to the new one. Make that edit only after the user confirms.
- If the project keeps an ADR index (a README in the folder or a list in the docs), offer to add the new entry.

## Rules

- **Only the user's reasoning.** Never invent options, reasons, drivers, or consequences that the user did not give and the code does not show. Mark unknowns instead.
- **Accepted records are history.** Never rewrite or renumber an existing ADR. The only allowed change is its status line, and only after confirmation.
- **Keep the project's format.** Match the existing template, numbering, and filename style over the reference format.
- **No overwriting.** Never write over an existing file; pick the next number instead.
- **One decision per record.** If the conversation covers several decisions, propose separate ADRs.

## Output Format

1. **File**: the path of the new ADR.
2. **Title and status**: as written in the record.
3. **Summary**: one line stating the decision and its main reason.
4. **Related records**: any ADR marked as superseded or index updated, or "none."
