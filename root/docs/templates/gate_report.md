<!--
GATE REPORT TEMPLATE. Copy to docs/gate-reports/plan-NNN/gates.md when the plan's build starts, and fill it as gates
run. The builder writes its runs; the orchestrator adds its own re-runs, the CI run ids and the verifier result.
Record failures as they happened, with the fix; do not overwrite a red row with a green one.
-->

# Plan NNN — gates

**Plan:** `docs/plans/NNN_descriptive_name.md` · **Branch:** `plan/NNN_short_name` · **Pull request:** #<N>
**Final code commit:** `<hash>` <!-- the last commit that changes anything but records; only records follow it -->
**Last check:** <PASS or FAIL> at `<hash>`
<!-- "Last check" is the verdict of the newest check by another agent and the commit it read. Rewrite the line after each
check, in exactly this form with nothing else on it: scripts/eng/closeout-guard.mjs reads it and nothing else here. -->

## Gates

| Gate | Command | Result | Commit | Run by |
|---|---|---|---|---|
| Build | `{{BUILD_CMD}}` | <exit code, counts, time> | `<hash>` | <builder / orchestrator> |
| Tests | `{{TEST_CMD}}` | <passed / failed / skipped> | | |
| Type check | `{{TYPECHECK_CMD}}` | | | |
| Lint | `{{LINT_CMD}}` | | | |
| Integration | `{{INTEGRATION_TEST_CMD}}` | <or "not applicable: <why>"> | | |
| Drift check | `node scripts/eng/drift-check.mjs` | <PASS n / WARN n / FAIL n> | | |
| Plan-specific | `<command>` | | | |

<!-- Example row: | Tests | `npm test` | 412 pass, 0 fail, 3 skipped (pre-existing), 2 m 10 s | `a1b2c3d` | orchestrator | -->

Lanes not run, and why: <e.g. "integration: no file under src/db or db/ changed">.

## Stages

| Stage | Tasks | Builder (agent, model) | Commit | Orchestrator re-check |
|---|---|---|---|---|
| 1 | <PREFIX>-001 … 003 | | | <gates green / what failed> |

## Pre-merge verifier

- Verdict: <PASS / FAIL with counts> at `<hash>`; findings file: `<path>`.
- Fixes: <finding id → commit>. Narrow re-check: <PASS at `<hash>`>.

## CI

| Workflow | Run id | Commit | Result |
|---|---|---|---|
| <ci.yml> | <id> | `<hash>` | <green / red: reason> |

Required checks ({{REQUIRED_CI_CHECKS}}): <all green at `<hash>`>.

## Deviations

<Anything done differently from the plan, with the reason and who decided it (owner ruling and date, or the
orchestrator). A task left open, a test skipped, a bound measured on a different host. "None." if none.>

## Repeated mistakes

<Any mistake that happened twice in this plan, and the cheapest check or rule that would catch it, as a proposal.
"None." if none.>

## Review history

See `review-history.md` in this folder.
