# Plan 007 · Gate record

[Plan](../../plans/007_guard_fixes.md) · **Branch:** `plan/007_guard_fixes`
**Final code commit:** open. The code of this record is `f22ddba` (the guard itself last changed at `5bba82e`). GRD-014 fills this line after the pre-merge check.

The case counts come from one run of `node --test --test-reporter=tap tests/guard-files.test.mjs` at `f22ddba` (Linux, Node 22): 22 passed, 0 failed, 0 skipped. Each is the number the task's acceptance command counts.

| Task | Command | Result |
|---|---|---|
| GRD-001 | `node --test --test-reporter=tap tests/guard-files.test.mjs` before the guard changed (`e41ad8b`, by its builder) | `# tests 22`, `# fail 20`, `# skipped 0` |
| GRD-001 | `grep -c '"tool"' tests/fixtures/guard-files.json` | 650 (573 at `e41ad8b`, 591 at `3112134`) |
| GRD-002 | 5 cases `event: (?!an injected)`; guard self-test | 5; `663/663 passed` |
| GRD-004 | 9 cases `own:`; `grep -c 'every tool other than Bash and PowerShell'` on the guard | 9; 0 |
| GRD-005 | 4 cases `law:`; 9 cases `own:`; 6 cases `event:`; guard self-test | 4; 9; 6; `663/663 passed` |
| GRD-006 | 1 case `wiring:`; the install, components and goldens tests | 1; 14, 68 and 1 passed, 0 failed |
| GRD-007 | 2 cases `codex:`; the guard, safety, install and components tests | 2; 6, 5, 14 and 68 passed, 0 failed |
| GRD-008 | `grep -c apply_patch tests/probe.mjs`; step "Test the pinned CLI" of run 52415439732 | 4; green on Linux and Windows, "Observed apply_patch denials 2" |
| GRD-009 | `node tests/claude-probe.mjs` | `PASS: 20 sessions, 127 calls, Claude Code 2.1.358`, Linux; by mode below |
| GRD-010 | Its three searches; the components test | 2, 2 and 0; 68 passed |
| GRD-011 | The searches of its acceptance | Exit 0 |
| GRD-012 | The searches of its acceptance | Exit 0 |
| GRD-013 | `grep -cE '^\| B[0-9]+ .*\| red \|' docs/gate-reports/plan-007/breaks.md` | 100: B1 to B80 by an agent that built nothing, B81 to B100 by the fixer. No row without `red` |
| GRD-013 | The ordinary hour, 66 commands, at `84e88f7` and again at `f22ddba` | 3 needless questions in Claude Code, 3 and 3 in Codex's two parsers, both times |
| GRD-013 | The 45 calls of "Ways tried", at `84e88f7` and again at `f22ddba` | All asked about or refused, both times |
| GRD-013 | Setup walk, phases 3 to 8 | Authority docs: 0 questions in a new project, 1 in an existing one, as §4.8 says |
| Gate | `node tests/run.mjs` at `f22ddba` (Linux, Node 22) | 158 passed, 0 skipped, 0 temporary folders left |
| Gate | `guard-files` and `guard` tests with `core.autocrlf=true` at system level (the guard of `f22ddba`, one `free` row fewer) | 28 passed, 0 failed, 0 skipped |
| Gate | Goldens `--check`; guard self-test; dashboard self-test with TMPDIR outside `/tmp` | 19 match; 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on this plan | 0 FAIL, 0 WARN |

## Claude Code, by mode

`tests/claude-probe.mjs` at `f22ddba`, against a scripted endpoint: every session gave what §4.3 says.

| Sessions | Calls | Seen |
|---|---|---|
| default, accept edits | 12, 12 | Both groups asked about; the call did not run after No |
| auto | 11 | Guard files refused, authority docs asked about |
| plan, don't ask, bypass permissions | 11, 10, 12 | Both groups refused |
| A sub-agent in default, accept edits, bypass | 4 each | As in the main session; its question is shown |
| Yes once; Yes "for this session" in default and accept edits | 5; 3, 3 | Yes lets that one call run; the next write asks again |
| Commands a skill injects, in default and bypass | 4, 4 | The two that change a protected file and the one with `git stash` do not run, a free one does. In the default mode the client may refuse the first by itself |
| A skill whose hook answers for the owner; from a folder below; a hook that allows every call | 4, 4, 4 | Refused with the file's name; a hook that only allows does not take the question away |
| Node is not found; the guard is missing | 6, 6 | Every shell, file and MCP call blocked |
| The kit arrives during a session | 4 | The hooks are live at once |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52410884206 | `8e49ae1` | FAILED, as expected: `wiring:` and `codex:` were not built yet, so `linux`, `windows` and `CI gate` are red. `quick` passed. Started for Windows after GRD-005 |
| 52415439732 | `562722c` | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

No run holds the texts of GRD-010 to GRD-012 or the fixes of GRD-013 yet.

## Findings of GRD-013

Fixed at `5bba82e`; two rows more at `12ba5cc` and `f22ddba`. Each new row was red first, except those that hold today's behaviour. The 22 names stay.

| Id | Finding | Case that holds the fix |
|---|---|---|
| F-1-1 | A variable without a known value took the whole word away | `own: shell writes`, `law: changes are caught` (rows `F-1-1`) |
| F-1-2 | A .NET write through a variable or in an assignment | the same two (rows `F-1-2`); `own: reading` for the calls that only read |
| F-1-3 | A full path with a space, inside code, a heredoc or a joined option | the same two (rows `F-1-3`), and the process calls in `law: changes are caught` |
| F-1-4 | `${f%.new}`, `${f/a/b}`, `${X:-value}` | the same two (rows `F-1-4`) |
| F-1-5 | The limit of 2,000 look-ups was untested and not named | `own: a write behind a very long word`; §4.7 and the guard's header name it. The behaviour was right, so this case was green at once and is shown by break B98 |
| F-1-6 | `xxd` with a second file; vague limits | `law: changes are caught`; `limit` rows for `tree -o`, `python3 -m …` and `node …/prettier` |

The fixes go further than the reviewer's patch in these points, each with a row: a bracket in a folder name (`My project (1)`), more than one full path on a line, `${f%.*}`, `${f%/*}`, `${f#x}`, `${f/%.new/}`, `${X:=value}`, files listed by `[IO.Directory]::GetFiles`. The patch would have asked about `$p = [IO.Path]::Combine(…)` and about text read with `ReadAllText` and written elsewhere; these stay free.

## Deviations

| § | Old wording | New wording |
|---|---|---|
| 4.2 | Nothing on changed variables, unknown values and .NET calls in an assignment | Rule 5 says how each is judged |
| 4.2 | Nothing on `xxd` with a second file, and on a full path with a space | The readers' condition for `xxd`; "Cost" says where such a path is read again |
| 4.5 | "Editing the `.new` itself is not" (asked about) | Editing `.claude/settings.json.new` is not asked about; editing a `.new` in `.claude/hooks/` is, because it lies in that folder. The guides already say so |
| 4.7 | "a rare option that writes (`less -o`)" | Also `tree -o`; a link named after 2,000 other paths; names from a search above the folder; a computed file name directly in `.claude`; a formatter started through `node` or `python3 -m` |

- **Size.** §4.2 says about 230 lines. The builder's `ownFiles` had about 287; the extra lines catch ordinary writes (ruled: accepted). With the helpers and the fixes above, the whole section now has 372, 39 more than before the fixes.
- **Fixture.** Five of the 521 rows changed after the check against §4: four stood in a folder that did not exist, and an MCP path that ends in `::$DATA` is a protected path on Windows. The builder added 67 rows of its own in GRD-001 to GRD-005, the fixer 59.
- **`components.json`** names the guard among the programs that read the rules folder (`8e49ae1`); the plan had only the marker of GRD-007 there.
- **`tokenize` fixed at the cause** (`bccc643`). A word of 1 MB of backslashes took about 40 s, and twice that with the second reading. It looked at the growing word at each backslash; now once per word, 0.1 s. The plan would have left this to the hook's time limit.
- **The guard was silently off in a project reached through a link** or a short name: the script compared its real path with the typed one and did nothing. It was so before this plan. Fixed in `8baed6b`, first `event:` case.
- **What the probe leaves out.** A sub-agent in auto mode needs an account, so it stands in `docs/manual_smoke_check.md`. MCP calls go to the Codex hook as a process, not through a real Codex client.
- **`global/GLOBAL_SETUP.md`** names Claude Code 2.1.332 at its version check (`133d16b`). It is in no task's write set.

## Known needless questions

`node -e` and `python3 -c` that only read such a file; checkers (`ajv validate`, `prettier --check`); `grep '>' <protected file>`; `Add-Content` whose text is exactly such a path; `[IO.File]::WriteAllText('out.md', $body)` when the text in `$body` names one.

## Not run

- Windows, macOS and Node 24 with the fixes of GRD-013: only Linux with Node 22. A dispatched run is due (GRD-014).
- The checks for a person in `docs/manual_smoke_check.md`, "Plan 007": Windows with a real account, auto mode with a sub-agent, `--safe-mode` from PowerShell.

## Pre-merge check

Open. It is made by an agent that wrote none of the change, after the workflow run of the fixes.

## Repeated mistakes

- **A rule that no case notices.** Again, as in Plan 006: six rules in the first builder's pass, the limit of 2,000 look-ups (F-1-5), and one of the fixer's own (B97). Each was found only by breaking it. The proposal of Plan 006 (one break per rule before the hand-over) was followed and is what found them. Keep it.
- **A test project whose name is too tidy.** The fixture's project was called `proj`, so no row saw a path with a space (F-1-3). The layout now has `My project (1)` as well. Proposal: a throwaway layout always holds one name with a space and a bracket.
- **Two suites at once.** `tests/run.mjs` reports folders left behind in the temporary folder, also those of another run beside it. One whole run failed for that alone and was repeated. Give a second run a `TMPDIR` of its own.
