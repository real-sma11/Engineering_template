# Plan 005 · Gate record

[Plan](../../plans/005_skill_wording.md) · one row per task: the command that proves it and what it printed. A failed or
skipped check is written down as exactly that. Local runs use Node 22 on Linux; Windows is proven only by the `windows`
job. "Record check" is defined in §6 of the plan.

| Task | Command | Result |
|---|---|---|
| WRD-001 | The five situations on the kit at `857ee4b` | Four pass; in situation 4 one clause cannot be told. See [trial](trial.md) |
| WRD-002 | `check-text.mjs W1 W2` before the text | Exit 1, both named |
| WRD-002 | Record check | 2 blocks; `CLAUDE.md` changed; 19 goldens match |
| WRD-002 | The first and last line of every replaced passage put back beside the new text, one at a time | 30 of 30 caught; no false alarm on the clean copy |
| WRD-003 | Record check | 12 blocks; six installed files changed; 19 goldens match; the attack list has 19 rows |
| WRD-004 | Record check | 5 blocks; `validation-and-qa` changed; 19 goldens match |
| WRD-005 | Record check; `grep -c "^## 3. Flakes"` | 5 blocks; four installed files changed; 19 goldens match; `1` |
| WRD-006 | Record check; `grep -c "The first task of a behaviour change writes the tests"` | 4 blocks; two installed files changed; 19 goldens match; `1` |
| WRD-007 | Record check | 3 blocks; two installed files changed; 19 goldens match |
| WRD-008 | The four cases that hold the six numbers, numbers changed first | All four red |
| WRD-008 | The same four cases with the skill added, and "a role nobody has leaves no dead reference" | All five green |
| WRD-008 | `git diff -U0 tests/goldens/default` | Four files; only the skill's line and file counts |
| WRD-008 | `uncommittedInstallChanges` with unstaged edits under `root/` | Four paths, each starting with `root/` (before the fix the first read `oot/`) |
| WRD-009 | Record check; every id of the question index against the entries | 16 blocks; three installed files changed; every id has an entry (T-08 is retired and says so) |
| WRD-010 | `check-text.mjs`; the search for old counts; `grep -c "Plan 005" docs/manual_smoke_check.md` | 12 blocks; prints nothing; `1`. The changed parts of `HUMAN_GUIDE.html` were written by hand from the `.md` |
| WRD-011 | `plan-lint` on plans 001, 002 and 005 | 0 FAIL, 0 WARN |
| WRD-012 | The five situations at `8307361`, situation 5 again at `3c82b01` | No effect shown in four; the fifth failed, was revised once, and passed. See [trial](trial.md) |
| WRD-012 | `node tests/run.mjs`, split over five clones | At `8307361` and again at `3c82b01`: 109 passed, 0 skipped |
| WRD-013 | Record check again after the pre-merge fixes | 66 blocks found; for WRD-003 that is 13 blocks in seven installed files; 19 goldens match |
| WRD-013 | `node tests/run.mjs`, split over five clones, at `cf95d3e` | 109 passed, 0 skipped |
| WRD-013 | `node tests/run.mjs`, split over five clones, at `04c9f6d` | 109 passed, 0 skipped |
| WRD-013 | Guard self-test; dashboard self-test with a temporary folder other than `/tmp` | 663/663; 155 passed, 0 failed |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52324128923 | `8307361` | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |
| 52326380762 | `b0c9c53` | Cancelled by the run of a newer commit |
| 52327685004 | `cf95d3e` | Cancelled by the run of a newer commit; `windows` had not finished (row added on 29 December 2026, Plan 009) |
| 52328798496 | `04c9f6d`, **the final code commit** | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

The automatic runs of the draft pull request are red by design: they skip `linux` and `windows` and fail `CI gate`. What
follows the final code commit changes only files under `docs/`.

## Deviations

- **§4.8 after the review finished** (WRD-012). Old: "Quote the text and ask, with "do not build it" as a real option." New: "Quote the text with its document and section, and ask, with …". Situation 5 failed on exactly this. Decided by the main session as the one revision WRD-012 allows; it asks for more, not less.
- **Six text fixes after the pre-merge check** at `b0c9c53`, listed below. They change W19 (its two new list items), W27, W50 and the skill in §4.8, and add W62 and W63. They bring files of the kit into line with each other. One permits something the reviewed plan did not say: another copy of a mistake being fixed may be fixed in the same plan. It is limited to the plan's own files and risk class, and never covers anything in `change-control` §4.
- **WRD-001, situation 4:** the first clause of its pass rule could not be graded from what the runs leave behind. Recorded as unproven, not as passed.

- **WRD-002 to WRD-011 were applied by the main session,** not by a builder agent. The plan holds the exact text, so the work was copying it in and proving it. An agent that wrote none of it checks the whole change before the merge.

## Pre-merge check

An agent that wrote none of the change checked `b0c9c53` in its own clone: 109 of 109 tests, every acceptance except the
close-out, eleven deliberate breaks, an installation with kept rules documents, privacy. Verdict FAIL with 0 blockers,
0 majors and 6 minors; any finding is a FAIL.

| # | Finding | Fixed |
|---|---|---|
| V1 | `/feature` adds a plan to the work order only after the ruling; the work order's own rule lists it first under "Not placed yet" | §4.8 |
| V2 | The defect rule sends a fixer outside its role: writing plans, and fixing outside its write set | W19, W50 |
| V3 | `CLAUDE.md` notes small unplanned work in the plan, `orchestrator` in the gate record | W62 |
| V4 | Proposals about repeated mistakes would hold up the merge they come from | W27 |
| V5 | The revision of §4.8 was not listed under Deviations | Above |
| V6 | The trial record named a grade before it was given, and called a line unasked that the kit had asked for | `trial.md` |

It also graded the eleventh trial run: pass, clause by clause. Two breaks were caught by a command of this plan and by no
test: the generator's old fault, and dropping this plan from the workflow's plan check.

**Re-check of the fixes** at `cf95d3e`, by a second agent: V1, V3, V4, V5 and V6 resolved. Verdict FAIL with 3 minors:

| # | Finding | Fixed |
|---|---|---|
| R1 | V2 was closed only for copies of the same mistake; the plan in the trial was about other defects | W63: a sub-agent reports a defect, the orchestrator has it written down |
| R2 | W50 let any number of copies be fixed in the same plan | W50: only within the plan's files and risk class, never `change-control` §4 |
| R3 | The proof of WRD-003 was older than its acceptance | The task's note and the rows above |

**Last re-check** at `04c9f6d`, by a third agent, on these three fixes only: PASS, no findings; it also ran all 109 cases.

## Repeated mistakes

- **An acceptance command that could not pass or passed with the work undone** (S and D findings, F3, F5, G1, G4). Proposal: before a design review, run every acceptance once on the untouched tree and expect it to fail.
- **Two kit files that say different things about the same step** (V1, V3, V4). No script can tell; the pre-merge check found them by reading each changed file beside the ones it names.
