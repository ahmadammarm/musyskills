# dependency-upgrade reference

Commands per ecosystem and the versioning rules used to classify updates.

## Commands per ecosystem

Use only the package manager the lockfile shows. Upgrade commands change the manifest and the lockfile together.

| Ecosystem | Lockfile | List outdated | Upgrade one package | Notes |
|---|---|---|---|---|
| npm | `package-lock.json` | `npm outdated` | `npm install <pkg>@<version>` | Use `-D` / `--save-dev` for dev dependencies, as already declared |
| pnpm | `pnpm-lock.yaml` | `pnpm outdated` | `pnpm add <pkg>@<version>` | In workspaces add `--filter <package>` |
| Yarn 1 | `yarn.lock` | `yarn outdated` | `yarn upgrade <pkg>@<version>` | |
| Yarn 2+ | `yarn.lock` with `.yarnrc.yml` | No built-in non-interactive list: compare each direct dependency with `yarn npm info <pkg> --fields version`. Leave `yarn upgrade-interactive` for the user; it is an interactive screen | `yarn up <pkg>@<version>` | |
| Bun | `bun.lock` or `bun.lockb` | `bun outdated` | `bun add <pkg>@<version>` | |
| pip with requirements | `requirements*.txt` | `pip list --outdated` (with the project's virtual environment active; otherwise it lists the wrong packages) | Edit the pinned version, then `pip install -r requirements.txt` | If `pip-compile` generates the file, edit the `.in` file and recompile |
| uv | `uv.lock` | `uv tree --outdated` | `uv add <pkg>==<version>` or `uv lock --upgrade-package <pkg>` | |
| Poetry | `poetry.lock` | `poetry show --outdated` | `poetry add <pkg>@<version>` | |
| Cargo | `Cargo.lock` | `cargo outdated` if installed | `cargo update -p <pkg>` (within the range) or edit `Cargo.toml` for a major | |
| Go modules | `go.sum` | `go list -m -u all` | `go get <module>@<version>`, then `go mod tidy` | A new major version changes the import path (`/v2`) |
| Bundler | `Gemfile.lock` | `bundle outdated` | `bundle update <gem>` (`--conservative` keeps other gems) | |
| Composer | `composer.lock` | `composer outdated --direct` | `composer require <pkg>:<constraint>` | |
| Maven | `pom.xml` | `mvn versions:display-dependency-updates` | Edit the version in `pom.xml` | |
| Gradle | `build.gradle(.kts)`, version catalog | The project's versions plugin if configured | Edit the version or the catalog entry | |
| .NET | `*.csproj`, `packages.lock.json` | `dotnet list package --outdated` | `dotnet add package <pkg> --version <version>` | |

Run each command from the folder that holds the manifest. In a monorepo, check whether the workspace tool expects commands from the root.

## Semantic versioning

Versions are `MAJOR.MINOR.PATCH`:

- **Patch** (`1.4.2` to `1.4.3`): bug fixes only; no API changes are expected.
- **Minor** (`1.4.2` to `1.5.0`): new features that keep compatibility; deprecation warnings may appear.
- **Major** (`1.4.2` to `2.0.0`): may break existing code; always read the release notes.
- **Before 1.0** (`0.x`): anything may change at any time. Treat a `0.MINOR` change (`0.4.x` to `0.5.0`) as a major update.
- **Pre-releases** (`2.0.0-beta.1`): never upgrade to one unless the user asks.

Not every package follows semantic versioning (date-based versions, some frameworks). When unsure, read the release notes as if it were a major update.

## Where to find what changed

In this order: the `CHANGELOG.md` or `HISTORY.md` in the package repository; the repository's releases page; the project's migration or upgrade guide; the documentation's "what's new" page. Read every version between the current and the target, not only the latest.

## Lockfiles

- A lockfile records the exact resolved versions. Commit it together with the manifest change.
- Never merge lockfile conflicts by hand. Take one side, then run the package manager's install to regenerate it.
- If the lockfile changes far more than the upgraded package, check that the package manager version matches the one the project uses.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| Semantic Versioning 2.0.0 | https://semver.org/ | CC BY 3.0 | Version parts and the `0.x` rule, summarized in our own words |
| npm, pnpm, Yarn, Bun, pip, uv, Poetry, Cargo, Go, Bundler, Composer, Maven, .NET documentation | The official documentation of each tool | Various open licenses | Command names only |
