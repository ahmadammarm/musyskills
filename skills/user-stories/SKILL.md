---
name: user-stories
description: Break a PRD, feature brief, or epic into small, independent user stories with Given/When/Then acceptance criteria, ordered for delivery, and saved as a markdown backlog. Works well on the output of /prd-generator. Use whenever the user says "write user stories," "break this PRD into stories," "split this epic," "write acceptance criteria," or "turn this into tickets."
argument-hint: <prd-file-or-feature>
metadata:
  category: product
---

# user-stories

## Purpose

Turn a requirements document into work a team can pick up. The skill splits a PRD or feature description into user stories that each deliver something a user can see, are small enough for one sprint, and come with acceptance criteria that can be tested. It keeps every story traceable to the requirement it came from.

## Trigger

Activate this skill when the user:
- Runs the slash command `/user-stories`.
- Says "write user stories," "break this PRD into stories," "split this epic," "write acceptance criteria," or "turn this into tickets."
- Has just written a PRD with `/prd-generator`.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Find the source: the PRD file the user named, the newest `docs/PRD-*.md` file (where `/prd-generator` saves them), or the feature description in the conversation. If there is none, ask for it.
2. Read the source in full: goals, users, requirements, non-goals, and open questions.
3. Look for an existing backlog format in the repository (a `stories/` or `backlog/` folder, issue templates). Match it if one exists.
4. Read `REFERENCE.md` in this skill's folder for the story format, the INVEST checks, the splitting patterns, and the acceptance criteria style.

## Workflow

### Step 1: List the user roles and goals
- Name each type of user in the source and what they want to achieve. Use the source's names for them.

### Step 2: Draft the stories
- For each requirement, write one or more stories in the format from `REFERENCE.md`.
- Split any story that is too large with the splitting patterns in `REFERENCE.md`, so each one still delivers something usable on its own.
- Write technical enablers (setup, migrations) only when a user story cannot be delivered without them, and mark them as enablers.

### Step 3: Write acceptance criteria
- Give each story one to six scenarios in Given/When/Then form, always including the main path, covering the main path, edge cases, and error cases stated or clearly implied by the source.
- Where the source is silent on a behavior that a scenario needs, do not invent it: add the question to an "Open questions" list and mark the story as blocked on it.

### Step 4: Check and order
- Check each story against INVEST from `REFERENCE.md` and fix the failures.
- Order the stories: the smallest end-to-end slice first, then by value and by dependencies. Note each dependency.
- Map each story to its source requirement, and list any requirement that has no story.

### Step 5: Save
- Show a summary. Write the backlog to `docs/stories/<feature>.md` (or the existing backlog folder) after the user agrees. Ask before overwriting.

## Rules

- **Only what the source says.** Do not add features, users, or behaviors the PRD does not contain. Gaps become open questions.
- **Every story delivers user value** or is labeled as an enabler.
- **Testable criteria.** Every acceptance criterion describes something that can be observed and checked, with no vague words such as "fast" or "user-friendly" unless they are measured.
- **No estimates or assignees** unless the user asks; those are the team's call.
- **Never create tickets in an issue tracker** without the user's explicit request; produce the markdown backlog.

## Output Format

1. **Source**: the document used.
2. **Stories**: in delivery order, each with ID, title, story sentence, acceptance criteria, dependencies, and source requirement.
3. **Coverage**: requirements with no story, if any.
4. **Open questions**: gaps found in the source, each with the stories it blocks.
5. **File**: the path written.
