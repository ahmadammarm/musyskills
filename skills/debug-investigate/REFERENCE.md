# debug-investigate reference

Techniques, tools, and checklists for the debug-investigate workflow.

## Techniques

**Shrink the reproduction.** Remove steps, input, and configuration until removing anything more makes the failure disappear. A small reproduction often names the cause by itself.

**Halve the input.** When a large input fails, split it in two and test each half. Keep the failing half and repeat. The same works for lists of tests, config entries, and commits.

**Find the breaking commit with git bisect.** When something used to work, and only with a clean working tree (`git status` shows no changes), because bisect checks out old commits:

```
git bisect start
git bisect bad                 # the current commit fails
git bisect good <commit>       # a commit known to work
# test, then mark each commit git bisect good or git bisect bad
git bisect run <command>       # or let a command that exits non-zero on failure decide
git bisect reset               # always finish by returning to the original branch
```

**Trace the bad value back.** Start where the wrong value is observed. Ask where it came from, and move one call or one assignment up at a time until you reach the place where it was first wrong. Fix it there, not where it was noticed.

**Compare with a working case.** Find the closest path, input, or environment that works. List every difference: configuration, versions, data, order of calls. The cause is in that list.

**Wait for conditions, not time.** Flaky tests often wait a fixed time for something asynchronous. Replace sleeps with a wait for the actual condition (an element visible, a file present, a message received), with a timeout that reports what it was waiting for.

**Defense in depth after the fix.** Once the root cause is fixed, consider one validation where the bad value entered the system, so the same class of bug fails loudly next time. Do not stack checks in every layer.

**Profile before optimizing.**
1. Name the symptom: CPU time, latency, memory growth, or allocations.
2. Confirm the environment and the exact version that shows it.
3. Choose a CPU profile or a heap profile.
4. Capture the profile under the slow scenario.
5. Map the hot spots to source code (enable source maps if the output shows generated code).
6. Change only what the evidence points to, then measure again and compare before and after.

**Observe before adding logs.** Check existing logs, traces, metrics, and error reports first. Add temporary logging only for the specific question you are asking, and remove it afterwards.

## Debuggers and inspection by runtime

| Runtime | Tools |
|---|---|
| Node.js | `node --inspect` or `--inspect-brk` with Chrome DevTools or the editor debugger; `--cpu-prof` and `--heap-prof` for profiles; `NODE_DEBUG=<module>` for core module logs |
| Browser | DevTools: breakpoints, network panel, performance and memory panels |
| Python | `breakpoint()` / `pdb`; `python -X faulthandler` for crashes and hangs; `py-spy` for profiles if installed |
| Go | `dlv` (Delve) if installed; `go test -run <Name> -v`; `net/http/pprof` or `go test -cpuprofile` for profiles; `go test -race` for data races |
| Rust | `RUST_BACKTRACE=1` or `full`; `rust-gdb` / `rust-lldb`; `cargo test <name> -- --nocapture` |
| Java / Kotlin | The IDE debugger or `jdb`; `jcmd <pid> Thread.print` for hangs; Java Flight Recorder for profiles |
| .NET | The IDE debugger; `dotnet-trace` and `dotnet-dump` if installed |
| Ruby | `binding.irb` or the `debug` gem; `ruby -W` for warnings |
| Shell scripts | `bash -x` to trace commands; `set -euo pipefail` to stop at the first error |

Use only tools that are already installed. If a useful tool is missing, suggest it instead of installing it.

## Common bug classes

Check these when the evidence points nowhere obvious:

- **Off-by-one and boundaries**: inclusive versus exclusive ranges, empty collections, the last element.
- **Null and undefined**: optional values used without a check; a missing key read as a default.
- **Time**: time zones, daylight saving changes, local time versus UTC, clocks in tests.
- **Locale and encoding**: number and date formats, Unicode normalization, byte versus character length.
- **Floating point**: equality comparisons, rounding of money.
- **Caching and stale state**: memoized values, build caches, browser caches, state left over between tests.
- **Concurrency**: races, missing awaits, shared mutable state, ordering assumptions.
- **Environment differences**: environment variables, file paths and case sensitivity, line endings, versions in CI versus local.
- **Configuration**: the wrong config file loaded, defaults overriding values, precedence between flags and files.
- **Dependencies**: a lockfile out of date, a transitive version bump, two copies of the same package.

## Sources

Everything above is written in our own words.

| Source | URL | License | How it is used |
|---|---|---|---|
| obra/superpowers: systematic-debugging | https://github.com/obra/superpowers | MIT | Ideas: root cause before fixes, phased investigation, one hypothesis at a time, stopping after repeated failed fixes, root-cause tracing, condition-based waiting, defense in depth |
| Cloudflare skills: workers-development, workers-profiling | https://github.com/cloudflare/skills | Apache-2.0 | Ideas: check traces before adding logging, confirm environment and version, the profiling steps from symptom to before-and-after check |
| Git documentation: git-bisect | https://git-scm.com/docs/git-bisect | GPL-2.0 (documentation) | Command names only |
| David J. Agans, Debugging: The 9 Indispensable Rules (2002) | https://debuggingrules.com/ | Book (cited, no text used) | Ideas: make it fail, quit thinking and look, change one thing at a time |
