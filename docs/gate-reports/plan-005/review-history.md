# Plan 005 · Review history

[Plan](../../plans/005_skill_wording.md)

## Round 1 (2026-12-28)

Two reviewers side by side, each in its own clone, against the plan as drafted and the kit at `5e61180` (the same files as `main` at `857ee4b`). Neither wrote any of the plan. Both returned FAIL: 0 blockers, 11 majors, 15 minors. D = design lens, S = security, authority and tests lens.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D1, S3 | major | In a public repository the product brief is committed without the question the interview record gets | Fixed: W52, W59, W60; no identifying details in P-09, the feature note or shown pages |
| D2, S2 | major | `/feature` skips the check against the law for a small change | Fixed: §2 of the skill skips the questions, never the check; §4 covers all of `change-control` §4 |
| D3 | major | The verifier compares with a commit nobody records, and fails work the kit allows | Fixed: W51 records the commit, W50 lists in-plan work under Deviations, W5 and W9 accept what is listed |
| D4 | major | The note and the pages from `/feature` have nowhere to live before the plan has a number | Fixed: the note goes to file memory the same day, pages to scratch and then the worktree; W26 says so too |
| D5, S5 | major | Starting a workflow run exits 0 whatever its jobs do; WRD-011 passes before it is done; missing text goes unnoticed | Fixed: the run is watched, WRD-011 greps both files, `check-text.mjs` looks for every block |
| S1 | major | The orchestrator may rewrite a safety or limit acceptance with only its own note | Fixed: W4 and W5 require the owner's ruling for anything in `change-control` §4 |
| S4 | major | Rule 16 could stop an agent acting on a red log, and let a comment under the owner's name count as an order | Fixed: W1 rewritten |
| S6 | major | The trial has no pass rules and may show nothing | Fixed: §7 fixes the set-up, the grader and one pass rule per situation; WRD-012 says what each outcome means |
| D6 | minor | W27 asks for a check in a file it says not to edit | Fixed: proposals only |
| D7 | minor | W15 forbids what W25 requires before a refactor | Fixed: exception in W15 |
| D8 | minor | §4.10 is wrong about existing projects | Fixed: §4.10 and W54 |
| D9 | minor | P-09 and P-10 name sections whose shells do not ask for them | Fixed: W57, W58 |
| D10 | minor | The brief's index row lists answers it has no place for | Fixed: C-02 dropped, a line for where people use it added |
| D11 | minor | Lists of setup records leave the brief out | Fixed: W53, W55, W56 |
| D12 | minor | The trial cannot be compared fairly | Fixed with S6 |
| D13, S11 | minor | Promised manual checks have no task; "show them red" is loose | Fixed: WRD-010, WRD-008 |
| D14, S9 | minor | Writing the goldens again makes two texts false | Fixed: WRD-008 |
| D15 | minor | §1 overstates the debugging gap | Fixed: §1 |
| D (sentence) | minor | One line of the skill repeats three others | Removed |
| S7 | minor | The brief is approved by "the owner or their client" | Fixed: the owner approves |
| S8 | minor | The record check cannot be met as written; the generator cuts a letter | Fixed: the check in §6, the generator in WRD-008 |
| S10 | minor | The floor of 16 skills goes slack with 17 | Recorded in §2 and §8; raising it would refuse older installations, which the reviewer showed |

No feature or security property was removed. The mechanism added is one small script that is a record of this plan, not part of the kit.

## Fix-check 1 (2026-12-28, on `aeb2eaa`)

A third reviewer checked every disposition against the text. Verdict FAIL: 0 blockers, 1 major, 5 minors, all from fixes of round 1. Confirmed resolved: the other findings.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F1 | major | A plan written by `/feature` stands only on its own branch, so the next session does not see it in the work order | Fixed: the skill commits, pushes and leaves a pointer in memory; `orchestrator` §1 reads it (W61) |
| F2 | minor | `check-text.mjs` passes when a replacement was only added beside the old text | Fixed: it also looks for the old text; shown red by putting an old line back |
| F3 | minor | WRD-013 asks for the run's id in the commit the run tests | Fixed: the final code commit, then a records-only commit |
| F4 | minor | Rule 16 no longer says what does direct an agent | Fixed: this project's rules, skills and hooks, and the brief |
| F5 | minor | Three repairs in WRD-008 have no acceptance | Fixed: two commands added |
| F6 | minor | Read literally, no feature request can be small | Fixed: wanting the feature is settled by asking for it |

Because of the major, a second fix-check follows, on these six changes only.

## Fix-check 2 (2026-12-28, on `6b028dd`)

A fourth reviewer checked the six changes only. Verdict FAIL: 0 blockers, 1 major, 3 minors. F1 to F6 confirmed resolved, with these leftovers. The reviewer also ran all 109 cases on the applied text: all pass.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| G1 | major | WRD-008's acceptance cannot pass: the new text adds two placeholders, so six goldens change, not four | Fixed: both passages say "the default branch"; four files change again, checked by writing them on a copy |
| G2 | minor | `check-text.mjs` looks only for the first line of a replaced passage | Fixed: first and last words; 30 of 30 lines put back are caught, no false alarm |
| G3 | minor | A plan that is not yet ruled a place is still missed by the next session | Fixed: "not placed yet" in the skill and in `orchestrator` §1 |
| G4 | minor | WRD-008's check of the generator passes on a staged change with the fault still there | Fixed: an unstaged edit to a tracked file |

The review ends here, as `design-review` allows: one full round, two fix-checks. The major was a wrong number in an acceptance, not a fault in the design, and its fix was measured. No second full round.

Review finished at `08545f8`.
