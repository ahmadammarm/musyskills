---
name: seo-meta
description: Write or fix the page title, meta description, canonical URL, Open Graph tags, and X (Twitter) card tags for a site's pages, based on each page's real content, and report missing or duplicate tags. Works with plain HTML and common frameworks. Use whenever the user says "add SEO meta tags," "fix our page titles," "set up Open Graph," "the link preview looks wrong," or "write meta descriptions."
argument-hint: <page-path-or-all>
metadata:
  category: marketing
---

# seo-meta

## Purpose

Make each page show up well in search results and link previews. The skill finds where the project sets head tags, audits every page for missing, too long, or duplicate titles and descriptions and for missing preview tags, and writes accurate tags from the page's actual content.

## Trigger

Activate this skill when the user:
- Runs the slash command `/seo-meta`.
- Says "add meta tags," "fix our titles and descriptions," "set up Open Graph," "add Twitter cards," or "the link preview is wrong."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before editing, perform the following in order:

1. Detect how head tags are set, using the framework table in `REFERENCE.md` (plain HTML, a shared layout component, a framework metadata API, or a static site generator's front matter).
2. Find the site's base URL (config, environment example, deployment files). If it cannot be found, ask, because canonical and Open Graph URLs must be absolute.
3. List the pages in scope: the page the user named, or every page and route.
4. Read `REFERENCE.md` in this skill's folder for the tags, length guidance, and image sizes.

## Workflow

### Step 1: Audit
- For each page, record its current title, description, canonical URL, Open Graph tags, and X card tags.
- Flag missing tags, titles or descriptions outside the guidance in `REFERENCE.md`, duplicates across pages, relative URLs where absolute ones are required, and preview images that are missing or the wrong size.

### Step 2: Write
- For each page, read its main content and write:
  - a title that names the page's topic first and the site name last;
  - a description that summarizes what the reader gets from the page, in one or two sentences;
  - the canonical URL, Open Graph tags, and X card tags from `REFERENCE.md`. Point `og:image` only at an image that exists in the project (otherwise list it under Follow-up), and set `twitter:site` only to a handle found in the project or given by the user.
- Put shared values (site name, default image, X handle) in the shared layout or config, and page values in each page, following the framework's own pattern.

### Step 3: Apply
- Show the audit and the proposed changes. Edit the files after the user agrees.
- Change only head and metadata code. Do not change page content.

### Step 4: Verify
- Build or render the pages if the project has a quick way to do so that writes only to its usual build folder or a temporary one, and check the output head for each page. Otherwise read the code paths and say the output was not rendered.
- Suggest checking previews with the platforms' own validators after deployment.

## Rules

- **Describe the page as it is.** No keywords stuffed in, no claims the page does not make, no fake ratings or prices.
- **One page, one title and description.** No duplicates across pages.
- **Absolute URLs** for canonical, `og:url`, and `og:image`.
- **No new dependencies** (SEO plugins or packages) without the user's approval; use what the framework provides.
- **Ask before editing**, and touch only metadata.

## Output Format

1. **Setup**: how the project sets head tags and the base URL used.
2. **Audit**: a table with the columns Page, Problem, and Current value.
3. **Changes**: a table with the columns Page, Title, Description, and Other tags added.
4. **Verification**: how the result was checked, and any page that could not be checked.
5. **Follow-up**: missing preview images to create, and validators to run after deployment.
