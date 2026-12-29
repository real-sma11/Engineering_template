# Plan 014 · Gate record

[Plan](../../plans/014_required_checks.md) · **Branch:** `plan/014_required_checks`
**Final code commit:** `8716a1a`. After it only records change.
**Last check:** PASS at `8716a1a`

| Task | Command | Result |
|---|---|---|
| RQC-001 | The named test with only the test changed (`9b7aedc`), then with the guide (`2c19880`) | 1 failed; 1 passed |
| RQC-001 | `git diff --stat 8408e25 -- root`; the search for the old step numbers | Empty; nothing |
| RQC-002 | The grades in [trial.md](trial.md) | 4 of 4 |
| Gate | `node --test tests/components.test.mjs` at `2c19880`, by the verifier | 69 passed, 0 failed |
| Gate | `plan-lint`; guard self-test | 0 FAIL, 0 WARN; 663/663 |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52556987429 | `2c19880` | `quick` and `linux` passed; `windows` cancelled by the next run |
| 52558291788 | `8716a1a`, **the final code commit** | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

## Pre-merge check

An agent that wrote none of the change checked `2c19880` in its own clone. FAIL with 1 minor, no fault in the guide: of nine deliberate faults four went unseen by the test (the `--jq` fields, "Only where", "look again", "an error is not an empty list"). Fixed in `8716a1a` with its own text. Another agent broke those wordings one at a time at `8716a1a`: five of five caught, PASS.

## Deviations

- **The main session wrote the plan and built it,** not the `planner` and `implementer`: a text change of about 30 lines, and the owner's usage is near its limit. Review, fix-check, trial, verifier and re-check were agents that wrote none of it, on the strong model at the efforts of their roles.
- **The test got four more wordings after the review,** from the pre-merge check; §4.2 holds them.
- **The verifier also graded the trial,** to save one agent. It wrote neither.

## Repeated mistakes

None.
