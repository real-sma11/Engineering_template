# Plan 007 · Gate record

[Plan](../../plans/007_guard_fixes.md) · **Branch:** `plan/007_guard_fixes`
**Final code commit:** `be76a01`. After it only files under `docs/` change.

The case counts come from one run of `node --test --test-reporter=tap tests/guard-files.test.mjs` at `f22ddba` (Linux, Node 22): 22 passed, 0 failed, 0 skipped; at `01b82e3` and `50abdf0` the same. Each is the number the task's acceptance command counts.

| Task | Command | Result |
|---|---|---|
| GRD-001 | `node --test --test-reporter=tap tests/guard-files.test.mjs` before the guard changed (`e41ad8b`, by its builder) | `# tests 22`, `# fail 20`, `# skipped 0` |
| GRD-001 | `grep -c '"tool"' tests/fixtures/guard-files.json` | 754 (573 at `e41ad8b`, 591 at `3112134`, 650 at `f22ddba`, 721 at `01b82e3`) |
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
| GRD-013 | `grep -cE '^\| B[0-9]+ .*\| red \|' docs/gate-reports/plan-007/breaks.md` | 145: B1 to B80 by an agent that built nothing, B81 to B143 by the fixer, B146 and B147 by the main session. B144 and B145 went with their rule. No row without `red` |
| GRD-013 | The ordinary hour, 66 commands, at `84e88f7` and again at `f22ddba` | 3 needless questions in Claude Code, 3 and 3 in Codex's two parsers, both times |
| GRD-013 | The 45 calls of "Ways tried", at `84e88f7` and again at `f22ddba` | All asked about or refused, both times |
| GRD-013 | Setup walk, phases 3 to 8 | Authority docs: 0 questions in a new project, 1 in an existing one, as §4.8 says |
| Gate | `node tests/run.mjs` at `f22ddba` (Linux, Node 22) | 158 passed, 0 skipped, 0 temporary folders left |
| Gate | `guard-files` and `guard` tests with `core.autocrlf=true` at system level (the guard of `f22ddba`, one `free` row fewer) | 28 passed, 0 failed, 0 skipped |
| Gate | Goldens `--check`; guard self-test; dashboard self-test with TMPDIR outside `/tmp` | 19 match; 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on this plan | 0 FAIL, 0 WARN |

After the fixes of the pre-merge check, with Plan 011 merged in (`01b82e3`, Linux, Node 22):

| Command | Result |
|---|---|
| `node tests/run.mjs`, whole | 159 passed, 0 skipped, 0 temporary folders left |
| `guard-files`, `guard` and `components` with `core.autocrlf=true` at system level | 22, 6 and 69 passed, 0 failed, 0 skipped |
| Guard self-test; goldens `--check`; `plan-lint` on Plans 007 and 011 | 663/663; 19 match; 0 FAIL, 0 WARN |
| `node tests/claude-probe.mjs`, with the new matcher | `PASS: 20 sessions, 127 calls, Claude Code 2.1.358` |
| The ordinary hour; the 45 calls of "Ways tried" | 3, 3 and 3 needless questions, the same three; all 45 asked about or refused |

After the fixes of the re-check (`50abdf0`, Linux, Node 22):

| Command | Result |
|---|---|
| `node tests/run.mjs`, whole, alone | 159 passed, 0 skipped, 0 temporary folders left |
| `guard-files` and `guard` with `core.autocrlf=true` at system level | 28 passed, 0 failed, 0 skipped |
| Guard self-test; goldens `--check`; `plan-lint` on Plans 007 and 011 | 663/663; 19 match; 0 FAIL, 0 WARN |
| `node tests/claude-probe.mjs` | `PASS: 20 sessions, 127 calls, Claude Code 2.1.358` |
| The ordinary hour of 66; the 45 calls of "Ways tried" | 3, 3 and 3 needless questions, the same three; all 45 asked about or refused |
| The ordinary hour of 40 of the re-check, 15 in PowerShell | 5 needless (4 questions, 1 refusal); 6 before the fixes |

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
| 52429055064 | `1087097` | FAILED: `quick` and `linux` passed; `windows` failed in one case, `law: changes are caught …` (W-1 below), and with it `CI gate` |
| 52438102179 | `69ca526` | FAILED: `quick` and `linux` passed; `windows` failed in one case, `law: changes are caught …` (W-2 below), and with it `CI gate` |
| 52444463710 | `b28ccda` | Cancelled by the next run, started 2 minutes later for a newer commit. No result |
| 52444797788 | `3c584c0` | FAILED: `quick` and `linux` passed; `windows` failed in one row of `own: reading, testing and committing are left alone` (W-3 below), and with it `CI gate` |
| 52449150509 | `be76a01`, **the final code** | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

A run for the fixes of the re-check is started after this record is pushed. The final run is still owed.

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
| 4.1 | Nothing on aliases and functions that call themselves | While one is read, its name means the command behind it |
| 4.2 | "A sentence that mentions a path is none", without saying how it is told apart | A text with a space counts only if the path exists, or its folder exists and it ends in an extension |
| 4.2 | Nothing on the text `grep -l` looks for, `case`, and PowerShell lists | Rules 2, 4 and 5 say how each is judged |
| 4.4 | Matcher `Edit\|Write\|^mcp__` | `^(Edit\|Write\|NotebookEdit\|mcp__.*)$` |
| 4.7 | Nothing on `$script:f` and `$h.f` in PowerShell | Named, with two `limit` rows |
| 4.1 | Nothing on functions that call each other many times | More than 5,000 texts of functions or aliases in one call: refused as "nested this deep" |
| 4.2 | Nothing on which names `$( )` hands on | Rule 4: those of every command in it, not only of the last. `rm $(ls <doc>; echo x)` needs it; it costs the needless question named below |
| 4.2 | Nothing on a comma or a pipe at the end of a line | Rule 4 says how each is judged |
| 4.2 | A new file with a space in its full path counts only with an extension and a folder that exists | Also when the space stands before the protected part and the folder there exists |
| 4.7 | Nothing on `-Path @( … )` over several lines, and on a space at an end of an MCP path | Named, with three `limit` rows |

- **Size.** §4.2 says about 230 lines. The builder's `ownFiles` had about 287; the extra lines catch ordinary writes (ruled: accepted). With the helpers and the fixes above, the whole section then had 372, 39 more than before the fixes. Those of the pre-merge check add 25, those of the re-check 20, 9 of them in `tokenize`.
- **Fixture.** Five of the 521 rows changed after the check against §4: four stood in a folder that did not exist, and an MCP path that ends in `::$DATA` is a protected path on Windows. The builder added 70 rows of its own in GRD-001 to GRD-005, the fixer 59 for GRD-013, 71 for the pre-merge check and 25 for the re-check; the main session 3 and 5 for the two last points.
- **`components.json`** names the guard among the programs that read the rules folder (`8e49ae1`); the plan had only the marker of GRD-007 there.
- **`tokenize` fixed at the cause** (`bccc643`). A word of 1 MB of backslashes took about 40 s, and twice that with the second reading. It looked at the growing word at each backslash; now once per word, 0.1 s. The plan would have left this to the hook's time limit.
- **The guard was silently off in a project reached through a link** or a short name: the script compared its real path with the typed one and did nothing. It was so before this plan. Fixed in `8baed6b`, first `event:` case.
- **What the probe leaves out.** A sub-agent in auto mode needs an account, so it stands in `docs/manual_smoke_check.md`. MCP calls go to the Codex hook as a process, not through a real Codex client.
- **`global/GLOBAL_SETUP.md`** names Claude Code 2.1.332 at its version check (`133d16b`). It is in no task's write set.

## Known needless questions

`node -e` and `python3 -c` that only read such a file; checkers (`ajv validate`, `prettier --check`); `grep '>' <protected file>`; `Add-Content` whose text is exactly such a path; `[IO.File]::WriteAllText('out.md', $body)` when the text in `$body` names one; `find … -exec grep -l <protected path> {} + | xargs <writer>`; `@('<doc>','a.md') | % { Get-Content $_ }`. From the re-check:

- an own function or alias given such a path: `show(){ cat "$1"; }; show <doc>`; `Set-Alias ll Get-ChildItem; ll docs\authority`;
- a PowerShell text list that names one and is written elsewhere: `$body = @(…'<doc>'…) -join …; Set-Content pr.md $body`;
- `rg -l -t md <doc> docs/plans | xargs sed …`: the value of `-t` is taken for the text that `rg` looks for;
- a variable filled by `$( )` whose first command names one: `V=$(grep -l x docs/authority/*.md >/dev/null && echo yes || echo no); npm run gen -- "$V"`;
- a PowerShell comparison with such a path: `if ($f -like 'docs/authority/*') { exit 1 }`; `git diff --name-only | ? { $_ -notlike 'docs/authority/*' } | % { npx prettier --write $_ }`. A rule that let these pass was built and taken out again (F-4-1).

And a needless refusal: `git(){ git --no-pager "$@"; }` followed by any git command. An older rule refuses `git $@`, because it cannot read which git command that runs.

## Not run

- macOS. Windows and Node 24 only in the workflow runs.
- One step of the pre-merge verifier was refused by its own session and left undone (see "Pre-merge check").
- The checks for a person in `docs/manual_smoke_check.md`, "Plan 007": Windows with a real account, auto mode with a sub-agent, `--safe-mode` from PowerShell.

## Pre-merge check

An agent that wrote none of the change checked `1087097` in its own clones. **Verdict: FAIL**, 3 majors and 3 minors. The workflow run of the same commit added W-1. Each was reproduced and red before its fix.

| Id | Finding | Fixed | Case that was red first |
|---|---|---|---|
| W-1, major | A Windows path with doubled backslashes in program text (`\\Users`) made the guard fail and refuse the call | `710645d` | `event: an error inside the guard …` |
| F-2-1, major | An alias, a function or a git alias that calls its own name was refused as "nested this deep" | `710645d` | `event: a command nested deeper than five levels …` |
| F-2-2, major | `$f=…` without spaces in PowerShell passed | `01b82e3` | `own: shell writes`, `law: changes are caught` (rows `F-2-2`) |
| F-2-3, major | PowerShell lists without a space, over several lines in `@( )`, and as the path of `Set-Content` passed | `01b82e3` | the same two (rows `F-2-3`) |
| F-2-4, minor | A one-line sentence was taken for a path; the matcher also met TodoWrite | `01b82e3` | `own: file tools and MCP tools` (rows `F-2-4`), `wiring:` |
| F-2-5, minor | The text `grep -l` looks for, and the pattern of a `case`, counted as names | `01b82e3` | `own: reading`, `law: the kit's own folder` (rows `F-2-5`) |
| F-2-6, minor | Eight rules that no case noticed | `01b82e3` | The behaviour was right; breaks B124 to B132 show the new rows and assertions red |

**W-1, the cause.** It was no fault of Windows and older than this plan. `decodeAnsiC`, which reads the escapes in program text, took `\U` without a digit for a character number and asked for character "NaN". Until this plan such an error let the call pass; since §4.1 it refuses it. The case ran only on Windows, because only there a real path holds `\Users`; the new one runs everywhere. The same mistake elsewhere: `\x` without a digit became a NUL, a number above 10FFFF failed too, and a list of 300,000 words in `F=( … )` failed as too many arguments. All three are fixed.

**Left undone by the verifier.** Its session refused one command that held about 290 write strings as input for the guard. So its own search covers PowerShell and ordinary Bash commands, not Bash writes; those were tried by the reviewer of GRD-013.

**Plan 011 (`/update-ekit`) was merged in** at `f114352`, after the check. "Updating an older install" and the skill were then read once as a whole against each other and the guard: version 2.1.332, the default mode for steps 3 to 5, one command for the guard and its settings, hooks live once the merge reaches the folder. They agree; nothing was changed.

## Re-check

An agent that wrote none of it checked `69ca526`. **Verdict: FAIL**, 1 major and 6 minors; W-1 and F-2-1 to F-2-6 are closed for all their own examples. Each finding with a change of behaviour was reproduced and red before its fix.

| Id | Finding | Fixed | Case that was red first |
|---|---|---|---|
| F-3-1, major | A PowerShell list that goes on after a comma at the end of a line passed | `50abdf0` | `own: shell writes`, `law: changes are caught` (rows `F-3-1`) |
| F-3-2, minor | Four functions that call each other 20 times took 17 s | `50abdf0` | `event: a command nested deeper than five levels …` |
| F-3-3, minor | A list of 200,000 names was refused as an error (`ls`, `Set-Content`) | `50abdf0` | `own: a write behind a very long word …` |
| F-3-4, minor | An MCP write into a new folder passed in a project whose path has a space | `50abdf0` | `own: file tools and MCP tools`, `law: changes are caught` (rows `F-3-4`) |
| F-3-5, minor | PowerShell comparisons counted as writers | Built in `50abdf0`, taken out again after F-4-1; now a known needless question | None |
| F-3-6, minor | That `$( )` hands on every name was not written down | `50abdf0` (§4.2) and this record | None: no behaviour changed |
| F-3-7, minor | Needless questions missing from this record | This record | None |
| W-2 | The run at `69ca526` was red on Windows | `50abdf0` | The case itself, on Windows only |

**W-2, the cause.** The test was wrong, not the guard. The row for a path on another host put `//` before the project's path. On Windows that gives `//D:/…`, which names no host, and the guard rightly read `D:/…` in it. The case now leaves the drive out. Tried on Linux with a copy of the guard that has Windows path rules; the workflow run has to prove it.

**The reviewer's patch** was taken over in part. Three of its parts were changed, each with a row: a comment that ends in a comma hid the command below it (`# tidy the list,`); `$files -like 'docs/authority/*' | Remove-Item` passed; the sentence `/init merges ~/.claude/settings.json` was asked about.

**A pipe at the end of a line**, found while fixing. `ls docs/authority/*.md |` with `xargs rm` on the next line passed without a question, in Bash and in PowerShell; on one line it was asked about. The main session closed it with one line in `judgeShell` and three rows (`pipe-line`), two of them red first (B146).

## Second re-check

An agent that wrote none of it checked `3c584c0`. **Verdict: FAIL**, 1 major and 2 minors. F-3-1 to F-3-7 are closed.

| Id | Finding | What was done | Case that was red first |
|---|---|---|---|
| F-4-1, major | The new rule on comparisons (F-3-5) let through what `69ca526` asked about: `git ls-files \| ? { $_ -like 'docs/authority/*' } \| Remove-Item` | The rule is out again. It saved a question and opened a gap; asking is the safe side | rows `F-4-1` |
| F-4-2, minor | A pipe at a line end followed by an empty or a comment line | One line in `judgeShell` | rows `F-4-2` |
| F-4-3, minor | Counts in this record | Corrected | None |

**W-3.** The run at `3c584c0` was red on Windows in one row: a path with a space at its end, given to an MCP tool, stands in §4.7 as not seen. Windows drops that space, so there the path is the document and the guard does ask. The row now says so for Windows.

**Notes for the follow-ups:** in PowerShell 7 a line that starts with `| Remove-Item`; `-match '^docs/authority/'` as a filter; three functions with 200 calls each are refused only after 11 s; on Windows the case of a path on another host proves less than on Linux.

## Last look

An agent that wrote none of it looked at the lines changed since `3c584c0`. **Verdict: PASS at `be76a01`**, no findings. It gave all 754 rows and 782 listed calls to the guard of `69ca526` and to this one: 12 answers differ, all from passed to asked about; nothing that was asked about passes now. `guard-files` 22, `guard` and `components` 75 passed; self-test 663/663; 19 goldens match. It did not run the whole suite; the workflow run does.

## Repeated mistakes

- **A rule that no case notices.** Again, as in Plan 006: six rules in the first builder's pass, the limit of 2,000 look-ups (F-1-5), and one of the fixer's own (B97). Each was found only by breaking it. The proposal of Plan 006 (one break per rule before the hand-over) was followed and is what found them. Keep it.
- **A test project whose name is too tidy.** The fixture's project was called `proj`, so no row saw a path with a space (F-1-3). The layout now has `My project (1)` as well. Proposal: a throwaway layout always holds one name with a space and a bracket.
- **A case that only one system can run.** The doubled backslashes were tried on Windows alone, so W-1 stayed hidden until the workflow run. Proposal: give the text of such a case to the guard on every system, even where no such path exists.
- **Two suites at once.** `tests/run.mjs` reports folders left behind in the temporary folder, also those of another run beside it. One whole run failed for that alone and was repeated. Give a second run a `TMPDIR` of its own.
