# Handoff 003 — Hybrid runtime preview · 17 December 2026

> **Parked by the owner, 27 December 2026.** Do not continue from this page. See [working memory](../gate-reports/plan-003/memory.md). The active work is Plan 002 on branch `install-components`.

## State

[Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) targets main at `51f1b22`. Nothing has merged or deployed. The transfer imported 20 commits through `9a93de4`. Use `git worktree list` to locate the `plan/003_hybrid_runtime` checkout. Preserve the separate `install-components` worktree and main checkout. The first review found two preflight defects. Regression tests are in `5c370cd` and fixes in `f134ec3`. Windows CI then exposed a short-path problem. Tests `13f8f58` and fix `2f62680` passed [full dispatch 50131154712](https://github.com/real-sma11/Engineering_template/actions/runs/50131154712). See [gate evidence](../gate-reports/plan-003/gates.md) and [review history](../gate-reports/plan-003/review-history.md).

## First steps

1. Check `gh pr view 3 --json state,isDraft,headRefOid,baseRefName`, `git worktree list`, `git status -sb`, `git log -4 --oneline` and `gh pr list --state open`. Reconcile active work before launching anything. If merged, check main first.
2. Verify the remote and fetch main. Check `git log --oneline HEAD..origin/main`. If the base or proposed head changed, reconcile it on the plan branch and repeat [Plan 003 §7](../plans/003_hybrid_runtime.md). Use a clean test shell with Bash on PATH and no Git configuration overrides. See [kit tests](../../tests/README.md).
3. Require independent verification in a disposable clone and a successful full dispatch on the exact final draft head. Inspect the attempt and all four jobs. The pull request event deliberately skips two and fails the aggregate. Never treat that event as full CI.
4. Keep the PR a draft for the owner. **Do not merge without explicit approval.** Any future promotion requires the queue and guard checks, a separate ready run and a repeat guard before merge. Preserve the component branch.

## Work order and boundaries

- Follow the [queue](../plan_sequence.md). Plan 001 remains a preview with open client checks. Plan 002 is superseded. Retain option B for the registry files in a future plan. Plan 004 is a separate local proposal on `plan/004_hybrid_qualification` for release approval, reversible upgrades and live qualification. Read its decision brief before implementation. Recalculate the next number after fetching.
- Plan 003 is opt-in. Test only in disposable clones. Follow [activation and recovery](../../HYBRID_SETUP.md) with clients closed. Never use an older installer to repair a hybrid project. A fixture warning gives no authority to sign off registries.
- The Windows 0.177.4 scripted tests observed complete policy and both skills after automatic and manual compaction. Fork produced STOP. Do not continue a fork. No real trust or global setup was changed.

## Remaining work

A further Windows review reproduced an internal `hybrid/` directory redirect that selected another kit's release. Regression cases `22ffe8d` and fix `16ae282` cover direct packaging and both installers. [Full dispatch 50185268770](https://github.com/real-sma11/Engineering_template/actions/runs/50185268770) passed at `20c5e50`. An independent verifier then found two activation issues involving strict Git line-ending checks and incomplete project definitions. See `33178c3` for regression coverage. The fix in `ae092c2` passed five focused tests. Repeat the gates and recheck the final draft evidence. Owner-supervised [live checks](../manual_smoke_check.md) remain open for authenticated clients, worker and operating system isolation, and protected deployment workflows. No consumer change is authorized. No bound project memory or usage meter was available to this source-kit session. The tracked records are the resume point.
