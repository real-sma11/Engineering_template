# Engineering Template work order

This queue tracks changes to the kit. Installed projects receive their own [queue template](../root/docs/plan_sequence.md).

## Current work

| Plan | Requested | State |
|---|---|---|
| [001 · Local Codex support](plans/001_codex_support.md) | 14 December 2026 | IN PROGRESS. Windows preview implemented. Release qualification open. |
| [004 · Hybrid qualification](plans/004_hybrid_qualification.md) | 17 December 2026 | ON HOLD by the owner since 27 December 2026. The active work is Plan 002 on `install-components`. Proposal only; depends on the parked [Plan 003 preview](https://github.com/real-sma11/Engineering_template/pull/3) and [owner decisions](gate-reports/plan-004/decisions.md). No pilot authorized. [Start here](gate-reports/plan-004/memory.md). |

Use the same branch, `plan/001_codex_support`, for the build. The local build preserves the default Claude installation and adds an optional Codex setup. Keep the combined stage open pending independent and live verification.

| For | Read |
|---|---|
| First steps in a new session or another checkout | [Build handoff](handoff/002_codex_preview.md) |
| What was built, tested and left open | [Implementation evidence](gate-reports/plan-001/qualification.md) |
| What to test with the operator | [Live checklist](manual_smoke_check.md) |
| What the Windows CLI actually received after compaction | [Experiment results](gate-reports/plan-001/design-evidence.md) |
| Design findings, revisions and independent checks | [Review history](gate-reports/plan-001/review-history.md) |
| Checks repeated by the orchestrator and their limits | [Planning checks](gate-reports/plan-001/planning-checks.md) |
| Pre-merge review of the imported preview and its fixes | [Pre-merge review fixes](gate-reports/plan-001/pre-merge-review-fixes.md) |

Plans 002 and 003 are recorded on the separate preview branch. Preserve that queue when reconciling this proposal with main. Before reserving another number, fetch the latest branches and run `node root/scripts/eng/next-plan-number.mjs --root . --explain` from the kit root.
