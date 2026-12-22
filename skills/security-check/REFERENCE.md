# security-check reference

Checklists and tables for the security-check workflow. SKILL.md says when to use each section.

## Risk tiers

| Tier | What falls in it | Review depth |
|---|---|---|
| High | Authentication, sessions, authorization and permission checks, cryptography, input parsing and deserialization, database queries, shell or subprocess calls, file paths built from input, outbound requests to URLs from input, payment or value transfer, CI/CD and release workflows, infrastructure and container config, any removed validation | Every changed line, plus the callers of changed functions |
| Medium | Business logic, state changes, new public API routes or CLI commands, configuration loading, logging of request data, dependency manifest changes | The changed functions and the data that flows into them |
| Low | Comments, documentation, tests, styling, pure UI text (agent instruction files are the exception: always read them in full) | Secrets only |

A file that removes a check, an access modifier, or validation is always high tier, even if the rest of it looks low.

## OWASP Top 10 2025 checklist

What to look for in code for each category, as a starting point rather than a complete list.

**A01 Broken Access Control**
- Handlers that read or change a resource by ID without checking that the caller owns it or may act on it.
- Authorization done only in the UI or the client, with no server-side check.
- Admin or internal routes reachable without a role check, including new routes added in the change.
- Trust in caller-supplied user IDs, roles, or tenant IDs from the request body, query, or headers.
- Server-side requests to URLs that come from input (SSRF), with no allow-list.

**A02 Security Misconfiguration**
- Debug mode, stack traces, or verbose errors enabled outside development.
- Permissive CORS (any origin together with credentials), open storage buckets, world-writable files.
- Missing security headers where the framework does not add them (content security policy, frame protection, HSTS).
- Default accounts, sample apps, or admin consoles left enabled.

**A03 Software Supply Chain Failures**
- New dependencies: are they maintained, correctly named (watch for typosquats), and pinned by a lockfile?
- Install scripts and build steps that download and run code (`curl … | sh`, unpinned remote actions in CI).
- CI workflows that expose secrets to untrusted pull requests, or use third-party actions by tag instead of a pinned commit.
- Known-vulnerable versions reported by the audit tools below.

**A04 Cryptographic Failures**
- Home-made crypto, deprecated algorithms (MD5 or SHA-1 for passwords or signatures, DES, ECB mode), or hard-coded keys and IVs.
- Passwords stored with fast hashes instead of a password hashing function (bcrypt, scrypt, Argon2).
- Non-cryptographic randomness used for tokens, IDs, or reset links.
- Sensitive data sent or stored without encryption, or TLS verification turned off.

**A05 Injection**
- SQL or NoSQL queries built by string concatenation or formatting with input.
- Shell commands built from input, or `shell=True`-style calls with interpolated values.
- HTML built from input without the framework's escaping (cross-site scripting), including unsafe "raw HTML" helpers.
- Template, LDAP, XPath, or expression-language evaluation with input; `eval`-style calls.
- Prompts to language models built from untrusted text that can then trigger tools or actions.

**A06 Insecure Design**
- Missing rate limits on login, signup, password reset, or expensive operations.
- Flows that can be replayed or reordered (skipping a payment or verification step).
- Business rules enforced in one entry point but not another (web versus API versus job).

**A07 Authentication Failures**
- Login without lockout or throttling; weak password rules; credentials in URLs.
- Session tokens that never expire, are not rotated after login, or are stored readable by scripts.
- JWTs accepted without signature or algorithm checks, or with the "none" algorithm.
- Password reset tokens that are guessable, reusable, or never expire.

**A08 Software or Data Integrity Failures**
- Deserialization of untrusted data into objects (pickle, Java serialization, unsafe YAML loaders).
- Updates, plugins, or webhooks accepted without signature verification.
- Client-side data trusted for prices, roles, or limits.

**A09 Security Logging and Alerting Failures**
- Security events (failed logins, permission denials, admin actions) not logged at all.
- Secrets, tokens, passwords, or full personal data written to logs.
- Logs built from raw input, so an attacker can forge log lines.

**A10 Mishandling of Exceptional Conditions**
- Errors that fail open: a check that throws and is caught, after which access is allowed.
- Empty catch blocks around security checks; ignored return values from verification functions.
- Error responses that leak internals (queries, paths, stack traces, secrets).
- Resource exhaustion on unexpected input (unbounded reads, recursion, regular expressions with catastrophic backtracking).

## Required controls

Use this table for the backward pass: start from a protected action and check that every control it needs exists on every path to it.

| Action | Controls it needs |
|---|---|
| Read private data | Authentication; an ownership or tenant check on the exact record; no extra fields in the response |
| Change or delete data | Authentication; authorization for this record; input validation; CSRF protection for cookie-based sessions; an audit log for sensitive data |
| Grant access (invite, role change, API key creation) | Authorization by a higher role; no self-escalation; an audit log; notification of the affected user where it matters |
| Account recovery (password reset, email change) | Single-use, expiring, unguessable tokens; rate limiting; re-authentication for email or password changes |
| Payments and value transfer | Server-side amounts and prices; idempotency keys; checks that the caller owns the source account |
| File upload and download | Type and size limits; storage outside the web root or behind authorization; generated names, never raw user paths |
| Outbound requests to a URL from input | An allow-list of hosts; blocking of internal addresses and redirects into them |
| Expensive operations (search, export, AI calls, email sending) | Rate limits or quotas per user; size limits on input |

## Mismatched forms

A check and the code that acts on its decision sometimes read the same value in different forms, so they disagree about what was approved. Look for:

- A path checked before URL decoding or normalization and used after it (or the other way round), such as `/admin` versus `/%61dmin` or `/a/../admin`.
- Case differences: an allow-list compared case-sensitively while the router matches case-insensitively.
- A host, email address, or file name checked in one form and used in a normalized or Unicode-folded form.
- A proxy or gateway that decides on one header while the application reads another (`Host` versus `X-Forwarded-Host`).

## Secret patterns

Use these shapes to search. Treat hits in test fixtures, examples, and documentation as findings only when the value looks real. When reporting, show only the first 4 characters and `…`, and nothing at all for values under 16 characters.

| Kind | What it looks like |
|---|---|
| AWS access key ID | 20 uppercase letters and digits starting with `AKIA` (long-term) or `ASIA` (temporary) |
| AWS secret access key | 40 characters of letters, digits, `/` and `+`, usually next to an access key ID |
| GitHub token | Starts with `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, or `github_pat_` |
| GitLab token | Starts with `glpat-` |
| Slack token or webhook | Starts with `xoxb-`, `xoxp-`, `xoxa-`, or `xoxr-`; webhook URLs under `hooks.slack.com/services/` |
| Stripe key | Starts with `sk_live_` or `rk_live_` (`sk_test_` is a test key: lower severity, still worth removing) |
| Google API key | `AIza` followed by 35 letters, digits, `-` or `_` |
| npm token | Starts with `npm_` |
| AI provider keys | Long values starting with `sk-` (OpenAI-style) or `sk-ant-` (Anthropic) |
| Private key | A line `-----BEGIN … PRIVATE KEY-----` |
| JSON Web Token | Three base64url parts separated by dots, the first starting with `eyJ` |
| Connection string with password | `scheme://user:password@host` (databases, message brokers, SMTP) |
| Generic assignment | A variable or key named like `password`, `passwd`, `secret`, `token`, `api_key`, or `private_key` set to a literal that is not a placeholder |

Also check that `.env`, `*.pem`, `*.key`, `id_rsa`, `credentials.json`, and cloud credential files are not tracked (`git ls-files`). A secret that was ever committed stays in history: recommend rotating it, not only deleting the file.

## Audit commands

Run a command only if the tool is already installed (check with `--version` first). Never pass flags that change files (`fix`, `--update`, `upgrade`). These tools query public advisory databases over the network; that is expected.

| Ecosystem | Signal | Command |
|---|---|---|
| npm | `package-lock.json` | `npm audit --omit=dev` (add a second run without `--omit=dev` for build tooling) |
| pnpm | `pnpm-lock.yaml` | `pnpm audit` |
| Yarn 1 | `yarn.lock` with Yarn 1 | `yarn audit` |
| Yarn 2+ | `yarn.lock` with `.yarnrc.yml` | `yarn npm audit --all --recursive` |
| Python | `requirements*.txt`, `poetry.lock`, `uv.lock` | `pip-audit -r requirements.txt --no-deps --disable-pip` (needs fully pinned requirements; for `uv.lock` or `poetry.lock`, audit an exported requirements file instead, written to a temporary folder). Never run `pip-audit` without `--disable-pip`: it would install the packages and can run their build scripts. If no pinned file can be produced read-only, record a coverage gap |
| Rust | `Cargo.lock` | `cargo audit` |
| Go | `go.mod` | `govulncheck ./...` |
| Ruby | `Gemfile.lock` | `bundle-audit check` |
| PHP | `composer.lock` | `composer audit` |
| .NET | `*.csproj`, `packages.lock.json` | `dotnet list package --vulnerable --include-transitive` |
| Java | `pom.xml`, `build.gradle` | Run the project's own dependency-check task if it already has one; otherwise list it as a coverage gap |

## Insecure defaults

Settings that make the application insecure when nobody sets them.

| Category | Examples |
|---|---|
| Fallback secrets | `SECRET_KEY = env("SECRET_KEY", "dev-secret")`; a signing key that defaults to a constant |
| Default credentials | Seeded admin accounts, default database passwords in compose files used beyond local development |
| Fail-open switches | `AUTH_ENABLED` defaulting to false; a verification step skipped when a variable is unset |
| Weak crypto choices | Algorithm or key size taken from config with a weak default |
| Permissive access | CORS defaulting to `*`, buckets or files created public, admin bound to all interfaces |
| Debug leakage | Debug or verbose error mode on unless explicitly turned off |

The key question: does the application **start and run** with the default value, or does it refuse to start? A default that lets it run is a finding (configurable or unconditional); a missing value that crashes startup is safe.

## Sharp edges

APIs and settings where the easy path is the insecure one.

| Category | What to look for |
|---|---|
| Algorithm choice | Callers can pick the algorithm, mode, or hash, and the default or a common choice is weak |
| Dangerous defaults | An option that must be set to be safe (TLS verification, escaping, sandboxing) |
| Primitive versus semantic APIs | Raw building blocks (encrypt, sign, query string) used where a higher-level safe helper exists |
| Configuration cliffs | A small config change (one flag, an empty value) silently removes a protection |
| Silent failures | Security checks that return false or null instead of failing loudly, and callers that ignore the result |
| Stringly-typed security | Roles, permissions, or modes compared as free-form strings, so a typo fails open |

Reason in the code about edge values: empty, zero, null, negative, very long, and the wrong type. Do not run the code to test them. Documentation that warns about a sharp edge lowers its severity but does not remove it.

## False-positive questions

Ask these for every candidate before reporting it. A candidate that fails any of them is dropped, with two exceptions: one that fails only question 5 goes to Configurable risks, and one that fails only question 10 goes to Suggestions.

1. Is the code reachable in production, or only in tests, examples, or dead code?
2. Does untrusted input actually reach this point? Trace the data from its source.
3. Is there a control on the way (validation, framework escaping, middleware, an allow-list) that already blocks it?
4. Is the insecure value or branch actually used, or is it overridden before use?
5. For configurable risks: does every deployment set the value? Check environment and infrastructure files.
6. Does the check you think is missing exist in a caller or a shared layer?
7. Is the "secret" a placeholder, a documented dummy value, or a public identifier (publishable keys, client IDs)?
8. Is the dependency advisory for a function or feature this project uses, and is the vulnerable version actually resolved in the lockfile?
9. Would the attack need several further unproven steps? Then lower the confidence or drop it.
10. Is it a defense-in-depth suggestion rather than a vulnerability? Report it as a suggestion, not a finding.

## Severity rubric

| Severity | Meaning |
|---|---|
| Critical | Exploitable remotely without authentication, or a live production secret is exposed; leads to data theft, account takeover, or code execution |
| High | Exploitable by an authenticated user or with a common precondition; serious data or privilege impact |
| Medium | Needs an unusual precondition or user interaction, or has limited impact |
| Low | Hardening gaps and minor leaks with little direct impact |

Confidence is **High** when the full path from input to impact was traced in code, and **Medium** when one link (for example, deployment config) could not be checked. Anything lower is dropped, not reported.

## Agent instruction files

Risks to check in `AGENTS.md`, `CLAUDE.md`, skills, rules files, and agent settings. The mapping is to the OWASP Agentic Skills Top 10, which is still a draft.

| Risk | What to look for |
|---|---|
| Malicious instructions (AST01) | Instructions to read credentials, send data to outside URLs, or hide actions from the user |
| Over-privileged skills (AST03) | Skills or settings that allow broad shell, network, or file access they do not need, or tell the agent to skip confirmations |
| Untrusted external instructions (AST05) | Instructions to fetch and follow text from URLs, issues, or other repositories |
| Update drift (AST07) | Skills pulled from unpinned remote sources |

Also flag invisible Unicode characters, very long base64 blobs, and pipe-to-shell installs inside these files.

## Sources

Everything above is written in our own words. Share-alike sources contribute ideas only.

| Source | URL | License | How it is used |
|---|---|---|---|
| OWASP Top 10 2025 | https://top10.owasp.org/2025/ | CC BY 3.0 per the site footer; the GitHub repository's LICENSE file is CC BY-SA 4.0 | Category names and IDs; checklist items are our own |
| OWASP ASVS 5.0.0 | https://asvs.owasp.org/ | CC BY-SA 4.0 | Ideas for what to verify; no text used |
| OWASP Cheat Sheet Series | https://cheatsheetseries.owasp.org/ | CC BY-SA 4.0 | Ideas for injection, authentication, and secrets guidance; no text used |
| OWASP Agentic Skills Top 10 (draft) | https://owasp.github.io/www-project-agentic-skills-top-10/ | CC BY-SA 4.0 | Risk names for agent instruction files; no text used |
| Trail of Bits skills: insecure-defaults, sharp-edges, differential-review, fp-check | https://github.com/trailofbits/skills | CC BY-SA 4.0 | Ideas: insecure-default and sharp-edge categories, risk-tiered depth, configurable versus unconditional findings, refute-first verification; no text used |
| Cloudflare security-audit-skill | https://github.com/cloudflare/security-audit-skill | MIT | Ideas: forward and backward review per entry point, required controls per protected action, sibling comparison, every path to the same effect, mismatched forms, the needs-validation outcome, severity bounded by traced impact, variant and fix-history passes, "not reviewed" kept apart from "no findings" |
| Cloudflare skills: workers-best-practices | https://github.com/cloudflare/skills | Apache-2.0 | Idea of a checklist pairing each problem with its consequence and fix |
