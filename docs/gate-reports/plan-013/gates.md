# Plan 013 · Gate record

[Plan](../../plans/013_desktop_and_duet.md) · **Branch:** `plan/013_desktop_and_duet`
**Final code commit:** `f2a2d08`. After it only records change.
**Last check:** PASS at `f2a2d08`

**The merge waits for the owner's own yes.** "1a; 2A" (2026-12-29) was a yes to build.

| Task | Command | Result |
|---|---|---|
| CLD-001 | Its search in `docs/manual_smoke_check.md` | 3. No answer of the owner yet |
| CLD-002 | Its search; its four test files | 1; components 70, update 27, install 14, goldens 1 passed; 88 installed files |
| CLD-003 | Its search in `root/CLAUDE.template.md` | 2 |
| CLD-004 | Its two searches | 2 and 2 |
| CLD-005 | Its search in the three texts | 3 |
| CLD-006 | Five runs of fresh agents ([trial.md](trial.md)); its search | 5 PASS; 5 |
| CLD-007 | One run on a Mac ([mac.md](mac.md)); its search | 191 of 192 passed; 1 |
| CLD-008 | Close-out | Every gate here green at `f2a2d08`; records written; draft pull request opened. Ready and merge wait for the owner |
| Gate | All 14 test files at `1d89f0a` (Linux), started side by side | 193 passed, 0 failed, 0 skipped |
| Gate | `components`, `install` in a clone checked out with CRLF, at `a5b7609` | 70 and 14 passed, 0 failed |
| Gate | Guard self-test | 715/715, as on `main` |
| Gate | `plan-lint` on the 11 plans of the kit's workflow; `drift-check --only leaked-keys` | 0 FAIL, 0 WARN; PASS |

## Pre-merge check

**FAIL at `d57e322`** (2026-12-31), by an agent that built nothing: one major and four minor findings. The major one: who merges was read from `HEAD`, so an AI in the main checkout would have merged a change of its own rules itself. All were fixed with its words (`1d89f0a`). **Narrow re-check: PASS at `f2a2d08`,** by another agent, with four minor findings on the records and the tests. Both stand in the [review history](review-history.md).

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 53030582315 | `trial/mac` | The one Mac run, failed in one case |
| 53032607742 | `a5b7609` | `quick` and `linux` passed; `windows` was cancelled when the next run started |
| 53034840357 | `f2a2d08`, **the final code** | Success, started by hand: `quick`, `linux`, `windows` (17 minutes 47 seconds; 193 passed, 0 skipped) and `CI gate` |

The automatic runs of a draft pull request are red by design.

## Deviations

The design was settled at `3fb3114`. Changed since then:

- §2: read again at `02337b4`, after Plans 012 and 014 came in; the line reference of `guard-bash.mjs` taken out. §4.3 "Beside Plan 014" and the row count of §7 follow from the same.
- §4.1, last sentence (m-2), §4.2 point 6 (M-1) and the filter for the older kind of rule in §4.3 (m-3): the fixes of the pre-merge check.
- The trial ran on projects built from `1d89f0a`, not `d57e322`. Its expected file for the README of S3 was found wrong after the run.

## Not run

- Claude Desktop, a Duet task on a computer, and an installed project in a real cloud session. The owner's five-minute test stands in `docs/manual_smoke_check.md`.
- A real rule of the older kind, and a real merge by an AI in the cloud of an installed project. This pull request uses the lines for create, ready and merge.
- Any client on a Mac.
