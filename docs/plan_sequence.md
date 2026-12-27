# Engineering Template work order

This queue tracks changes to the kit. Installed projects receive their own [queue template](../root/docs/plan_sequence.md).

## Current work

| Plan | Requested | State |
|---|---|---|
| [001 · Local Codex support](plans/001_codex_support.md) | 14 December 2026 | IN PROGRESS. Windows preview implemented. Release qualification open. |
| [002 · Install chosen components](plans/002_install_components.md) | 15 December 2026 | **ACTIVE** on branch `install-components`. The copy on this branch is out of date. |
| [003 · Hybrid runtime](plans/003_hybrid_runtime.md) | 16 December 2026 | PARKED by the owner on 27 December 2026. [Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) closed without merging, branch kept. The latest full run was red on Windows and HYB-013 is open. [Record](gate-reports/plan-003/memory.md) · [Handoff](handoff/003_hybrid_runtime.md) · [Gates](gate-reports/plan-003/gates.md). |

Plan 001 shipped as an optional preview in PR #2. Its live qualification remains open. The hybrid preview must preserve the default installation and cannot close those checks by proxy.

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
