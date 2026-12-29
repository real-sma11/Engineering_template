# Plan 009 · Gate record

[Plan](../../plans/009_step_checks.md) · **Branch:** `plan/009_step_checks`
**Final code commit:** open. PRF-011 and PRF-012 are not done.
**Last check:** <PASS or FAIL> at `<hash>`

The line "Last check" is open on purpose: no other agent has checked the code yet. The close-out guard refuses it as it stands.

PRF-001 and PRF-006 show the tests red before the code was there, so they were run once, by the builder of stage 1. All other results were run at `780b79b` (Linux, Node 22), after the texts. The case counts come from one run of the five test files named under "Gate".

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
| PRF-011 | The 53 breaks and the attempts to get past the checks | Open |
| PRF-012 | Close-out | Open |
| Gate | `node --test` on `components`, `install`, `goldens`, `closeout` and `leaked-keys`, side by side | 107 passed, 0 failed, 0 skipped |
| Gate | `node tests/run.mjs`, whole, by the builder of stage 1, the last time at `1c69b95` | 182 passed, 0 skipped, 0 temporary folders left. The run before it passed all 182 cases too, but failed on 5 temporary folders left in `/tmp`; the cause was not written down |
| Gate | Goldens `--check`; guard self-test; dashboard self-test with TMPDIR outside `/tmp` | 19 match; 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on this plan | 0 FAIL, 0 WARN |
| Gate | `HUMAN_GUIDE.html` against `HUMAN_GUIDE.md`, each paragraph and list entry, tables left out | The same text |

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

A run for stage 2 is started after this record is pushed. The final run is still owed.

**W-1, the cause.** The test was wrong, not the guard. It makes a commit with a line break in a file name, to prove that such a name cannot start a line in GitHub's log. Git on Windows refuses to write such a name (`invalid path`) unless `core.protectNTFS` is off; a commit made on Linux can still hold one. `commitTree` in `tests/helpers.mjs` now turns that setting off for its own call (`78c8d73`). The case stopped at that point, so its last assertions have not run on Windows yet; the next run has to prove them.

**The time on Windows.** The job's limit is 25 minutes. Plan 007's last run took 18 minutes 54 seconds; this one took 21 minutes 27 seconds without its last step. The two new test files account for about a minute and a half. A slow machine could reach the limit. Nothing was changed about it.

## Deviations

| § | Old wording | New wording |
|---|---|---|
| 6, PRF-007 | The goldens show "only the added line and the PASS count" | Except `authority-removed` and `registry-deleted`. They delete tracked files, so §4.9's own WARN with their number stands there. The acceptance was wrong, not the code (settled by the main session, 2026-12-29). The row in §7 says the same |
| 4.8, step 5 | Nothing on the run of the last push | Wait until it has ended before `gh pr ready` (settled by the main session, 2026-12-29). It happened in Plan 006 at `0c8999c`: the draft's run cancelled the ready run |

- **Files that no task names,** changed because they repeat the same sentence: `infographic.html` (the MANIFEST says to change it together with `README.md`); a comment in `root/dot-github/workflows/ci.yml` and one line in `memory_seed/feedback_one_ready_pr.md`, which said to wait until the draft's run is registered; "final commit" across a line break in phase 5 of `AI_SETUP_GUIDE.md`, which the search of PRF-009 does not see.
- **`/update-ekit` and "Updating an older install"** were read against the new order. They say nothing against it and were not changed.
- **The notes of stage 1** list no other deviation, only the acceptance of PRF-007.

## Not run

- macOS. Windows and Node 24 only in the workflow runs.
- The whole `tests/run.mjs` after the texts: the workflow run does it.
- `--may-ready-or-merge` against GitHub itself. The cases use recorded answers and a stand-in for `gh`; the first real use is this plan's own close-out.
