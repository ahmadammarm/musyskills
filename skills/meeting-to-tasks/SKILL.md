---
name: meeting-to-tasks
description: Turn meeting notes or a transcript into a clear list of decisions, action items with owners and due dates, and open questions, using only what was actually said, and asking before assigning anything that was not explicitly assigned. Use whenever the user says "turn these notes into tasks," "what are the action items," "summarize this meeting," "who agreed to do what," or pastes a meeting transcript.
argument-hint: <notes-file-or-pasted-text>
metadata:
  category: product
---

# meeting-to-tasks

## Purpose

Make sure nothing agreed in a meeting gets lost. The skill reads the notes or transcript, pulls out the decisions, the tasks with who owns them and when they are due, and the questions left open, and keeps a short quote from the source for each so people can check it. It never guesses an owner or a deadline.

## Trigger

Activate this skill when the user:
- Runs the slash command `/meeting-to-tasks`.
- Says "turn these notes into tasks," "what are the action items," "summarize this meeting," "who's doing what," or "write the follow-up."
- Pastes a meeting transcript or notes.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before extracting, perform the following in order:

1. Get the source: a file the user names, or the pasted notes or transcript. If there is none, ask for it.
2. Find the meeting date (in the notes, the file name, or ask). It is needed to turn "by Friday" into a date.
3. List the attendees named in the source. Use names exactly as they appear.

## Workflow

### Step 1: Read the whole source
- Read it to the end before extracting anything. Later parts often change or cancel what was agreed earlier.

### Step 2: Extract decisions
- List each decision that was clearly made, with a short quote or the timestamp where it was made. Leave out ideas that were only discussed.

### Step 3: Extract action items
- For each task someone agreed to do or was asked to do, record:
  - the task, starting with a verb;
  - the owner, only if a person was named or volunteered;
  - the due date, only if one was said, converted to a calendar date using the meeting date, with the original words kept next to it ("Friday → 2027-01-08") so the user can check the conversion;
  - the source quote or timestamp.
- Mark the owner or due date as "unassigned" or "no date" when the source does not give one.

### Step 4: Extract open questions and risks
- List questions left unanswered, items deferred to another meeting, and risks raised, each with who raised it if known.

### Step 5: Confirm the gaps
- Show the list. For every unassigned task or missing date, ask the user who owns it and when it is due, or keep it marked. Do not fill them in yourself.

### Step 6: Hand over
- Give the final list in the chat, and offer to save it as a markdown file or a follow-up message draft. Write a file only after the user agrees.

## Rules

- **Only what was said.** No invented tasks, owners, deadlines, or decisions. Owners and dates not stated in the source stay unassigned until the user supplies them.
- **Keep the evidence.** Every decision and task carries a short quote or timestamp from the source.
- **Later beats earlier.** If the source changes a decision or task, use the final version and note the change.
- **Never send or create.** Do not send messages, emails, or calendar invites, and do not create tickets, unless the user asks and confirms.
- **Keep it private.** Do not include side remarks or personal comments from the transcript that are not decisions, tasks, or questions.

## Output Format

1. **Meeting**: title or topic, date, and attendees.
2. **Decisions**: a numbered list, each with its quote or timestamp.
3. **Action items**: a table with the columns Task, Owner, Due, and Source.
4. **Open questions and risks**: a list with who raised each.
5. **Needs your input**: tasks without an owner or date.
