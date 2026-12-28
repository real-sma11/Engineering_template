---
name: debugging-playbook
description: >-
  Load when something is red and you need to know why — a failing test, build, type check, drift check or CI run:
  deciding whether it is this change, a flake, or the environment; the discriminating experiments; comparing
  timings across runs; finding the first bad commit; the rule never to re-run for a green without recording the
  flake; and writing every defect you find into a plan file the same day. Also load when a "green" result looks
  wrong (success with no effect). Triggers: "test failed", "CI is red", "flaky", "works locally, fails in CI",
  "it returns 200 but nothing changed", "when did this break". Do NOT load for choosing which tests prove a change
  (validation-and-qa), decoding one drift-check line (drift-check), or reviewing a change adversarially
  (pre-merge-verifier).
---

# Debugging playbook

## 0. The rule under every step

**The symptom is often a green signal; the bug is one layer down.** A success response with no stored change, a
build that passes while the wiring is broken, a test green alone and red in the suite, a CI check green because the
job skipped. Never trust the top-level green; verify the layer under it.

## 1. Classify the failure first

| Question | Experiment | If yes |
|---|---|---|
| Is it this change? | Run the failing test on the branch's base commit (in a scratch worktree) | Base also fails → not this change; see the next rows |
| Does it fail alone? | Run only the failing test file | Green alone, red in the suite → shared state, ordering, resource limits (§3) |
| Does it fail every time? | Run it 5–10 times | Intermittent → a flake: race, timing, randomness, test order (§3) |
| Is it the environment? | Compare the same commit locally vs CI: OS, versions, env values, database, file system | Differs only in one environment → the environment difference is the bug or the test's assumption |
| Did `{{DEFAULT_BRANCH}}` change under you? | Diff the base of the failing run against the last green run's base | A recent merge → a completeness test or a contract another plan changed |

Write the classification and its evidence in your notes before fixing anything.

## 1a. The code is wrong: make it fail on command first

1. **One command.** Before you explain the cause, find one command that fails with the exact symptom that was
   reported, and run it. A test is best; a request, a script or a replayed input also counts. If you cannot build one,
   say what you tried and what you need.
2. **Shrink it.** Remove inputs and steps one at a time while it still fails. What is left becomes the regression test.
3. **Three to five possible causes, ranked.** Each says what will change if it is right. Test one at a time.
4. **Mark temporary logging** with one unique tag, and remove every line that has it before you finish.

## 2. Exact commands

```bash
# Is it this change? (read-only on your checkout; scratch worktree for the base)
git worktree add ../{{REPO_NAME}}-base $(git merge-base HEAD origin/{{DEFAULT_BRANCH}})
# run the single failing test there, then remove the worktree:
git worktree remove ../{{REPO_NAME}}-base

# When did a string or behaviour appear or disappear?
git log -S'<exact string>' --oneline -- <path>
git log -L :<functionName>:<file>

# First bad commit (only in a scratch worktree, never the main checkout)
git bisect start <bad> <good>
git bisect run <command that exits 0 when good>
git bisect reset

# CI: read the job, not the badge
gh run list --branch <branch> --limit 5
gh run view <run-id> --json conclusion,jobs
gh run view <run-id> --log-failed
```

## 3. Flakes

**A flake is a bug.** Fix it at the root. Never:

- re-run until it goes green and say nothing;
- add retries, `skip`, or a longer sleep without understanding the race;
- loosen the assertion to accept several outcomes.

When a flake blocks unrelated work, you may re-run **once** after recording it: the test, the run ids (red and
green), the failing output, your hypothesis. The record goes into a plan file the same day (an existing defect plan
or a new one), so it is fixed, not forgotten.

Common root causes and fixes:

| Signal | Cause | Fix |
|---|---|---|
| Passes alone, times out in the suite | Too many parallel workers for the machine; default timeout too short | Cap workers; raise that suite's timeout deliberately |
| Fails after another test | Shared state not cleaned | Set up and tear down per test |
| Fails under load only | A race the test assumed would not happen (two outcomes are both correct) | Make the code deterministic, or make the test assert the correct set explicitly with the reason |
| Fails in CI, passes locally | Shallow clone, missing global config (git identity), process limits, case-sensitive paths, line endings | Tests carry their own fixtures and settings |
| Fails right after a merge of `{{DEFAULT_BRANCH}}` | A completeness test (lists every route / role / error) now sees your new item | Add the item where the test expects it |

## 4. Compare timings, not just results

A CI step silent for far longer than its local time is a hang, not slowness. Compare durations across the last
green and the failing run (`gh run view --json jobs` gives start and end times). A test that crept from 2 s to 40 s
is the next timeout. A suite that times out only on a loaded machine is a resource problem — measure on the CI
runner before raising a budget, and raising a budget is a recorded decision, not a quiet edit.

## 5. "Green but wrong"

- **Success with no effect:** trace the request from entry to storage. Is the handler mounted? Does the write reach
  the table the read uses? Is there a cache in between?
- **Build green, runtime broken:** start the application and exercise the real path; compiling proves shapes, not
  wiring.
- **Green on a mock, red on the real database:** run the integration lane (`{{INTEGRATION_TEST_CMD}}`); the mock
  did not model the database's behaviour.
- **A required check green with no tests run:** a skipped job counted as passing. Read each job's conclusion.

## 6. Defects you find

Every defect found — in your area or not — is written into a plan file the same day: an existing plan that owns
the area, a defects plan, or a new numbered plan (`PROPOSED`). Include the reproduction, the evidence and the
user-visible effect. A sub-agent reports the defect; the orchestrator has it written down. A defect mentioned only
in the conversation is lost when the session ends. Defects that need a product decision also go to the owner as a
decision brief.

## 6a. Before a defect counts as fixed

- **The cause is proven.** Changing only the cause turns the failure on and off.
- **It is a cause, not the symptom in other words.** "The value was empty" needs one more question: what allowed it?
- **Its siblings are found.** Search for the same mistake elsewhere, and keep the search and its output. Fix those
  inside your write set and name them in your hand-over, so that they are listed under "Deviations". Report the rest:
  the orchestrator has them written into a plan file (§6).
- **The gap that let it through is closed.** Name the test, gate or review that should have caught it. Fix it inside
  your write set, or report it.
- **It came back?** Then the earlier cause was wrong. Start again at §1a; do not patch on top.

## 7. Before you "fix" something that looks unfinished

A TODO, a disabled path or a placeholder test may be a deliberate gate owned by a plan or waiting on a ruling.
Search `docs/plans/`, `docs/follow_ups.md` and memory before building it.

## Common mistakes

- **Re-running to green.** The flake shipped and failed the next three PRs. Record and fix.
- **Fixing the first plausible cause.** Run the discriminating experiment; two hypotheses that predict the same
  symptom need a test that tells them apart.
- **Bisecting in the main checkout.** Bisect checks out commits; do it only in a scratch worktree.
- **Reading only the summary badge.** A cancelled or skipped job looks green in some views. Read the jobs.
- **Reversing an earlier decision to make a fix fit.** Check for tests and rulings that encode the old behaviour;
  escalate the conflict instead.
