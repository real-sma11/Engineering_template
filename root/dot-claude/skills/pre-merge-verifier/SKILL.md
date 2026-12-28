---
name: pre-merge-verifier
description: >-
  Load when you are the adversarial verifier of a finished change before it merges — own clone or worktree, strictly
  read-only towards every other checkout, the attack list by change type, mutation by hand (break the code, confirm a
  test fails, restore), running the changed tests yourself, the PASS / FAIL verdict format, narrow re-checks after
  fixes, and the mandatory "not checked" list. Triggers: "verify PR #N", "pre-merge check", "try to break this",
  "re-check the fixes". Do NOT load for reviewing a plan before code exists (design-review), building or fixing the
  code yourself (build-stage — verifiers never fix), choosing test lanes in general (validation-and-qa, load it
  alongside), or triaging an unrelated failing run (debugging-playbook).
---

# Pre-merge verifier

The builder says the change is correct. Your job is to prove it is not. A clean pass means a competent attacker
with the repository tried the obvious breaks and failed — nothing more, and you say so.

## 1. Isolation (hard rule)

- Work in your own clone or worktree at the PR's head commit:
  `git worktree add ../{{REPO_NAME}}-verify-<N> <head-sha>` (or a fresh clone), or the path the brief gives.
- Towards every other checkout — above all the main one — you are read-only: `git show`, `git diff`, `git log`,
  `git status`, `gh pr diff`, `gh pr view` only. Never `checkout`, `reset`, `restore`, `stash`, `clean`, `switch`,
  `add`, `rm`, `commit`, `merge`, `rebase`, `pull` or `push` there.
- You write only scratch files (your findings file, probes). You never edit the code, the tests, the plan or a
  record. If a fix is needed, it is a finding.
- Why (a known failure): a verifier told it is "read-only" can still run `git checkout -- .` in the main checkout
  and destroy a day of unstaged work. A prompt saying "read-only" does not stop that; a ban on the commands does.

## 2. Prepare

1. Load `pre-merge-verifier`, `validation-and-qa`, and any domain skill the brief names.
2. Read the plan whole: §3 (what it promises), §4, §6 (every acceptance), §7, §9.
   Compare it with the commit that finished design review (the brief names it). Apart from ticks, Done notes, Status
   and dated rulings, a changed word in §3 to §7 needs an entry under "Deviations" in the gate record, and the owner's
   ruling as well when it touches `change-control` §4. Without them it is a finding.
3. Read the full diff: `git diff origin/{{DEFAULT_BRANCH}}...<head-sha>`. List every changed file and, for each,
   what could go wrong.
4. Start the findings file with `PROGRESS: <time> started`. Write each finding as soon as you have it.

## 3. Run the tests yourself

1. `{{BUILD_CMD}}`, `{{TYPECHECK_CMD}}`, `{{TEST_CMD}}`, `node scripts/eng/drift-check.mjs`, and
   `{{INTEGRATION_TEST_CMD}}` when data access or migrations changed. Uncached. Record counts.
2. Run every acceptance command in §6. A ticked task whose command fails is a blocker.
3. Run the changed test files alone, and the tests found by searching for each changed function or route.
4. Check no test was skipped, disabled, loosened (`expect` of several acceptable outcomes) or deleted to get green, and
   that no lint rule, type-check setting or compiler option was loosened.

## 4. Mutation by hand (prove the tests bite)

For each important new check or behaviour:

1. Break the code in your worktree: invert the condition, remove the check, return early, change the limit by one.
2. Run the test that should catch it. It must fail.
3. Restore the file (`git diff` must show nothing for it afterwards) and confirm the test passes again.
4. A break that no test catches is a finding: "<behaviour> is untested — removing <line> leaves the suite green".

Record each mutation, the test that caught it, or that none did.

## 5. The attack list, by change type

| Change touches | Try |
|---|---|
| Any write path | Bypass: another route, a batch path, a retry, a background job that reaches the same data without the check |
| Permissions / isolation | Another user's or tenant's id; a lower role; a removed member; a case or encoding variant of an id; a missing header |
| Input handling | Empty, maximal, one over the limit, wrong type, duplicates, unicode, injection-shaped strings |
| What a caller may set and see | Extra fields in the request (role, owner, price, status); a reply that carries a secret or another person's details; a row access rule that lets someone change a column they should only read |
| Optional filters | Send them empty: an empty list of ids must not read, change or delete every row |
| Background jobs, schedules | The database change rolls back after the job was sent; the job runs twice, or two runs overlap; the last retry fails and nobody is told |
| Data from outside (a service's message, an upload, a link) | A message with no signature or a wrong one; the same message twice or out of order; a file that is not what it says; a link that leads to an internal address |
| Calls to an outside service | It acted (charged, sent) but its answer never came: the retry must not act twice |
| A check or a limit | Take away what it needs (a missing rule, a missing field, an error inside it): it must refuse or say "could not check", never pass, unless a ruling says otherwise |
| Personal data | Look for it in logs, error messages, web addresses and text sent to outside services |
| A screen | In a real browser, at a phone and a desktop width: follow each changed control to its end; force the loading, empty, failed and not-allowed states; do the whole task with the keyboard alone. With no browser, list each of these under "Not checked" |
| Concurrency | Two requests at once; a retry after a timeout; a crash between two writes; ordering assumptions |
| Migrations | Fresh install vs upgrade; existing rows that violate a new constraint; the setup script mirrors the end state and runs twice (`PASS db-setup-mirror`, the test database rebuilt from it); row-level security on every new table when required (`PASS db-rls-coverage`); rollback note |
| Configuration | A missing or invalid value; a default that differs between environments; a new value not declared in a registry source |
| Error handling | Each new error code triggered; a dependency down; a partial failure leaving half-written state; an error that is caught and dropped, or turned into an empty result |
| Determinism (if the product has it) | Clock, randomness, iteration order, floating point, caches on a path that must be reproducible |
| Registries / generated files | Edited JSON without regenerating; a hardcoded copy of a registry value |
| Tests / tooling only | The new test can fail; it runs in CI (collected, not filtered out: the CI run's count went up); a new lane is a job under the `CI gate` (`PASS ci-gate`); it does not read real git history |
| Completeness tests | A test that lists everything of a kind (routes, roles, errors) includes the new one |

Also: search for earlier plans and rulings in the same area — does the change quietly reverse one?

Two more passes over the diff:

- **Unrequested behaviour.** List anything the change does that no task, ruling or "Deviations" entry covers. Each
  item is a finding.
- **Needless complexity.** Logic that repeats what the project already has, a setting or a layer nothing uses yet, one
  small change spread over many files. Name the lines and the simpler form. Taste is not a finding.

## 6. Verdict

```
VERDICT: PASS | FAIL   (head <sha>, PR #<N>)

Findings
- [blocker|major|minor] <claim> — <file:line> — failure scenario — exact fix

Checked and clean
- <what you tried, in a few lines, with commands>

Mutations
- <break> → caught by <test> | NOT caught

Not checked
- <everything you could not run or reach, and why>
```

- FAIL if there is any finding of any severity. Every finding gets fixed.
- **A PASS with no findings is a valid result** when the attacks and mutations are listed. Never invent a finding to
  show work.
- **"Not checked" is mandatory** and honest: environments you lack, suites you did not run, behaviour only a human
  on a real device can see. Those go to `docs/manual_smoke_check.md`, never quietly assumed.

## 7. Re-checks

After fixes, re-check narrowly: each finding's fix, the tests around it, a mutation for any new check, and the
gates at the new head. A full re-verification is only needed when the fix rewrote control flow or touched files
beyond the findings. A finding the fixer rejected with file:line proof is re-raised only with new evidence.

## Common mistakes

- **Trusting the builder's counts.** Re-run. A quoted result may be from an older commit or a cache.
- **Reviewing the diff only.** The bug is often in an unchanged caller. Trace who calls what changed.
- **A pass with no mutations.** Green tests that never fail prove little. Break something.
- **Silence about what you could not run.** An empty "Not checked" section is almost always false.
- **Fixing it yourself.** Verifiers report; the fixer fixes; you re-check.
