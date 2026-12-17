# Handoff 003 — Local hybrid runtime preview

Written 2026-12-17 for the next orchestrator. Start with this file, the [work order](../plan_sequence.md), the project instructions and the memory index where available.

## Windows checkpoint · 17 December

The bundle import succeeded at `9a93de4`. See the [Windows gate notes](../gate-reports/plan-003/gates.md) for the pinned CLI, manual compaction and the fork STOP. Resolve the two HYB-005 review findings, then run §7 from a shell with Git Bash on PATH and no Git configuration overrides. Keep the PR a draft. The owner requires explicit approval before merge. Do not change consumers.

## Transfer state

The last verified main commit was `51f1b22` (PR #2). No consumer deployment, remote branch, draft or merge was performed for [Plan 003](../plans/003_hybrid_runtime.md). The local branch is `plan/003_hybrid_runtime`. Use `git worktree list` in the clone that imported the bundle to find it. The branch includes the supplied Plan 002 with the supersession recorded, plus the implementation, tests and operator guide. See [gate evidence](../gate-reports/plan-003/gates.md). Live client and hosted checks remain open.

## First steps

1. Check for duplicate work with `git status -sb`, `git worktree list`, `git log -3 --oneline` and `gh pr list --state all --head plan/003_hybrid_runtime`. If already merged, check main and stop. If a PR exists, verify its state and head before continuing.
2. Confirm the intended remote. Fetch main and inspect `git log --oneline HEAD..origin/main`. Reconcile new changes on the plan branch. Preserve local work and current authority decisions. Run Plan 003 §7 again.
3. Publish only the reviewed plan branch with authorized repository access. Open a draft with a diagram, or update its existing draft. Dispatch `gh workflow run ci.yml --ref plan/003_hybrid_runtime`. Verify the exact head, attempt and all required jobs. The draft pull request event itself intentionally fails the aggregate gate.
4. Resolve all findings, record fresh evidence, close out the checklist and independently review the final commit from its own worktree. Redispatch full CI on that final head. Apply the ready and merge checks in order. After a protected squash merge and a successful main run, remove only clean, redundant worktrees. Do not discard the owner's original component branch.

## Work order and rules

- Plan 001 is still a preview. Keep the existing client validation work open.
- Plan 002 is superseded. The owner chose B for the additional approved registry files. Do not run the archived checklist.
- Plan 003 is an opt-in preview. Keep host registrations, policies and effective project artifacts local. Do not change consumers without separate authorization. Future phases are outlined in §5. Recalculate the next number with `node root/scripts/eng/next-plan-number.mjs --root . --explain` after fetching.
- A registry warning in a disposable fixture does not authorize signing off real rules. Never use an older installer to repair a hybrid project. Keep all clients closed during recovery.

## Waiting and owed work

No new product decision is needed. Publishing requires GitHub write access. The pinned CLI, Windows job and [live host checklist](../manual_smoke_check.md) need their documented environments. Keep the branch in progress until evidence is complete. See [HYBRID_SETUP.md](../../HYBRID_SETUP.md) for activation, recovery and rollback.
