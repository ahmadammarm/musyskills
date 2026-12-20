# Contributing to Musyskills

Thanks for helping improve Musyskills. This guide covers how to add or change a skill.

## Skill format

Each skill lives in its own folder: `skills/<skill-name>/SKILL.md`. Start from [`templates/SKILL.md`](templates/SKILL.md).

- **Frontmatter**: `name`, `description`, `argument-hint`, and `metadata.category` are required. `name` must equal the folder name, because tools use the folder name as the slash command, and uses lowercase letters, digits, and single hyphens. `category` is one of `development`, `marketing`, `product`, or `support`, nested under `metadata:` as the Agent Skills spec expects for extra fields:

  ```yaml
  metadata:
    category: development
  ```
- **Reference files**: long checklists, tables, and command lists go in `REFERENCE.md` next to `SKILL.md` (start from [`templates/REFERENCE.md`](templates/REFERENCE.md)). More `.md` files are fine when one gets too long. SKILL.md must name every such file and say when to read it, for example "Read `REFERENCE.md` in this skill's folder before Step 2." `REFERENCE.md` needs a `## Sources` table listing each outside source and its license.
- **Outside material**: write it in your own words and credit it in `## Sources`; never paste text from another project. Sources under a share-alike license (for example CC-BY-SA) contribute ideas only, never their wording.
- **Sections**: every skill needs these `##` sections: Purpose, Trigger, Pre-flight Checks, Workflow, Rules, Output Format. Extra sections (for example Edge Cases) are fine.
- **Slash commands**: only reference `/<skill-name>` for skills that exist in `skills/`. Do not invent aliases.
- **Self-contained**: a skill must not depend on agents, scripts, or tools that this repository does not ship.
- **Style**: clear, unambiguous language, no emojis.

## When you add or rename a skill

1. Add a row to the "Available skills" table in `README.md`, in alphabetical order, linking to `https://ahmadammarm.github.io/musyskills/skills/<skill-name>/`.
2. Add an entry under `## [Unreleased]` in `CHANGELOG.md`.

The website builds a page for every folder in `skills/` automatically, so there is no separate documentation file to update.

## Before opening a pull request

Run the validator (Node 24 or later, no install needed):

```
node scripts/validate.mjs
```

If you change the CLI in `packages/cli/`, also run its tests:

```
npm test -w packages/cli
```

The validator checks the frontmatter (including the category), required sections, reference files, slash commands, agent references, and that `README.md` lists every skill in `skills/`. CI runs the same check on every pull request.

## Pull request checklist

- [ ] `node scripts/validate.mjs` passes
- [ ] `README.md` is updated
- [ ] `CHANGELOG.md` has an entry under `[Unreleased]`
