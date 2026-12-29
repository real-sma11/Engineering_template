---
name: milestone-gate
description: >-
  Load at a plan's close-out (its last §6 task) to prove the plan is done before the PR is marked ready — every task
  ticked with evidence that its acceptance passed after the last edit, every gate green at the final code commit, the
  records written (gate report, review history, ledgers, launch list), Status DONE, and the blocking conditions that
  forbid ready or merge. Triggers: "is this plan done", "close out Plan NNN", "gate report", "ready to mark ready?".
  Do NOT load for which test lanes a change needs (validation-and-qa), the merge mechanics and the one-ready-PR queue
  (orchestrator, change-control), decoding a drift-check failure (drift-check), or the adversarial review
  (pre-merge-verifier).
---

# Milestone gate

The gate proves a plan is finished. It runs at the **final code commit**: the last one that changes anything but records.
Only records follow it, and nothing at all is committed after the pull request is marked ready.

**Records** are `docs/plans/`, `docs/gate-reports/plan-NNN/`, `docs/handoff/`, `docs/plan_sequence.md`,
`docs/follow_ups.md`, `docs/manual_smoke_check.md` and `docs/operations/things_to_do_at_launch.md`. Every other file counts
as code, `docs/authority/` included.

## 1. Order of the close-out

1. **The final code commit.** All build stages are verified by the orchestrator and every task except the close-out task
   is ticked. If the default branch has moved, merge it first: that saves a run later.
2. **Check that commit:** the gate (§2), the pre-merge verifier (`pre-merge-verifier`), and the full CI run
   (`gh workflow run ci.yml --ref <branch>`; every job — `Drift Check`, `Build and Test`, `Integration Tests`, any other
   lane — and `CI gate` green). A fix makes a new final code commit: re-check it and run again.
3. **One records-only commit:** the line "Last check", the run, the other records (§3), the last tick, Status
   `DONE (YYYY-MM-DD)`. Then run the local gates once more: a changed Status has broken tests that read plan files before.
4. **When it is next in the queue** and the default branch has moved, merge it while the pull request is still a draft.
   A clean merge keeps the PASS. A conflict resolved in code needs a re-check and its new line "Last check". Both need a
   new full run when code came in.
5. **Guard, ready, guard, merge** (`orchestrator` §5): wait until the run that the last push started has ended, run
   `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>`, then `gh pr ready`; the ready run is green at the head;
   the guard again; merge. Nothing is committed after ready.

## 2. The gate

```bash
git status                          # clean
git log -1 --format='%H %an <%ae>'  # the final code commit, right identity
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

- [ ] Every §6 task but the close-out is `[x]` with a `✅ Done —` note giving the acceptance command's result.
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

- `docs/gate-reports/plan-NNN/gates.md` (from `docs/templates/gate_report.md`): the final code commit, and under it the
  line ``**Last check:** PASS at `<hash>` ``, in exactly this form: the verdict of the newest check and the commit it
  read. Rewrite it after each check; of this file the close-out guard reads only this line. Then each command, its counts,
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

- A §6 task is unticked (one exception, below), or ticked while its acceptance fails.
- A gate result being quoted predates the last edit, or came from a cached run.
- Any required check ({{REQUIRED_CI_CHECKS}}) is red, skipped or cancelled on the run the merge relies on.
- A determinism / replay comparison differs (Class A, when the product has one).
- The drift check reports any FAIL.
- A migration lacks verification, is not mirrored into the consolidated setup script, or the test database was not
  rebuilt from that script.
- A test lane the plan added does not run in CI under the gate, or a lane ran zero tests.
- An invariant, error code or bound in scope lacks its test.
- An owner question is still open.
- The verifier's last verdict is FAIL, or code changed after the commit its PASS is for.
- `scripts/eng/allowed_keys.json` has a new entry, and the verifier did not list it with the owner's words and where the
  owner wrote them. (An entry lets a text pass the check for leaked keys, which finds only well-known key formats.)

**What the scripts enforce.** `closeout-guard.mjs --may-ready-or-merge <N>` and, on every ready pull request, the
`Drift Check` job refuse when:

- the Status is not DONE, a task is open, a tick has no `✅ Done` and result, or `plan-lint` finds a FAIL;
- `gates.md` is missing, or its header does not hold exactly one line "Last check";
- that line says FAIL, names a commit that is not on this branch, or names one after which code changed;
- a task was removed from §6 after the PASS, or the plan file was removed.

A revert keeps the records. `git revert` brings the plan's old text back too, so run these two commands at the top of the
revert's branch, then commit:

```text
git diff --binary --output=../keep.patch HEAD <default branch> -- docs/plans docs/gate-reports
git apply --index ../keep.patch
```

Never write a false Status to get a revert through.

The guard also refuses without a complete green run of this code. Each refusal says what to do. The scripts catch
forgetting: they cannot tell whether a result is true or who wrote a line.

**The exception: a merge with open tasks.** Only the owner can allow it, with a line in the plan's header:

`**Merge with open tasks:** "<the owner's words>" (YYYY-MM-DD)`

- Only the owner's own words for this plan count, never a general "go on". Never write them yourself.
- The Status stays IN PROGRESS. The line stands there before the last check: added or changed later, it is refused.
- The verifier compares the words with what the owner wrote. Tell the owner which tasks are open, before the merge.

## 5. Telling the owner

After the merge, one or two plain sentences: what changed for users (or what is fixed), anything they must do (a
deploy, a manual check, a setting), and anything that went wrong on the way. Say which is true: merged, live, or
checked in production. Never say "users can now" about something that is only merged.

## Common mistakes

- **Gates before the Status flip only.** The flip to DONE broke a test that read plan Status; run the local gates once
  more after the records-only commit.
- **Quoting a stale run.** A known failure: counts from before the last few commits end up in a merged plan. A result
  expires at the next edit of code.
- **Committing after ready.** A push after ready re-runs everything and invalidates the run the merge relied on.
- **Treating skipped as passed.** A required job that skipped produced a green merge button with no tests run.
  Read each job's conclusion.
- **Ledgering fixable work to close faster.** If engineering can fix it, the plan is not done until it is fixed.
