---
name: validation-and-qa
description: >-
  Load when deciding how to prove a {{PROJECT_NAME}} change is correct — which test lanes a change needs (unit,
  integration on a real database, determinism / replay if the product has it, security and abuse, end-to-end,
  benchmarks), what counts as evidence and how fresh it must be, which CI checks gate a merge and which do not,
  completeness tests that list everything of a kind, the no-skip rule and the flaky-test policy, and the "done" bar
  for a task. Triggers: "which tests do I run", "is this a merge gate", "how do I prove this", "why didn't my green
  test count", "flaky test", "is it done". Do NOT load for triage of a specific failure (debugging-playbook),
  decoding a drift-check line (drift-check), the close-out checklist (milestone-gate), or migration steps
  (migration-authoring).
---

# Validation and QA

## 1. The evidence hierarchy

The recurring failure: the surface is green while the bug sits one layer down. Rank evidence; higher beats lower
when they disagree.

| Rank | Evidence | Why |
|---|---|---|
| 1 | Integration tests against a real database and real services | Mocks hide real behaviour: types, constraints, permissions, ordering |
| 2 | Determinism / replay comparison (if the product has a reproducibility contract) | A hash match is objective; "looks the same" is not |
| 3 | Unit tests and invariant tests | Fast and deterministic; prove shapes and rules, not wiring |
| 4 | An adversarial verifier's attempt to break the change | Beats the author's own report |
| 5 | Re-checking a ledger, memory note or PR claim against the code | Ledgers and notes go stale; the code is current |

**Freshness:** a result counts only if it came from a real (uncached) run **after the last edit**. If you changed a
byte after the run, re-run before quoting it. Quote counts as printed ("Tests 431 passed (431)"), never "all green".

## 2. Lanes

| Lane | Command | Proves |
|---|---|---|
| Unit | `{{TEST_CMD}}` | Logic in isolation, error paths, boundaries |
| Type check / lint | `{{TYPECHECK_CMD}}`, `{{LINT_CMD}}` | Closed types catch invented values; style rules |
| Integration | `{{INTEGRATION_TEST_CMD}}` | Real database ({{DATABASE}}) built from `{{DB_SETUP_SCRIPT}}`, real constraints and permissions, real wiring |
| Determinism / replay | (project-specific, if applicable) | The same inputs produce byte-identical state |
| Security / abuse | (project-specific) | Isolation between users and tenants, permission escalation, input abuse fail closed |
| End-to-end | (project-specific) | A user journey through the real UI and API |
| Benchmarks | (project-specific) | Latency and throughput against recorded targets |
| Drift | `node scripts/eng/drift-check.mjs` | Documents, registries and code agree; every CI job is under the gate; the setup script mirrors the migrations |

## 3. Which lanes for which change

| The change touches | Mandatory | Also |
|---|---|---|
| A Class A area ({{CLASS_A_AREAS}}) | unit + integration + security; determinism if the product has it | adversarial verification |
| Data access, queries, migrations | unit + integration; drift (`db-setup-mirror`) | the test database rebuilt from scratch (`migration-authoring` §5) |
| Permissions, authentication, isolation | unit + integration + security | |
| API routes or handlers | unit + integration | security if access-related |
| Registries or generated artifacts | regenerate → drift → unit | |
| Configuration values | drift (declared-variables check, once the project adds it) → unit | |
| Background jobs | unit + integration; every provider the job runs on | |
| User interface | unit (component), the failed and empty states included | end-to-end for changed journeys; a simulated browser cannot prove layout, contrast or a covered button; manual check on a device if needed |
| Performance-sensitive paths | unit | benchmarks against the recorded targets |
| Docs, plans, tooling only | drift, plan-lint, the tooling's own tests | |

Shortcut: if it can change stored data, the integration lane is mandatory. If it can change who may do something,
the security lane is mandatory and you run it yourself.

## 4. CI gates vs non-gates

- The required checks are {{REQUIRED_CI_CHECKS}}. They include a gate job that runs even when other jobs skip and
  is red when a required job skipped or was cancelled: GitHub counts a skipped required check as passed.
- **Every lane CI can run is a CI job under the gate.** Each lane in §2 the project has is a step of `Build and
  Test` or a job of its own in `.github/workflows/ci.yml`, and every job is in the `CI gate` job's `needs` with its
  result checked (the drift check's `ci-gate` check fails a job that is not). A plan that adds a lane adds its job and
  its gate lines in the same pull request. A lane in another workflow file does not block a merge: move it into
  `ci.yml`.
- **The lanes CI cannot run** (a real device, a paid outside service, a long benchmark) are listed here, each with who
  runs it and when; a human-only one is an entry in `docs/manual_smoke_check.md`. Never assumed green.
- Local green on one operating system is not CI green. Before marking ready, run the full CI on the draft head and
  read every job.

**Lanes CI does not run** (one line each: the lane, why CI cannot run it, who runs it and when; the plan that adds
such a lane adds its line here): (none yet)

## 5. Completeness tests

A completeness test lists everything of a kind — every route has an access check, every error code has a test,
every role read goes through the helper, every registry entry is used — and fails when a new item is missing.

- When you add an item of a kind, search for the completeness tests that cover the kind and run them.
- After merging `{{DEFAULT_BRANCH}}` into your branch, re-run them: another plan may have added a kind your item now
  belongs to.
- Prefer one completeness test over many hand-written examples when a rule applies to a whole class.

## 6. Rules for tests

- **No skip to get green.** No `skip`, no disabled test, no deleted assertion. A placeholder test for unbuilt work
  names its owning plan and stays until that plan activates it.
- **No loosened assertions.** Assert the exact expected outcome. If two outcomes are both correct, assert the set
  and write why. Regenerating a snapshot or an expected-output file changes the assertion: read its difference and say
  why each change is right.
- **Red first.** A new test is seen failing for the right reason before the fix.
- **Expected values come from outside the code.** Take them from the spec, the registry or an example worked by hand,
  and name the source in the test. A value copied from what the code printed only proves that the code has not changed.
  (Importing a bound to test its limit is fine. Tests that hold today's behaviour still before a refactor,
  `plan-authoring` §3, take their values from the old code: say so in the test.)
- **Doubles behave like production.** A test double runs the same validation the real path runs, or it will pass
  payloads production rejects.
- **No real history or environment.** Tests do not read the repository's git history or the machine's global
  settings; they carry fixtures.
- **Collected by CI.** A new test file is picked up by the lane that runs in CI (check the include patterns), and
  the CI run's printed test count went up by the tests you added.
- **Zero tests is a failure.** A test command that finds no tests exits non-zero (no `--passWithNoTests` or the
  like); "0 tests, passed" is how a broken include pattern looks. A required test with no result is a failure too: a
  run can end green after leaving tests out because a database, a container or a setting was missing. Read the skipped
  count, and name each skipped test and its reason.
- **Flakes are bugs** (`debugging-playbook` §3). Recorded the same day in a plan file, fixed at the root. The test
  runner's automatic retries are 0 in CI: with retries, a test that fails and then passes is reported green.

## 7. Acceptance thresholds

Pass or fail is a number from a registry or a recorded target, never an impression. Bounds come from generated
constants; a benchmark regression threshold is recorded once and not relaxed to make a run pass. Compare
measurements only within one environment.

## 8. The "done" bar for a task

- [ ] The exact acceptance command ran after the last edit and passed (counts quoted).
- [ ] Every mandatory lane from §3 ran green, locally and as its CI job under the gate.
- [ ] The drift check has no FAIL.
- [ ] Class A: the stronger lanes ran and an adversarial check was done.
- [ ] No new skip, loosened assertion or deleted test.
- [ ] Claims about ledgers or "nothing else uses this" were re-checked against the code.

"It compiles" and "green in isolation" are not on this list.

## Common mistakes

- **A green unit test on a mock as proof of wiring.** The real database rejected the query in production.
- **Quoting a cached run.** The cache did not know about an environment change.
- **A security regression assumed caught by CI.** Check that the security tests are in the lane CI runs.
- **A new lane outside the gate.** An end-to-end job added in its own workflow failed for weeks; nothing blocked a
  merge, because protection required only `CI gate`.
- **"0 tests, passed".** A test folder moved and the runner collected nothing, then reported success.
- **New item, old completeness test not run.** The CI run after the merge caught it a full cycle later.
