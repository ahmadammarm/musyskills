---
name: release-announcement
description: Turn a released version's changelog entries into ready-to-edit announcement drafts (a blog post, a short social post or thread for X or LinkedIn, and an email to users) that describe only what actually shipped. Use whenever the user says "announce this release," "write release notes for users," "draft a launch post," "tweet about v2.1," or "email users about the update."
argument-hint: <version-or-latest>
metadata:
  category: marketing
---

# release-announcement

## Purpose

Tell users what is new in a release, in language they care about, without overselling it. The skill reads the changelog for one version, picks the changes that matter to users, and writes drafts for each channel the user wants. Every claim in a draft traces back to a changelog entry. Nothing is posted or sent.

## Trigger

Activate this skill when the user:
- Runs the slash command `/release-announcement`.
- Says "announce this release," "write a launch post," "draft release notes for users," "post about v2.1 on X or LinkedIn," or "email our users about the update."
- Has just finished `/release` and wants to tell people about it.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Find the changelog (`CHANGELOG.md`, `CHANGES.md`, `HISTORY.md`, or the hosting platform's release notes if the user points to them).
2. Pick the version: the one the user named, or the newest dated release. If the newest section is `[Unreleased]`, ask whether to announce unreleased work or wait for the release.
3. Read the README and the product's website or docs, if present, to learn the product's name, audience, and voice.
4. Ask which channels the user wants (blog post, social post or thread, email), unless they already said. If the user has no preference, draft all three.
5. Read `REFERENCE.md` in this skill's folder for channel formats and length limits.

## Workflow

### Step 1: Choose what to announce
- From the version's entries, keep the changes users will notice: new features, visible improvements, important fixes, breaking changes, and security fixes that need user action.
- Rank them by how many users they affect. Pick one headline change and two to four supporting ones.
- For every breaking change or required action, plan a clear "what you need to do" line.

### Step 2: Translate into benefits
- For each chosen change, write what the user can now do or no longer has to worry about. Keep the feature name next to the benefit so readers can find it.
- Use the product's own terms. Do not add capabilities, numbers, or comparisons the changelog does not state.

### Step 3: Draft each channel
- Write each requested draft with the structure in `REFERENCE.md`: a blog post with a headline, intro, sections, and an upgrade note; a social post (or a short thread) within the platform limit; an email with a subject line, preview text, body, and one call to action.
- Include the upgrade or install command, and the link to the full changelog or release page if one exists.

### Step 4: Check the claims
- Build a table mapping every claim in the drafts to the changelog line it came from. Remove or rewrite any claim without a source line.
- Check each social draft against its character limit.

### Step 5: Hand over
- Write the drafts to `announcements/<version>.md` (or the folder the user prefers), or show them in the chat if the user does not want a file. Ask before overwriting an existing file.

## Rules

- **Never publish or send.** Produce drafts only. Posting, emailing, and scheduling are for the user.
- **Only what shipped.** Every claim must come from the version's changelog entries. No invented features, metrics, customer names, quotes, or performance numbers.
- **Breaking changes are never hidden.** If the release has a breaking change or a required action, every channel mentions it.
- **No hype words without substance.** Avoid "revolutionary," "game-changing," and similar; describe the change instead.
- **Respect the limits** of each platform in `REFERENCE.md`.

## Output Format

1. **Version**: the version announced and the changelog section used.
2. **Drafts**: one section per channel, or the file path where they were written.
3. **Claim check**: a table with the columns Claim, Changelog entry.
4. **Left out**: changelog entries not used and why (internal only, minor).
