# Plan 009 · Gate record

[Plan](../../plans/009_step_checks.md) · **Branch:** `plan/009_step_checks`
**Final code commit:** `a77e542`. After it only records change.
**Last check:** PASS at `a77e542`

PRF-001 and PRF-006 show the tests red before the code was there, so they were run once, by the builder of stage 1. All other results were run again at `d4a0b76` (Linux, Node 22), after the fixes of PRF-011, unless the row says otherwise. What ran again after the pre-merge check stands under that heading.

| Task | Command | Result |
|---|---|---|
| PRF-001 | `node --test --test-reporter=tap tests/closeout.test.mjs` before the scripts changed (`466805f`) | `# tests 14`, `# fail 14` |
| PRF-002 | 8 cases `plan:`; the line "Last check" in the template | 8; 1 |
| PRF-003 | 4 cases `ci:`; `guard.test.mjs`; the search for other `gh` commands | 4; 6 passed, 0 failed; 0 and 0 |
| PRF-004 | 1 case `lint:`; the boxes of Plan 002; the linter on Plans 001, 002, 005 and 009; goldens `--check` | 1; 19; `4 file(s), 0 FAIL, 0 WARN`; 19 match |
| PRF-005 | 1 case `wiring:`; `ci.test.mjs`; its two searches | 1; 3 passed, 0 failed; 2 and 1 |
| PRF-006 | `node --test --test-reporter=tap tests/leaked-keys.test.mjs` before the check was there (`e0e3cfb`) | `# tests 9`, `# fail 9` |
| PRF-007 | 9 cases `keys:`; `--only leaked-keys` on the kit; the step in `quick`; the update and goldens tests; the difference in the goldens | 9; `PASS leaked-keys`, exit 0; 1; 28 passed, 0 failed; as the corrected acceptance says |
| PRF-008 | Its searches in the five texts | Exit 0; 1 |
| PRF-009 | Its searches; the order check | 0; exit 0; 2 and 2; 1 and 1 |
| PRF-010 | Its searches | Exit 0 |
| PRF-011 | The 53 breaks and the attempts to get past the checks ([breaks.md](breaks.md)); the breaks of the new rules; `install.test.mjs` | 53 rules, each caught; six findings (below); 28 of 28 caught; 14 passed, 0 failed |
| PRF-012 | Close-out | Open |
| Gate | `node --test`, all 13 test files, three side by side | 182 passed, 0 failed, 0 skipped, 0 temporary folders left |
| Gate | `closeout` and `leaked-keys` with `core.autocrlf` on | 14 and 9 passed, 0 failed |
| Gate | `node tests/run.mjs`, whole, by the builder of stage 1, the last time at `1c69b95` | 182 passed, 0 skipped, 0 temporary folders left. The run before it passed all 182 cases too, but failed on 5 temporary folders left in `/tmp`; the cause was not written down |
| Gate | Goldens `--check`; guard self-test; dashboard self-test with TMPDIR outside `/tmp` | 19 match; 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on the 8 plans of the kit's workflow | 0 FAIL, 0 WARN |
| Gate | `HUMAN_GUIDE.html` against `HUMAN_GUIDE.md`, each paragraph and list entry, tables left out (at `780b79b`; both unchanged since) | The same text |

## Findings of PRF-011

Found at `1c69b95` by an agent that built nothing ([breaks.md](breaks.md)). Each case was red before its fix, except F4, which adds cases for code that was right.

| Id | Severity | Finding | Fix | Case |
|---|---|---|---|---|
| F1 | major | The leaked-keys check crashes on an empty private-key example before a certificate, and hides every other hit | No key text before the END line: no key. `f4f1d7c` | "near misses": the check crashed |
| F2 | medium | A box `[~]`, `[-]`, `[/]`, `[]` or with a no-break space is no task, so a plan with one closes as DONE | It is an open task, unless it is a link. `6c60798` | "a Status, a box, …": five rows, and one where the checker saw the box too |
| F3 | medium | A revert of a merged plan is refused without the way out | A line that names it, for a plan that was DONE, and `milestone-gate` §4. `6c60798` | "which plan is judged": both forms, and the way out is accepted |
| F4 | minor | Four rules without a case | A case each. X2 (`./`) stays: a project in a subfolder needs it. `6c60798`, `f4f1d7c` | Shown by breaking each |
| F5 | minor | Two false refusals for the form of a result | **First part fixed:** bold, an emoji mark, a no-break space. **Second part not done:** a ticked, indented box without an id still needs its own `✅ Done`. `6c60798` | "a Status, a box, …" |
| F6 | minor | Invented keys and two class names fail the check | Three more words, counted rows and repeated groups for `aws`, a short `openai` text without a digit; §4.9. `f4f1d7c` | "near misses": eight rows |

- **F5, why the second part was not done.** Without that refusal a plan whose tasks are all indented and have no id closes as DONE with no result at all (tried). It is refused today, so the comfort is not worth it. A row holds it.
- **Different from the reviewer's trial patch.** F2: an open box directly before a link, `- [ ](…)`, stays a task; the patch would have dropped it. F3: the line appears only for a plan that was DONE. F6: the digit counts only for an `openai` text under 40 characters, so that no real key is lost by it.
- **The price of F6** in lost real keys is in `breaks.md`: at most one in 2,900.
- The known limits are in §8 of the plan.

## Pre-merge check

**FAIL at `4828db0`** (2026-12-29), by an agent that built nothing: one major and five minor findings. V1 and the first row of V3 were red before their fix; the other rows of V2 and V3 stand behind them in the same cases and were shown red with only their own fix undone. V5 adds cases for code that was right, each shown by a break ([breaks.md](breaks.md)).

| Id | Severity | Finding | Fix | Case |
|---|---|---|---|---|
| V1 | major | The way out of a revert that the guard and `milestone-gate` name is refused by the kit's own command guard | Two commands that it lets run: `git diff --binary --output=…` and `git apply --index …`. `c4e20b7` | "which plan is judged": the printed commands are given to `guard-bash.mjs` and run on a real revert, in both forms, and the result is accepted; so is every other command that a message of the script names (given to the guard only) |
| V2 | minor | With a default branch that already holds the head, an open plan passes as "only records changed" | Refused, in `--may-ready-or-merge` too. PRF-012's command names `--base main`. `c4e20b7`, `fbfb106` | "which plan is judged": the same commit, and one ahead; "another ready pull request" |
| V3 | minor | A file in the place of a tracked folder, or one that cannot be read, crashes the leaked-keys check and hides every other hit | The first counts as absent; the second is a FAIL with its name, and the rest is checked. `e4ed3da` | "UTF-16, …": two rows |
| V4 | minor | Changed words of the plan are missing under "Deviations" | The rows below. In the commit of this record | None: a text |
| V5 | minor | Four rules without a case | A case each: `c4e20b7` (the Status beside "Merge with open tasks", a heading ends a task), `e4ed3da` (an allow list with a byte order mark, more than 50 MB of earlier commits) | Shown by breaking each |
| V6 | minor | The bare header of a private key in a text, with a commit hash within 200 characters, is a hit | Named as a known limit in §8, as the finding asks. `fbfb106` | None: a text |

- **V1, why it was missed.** The case accepted a tree made by hand; nobody typed the command. The search for the same mistake: the case now takes every `git` and `gh` command from the script's text and fails when a new one is not on its list. No other one is refused.
- **V2 goes one step further than the finding:** a wrong `ENG_DEFAULT_BRANCH` gave the same false pass before the merge. A pull request without any change is refused now; it passed the plan check before.
- **Seen by the checker and left:** `sk-` + `ant-` repeated a million times takes the leaked-keys check 17 seconds. Only somebody who means to slow it down writes that.

**Run again after the fixes** (Linux, Node 22; the test files side by side):

| Command | Result |
|---|---|
| `closeout`, `leaked-keys`, `ci`, `guard`, `guard-files`, `goldens`, `install`, `components`, `update` | 14, 9, 3, 6, 22, 1, 14, 69 and 27 passed: 165, 0 failed, 0 skipped |
| `closeout` and `leaked-keys` with `core.autocrlf` on | 14 and 9 passed, 0 failed, 0 skipped |
| Guard self-test; goldens `--check`; `plan-lint` on the 8 plans of the kit's workflow; `--only leaked-keys` on the kit | 663/663; 19 match; 0 FAIL, 0 WARN; `PASS leaked-keys`, exit 0 |
| The acceptances of PRF-002 to PRF-011 | As in the table above |

**Re-check: PASS at `69e61a4`** (2026-12-29), by another agent that built and fixed nothing; no findings, V1 to V6 closed. It walked the revert by hand in both forms, read two files that a user without rights really cannot read, made five of the new breaks again (all red) and ran `closeout` 14, `leaked-keys` 9 (both also with `core.autocrlf`), `guard` 6, `ci` 3, `goldens` 1, `install` 14, `context` 7, `runner` 2, `safety` 5 and `watch` 3: 0 failed, 0 skipped. Its note: where git is set to `diff.noprefix`, the second command of the revert's way out fails with a message and changes nothing. After it one line of a test changed (W-2); the PASS at `a77e542` covers that line.

## Sentences tried before they were written

In a throwaway project with a remote, by hand:

| Text | Seen |
|---|---|
| A file git does not track yet is not looked at; after `git add` it is | PASS; FAIL |
| A key removed in a later commit still fails; made again without it after `git reset --soft`, it passes | FAIL with "in an earlier commit of this branch"; PASS. The command guard lets that reset run on a plan branch |
| An entry in the allow list covers the earlier commit too, and warns until the default branch has it, with `--strict` too | WARN, exit 0, both ways |
| An AWS secret key alone, a password and a connection string are not found; a key the default branch held in an older commit is not looked at | PASS |
| A records-only commit and a clean merge of the default branch keep the PASS; one more line of code does not | Accepted; accepted; refused with the file's name |
| The line "Merge with open tasks" added after the check is refused; checked with it, it is accepted and the open tasks are named | Both |
| The setup's own branch has no plan to judge | `no plan found for this branch`, exit 0 |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52460745002 | `1c69b95` | FAILED, started by hand: `quick` and `linux` passed; `windows` failed in one case, `plan: the line "Merge with open tasks" …` (W-1 below), and with it `CI gate`. The `windows` job took 21 minutes 27 seconds and never reached its last step, the pinned CLI |
| 52466355389 | `20d161e` | Success, started by hand: `quick`, `linux`, `windows` (20 minutes 14 seconds) and `CI gate`. So W-1 is proven on Windows, and the last step ran there. Before the fixes of PRF-011 |
| 52469428680 | `4828db0` | Success, started by hand: `quick`, `linux`, `windows` (21 minutes 45 seconds) and `CI gate`. With the fixes of PRF-011, before those of the pre-merge check |
| 52473921035 | `69e61a4` | FAILED, started by hand: `quick` and `linux` passed; `windows` failed in one case, `plan: which plan is judged …` (W-2 below), and with it `CI gate` |
| 52477372719 | `a77e542`, **the final code** | Success, started by hand: `quick`, `linux`, `windows` (22 minutes 56 seconds) and `CI gate` |

The automatic runs of a draft pull request are red by design.

**W-1, the cause.** The test was wrong, not the guard. It makes a commit with a line break in a file name, to prove that such a name cannot start a line in GitHub's log. Git on Windows refuses to write such a name (`invalid path`) unless `core.protectNTFS` is off; a commit made on Linux can still hold one. `commitTree` in `tests/helpers.mjs` now turns that setting off for its own call (`78c8d73`). The case stopped at that point, so its last assertions have not run on Windows yet; run 52466355389 has proven them since.

**W-2, the cause.** The test was wrong. It looked for the revert's two commands in `milestone-gate` between Unix line ends; Windows checks the kit out with its own. The earlier runs with `core.autocrlf` changed only the throwaway projects, not the kit's own checkout, so they could not show it. Reproduced in a clone checked out with CRLF, corrected in one line (`a77e542`), and checked there by an agent that did not write it: the case fails at `69e61a4` and passes at `a77e542`, changing either command still turns it red, and `closeout` 14, `leaked-keys` 9, `ci` 3, `guard` 6, `guard-files` 22 and `context` 7 pass in that clone.

**The time on Windows.** The job's limit was 25 minutes. Plan 007's last run took 18 minutes 54 seconds; this one took 21 minutes 27 seconds without its last step. The two new test files account for about a minute and a half. A slow machine could reach the limit. Since the fixes of PRF-011 the limit is 40 minutes (`cc5e5a7`).

## Deviations

| § | Old wording | New wording |
|---|---|---|
| 6, PRF-007 | The goldens show "only the added line and the PASS count" | Except `authority-removed` and `registry-deleted`. They delete tracked files, so §4.9's own WARN with their number stands there. The acceptance was wrong, not the code (settled by the main session, 2026-12-29). The row in §7 says the same |
| 4.8, step 5 | Nothing on the run of the last push | Wait until it has ended before `gh pr ready` (settled by the main session, 2026-12-29). It happened in Plan 006 at `0c8999c`: the draft's run cancelled the ready run |
| 4.1 (F3, V1) | Nothing on a revert | The refusal names the way out for a plan that was DONE: first `git checkout <default branch> -- …`, since V1 the two commands |
| 4.1 (V2) | "Only records changed": no proof is needed | Nothing at all changed: refused |
| 4.2 (F2) | A box counts behind `-`, `*`, `+` or a number | Also: an empty one, and one with `~`, `-`, `/` or a no-break space in it, is an open task |
| 4.2 (F5) | `✅ Done` in one form | It may be bold, or have an emoji mark or a no-break space behind the sign |
| 2 | The `AKIA…` example is a hit that needs an entry in the allow list | It is dropped as a placeholder (F6) |
| 4.9 (F1) | `private-key` is dropped only when its first 40 characters are all the same | Also when no key text stands before its END line |
| 4.9 (F6) | Four words and the alphabet mark a placeholder; `AKIA1234567890ABCDEF` is a hit | Also `replace`, `dummy`, `fake`; for `aws` a counted row or a repeated group; for `openai` a text under 40 characters without a digit |
| 4.9 (V3) | FAIL only when git cannot list the files | Also when a tracked file cannot be read; a file in the place of a folder counts as not there |
| 6, PRF-012 | `--plan-closed HEAD --branch plan/009_step_checks` | With `--base main` (V2) |
| 7 | The near misses and rows as first planned | Rows for F1 to F6 and V1 to V5 in the same 23 cases; no case was added or removed |
| 8 | No known limits | The list of 2026-12-29, with V6 |

- **Files that no task names,** changed because they repeat the same sentence: `infographic.html` (the MANIFEST says to change it together with `README.md`); a comment in `root/dot-github/workflows/ci.yml` and one line in `memory_seed/feedback_one_ready_pr.md`, which said to wait until the draft's run is registered; "final commit" across a line break in phase 5 of `AI_SETUP_GUIDE.md`, which the search of PRF-009 does not see.
- **`/update-ekit` and "Updating an older install"** were read against the new order. They say nothing against it and were not changed.
- **PRF-011:** the time limit of the `windows` job (above); `milestone-gate` §4, a text of PRF-009, changed again for F3.
- **The notes of stage 1** list no other deviation, only the acceptance of PRF-007.

## Not run

- macOS. Windows and Node 24 only in the workflow runs.
- `tests/run.mjs` as one process after the texts: the test files were run side by side; the workflow run does it whole.
- The unreadable file of V3 as a real one: the tests run as root here, which can read everything, so a stand-in refuses to read it.
- The cause of the 5 temporary folders is not proven. They are gone from `/tmp` now, so, unless somebody deleted them by hand, they belonged to another test run that was still going there. The run of all files here, in a temporary folder of its own, left none.
- `--may-ready-or-merge` against GitHub itself. The cases use recorded answers and a stand-in for `gh`; the first real use is this plan's own close-out.
