# release-announcement reference

Channel formats and limits for release announcement drafts.

## Channels

| Channel | Structure | Length |
|---|---|---|
| Blog post | Headline naming the headline change; a two- or three-sentence intro; one short section per change (what it is, why it helps, how to use it); an "Upgrading" section with the command and any breaking-change steps; a link to the full changelog | 300 to 800 words |
| X post | One post: the headline change, one benefit, the link. A thread: the first post as above, then one post per supporting change, ending with the upgrade line | 280 characters per post on a standard account; links count as 23 characters |
| LinkedIn post | A first line that works on its own (it shows before "see more"), two to four short paragraphs or a short list, the link at the end | Up to 3,000 characters; aim for under 1,300 |
| Email to users | Subject line, preview text, a short greeting, the headline change, a short list of other changes, the required action if any, one call to action button or link | Subject under about 50 characters, preview text under about 90; body readable in under a minute |

## Writing the headline

- Name the change and its benefit: "Export reports as PDF", not "Version 3.2 is here".
- Put the version number in the body or the subtitle, not only in the headline.

## Breaking changes

Give each breaking change its own short block, in every channel that has room:

1. What changed.
2. Who is affected.
3. What to do, with the exact command or setting.

In a single X post with no room, link to the upgrade notes and say that the release contains a breaking change.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| X Help Center: counting characters | https://docs.x.com/fundamentals/counting-characters | Documentation (cited) | Post length and link length |
| LinkedIn Help: post length | https://www.linkedin.com/help/linkedin | Documentation (cited) | Post length limit |
| Keep a Changelog 1.1.0 | https://keepachangelog.com/en/1.1.0/ | MIT | Change types used to pick what to announce |
