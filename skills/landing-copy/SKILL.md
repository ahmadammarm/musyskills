---
name: landing-copy
description: Write or rewrite landing page copy (headline, subheadline, feature sections, social proof slots, FAQ, and calls to action) from the features that actually exist in the code and docs, with a table linking every claim to its evidence. Use whenever the user says "write copy for our landing page," "improve the homepage text," "write a hero section," or "make the website copy better."
argument-hint: <page-or-audience>
metadata:
  category: marketing
---

# landing-copy

## Purpose

Write marketing copy that sells the product without promising what it does not do. The skill learns what the product really does from its code, docs, and changelog, asks who the page is for, and writes copy whose every claim can be traced to evidence. Proof such as testimonials and numbers is left as clearly marked slots for the user to fill with real data.

## Trigger

Activate this skill when the user:
- Runs the slash command `/landing-copy`.
- Says "write landing page copy," "rewrite our homepage," "write a hero section," "improve the website text," or "write feature blurbs."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing, perform the following in order:

1. Read the README, the docs, the changelog, and the existing landing page source if there is one.
2. Ask, unless already known: who the page is for, the one action the page should lead to (sign up, install, book a demo, star the repo), and any words or claims to avoid.
3. Note the brand voice from existing copy. If there is none, propose one in a line (for example, "plain and direct") and continue.

## Workflow

### Step 1: Build the feature inventory
- List the features the product has, each with its evidence: a docs page, a command, a code path (`file:line`), or a changelog entry.
- Mark features that are planned, experimental, or behind a flag. They do not go in the copy unless the user says so, and then only labeled as such.

### Step 2: Find the message
- Pick the main problem the audience has and the main outcome the product gives them.
- Choose three to five features that best support that outcome.

### Step 3: Write the page
- Draft these blocks, skipping any the user does not want:
  1. Headline: the outcome, in under about 10 words.
  2. Subheadline: who it is for and how it works, in one or two sentences.
  3. Primary call to action, and a secondary one if useful.
  4. Feature sections: a short title and two or three sentences each, benefit first.
  5. How it works: three steps, if the product has a clear flow.
  6. Social proof: placeholders only, such as `[TESTIMONIAL: name, role, quote]` or `[METRIC: number of users]`.
  7. FAQ: up to six real questions from issues, docs, or support, with answers backed by the docs. Skip the block if there are none; never write a question that no source asks.
  8. Closing call to action.
- Offer two or three headline alternatives.

### Step 4: Check the claims
- Build the claim table: every factual claim in the copy with its evidence. Rewrite or remove any claim without evidence.

### Step 5: Hand over
- Show the copy in the chat, or write it to a file the user names. If the user asks to edit the landing page source directly, change only text content, keep the markup and components, and ask before writing.

## Rules

- **Evidence for every claim.** No feature, integration, speed, security, or compatibility claim without a source in the repository or docs.
- **No invented proof.** Never write testimonials, customer names, logos, ratings, user counts, or benchmarks. Leave marked placeholders.
- **No superlatives you cannot prove** ("fastest," "most secure," "#1"), and no claims about competitors.
- **Never publish.** Deploying or changing a live site is the user's step.
- **Keep the user's voice and banned words** from `SKILL.local.md` or the conversation.

## Output Format

1. **Audience and goal**: one line each.
2. **Copy**: the blocks in page order, with headline alternatives.
3. **Claim table**: the columns Claim, Evidence (file, doc, or changelog entry).
4. **Placeholders to fill**: every social proof or data slot left for the user.
