# Plan 011 · Gate record

[Plan](../../plans/011_update_ekit.md) · **Branch:** `plan/011_update_ekit`
**Final code commit:** `5ecafcd`. After it only files under `docs/` change.

| Task | Command | Result |
|---|---|---|
| UEK-001 | `node --test` on the components, context and update tests, before the skill existed | 103 cases, 97 passed, 6 failed: exactly the six the task names. The verifier got the same with the final test files on `ff458f2` |
| UEK-002 | The six cases; the texts of §4 against the files; `git diff --stat ff458f2 -- tests/goldens`; `paths.json` | Six pass; equal; four goldens, only the skill's lines and counts; one new path, two new digests |
| UEK-003 | The searches of its acceptance | The ten files; 1; nothing; 1 for each of the three |
| UEK-004 | The time of the commit that holds the pass rules | 2026-12-29T00:25:58Z; both runs started at 00:26Z |
| UEK-005 | The grades in [trial.md](trial.md) | A 6 of 6, B 2 of 2; what weakens them stands there |
| Gate | `node tests/run.mjs` at `b8f3b2c` (Linux, Node 22, by the builder) | 137 passed, 0 skipped |
| Gate | All test files at `c37d68a`, split over four clones (Linux, by the verifier) | 137 passed, 0 skipped, the same names as `cases.json` |
| Gate | Goldens `--check`; `plan-lint`; guard self-test | 19 match; 0 FAIL, 0 WARN; 663/663 |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52416549135 | `b8f3b2c` | `quick` and `linux` passed; `windows` cancelled by the next run |
| 52418128533 | `c37d68a` | `quick` and `linux` passed; `windows` cancelled by the next run |
| 52420412740 | `5ecafcd`, **the final code commit** | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

The automatic run of a draft pull request is red by design.

## Pre-merge check

An agent that wrote none of the change checked `c37d68a` in its own clones. FAIL with 0 blockers, 0 majors and 6 minors; any finding is a FAIL. It updated a project with Codex active from `857ee4b` to the end of step 7, tried stopped, resumed and declined cases, and made 17 deliberate faults: 14 turn a test red, 3 are caught only by a command of this plan (the row in `MANIFEST.md`, the "declined" line, the Codex order).

| # | Finding | Fixed |
|---|---|---|
| V1 | In a project used only with Codex the new line about models makes the AI undo the kit's change | Guide, step 4 |
| V2 | The same line leaves out the dashboard's `summaryModel` | Guide, step 4 |
| V3 | The human check and §3 say the owner is asked about two things; a new model is a third | `manual_smoke_check.md`, §3 |
| V4 | Step 2 pulls under a running Codex client, which step 9 forbids | Guide, step 2 |
| V5 | The acceptance of UEK-004 fails once the results are in the same file | §6 names the commit |
| V6 | No list of the changes after the review | Below |

It also noted that "between `//` and `@`" leaves the `@` standing; the skill says "up to and with the `@`" now.

**Narrow re-check** by another agent: V1, V2, V3 and V5 closed. V4 only partly: Codex hooks also run code from `.claude/` and `scripts/eng/`. Fixed in `5ecafcd` with that reviewer's own words; no further agent looked at that one sentence.

## Roles

`planner`, `reviewer` and the verifier ran on the strong model at `medium`, `design-reviewer` at `high`. The builder role `implementer` runs on the cheaper model in the kit; this session is not offered it, so the strong model at `high` built it.

## Deviations

- **Changed after the review finished at `093220b`,** by the main session: the skill's §4 (say what was changed beyond the kit's text) and the `@` above; guide step 2 (the Codex pull), step 4 (models) and step 5 (setup comments only); §3 and the human check (the model question). All come from the trial or the pre-merge check, and none was tried on an agent again.
- **The trial** (before its first run): a program with fixed replies stood in for the owner, because an agent here cannot be answered once it has ended; rule A4 also accepts telling the owner that there is nothing to decide.
- **No list of commands for the grader:** this machine keeps no session files of its agents. Times of messages, files and commits stood in.
- **The revisions after both review rounds and after the check** were put in by the main session in the reviewers' words, not by the `planner` or `fixer`.
- **The pull request stayed a draft until the owner's yes,** as the new guide text says for updates. The owner, 2026-12-28: "Yes merge the update ekit". It merges before Plan 007, which was still being built.

## Repeated mistakes

None.
