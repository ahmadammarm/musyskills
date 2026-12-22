# seo-meta reference

Tags, length guidance, image sizes, and where common frameworks set them.

## Tags

| Tag | Example | Notes |
|---|---|---|
| Title | `<title>Export reports as PDF · Acme Docs</title>` | Topic first, site name last; unique per page |
| Meta description | `<meta name="description" content="...">` | A summary of the page; search engines may show it or write their own snippet |
| Canonical | `<link rel="canonical" href="https://example.com/docs/export">` | Absolute URL of the preferred version of the page |
| Open Graph title | `<meta property="og:title" content="...">` | Often the same as the title without the site name |
| Open Graph description | `<meta property="og:description" content="...">` | Often the same as the meta description |
| Open Graph URL | `<meta property="og:url" content="https://...">` | Absolute, the same as the canonical |
| Open Graph type | `<meta property="og:type" content="website">` | `article` for blog posts |
| Open Graph image | `<meta property="og:image" content="https://.../og.png">` | Absolute URL; add `og:image:alt`, and `og:image:width` and `og:image:height` when known |
| Open Graph site name | `<meta property="og:site_name" content="Acme">` | Shared across the site |
| X card | `<meta name="twitter:card" content="summary_large_image">` | X falls back to Open Graph for title, description, and image when its own tags are missing |
| X site | `<meta name="twitter:site" content="@acme">` | Only if the project has an account |

`robots` tags (`noindex`) belong only on pages that must stay out of search results, such as drafts or internal pages. Never add them without the user's request.

## Length guidance

Search engines truncate by pixel width, not by a fixed character count, so these are targets, not limits:

| Item | Target |
|---|---|
| Title | About 50 to 60 characters |
| Meta description | About 120 to 160 characters |
| Open Graph title | Under about 70 characters |
| Open Graph description | Under about 200 characters |

## Preview images

- 1200 × 630 pixels (an aspect ratio of about 1.91:1) works for Open Graph and the X large summary card.
- Keep text large and away from the edges; some platforms crop.
- Use PNG or JPEG, ideally under 1 MB.

## Where frameworks set tags

| Framework | Where |
|---|---|
| Plain HTML | The `<head>` of each page, or a shared include |
| Next.js (App Router) | `export const metadata` or `generateMetadata` in `page` and `layout` files |
| Next.js (Pages Router) | `next/head` in each page or a shared component |
| Nuxt | `useHead` / `useSeoMeta`, or `app.head` in `nuxt.config` |
| Astro | The `<head>` in a layout component, with props passed from each page |
| SvelteKit | `<svelte:head>` in pages and layouts |
| Remix / React Router | `meta` exports in route modules |
| Gatsby | The `Head` export in pages |
| Hugo, Jekyll, Eleventy | Front matter values used by the base template |
| Docusaurus | Front matter (`title`, `description`, `image`, `keywords`), `<head>` in MDX pages, and `headTags` or `metadata` in the site config |
| VitePress | Front matter (`title`, `description`, `head`) and `head` in the site config |

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| Google Search Central: title links | https://developers.google.com/search/docs/appearance/title-link | CC BY 4.0 | Guidance that titles are unique and descriptive and truncated by width |
| Google Search Central: snippets and meta descriptions | https://developers.google.com/search/docs/appearance/snippet | CC BY 4.0 | Guidance that descriptions summarize the page |
| The Open Graph protocol | https://ogp.me/ | Open Web Foundation Agreement 0.9 (specification) | Tag names, cited |
| X Developer documentation: cards | https://docs.x.com/x-for-websites/cards/overview/markup | Documentation (cited) | Card tag names and fallback to Open Graph |
