# Plan 009 · Gate record

[Plan](../../plans/009_step_checks.md) · **Branch:** `plan/009_step_checks`
**Final code commit:** open. PRF-012 is not done.
**Last check:** <PASS or FAIL> at `<hash>`

The line "Last check" is open on purpose: no other agent has checked the code since the fixes of PRF-011. The close-out guard refuses it as it stands.

PRF-001 and PRF-006 show the tests red before the code was there, so they were run once, by the builder of stage 1. All other results were run again at `d4a0b76` (Linux, Node 22), after the fixes of PRF-011, unless the row says otherwise.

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

A run for the fixes of PRF-011 is started after this record is pushed. The final run is still owed.

**W-1, the cause.** The test was wrong, not the guard. It makes a commit with a line break in a file name, to prove that such a name cannot start a line in GitHub's log. Git on Windows refuses to write such a name (`invalid path`) unless `core.protectNTFS` is off; a commit made on Linux can still hold one. `commitTree` in `tests/helpers.mjs` now turns that setting off for its own call (`78c8d73`). The case stopped at that point, so its last assertions have not run on Windows yet; run 52466355389 has proven them since.

**The time on Windows.** The job's limit was 25 minutes. Plan 007's last run took 18 minutes 54 seconds; this one took 21 minutes 27 seconds without its last step. The two new test files account for about a minute and a half. A slow machine could reach the limit. Since the fixes of PRF-011 the limit is 40 minutes (`cc5e5a7`).

## Deviations

| § | Old wording | New wording |
|---|---|---|
| 6, PRF-007 | The goldens show "only the added line and the PASS count" | Except `authority-removed` and `registry-deleted`. They delete tracked files, so §4.9's own WARN with their number stands there. The acceptance was wrong, not the code (settled by the main session, 2026-12-29). The row in §7 says the same |
| 4.8, step 5 | Nothing on the run of the last push | Wait until it has ended before `gh pr ready` (settled by the main session, 2026-12-29). It happened in Plan 006 at `0c8999c`: the draft's run cancelled the ready run |

- **Files that no task names,** changed because they repeat the same sentence: `infographic.html` (the MANIFEST says to change it together with `README.md`); a comment in `root/dot-github/workflows/ci.yml` and one line in `memory_seed/feedback_one_ready_pr.md`, which said to wait until the draft's run is registered; "final commit" across a line break in phase 5 of `AI_SETUP_GUIDE.md`, which the search of PRF-009 does not see.
- **`/update-ekit` and "Updating an older install"** were read against the new order. They say nothing against it and were not changed.
- **PRF-011:** the time limit of the `windows` job (above); `milestone-gate` §4, a text of PRF-009, changed again for F3.
- **The notes of stage 1** list no other deviation, only the acceptance of PRF-007.

## Not run

- macOS. Windows and Node 24 only in the workflow runs.
- `tests/run.mjs` as one process after the texts: the test files were run side by side; the workflow run does it whole.
- The cause of the 5 temporary folders is not proven. They are gone from `/tmp` now, so, unless somebody deleted them by hand, they belonged to another test run that was still going there. The run of all files here, in a temporary folder of its own, left none.
- `--may-ready-or-merge` against GitHub itself. The cases use recorded answers and a stand-in for `gh`; the first real use is this plan's own close-out.
