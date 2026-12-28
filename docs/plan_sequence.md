# Engineering Template work order

This queue tracks changes to the kit. Installed projects receive their own [queue template](../root/docs/plan_sequence.md).

## Current work

| Plan | Requested | State |
|---|---|---|
| [001 · Local Codex support](plans/001_codex_support.md) | 14 December 2026 | IN PROGRESS. Windows preview implemented. Release qualification open. |
| [002 · Install chosen components](plans/002_install_components.md) | 15 December 2026 | IN REVIEW on `install-components`. Built, tested and independently checked; waits for the owner to mark it ready and merge. [Handoff](gate-reports/plan-002/memory.md) · [gate record](gate-reports/plan-002/gates.md). |
| 003 · Hybrid runtime | 16 December 2026 | PARKED by the owner. [Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) closed without merging. Branch `plan/003_hybrid_runtime` kept. |
| 004 · Hybrid qualification | 17 December 2026 | ON HOLD with 003. Proposal only, on `plan/004_hybrid_qualification`. |

Plan 001 shipped as an optional preview in PR #2. Its live checks remain open. Numbers 003 and 004 are taken; do not reuse them.

| For | Read |
|---|---|
| First steps in a new session or another checkout | [Build handoff](handoff/002_codex_preview.md) |
| What was built, tested and left open | [Implementation evidence](gate-reports/plan-001/qualification.md) |
| What to test with the operator | [Live checklist](manual_smoke_check.md) |
| What the Windows CLI actually received after compaction | [Experiment results](gate-reports/plan-001/design-evidence.md) |
| Design findings, revisions and independent checks | [Review history](gate-reports/plan-001/review-history.md) |
| Checks repeated by the orchestrator and their limits | [Planning checks](gate-reports/plan-001/planning-checks.md) |
| Pre-merge review of the imported preview and its fixes | [Pre-merge review fixes](gate-reports/plan-001/pre-merge-review-fixes.md) |

Before reserving another number, fetch the latest branches and run `node root/scripts/eng/next-plan-number.mjs --root . --explain` from the kit root.
