# Handoff 001 - Codex support after design review

Written 14 December 2026.

## 1. State when this was written

The kit's `main` points to `997dc4ce3ed30131f85f23048df4abc58db1cb28`. No changes merged, deployed or pushed. [Plan 001](../plans/001_codex_support.md) is PROPOSED on `plan/001_codex_support`. Planning and design review are complete. All build tasks remain open. No pull request, background job or pending writer. The planning session had read access to the source checkout. The worktree uses a separate clone of that commit. Direct GitHub CLI authentication returned 401. Read-only checks used GitHub separately.

## 2. First thing to do

1. From the intended checkout run `git worktree list` and `git branch --list plan/001_codex_support`. Reuse the existing linked tree when listed. Never replace an existing branch or folder.
2. If the branch is not present, fetch it from where it was shared, verify its tip, and add one linked worktree for it (`git worktree add <path> plan/001_codex_support`). Check that each command succeeds before continuing.

3. In the plan worktree check `git status --short --branch`, `git log -5 --oneline`, `git fetch --prune`, `git rev-parse origin/main` and `gh pr list --state open`. Resolve authorization failures before relying on remote state. Reconcile any new main commits, PRs or conflicting plan numbers. Read the plan, reviews and evidence in full. Run `node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md`.

## 3. The work order after that

The owner requested a plan. If implementation is requested, use the same branch, set its status in the worktree, enumerate write sets and begin at CDX-001. The orchestrator proposed the task order. The kit queue has no second plan. At this snapshot the next free plan number on this branch was 002.

## 4. Rules a new session must not miss

- Keep plan records out of the shipped `root/` tree. This is a source kit. It does not have installed project memory or an owner-approved consumer specification. See [planning checks](../gate-reports/plan-001/planning-checks.md).
- Keep the Claude installation the default. The opt-in design and its qualification rules are in sections 4 and 7 of the plan.
- A successful CLI exit cannot establish hook coverage. A compaction can retain stale policy. Check [measured behavior](../gate-reports/plan-001/design-evidence.md) before testing new versions.
- Verify each agent result directly. For worker or CI waits, preserve the initial deadline across restarts. See the supervision procedure in the plan.

## 5. Waiting on the owner

No unresolved design ruling. Live qualification needs authorized disposable projects, account access and operator-controlled trust decisions. No authority to publish, merge or grant trust is implied by this review.

## 6. Owed small work

None outside the implementation tasks. Keep the worktree until its branch is safely transferred or merged.

## 7. Where things are

| Item | Location |
|---|---|
| Work order | [Plan sequence](../plan_sequence.md) |
| Review findings and dispositions | [Review history](../gate-reports/plan-001/review-history.md) |
| Branch | `plan/001_codex_support` (the author's local worktree, scratch and transfer files are not part of this record) |
