# Engineering Template work order

This queue tracks changes to the kit. Installed projects receive their own [queue template](../root/docs/plan_sequence.md).

## Current work

| Plan | Requested | State |
|---|---|---|
| [001 · Local Codex support](plans/001_codex_support.md) | 14 December 2026 | IN PROGRESS. Windows preview implemented. Release qualification open. |
| [002 · Install chosen components](plans/002_install_components.md) | 15 December 2026 | DONE. Merged as #4 on 28 December 2026. [Handoff](gate-reports/plan-002/memory.md) · [gate record](gate-reports/plan-002/gates.md). |
| 003 · Hybrid runtime | 16 December 2026 | PARKED by the owner. [Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) closed without merging. Branch `plan/003_hybrid_runtime` kept. |
| 004 · Hybrid qualification | 17 December 2026 | ON HOLD with 003. Proposal only, on `plan/004_hybrid_qualification`. |
| [005 · Skill wording, the product brief and `/feature`](plans/005_skill_wording.md) | 28 December 2026 | DONE. Pull request #5, 28 December 2026. [Gate record](gate-reports/plan-005/gates.md) · [design review](gate-reports/plan-005/review-history.md) · [trial](gate-reports/plan-005/trial.md). |
| [006 · Update command](plans/006_update_command.md) | 28 December 2026 | DONE. Pull request #7, 28 December 2026. [Gate record](gate-reports/plan-006/gates.md) · [design review](gate-reports/plan-006/review-history.md) · [breaks](gate-reports/plan-006/breaks.md). |
| [007 · Guard fixes](plans/007_guard_fixes.md) | 28 December 2026 | DONE. Pull request #9, 29 December 2026. [Gate record](gate-reports/plan-007/gates.md) · [design review](gate-reports/plan-007/review-history.md) · [breaks](gate-reports/plan-007/breaks.md). |
| [009 · Step checks](plans/009_step_checks.md) | 28 December 2026 | DONE. Pull request #10, 29 December 2026. [Gate record](gate-reports/plan-009/gates.md) · [design review](gate-reports/plan-009/review-history.md) · [breaks](gate-reports/plan-009/breaks.md). |
| [010 · Claude model ids](plans/010_model_ids.md) | 28 December 2026 | DONE. Built before 006, 28 December 2026. [Gate record](gate-reports/plan-010/gates.md) · [design review](gate-reports/plan-010/review-history.md). |
| [011 · `/update-ekit`](plans/011_update_ekit.md) | 28 December 2026 | DONE. Pull request #8, 28 December 2026. [Gate record](gate-reports/plan-011/gates.md) · [design review](gate-reports/plan-011/review-history.md) · [trial](gate-reports/plan-011/trial.md). |
| [012 · Typed approval](plans/012_typed_approval.md) | 29 December 2026 | DONE. Pull request #12, 29 December 2026. [Gate record](gate-reports/plan-012/gates.md) · [design review](gate-reports/plan-012/review-history.md) · [breaks](gate-reports/plan-012/breaks.md) · [trial](gate-reports/plan-012/trial.md). |
| [014 · An update checks the required checks](plans/014_required_checks.md) | 29 December 2026 | DONE. Pull request #11, 29 December 2026. [Gate record](gate-reports/plan-014/gates.md) · [design review](gate-reports/plan-014/review-history.md) · [trial](gate-reports/plan-014/trial.md). |
| [013 · Claude Desktop and cloud sessions](plans/013_desktop_and_duet.md) | 29 December 2026 | DONE, 31 December 2026; merges on the owner's yes. [Gate record](gate-reports/plan-013/gates.md) · [design review](gate-reports/plan-013/review-history.md) · [trial](gate-reports/plan-013/trial.md) · [Mac](gate-reports/plan-013/mac.md). |

Plan 001 shipped as an optional preview in PR #2. Its live checks remain open. Numbers 003 and 004 are taken; do not reuse them. On 28 December 2026 the owner asked for 006, 007 and 009, in that order, from the [roadmap](gate-reports/plan-002/memory.md). 008 (an outside AI reviewer) is optional and not ordered; its number stays reserved.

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
