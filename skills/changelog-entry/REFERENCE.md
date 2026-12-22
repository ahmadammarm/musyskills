# changelog-entry reference

The change types, the file format for new changelogs, and examples of good entries.

## Change types

| Type | Use it for |
|---|---|
| Added | New features, commands, options, endpoints, or settings |
| Changed | Changes to existing behavior, defaults, output, or requirements |
| Deprecated | Features that still work but will be removed later; say what to use instead |
| Removed | Features taken out in this release |
| Fixed | Bug fixes |
| Security | Fixes for vulnerabilities; say who is affected and what to do, without exploit details |

## A new changelog

When the project has no changelog and the user agrees to create one:

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- ...
```

Newest releases go at the top, each as `## [x.y.z] - YYYY-MM-DD`, with only the types that have entries.

## Good and bad entries

| Instead of | Write |
|---|---|
| Refactored `parseConfig` | (leave out: internal only) |
| Fixed bug | Fixed: Saving a draft no longer clears the title when the body is empty. |
| Updated dependencies | Security: Upgraded `xml-parser` to 4.2.1 to fix an XML entity expansion issue; no action needed. |
| Added `--json` | Added: `export --json` prints the result as JSON for scripts. |
| Changed default timeout | Changed: The default request timeout is now 30 seconds (was 10). Set `timeout` to keep the old value. |

## How release uses it

The `/release` skill reads `[Unreleased]`, picks the next version from the types present (Removed or breaking Changed means a major bump, Added a minor, only Fixed or Security a patch), moves the entries into a dated version section, and leaves an empty `[Unreleased]` behind. Accurate types here mean a correct version there.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| Keep a Changelog 1.1.0 | https://keepachangelog.com/en/1.1.0/ | MIT | Change type names and the file layout, described in our own words |
| Semantic Versioning 2.0.0 | https://semver.org/ | CC BY 3.0 | How change types map to version bumps |
