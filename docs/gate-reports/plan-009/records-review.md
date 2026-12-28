# Plan 009 · Review of the kit's own build records

28 December 2026, at `c41d3d1`. Question: for every step the process demands, can a reader tell from what is left behind that it happened, and is any record false, stale or missing? Read: the records and task lists of plans 001, 002 and 005, the commits of pull requests 2, 4 and 5, and their workflow runs on GitHub. File names below are under `docs/`.

## Result

**There is little to fix.** No recorded test result was found false. What went wrong is at the close: records behind the code, and two things the process forbids that nobody was told about by a check.

| Sort | Count |
|---|---|
| False or out of date on `main` today | 6 |
| Missing | 7 |
| Kinds of step that cannot be proven from what is left | 6 |
| Fine, checked against git or GitHub | 7 |

Another 8 false or stale records were found by the checking agents and corrected before the merge (last section).

## False or out of date

| # | What | Evidence |
|---|---|---|
| F1 | **Plan 002 went into `main` as "IN PROGRESS".** `milestone-gate` wants DONE before "ready". Plan 005 corrected it an hour later | `git show 857ee4b:docs/plans/002_install_components.md`, line 3 |
| F2 | **Plan 002's close-out was ticked before its proof existed.** Commit `0f9ebc4` ticks CMP-019 at 18:44:31; the run that its acceptance asks for was started at 18:44:54. The run passed. Then the code changed again (`5e61180`) and the tick stayed | Runs 52154498612, 52162849337 |
| F3 | **"0 FAIL, 0 WARN" for Plan 002 means less than it says.** The linter reads a task as `- [x] **`. All 19 of this plan are written `- [x] ✅ **`, so it counted no task: the limit of 30 and the check of ticks looked at nothing | `gate-reports/plan-002/gates.md:37`, `:47`; `root/scripts/eng/plan-lint.mjs`, "Tasks" |
| F4 | "Every run for this plan" leaves out 52162856071 and 52316641137 | `gate-reports/plan-002/gates.md:53` |
| F5 | The handoff of Plan 002 still says that the plan is active and the pull request a draft | `gate-reports/plan-002/memory.md:8`, `:20`; `plans/002_install_components.md:14` |
| F6 | "The source kit's default branch has no dispatchable CI workflow": it has had one since #2 | `follow_ups.md:8` |

## Missing

| # | What | Evidence |
|---|---|---|
| M1 | **No other agent checked Plan 002's final code.** The last check read `0f9ebc4`; `5e61180` then changed 33 lines of `install.mjs`. `milestone-gate` §4 forbids that. The pull request says so, the gate record does not. No check of Plan 002 ever ended in a recorded PASS | `gate-reports/plan-002/review-history.md:251-265`; pull request 4 |
| M2 | Plan 001 has no `gates.md`, which CDX-017 demands, and 17 of 17 boxes are open although it is merged. The work order says so openly | `plans/001_codex_support.md`; `plan_sequence.md:9` |
| M3 | Plan 002's record names no final code commit, no verdict, no deviations and not the run of the merged commit (that stands only in the pull request) | `gate-reports/plan-002/gates.md` |
| M4 | The fix-check after Plan 002's last design round was done by the author; `design-review` §5 wants a reviewer | `gate-reports/plan-002/review-history.md:145` |
| M5 | Two things the owner still owes are in the handoff and not in the ledger, and the plan says "Nothing is deferred" | `gate-reports/plan-002/memory.md:28-29`; `plans/002_install_components.md:403` |
| M6 | The cancelled run 52327685004 is not in Plan 005's list | `gate-reports/plan-005/gates.md:34-38` |
| M7 | No record says that the drift check does not apply to the kit itself. The kit is not an installed project, so only its tests run it | All three |

## Step by step

"Replayed" means that this review ran it again.

| Step | 001 | 002 | 005 |
|---|---|---|---|
| Red first | Claimed, no output | **Proven.** Replayed at `291b280`: 54 of 54 cases fail | Half: `check-text.mjs W1 W2` on the old text replayed, exit 1; WRD-008's red cases cannot be told |
| Acceptance after the last edit | No box ticked | Cannot be told: most rows name no commit | Cannot be told for WRD-003 to WRD-010; the last rows name theirs |
| Design review by someone else | Recorded | Recorded | Recorded; ended at `08545f8`, 12 seconds before the first text commit |
| Fix-check | Recorded | By the author (M4) | Recorded, twice |
| Verifier at the final code | No commit named | **No** (M1) | Yes, `04c9f6d`; only records follow |
| Full CI at the merged commit | Yes, 49696818079 | Yes, 52316641137 | Yes, 52330643437 |
| Records | M2 | M3, M5, F4, F5 | M6 |
| Deviations | None listed | No section (M3) | Listed, after the verifier asked |
| Ticks | None | F2 | Close-out ticked after its run |
| Plan lint | Runs in CI | Runs in CI, sees no task (F3) | Runs in CI |
| Drift check | M7 | M7 | M7 |
| Breaks by hand | Named | Named, with case and output | "Eleven", not named |

**Cannot be proven, whatever the record says:**

1. That a test was red first, unless the commit with the red test is kept.
2. That an acceptance was run again after the last edit.
3. That the reviewer or verifier was another agent. Every commit has the same author.
4. That the main session repeated a builder's gates.
5. That a break by hand was made. It can be repeated where the case is named.
6. That `closeout-guard.mjs` was run before "ready" and before the merge. It leaves no trace.

The order of commits proves little: six tasks of Plan 005 were committed four seconds apart, and three of Plan 002 within fourteen seconds. They were cut after the work.

## Fine

1. Every row of the two run tables (15 runs) has the commit and the job results that GitHub has.
2. All four CI jobs passed at the exact commit of all three merges, before the merge.
3. The merged files equal the tested files: no difference between `d68fe21` and `51f1b22`, `5e61180` and `857ee4b`, `d0ae348` and `c41d3d1`.
4. The test counts in the records equal the logs: 109 for plans 002 and 005, none skipped.
5. The design review ended before the build in all three.
6. Plan 005's "only files under `docs/` follow" is true.
7. GitHub requires `CI gate` on `main`.

## Found and corrected before the merge

Plan 001: the "deleted dashboard" that was not (`pre-merge-review-fixes.md:9`), the baseline mode that proved nothing (`qualification.md:12`). Plan 002: failed runs left out, a gate row with an old commit, "one rule without a red case" that were three (`review-history.md:246`, `:249`, `:264`). Plan 005: a missing deviation, a grade named before it was given, a proof older than its acceptance (V5, V6, R3 in its `gates.md`). Agents who read with suspicion found these. None would have been found by the checks this plan builds.

## What is worth a script

| Candidate | Would it have caught something real? | Decision |
|---|---|---|
| Plan DONE and every box ticked with its result, at "ready" and merge | F1, M2 | Build |
| `gates.md` exists; the last verdict is PASS and no code follows it | M1, M2, M3 | Build |
| A complete green run at the final commit, asked from GitHub | Nothing yet; today an agent reads it by eye, and the CI gate is the only other stop. A private project on GitHub Free has no such stop | Build |
| The guard cannot be skipped unnoticed | Line 6 above | Build, as a step of the CI gate |
| The linter says when it cannot read a task box | F3 | Build, as a warning |
| Compare every run row in `gates.md` with GitHub | Once, before the merge (failed runs left out). Today 15 of 15 rows are right | No: the guard asks GitHub itself and does not need the table |
| Review history ends with a finished line | No | No |
| Run a plan's acceptance commands and store the results | Perhaps the stale proof (R3) | No. 20 of 49 acceptances hold a command at all, most with a condition in prose. It needs a new form for every plan and runs text from a document. The verifier already repeats them |
| Red first, someone else checked, breaks by hand | They matter, but a script would only read an agent's sentence | No |
