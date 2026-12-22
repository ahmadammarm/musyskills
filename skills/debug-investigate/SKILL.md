---
name: debug-investigate
description: Diagnose a bug, failing test, crash, flaky test, or wrong output by reproducing it, gathering evidence, and proving the root cause before any code changes. Fixes only after the user confirms, with a regression test. Use whenever the user says "debug this," "why is this failing," "find the cause," "this test is flaky," "it worked yesterday," or pastes an error or stack trace.
argument-hint: <error-or-symptom>
metadata:
  category: development
---

# debug-investigate

## Purpose

Find out why something is broken, and prove it, before touching the code. Guess-and-patch fixes hide the real cause and create new bugs. This skill reproduces the problem, follows the evidence to the root cause, tests one hypothesis at a time, and only then proposes the smallest fix with a test that keeps the bug from coming back.

## Trigger

Activate this skill when the user:
- Runs the slash command `/debug-investigate`.
- Says "debug this," "why is this failing," "find the root cause," "what's causing this," or "this test is flaky."
- Pastes an error message, stack trace, failing command, or a description of wrong behavior.
- Says something "used to work" or "broke after the last change."

## Pre-flight Checks

If a `SKILL.local.md` file exists in this skill's folder, read it first. Its project rules add to this skill and win where they conflict.

Before investigating, perform the following in order:

1. Run `git status` and `git log --oneline -10` to see the branch, uncommitted changes, and recent commits.
2. Get the exact symptom: the full error text, the stack trace, the command that fails, and what was expected versus what happened. If the user gave only a vague description, ask for these before going further.
3. Confirm the environment: runtime and dependency versions, operating system, and whether it fails locally, in CI, or only in production.
4. Read `REFERENCE.md` in this skill's folder. It lists the techniques, debugger commands per runtime, and common bug classes used below.

## Workflow

### Step 1: Reproduce
- Find the smallest command that shows the failure (a single test, one request, one script run) and run it. Record it exactly.
- If it does not reproduce, do not guess. Gather what exists instead: CI logs, production logs and traces, the exact versions in the failing environment. Say clearly that the problem is not reproduced yet.
- For flaky failures, run the reproduction several times and note how often it fails.

### Step 2: Gather evidence
- Read the whole error and stack trace, from the top frame down to the first frame in project code.
- Check what changed: `git log -p` on the files involved, and the diff of uncommitted work. If it "used to work," use `git bisect` as described in `REFERENCE.md` to find the commit that broke it. Bisect checks out old commits, so start it only on a clean working tree; if there are uncommitted changes, ask the user to commit or stash them first, and always finish with `git bisect reset`.
- Look at existing traces and logs before adding new logging.

### Step 3: Trace to the origin
- Follow the bad value or the wrong state backwards through the call stack to where it first became wrong. The place where the error is thrown is often not where the bug is.
- Compare the failing path with a similar path that works, and list the differences.

### Step 4: Form hypotheses
- Write down one to three hypotheses, ranked by how well they explain all the evidence. For each, write the observation that would prove it and the one that would rule it out.

### Step 5: Test one hypothesis at a time
- Use probes: a debugger breakpoint, temporary logging, a narrowed input, or a check of a value. Temporary logging is the only file edit allowed before the user confirms a fix, and it is removed afterwards even if the user declines the fix. Change one thing per probe.
- Record each result. Move to the next hypothesis only when the current one is ruled out.
- If three hypotheses fail, stop and go to Step 6 with what was ruled out. Repeated failures usually mean the mental model of the code is wrong, not that a fourth guess is needed.

### Step 6: State the root cause
- Write the root cause as a chain from trigger to symptom, with the evidence for each link (`file:line`, command output, values observed).
- If the cause is not yet proven, say so, list what was ruled out, and propose the next probe instead of a fix.

### Step 7: Propose the fix and wait
- Propose the smallest change that removes the root cause, and a regression test that fails today and will pass after the fix.
- **Wait for the user's confirmation before editing any other file** (temporary logging from Step 5 is the only exception).

### Step 8: Fix and verify
- After confirmation, write the regression test first and run it to see it fail.
- Apply the fix, run the test again, then run the related test suite.
- Remove all temporary logging and probes.
- Where the bad value entered from outside (user input, a file, a network response), suggest a validation at that boundary as defense in depth.

## Rules

- **No edits before a proven root cause and the user's go-ahead.** Probes are allowed; changes to behavior are not.
- **Never treat the symptom as the fix.** Do not silence errors, add blanket try/catch, add retries, increase timeouts, or add sleeps to make a failure go away. For timing problems, wait for the actual condition.
- **One change per experiment.** Never test several hypotheses with one change.
- **Stop after three failed hypotheses** and report what was ruled out rather than guessing further.
- **Leave no trace.** Remove temporary logging, breakpoints, and debug flags before finishing.
- **Do not touch production data or systems.** Read logs and traces; never run writes or experiments against production.
- **Measure before optimizing.** For performance bugs, profile first and change only what the profile points to.

## Output Format

1. **Symptom**: what fails, where, and the reproduction command (or a note that it is not reproduced).
2. **Evidence**: the key error lines, values, and changes found, with `file:line` references.
3. **Hypotheses tested**: each hypothesis, the probe used, and the result.
4. **Root cause**: the chain from trigger to symptom, or "not yet proven" with the next probe.
5. **Fix**: the proposed change and regression test, or, after confirmation, the change made and the test results.
6. **Open questions**: anything still uncertain, such as environments not checked.
