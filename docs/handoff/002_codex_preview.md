# Handoff 002 - Local Codex preview before live qualification

14 December 2026. This supersedes the design-only [handoff 001](001_codex_support.md).

## 1. State

Branch `plan/001_codex_support` was built in the author's local history, starting from main revision `997dc4ce3ed30131f85f23048df4abc58db1cb28`. Its implementation and test revision there is not part of this repository; the preview reached this repository as imported in commit `04051f8` (branch `codex-support`). No deployment, remote push or PR. The original checkout was read-only. The five attempted build workers stopped before any repository edit. The parent completed the code and local tests. No independent release sign-off.

## 2. First thing to do

1. Check `git worktree list`, `git branch --list plan/001_codex_support`, `git status --short --branch` and `git log -5 --oneline`. Prefer the existing worktree. For a fresh import follow [handoff 001](001_codex_support.md), step 2. If the earlier design branch is already present, verify the existing tip and fast-forward only from a clean plan worktree after inspecting the fetched commit. Never replace a divergent branch.
2. Review [qualification](../gate-reports/plan-001/qualification.md) and its limitations. Rerun the local commands there. Have a different reviewer verify the implementation from a disposable clone with no authority to change the build checkout.
3. Resolve the [release prerequisites](../follow_ups.md) then follow the [live checks](../manual_smoke_check.md). Confirm the latest main, PR queue, authenticated permissions and the protected dispatch workflow before any remote operation. New evidence belongs to the revision actually tested.

## 3. Work order

[Plan 001](../plans/001_codex_support.md) remains IN PROGRESS. Retain the same branch. Gate the combined stage before ticking tasks. Complete independent review, live qualification and protected closeout in that order. Preserve the updated queue.

## 4. Rules to retain

The optional command runs after a single base install and fill. Never rerun the installer on a filled project. Keep active hook code protected by the host even when registration remains trusted. Recovery uses shared files and original deadlines. A local fixture result cannot qualify a live profile. The current CLI test is pinned to 0.177.4.

## 5. Waiting on the owner

Disposable live project selection, review of trust and host permissions, GitHub authentication and protected CI bootstrap are open. No secrets should appear in the conversation or logs.

## 6. Owed small work

No background writers are needed for resumption. Retain the plan worktree. The five unchanged worker worktrees were removed after checking their branch, tip and status.

## 7. Locations

| Item | Location |
|---|---|
| Operator instructions | [Codex setup](../../CODEX_SETUP.md) |
| Work order | [Queue](../plan_sequence.md) |
| Source kit | `enable-codex.mjs` and `codex/.codex/` |
| Local tests | `tests/` |
| Imported preview | commit `04051f8` on branch `codex-support`; the pre-merge review fixes follow it ([record](../gate-reports/plan-001/pre-merge-review-fixes.md)) |
