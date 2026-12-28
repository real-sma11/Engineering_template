# Plan 005 · Gate record

[Plan](../../plans/005_skill_wording.md) · one row per task: the command that proves it and what it printed. A failed or
skipped check is written down as exactly that. Local runs use Node 22 on Linux; Windows is proven only by the `windows`
job. "Record check" is defined in §6 of the plan.

| Task | Command | Result |
|---|---|---|
| WRD-001 | The five situations on the kit at `857ee4b` | See [trial](trial.md) |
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

## Deviations

- **WRD-002 to WRD-011 were applied by the main session,** not by a builder agent. The plan holds the exact text, so the work was copying it in and proving it. An agent that wrote none of it checks the whole change before the merge.
