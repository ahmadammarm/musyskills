---
name: feedback-triage
description: Group a batch of user feedback (GitHub issues, support tickets, survey answers, app reviews, or pasted notes) into themes with counts, real quotes, affected users, and a suggested priority, and flag duplicates, bugs, and urgent items. Use whenever the user says "triage this feedback," "what are users asking for," "group these issues," "summarize the survey answers," or "find the top complaints."
argument-hint: <source-or-file>
metadata:
  category: product
---

# feedback-triage

## Purpose

Turn a pile of feedback into a short list of themes a team can act on. The skill reads every item, groups items that describe the same need or problem, counts them, keeps real quotes as evidence, and suggests what to look at first, without inventing demand that is not in the data.

## Trigger

Activate this skill when the user:
- Runs the slash command `/feedback-triage`.
- Says "triage this feedback," "group these issues," "what are users asking for," "summarize the survey," "find the top complaints," or "cluster these tickets."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before grouping, perform the following in order:

1. Get the feedback:
   - A file or folder the user names (CSV, JSON, markdown, text).
   - Pasted text in the conversation.
   - GitHub issues, if the user asks and `gh` is installed and signed in: `gh issue list --state <open|all> --limit <n> --json number,title,body,labels,createdAt,comments`. Read only; ask before fetching more than a few hundred items.
2. Confirm the scope: the time range, the product area, and whether closed items count.
3. Note the fields available for each item (ID, date, source, user or account type, rating) so the counts can be split by them.

## Workflow

### Step 1: Read and clean
- Read every item. Merge exact duplicates and items that reference each other ("same as #12"), and count them once with the number of reporters.
- Set aside items that are not feedback (spam, test entries, thank-you notes) and count them.

### Step 2: Classify each item
- Give each item a type: bug, feature request, usability problem, question or confusion, performance, praise, or other.
- Note the product area it concerns.

### Step 3: Group into themes
- Group items that describe the same underlying need or problem, even when worded differently. Name each theme by the user's need ("Can't find export settings"), not by a proposed solution.
- Keep themes specific. Split a theme if its items need different fixes; merge themes that would get the same fix.

### Step 4: Size and prioritize
- For each theme, record the item count, the number of distinct users or accounts if known, the trend over the time range if dates exist, and two or three short real quotes with their item IDs.
- Suggest a priority (High, Medium, Low) from reach, severity (data loss, blocked work, annoyance), and trend. Explain the reason in one line.
- Flag urgent items separately: security reports, data loss, outages, legal or privacy issues.

### Step 5: Report
- Write the report in the Output Format. Offer to save it to a file, and to draft stories for the top themes with `/user-stories`.

## Rules

- **Real data only.** Counts come from the items read; quotes are copied word for word with their item ID, except that personal details inside a quote (names, emails, phone numbers, account IDs) are replaced with `[redacted]`. Never invent or merge quotes, users, or numbers.
- **Protect personal data.** Do not copy email addresses, phone numbers, or other personal details into the report; refer to items by ID.
- **Read-only.** Never label, close, comment on, or reply to issues or tickets unless the user asks for that specific action and confirms it.
- **Say what is missing.** If the sample is small or one-sided (only one channel, only angry users), state it next to the results.
- **Priority is a suggestion.** Present it with its reason; the decision is the user's.

## Output Format

1. **Scope**: sources, time range, items read, duplicates merged, and items set aside.
2. **Urgent**: items needing action now, with IDs and why.
3. **Themes**: a table ordered by suggested priority, with the columns Theme, Type, Items, Users, Trend, Priority, and Reason, followed by two or three quotes per theme with item IDs.
4. **Bugs to confirm**: likely bugs with reproduction details where the items give them.
5. **Caveats**: gaps in the data and how they could skew the result.
