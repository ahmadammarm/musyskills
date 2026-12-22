# write-tests reference

How to recognize a project's test framework, and what a good test looks like.

## Framework detection

Look for these signals. When several match, prefer the one existing tests already use.

| Ecosystem | Framework | Signal | Usual location and naming | Run command |
|---|---|---|---|---|
| JavaScript / TypeScript | Vitest | `vitest` in `package.json`, `vitest.config.*` | `*.test.ts` or `*.spec.ts` next to the code or in `test/` | `npx vitest run` or the `test` script |
| JavaScript / TypeScript | Jest | `jest` in `package.json`, `jest.config.*` | `*.test.js` / `*.spec.js`, often `__tests__/` | `npx jest` or the `test` script |
| JavaScript / TypeScript | Mocha | `mocha` in `package.json`, `.mocharc*` | `test/*.js` | `npx mocha` or the `test` script |
| Node.js | `node:test` | `node --test` in a script, imports from `node:test` | `test/*.test.js` | `node --test` |
| Python | pytest | `pytest` in dependencies, `pytest.ini`, `[tool.pytest.ini_options]` (or `[tool.pytest]` in pytest 9 and later) in `pyproject.toml`, `conftest.py` | `tests/test_*.py` | `pytest` |
| Python | unittest | `import unittest`, no pytest | `tests/test_*.py` | `python -m unittest` |
| Go | testing | `*_test.go` files | `*_test.go` in the same package | `go test ./...` |
| Rust | built-in | `#[cfg(test)]` modules, `tests/` folder | unit tests in the module, integration tests in `tests/` | `cargo test` |
| Java / Kotlin | JUnit 5 | `junit-jupiter` in `pom.xml` or `build.gradle` | `src/test/java/...`, `*Test.java` | `mvn test` or `./gradlew test` |
| Ruby | RSpec | `rspec` in `Gemfile`, `.rspec` | `spec/**/*_spec.rb` | `bundle exec rspec` |
| Ruby | Minitest | `minitest` in `Gemfile`, `test/` | `test/**/*_test.rb` | `bin/rails test` or `rake test` |
| PHP | PHPUnit | `phpunit/phpunit` in `composer.json`, `phpunit.xml` | `tests/**/*Test.php` | `vendor/bin/phpunit` |
| .NET | xUnit / NUnit / MSTest | test package references in a `*.Tests.csproj` | a separate test project | `dotnet test` |

Front-end component tests usually sit with the component (`Button.test.tsx`) and use the project's testing library. End-to-end suites (Playwright, Cypress) live in their own folder; add to them only when the change is a user flow.

## A good test

- Its name states one behavior ("rejects an expired reset token"), not a method name.
- It arranges only what that behavior needs, acts once, and asserts on the outcome a user or caller would see.
- It fails for exactly one plausible bug, and the failure message makes that bug obvious.
- It runs fast and the same way every time: no real network, controlled time and randomness, no shared state with other tests.
- It uses real collaborators where they are cheap, and test doubles only at slow or external boundaries.
- It covers the edges: empty input, zero, one, many, the maximum, invalid values, and the error path.

## Sources

| Source | URL | License | How it is used |
|---|---|---|---|
| Vitest documentation | https://vitest.dev/ | MIT | Detection signals and run command |
| Jest documentation | https://jestjs.io/ | MIT | Detection signals and run command |
| Node.js test runner documentation | https://nodejs.org/api/test.html | MIT | Detection signals and run command |
| pytest documentation | https://docs.pytest.org/ | MIT | Detection signals and naming |
| Go testing package documentation | https://pkg.go.dev/testing | CC BY 4.0 (documentation) | File naming and run command |
| JUnit 5 user guide | https://junit.org/junit5/docs/current/user-guide/ | EPL-2.0 | Detection signals |
| RSpec documentation | https://rspec.info/ | MIT | Detection signals and naming |
| PHPUnit documentation | https://docs.phpunit.de/ | BSD-3-Clause | Detection signals |
