---
name: milestone-gate
description: >-
  Load at a plan's close-out (its last §6 task) to prove the plan is done before the PR is marked ready — every
  task ticked with evidence that its acceptance passed after the last edit, every gate green at the final commit,
  the records written (gate report, review history, ledgers, launch list), Status DONE, and the blocking conditions
  that forbid ready or merge. Triggers: "is this plan done", "close out Plan NNN", "gate report", "ready to mark
  ready?". Do NOT load for which test lanes a change needs (validation-and-qa), the merge mechanics and the
  one-ready-PR queue (orchestrator, change-control), decoding a drift-check failure (drift-check), or the
  adversarial review (pre-merge-verifier).
---

# Milestone gate

The gate proves a plan is finished. It runs at the final commit — the one that will merge — and nothing is
committed after it.

## 1. Order of the close-out

1. All build stages verified by the orchestrator; every task except the close-out task ticked.
2. Run the gate (§2) in the plan's worktree at its head.
3. Write the records (§3) and flip Status to `DONE (YYYY-MM-DD)`; tick the close-out task. Commit.
4. Re-run the gates after that commit: a Status flip or a record has broken tests that read plan files before.
5. The pre-merge verifier passes at this commit (`pre-merge-verifier`).
6. Full CI on the draft's final commit (`gh workflow run ci.yml --ref <branch>`; every job — `Drift Check`,
   `Build and Test`, `Integration Tests`, any other lane — and `CI gate` green), then
   `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>`, then `gh pr ready` and merge (`orchestrator` §5).

## 2. The gate

```bash
git status                          # clean
git log -1 --format='%H %an <%ae>'  # the final commit, right identity
{{BUILD_CMD}}
{{TYPECHECK_CMD}}
{{LINT_CMD}}
{{TEST_CMD}}
{{INTEGRATION_TEST_CMD}}            # whenever the plan touched anything the integration lane covers
node scripts/eng/drift-check.mjs    # includes ci-gate (every CI job under the gate) and db-setup-mirror
node scripts/eng/plan-lint.mjs docs/plans/NNN_*.md
```

Plus, for Class A: the determinism / replay lane if the product has one, and the security lane. Uncached runs;
record the counts each printed.

Then check, item by item:

- [ ] Every §6 task is `[x]` with a `✅ Done —` note giving the acceptance command's result.
- [ ] Each acceptance command was re-run **after the last code edit** and still passes. Re-run it now if unsure.
- [ ] Every invariant the plan enforces has a test that tries to break it (`invariants`).
- [ ] Every error code the plan emits has a test that triggers it.
- [ ] Every bound the plan uses is imported from generated artifacts and tested at the limit and one over.
- [ ] Every migration is mirrored into the consolidated setup script (`PASS db-setup-mirror`), has its verification
      queries recorded, and the test database was emptied and rebuilt from the script, applied twice
      (`migration-authoring` §5); every new table has row-level security when the project requires it
      (`PASS db-rls-coverage`).
- [ ] Every test lane the plan added is a CI job (or a step of one) under the `CI gate` (`PASS ci-gate`), and the CI
      run's printed test counts include the plan's new tests; no lane reports zero tests.
- [ ] No skipped, disabled or loosened test was added; no test was deleted without a stated reason.
- [ ] No `[NEEDS CLARIFICATION: …]` marker remains.
- [ ] Every owner ruling the plan relied on is quoted with its date in the plan.

## 3. Records

- `docs/gate-reports/plan-NNN/gates.md` (from `docs/templates/gate_report.md`): the commit, each command, its counts,
  the date; what ran locally and what CI will run; anything not run and why.
- `docs/gate-reports/plan-NNN/review-history.md`: complete through the last fix-check.
- "Repeated mistakes" in `gates.md`: any mistake that happened twice in this plan, or "None.". For each, propose the
  cheapest thing that would catch it: a check when a script can (`drift-check` §4), a written rule only when it takes
  judgement. The orchestrator puts the proposals to the owner after the merge. They never hold it up, and nothing is
  added during close-out.
- `docs/manual_smoke_check.md`: every check only a human can run, with the full procedure.
- `docs/follow_ups.md`: only decisions the owner still owes and work impossible here because it needs the owner
  (engineering work is done, not ledgered); close any entries this plan resolved.
- `docs/operations/things_to_do_at_launch.md`: every "for now, no users" decision the plan made.
- The plan: Status `DONE (YYYY-MM-DD)`; §8 matches the ledgers.

## 4. Blocking conditions

The plan cannot be marked ready if any of these holds:

- A §6 task is unticked, or ticked while its acceptance fails.
- A gate result being quoted predates the last edit, or came from a cached run.
- Any required check ({{REQUIRED_CI_CHECKS}}) is red, skipped or cancelled on the run the merge relies on.
- A determinism / replay comparison differs (Class A, when the product has one).
- The drift check reports any FAIL.
- A migration lacks verification, is not mirrored into the consolidated setup script, or the test database was not
  rebuilt from that script.
- A test lane the plan added does not run in CI under the gate, or a lane ran zero tests.
- An invariant, error code or bound in scope lacks its test.
- An owner question is still open.
- The verifier's last verdict is FAIL, or its PASS is for an older commit.

## 5. Telling the owner

After the merge, one or two plain sentences: what changed for users (or what is fixed), anything they must do (a
deploy, a manual check, a setting), and anything that went wrong on the way. Say which is true: merged, live, or
checked in production. Never say "users can now" about something that is only merged.

## Common mistakes

- **Gates before the Status flip only.** The flip to DONE broke a test that read plan Status; run the gates after it.
- **Quoting a stale run.** A known failure: counts from before the last few commits end up in a merged plan. A result
  expires at the next edit.
- **Committing after ready.** A push after ready re-runs everything and invalidates the run the merge relied on.
- **Treating skipped as passed.** A required job that skipped produced a green merge button with no tests run.
  Read each job's conclusion.
- **Ledgering fixable work to close faster.** If engineering can fix it, the plan is not done until it is fixed.
