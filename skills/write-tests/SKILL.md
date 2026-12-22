---
name: write-tests
description: Write tests for the current changes, or for a named file or function, using the project's existing test framework, folders, naming, and helpers. Covers the changed behavior, its edge cases, and its error paths, then runs the tests and the suite. Use whenever the user says "write tests for this," "add test coverage," "test my changes," or "this needs tests."
argument-hint: <file-function-or-diff>
metadata:
  category: development
---

# write-tests

## Purpose

Give a change the tests it needs, written the way the project already writes tests. The skill works out which behaviors the change introduces or alters, writes one focused test per behavior with the project's own framework and conventions, and runs them so the user sees real results, not tests that only look plausible.

## Trigger

Activate this skill when the user:
- Runs the slash command `/write-tests`.
- Says "write tests for this," "add tests," "add test coverage," "test my changes," or "cover this function."
- Asks for a regression test for a bug that was just fixed.

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before writing any test, perform the following in order:

1. Run `git status` and decide the target: the named file or function, or else the uncommitted changes and the commits on this branch that are not on the base branch.
2. Read `REFERENCE.md` in this skill's folder and detect the test framework from the signals in its table (manifests, config files, existing test files).
3. Read two or three existing test files close to the target to learn the conventions: where tests live, how files and tests are named, which helpers, fixtures, factories, and mocks the project uses.
4. Find the command that runs the tests (package scripts, `Makefile`, CI workflow, README).
5. If the project has no test setup at all, stop. Propose a framework that fits the stack and the minimal setup, and wait for the user's decision. Do not install anything without approval.

## Workflow

### Step 1: List the behaviors
- Read the target code and write down each behavior it introduces or changes, in one line each: normal cases, edge cases (empty, zero, maximum, unusual characters), and error paths (invalid input, failed dependencies).
- For each behavior, name the code change that would make its test fail. A test that no plausible bug could break is not worth writing.

### Step 2: Write the tests
- Put each test where the conventions say, with the project's naming.
- One behavior per test, with a name that states the behavior.
- Use real code wherever practical. Mock only what is slow, non-deterministic, or external (network, clock, randomness), using the project's existing mocking approach.
- Reuse the project's helpers, fixtures, and factories instead of building new ones.

### Step 3: Run them
- Run the new tests with the project's command.
- For a bug that is not fixed yet, run the regression test first and confirm it fails for the reason of the bug.
- For a fix that is already in the working tree, do not revert the user's work to see the test fail. State which part of the fix the test depends on instead.
- If a test fails because the code is wrong, not the test, stop and report it. Do not change the code to make the test pass without asking.

### Step 4: Run the suite
- Run the whole test suite (or the package's suite in a monorepo) to make sure nothing else broke. Report any failure by name, including failures that existed before.

## Rules

- **Follow the project's conventions.** Same framework, locations, naming, helpers, and style as the existing tests.
- **Never change production code to make a test pass** without the user's approval; report the bug instead.
- **Never weaken, skip, or delete existing tests**, and never mark new tests as skipped or expected-to-fail to get a green run.
- **No new dependencies** (test libraries, plugins) without approval.
- **No logic covered only by snapshots.** Snapshots may supplement assertions, never replace them.
- **Deterministic tests.** No real network calls, no reliance on the current time or random values without control, no order dependence between tests.

## Output Format

1. **Behaviors covered**: one line per behavior with the test name.
2. **Files**: the test files created or changed.
3. **Results**: the command run and the outcome (passed, failed, with names), for the new tests and for the suite.
4. **Not covered**: behaviors left without a test and why (for example, needs an integration environment).
