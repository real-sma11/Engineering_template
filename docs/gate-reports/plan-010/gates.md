# Plan 010 · Gate record

[Plan](../../plans/010_model_ids.md) · **Branch:** `plan/010_model_ids`
**Final code commit:** `4598040`. After it only the plan, these records and the work order change.

| Task | Command | Result |
|---|---|---|
| MID-001 | `node --test tests/install.test.mjs`, role files changed, record not yet written | 13 passed, 1 failed: "default installation preserves the recorded file set and digests" |
| MID-001 | `git diff -U0 c41d3d1 -- tests/fixtures/base-install/paths.json` | Eight digests, all under `.claude/agents/`; the record names `5756275`, no uncommitted changes |
| MID-001 | `grep -h '^model:' root/dot-claude/agents/*.md \| sort \| uniq -c` | 7 `model: claude-opus-5-6`, 1 `model: claude-sonnet-5-6` |
| MID-002 | The searches of its acceptance | Two lines left, both the history item; 8, 2 and 1; both files named; `1` |
| Gate | `node tests/run.mjs` at `cb15709` (Linux, Node 22, by the verifier) | 109 passed, 0 skipped |
| Gate | Guard self-test; dashboard self-test with a temporary folder other than `/tmp` | 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on every plan | 0 FAIL, 0 WARN |

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52342464389 | `cb15709` | Cancelled: started twice by mistake, the second run took over |
| 52342467770 | `cb15709` | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |
| 52345231264 | `4598040`, **the final code commit** | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

The automatic runs of a draft pull request are red by design.

## Pre-merge check

An agent that wrote none of the change checked `cb15709` in its own clone. FAIL with 0 blockers, 0 majors and 4 minors; five breaks, each caught by a test or by a command of this plan.

| # | Finding | Fixed |
|---|---|---|
| V1 | The setup guide's new sentence does not tell the AI to ask about zero data retention | `4598040` |
| V2 | The work order names two branches that are not on GitHub | Both pushed; the note on 009 says its branch too |
| V3 | Blank line at the end of the review history | Removed |
| V4 | §1 says only one thing is different about the new model | §1: the one difference that matters for role files |

- Verdict: FAIL at `cb15709`, the four findings above.
- Narrow re-check, by another agent, at `4598040`: V1, V3 and V4 fixed. It named two things still owed, both done with this commit: this record, and V2, the push of the two branches. No finding on the code: PASS at `4598040`.

## Roles

The kit's builder role `implementer` runs on the cheaper model. The session that built this plan is not offered that model for its agents, so building work runs on the strong model at the role's own effort. The reviewers, the verifier and the re-checker ran on the strong model at `high` (design lens) and `medium`. The change itself is a dozen lines, applied by the main session.

## Deviations

None.

## Repeated mistakes

None.
