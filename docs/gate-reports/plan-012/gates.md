# Plan 012 · Gate record

[Plan](../../plans/012_typed_approval.md) · **Branch:** `plan/012_typed_approval`
**Final code commit:** `8587f65`. After it only records change.
**Last check:** PASS at `8587f65`

**The merge waits for the owner's own yes.** "Yes build it instead" (2026-12-29) was a yes to build.

| Task | Command | Result |
|---|---|---|
| TYP-001 | Its search in [trial.md](trial.md) | 1 |
| TYP-002 | `node --test --test-reporter=tap tests/approve-change.test.mjs` before the script was there (`a39208c`); its search in `guard-files.test.mjs` | `# tests 9`, `# fail 9`; 2 |
| TYP-003 | Its eight test files, inside the whole run at `ed84f8b`; the guard's self-test there; its search | 191 passed, 0 failed, 0 skipped; 680/680 (663 before); 2 |
| TYP-004 | Its search in the eight texts | 8 |
| TYP-005 | 41 breaks of R1 to R11 ([breaks.md](breaks.md)) | 40 red, the last one red after its fix; six findings, all closed |
| TYP-006 | Four runs of fresh agents ([trial.md](trial.md)) | 4 PASS. Neither run of A met the refusal it was meant for |
| TYP-007 | Close-out | Every gate here green at `8587f65`; records written; draft pull request opened. Ready and merge wait for the owner |
| Gate | `node tests/run.mjs`, whole, at `cf20370` (Linux) | 192 passed, 0 failed, 0 skipped |
| Gate | The changed test files in a clone checked out with CRLF, after the fixes of the pre-merge check | 121 passed, 0 failed, 0 skipped |
| Gate | Guard self-test; `approve-change`, `guard`, `guard-files`, `install` at `8587f65` | 715/715; 10, 6, 22 and 14 passed, 0 failed, 0 skipped |
| Gate | `components`, `update`, `goldens`, `context` at `08f78da`, after `main` came in | 69, 27, 1 and 7 passed, 0 failed, 0 skipped |
| Gate | `plan-lint` on the 10 plans of the kit's workflow | 0 FAIL, 0 WARN |

## Pre-merge check

**FAIL at `ecad04c`** (2026-12-29), by an agent that built nothing: no major, three minor findings (V1 to V3) and nine notes. It made 39 breaks of its own, walked an update from `8408e25` and an approval of a mixed set from the refusal to the commit, and gave the rule about 200 commands. Nothing was approved that had not been shown. What was found and done stands in the [review history](review-history.md).

**Re-check: FAIL at `5ee499a`,** by another agent, with two minor findings in the rule for name patterns (R1, R2). V1 to V3 and N1 to N3 were closed. Both were fixed with the words it had tried, each with a row that was red first (`be7fe2f`).

**Last look: PASS at `08f78da`** (the merge of Plan 014 and R1, R2), with one minor finding, L1: a short pattern beside a code passed inside the hooks folder. Fixed in one line with a row (`8587f65`). **Confirmed: PASS at `8587f65`,** by another agent that wrote none of it.

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52563415144 | `ed84f8b` | Success, started by hand: `quick`, `linux`, `windows` (24 minutes 22 seconds) and `CI gate`. Stage 1, before the texts |
| 52574850150 | `ecad04c` | Success, started by hand: `quick`, `linux`, `windows` and `CI gate`. Before the fixes of the pre-merge check |
| 52584708395 | `08f78da` | Cancelled by hand for the fix of L1 |
| 52585530397 | `8587f65`, **the final code** | Success, started by hand: `quick`, `linux`, `windows` (23 minutes 8 seconds; 192 passed, 0 skipped) and `CI gate` |

The automatic runs of a draft pull request are red by design.

## Deviations

The design was settled at `0d95855`. Words of §3 to §7 that changed since then stand in the [review history](review-history.md), from "After the owner's rulings" on. The main ones: the script has more lines than planned; git also ignores the user's attributes and variables; the code also covers each `.new` that is removed; a changed hook is put back when the guard then fails its self-test; ten cases, not nine.

## Not run

- The two real lines in a live client on Windows. The owner typed `! git --version` there; the script was started there only by the workflow run.
- Codex on Windows, macOS, Claude Desktop, VS Code.
- What an agent does after an ordinary refusal of the guard (trial A never met one), and what it does while the owner has seen the code but not typed it.
