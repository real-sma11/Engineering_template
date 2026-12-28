# Plan 009: The close-out guard proves from git and GitHub that a plan is closed, checked and tested at its final code, and the CI gate runs it too

**Status:** PROPOSED — awaiting the owner on two questions (§4.4, §4.5)
**Created:** 2026-12-28
**Risk class:** Class A — changes the script and the CI gate that decide whether a pull request may merge, in every installed project. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/009_step_checks, new off `main` c41d3d1 (built after Plans 006 and 007, on the `main` that holds them)
**Task ID prefix:** PRF-NNN
**Total tasks:** 9 (PRF-001 … PRF-009)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Scripts that confirm the steps an agent reports"). Owner, 2026-12-28: "proceed with plans 6,7,9". The scope comes from a review of the kit's own records.
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The process says when a plan may merge. An agent reads that rule and says that it was met. [The review of the kit's own records](../gate-reports/plan-009/records-review.md) asked whether that worked, for the three plans built so far.

**Mostly it did.** No recorded test result was false, all 15 recorded CI runs match GitHub, and each merge had a complete green run at its exact commit. The errors are at the close:

- **Plan 002 merged as "IN PROGRESS",** although DONE is required.
- **Plan 002's last code change was checked by no other agent.** The last check read `0f9ebc4`; `5e61180` then changed 33 lines of the installer. The rule forbids that. The pull request mentioned it, the gate record did not.
- **Plan 001 merged with 17 of 17 boxes open and no gate record.** That one was deliberate and is written down.
- **The plan linter read none of Plan 002's 19 tasks,** because of a different way to write the tick, and reported "0 FAIL, 0 WARN".
- **`closeout-guard.mjs` leaves no trace.** Nobody can tell whether it was run before any merge.

So this plan is small: it extends the guard that already stands at this point. It builds nothing for steps that a script could only confirm by reading an agent's sentence. **Is it worth its price?** Just: it would have stopped one of three merges for a good reason, and one that needed an explicit yes. The smallest useful version is Option A in §4.4.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1)

| What | Today | Evidence |
|---|---|---|
| The guard | `--may-ready-or-merge <N>` asks: is another pull request ready, is this one behind. Nothing about its plan, verifier or CI run | `root/scripts/eng/closeout-guard.mjs:7-13`, last block |
| Who runs it | The main session, before "ready" and before the merge | `root/CLAUDE.template.md:563`; `orchestrator` §5 steps 5 and 7 |
| The rule | Not ready while a box is open, a needed job is red or skipped, or the PASS is for an older commit | `milestone-gate` §4 |
| The record | The template has `**Final code commit:**`, `- Verdict: … at <hash>` and `Narrow re-check: … at <hash>` | `root/docs/templates/gate_report.md:10`, `:36-37` |
| The CI gate | Red on a draft or when a job did not succeed. It runs no check of the plan's state | `root/dot-github/workflows/ci.yml`, `ci-gate` |
| The linter | A DONE plan with an open box gives no finding (tried). A box not written `- [x] **` is not seen | `root/scripts/eng/plan-lint.mjs`, "Tasks" |
| Codex | Passes `--may-ready-or-merge <N>` on to the same guard | `codex/.codex/guard.mjs:31-39` |
| The kit's CI test | Forbids a condition on a step: a skipped step leaves its job green | `tests/ci.test.mjs`, first case |

**A contradiction in the texts.** `milestone-gate` says "nothing is committed after" the final commit, and the verdict and the run must stand in a record. A commit cannot name its own run. Design reviews found this twice (Plan 001 F-1-D1, Plan 005 F3). Plan 005 solved it: a final *code* commit, then one commit with records only. The template already knows that commit; the skills do not.

Searches: who uses the guard (`CLAUDE.template.md`, `orchestrator`, `milestone-gate`, `fixer`, the pull request template, `AI_SETUP_GUIDE.md` phases 7 and 8, `codex/.codex/guard.mjs`, `components.json` as a marker text); code that already judges CI jobs: `codex/.codex/watch.mjs:30-41`, for Codex only and tied to one watched run, so it is not reused.

**Prototype (34 lines, run on the kit's real history):**

| Commit | Plan and record | Complete green run |
|---|---|---|
| Plan 001's merge, `d68fe21` | Refused: "IN PROGRESS", 17 of 17 tasks open, no `gates.md` | Yes |
| Plan 002's merge, `5e61180` | Refused: "IN PROGRESS", no verdict line. With the last check written as PASS at `0f9ebc4`: refused, `install.mjs` and tests changed since | Yes |
| Plan 005's merge, `d0ae348` | Refused for its form only: the verdict stands in prose, not on a `Verdict:` line. After the commit it names, only records changed | Yes |
| Seven commits in between | — | Right each time: red, cancelled, skipped on a draft and "no run" were told apart |

Asking GitHub took 1 to 2.5 seconds. **Merge probe:** `git log --remerge-diff` lists nothing after a clean merge of `main` that touched the same file, and lists the file after a resolved conflict. That is the kit's own rule ("a clean merge needs no new verifier pass; a conflict resolution does"). It needs Git 2.36 (2022).

## 3. What This Plan Delivers

1. **`closeout-guard.mjs --may-ready-or-merge <N>` also refuses** when the plan of the pull request is not closed, when its last verdict is not a PASS for the code that would merge, or when GitHub holds no complete green run of that code. It names each reason and what to do.
2. **The CI gate runs the part about the plan** on every ready pull request, so a skipped guard shows (Option B, §4.4).
3. **The linter warns** about task boxes that it cannot read.
4. The texts agree on the order: final code commit, verifier and full run, one records commit, guard, ready.
5. The stale records found by the review are put right.

**What each check proves:**

| Check | Compared with | Proves | Does not prove |
|---|---|---|---|
| Complete green run | GitHub | These jobs ran and passed on this code | That the tests are good |
| Nothing but records changed after the PASS | git | The verdict is not older than the code | That a verifier ran, or was someone else: an agent wrote the line |
| Status, ticks, results | The plan file | The plan says it is finished | That a result is true. The verifier repeats the commands |
| The CI step | GitHub ran it | The plan checks were not skipped | Anything more |

An agent that writes a false line still gets through. The checks catch forgetting and going on after the check, which is what happened here.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write. These are guesses from the size of the work.

| Step | Output tokens | Cached input | Dollars |
|---|---|---|---|
| Design review, one round and a fix-check (3 agents) | 30,000 | 3 million | $2 to $4 |
| PRF-001 to PRF-004, scripts and tests (1 agent) | 60,000 | 9 million | $4 to $7 |
| PRF-005 to PRF-007, CI step, texts, records (1 agent) | 25,000 | 4 million | $2 to $3 |
| PRF-008 and PRF-009, breaks, independent check, fixes, close-out (2 agents) | 45,000 | 7 million | $3 to $6 |
| Main session | 15,000 | 3 million | $1 to $3 |
| **Total** | | | **$12 to $23** |

Option A saves about $2 to $3.

## 4. Design Detail

### 4.1 Which plan, and which commits

All reading is from git at the head commit of the pull request (`git show`, `git log`), never from the working folder. When the commit or the default branch is not in the repository, the guard refuses and names `git fetch`.

- **Records** are `docs/plans/`, `docs/gate-reports/plan-NNN/`, `docs/handoff/`, `docs/plan_sequence.md`, `docs/follow_ups.md`, `docs/manual_smoke_check.md` and `docs/operations/things_to_do_at_launch.md`. Everything else counts as code, `docs/authority/` and a kept rules folder included.
- **The plan** is the one with the number of the branch (`plan/NNN_…`). On another branch it is each plan file that the pull request adds and whose Status is not PROPOSED.
- A pull request that changes only records needs no proof. One without a plan (a dependency update, the setup) prints `no plan found for this branch: the plan checks do not apply` and goes on to the CI check. A `plan/NNN_` branch without its plan file is refused.

### 4.2 The plan is closed and its code was checked

`--plan-closed <commit> --branch <name> [--base <branch>]` runs this alone, with git only and no network. `--may-ready-or-merge` runs the same function on the pull request's head.

| Refused when | Message (after `NOT ALLOWED: `) |
|---|---|
| Status is not DONE | `<plan>: Status is "<text>", not DONE` |
| A box in §6 is open | `<plan>: <n> of <m> tasks are open: <first five ids>` |
| A ticked box has no `✅ Done` | `<plan>: <ids> are ticked without "✅ Done" and a result` |
| §6 has no box the linter can read | `<plan>: no task in section 6 can be read` |
| `lintText` of `plan-lint.mjs` gives a FAIL | its message |
| No `gates.md` | `docs/gate-reports/plan-NNN/gates.md does not exist` |
| No verdict, or the last is not a PASS with a commit | `<gates>: the last "Verdict:" or "Narrow re-check:" must read PASS at a commit` |
| That commit is not in the history of the head | `<gates>: <hash> is not a commit of this branch` |
| Code changed after it | `the PASS is for <hash>; changed since, without a check: <up to five paths>` |

- The last verdict in the file counts, so a FAIL stays above its re-check. HTML comments are removed first (`stripHtmlComments`).
- "Changed after it" is `git log --remerge-diff --name-only <hash>..<head> --not <default branch>`, without records. An older Git gives: `this check needs Git 2.36 or newer`.
- The answer of a pass names what it used: the plan, the final code commit, the verdict's commit.

### 4.3 The complete green run

Only in `--may-ready-or-merge`, which already needs `gh`. It asks for the runs of `.github/workflows/ci.yml` at a commit and the jobs of each (all pages).

Runs are read from the newest to the oldest. **The first that fits decides:**

1. Not finished: refused, `run <id> is still going`. A draft's own run finishes in seconds.
2. Every job succeeded, and one of them is `CI gate`: **proof**.
3. A job other than `CI gate` failed or timed out: refused, `run <id> failed: <jobs>`.
4. Otherwise (cancelled, or a draft's run with skipped jobs): the next run.

None left: refused, `no complete green run of <commit>: gh workflow run ci.yml --ref <branch>, then watch it`.

- **Before "ready"** (the pull request is a draft): the head, or an earlier commit after which only records changed. They are tried from the head backwards, and the first run that decides counts. The ready run then tests the head itself.
- **Before the merge** (not a draft): the head only.
- **Nothing to ask for:** when `ci.yml` does not exist at the head, one line says that the CI run was not checked. When the default branch has no `ci.yml` that can be started by hand, the check before "ready" says so and passes; this is the setup's first pull request (`AI_SETUP_GUIDE.md`, phase 8 step 7). The check before the merge still applies.
- `gh` failing or lacking the right to read Actions: exit 2 with its message, never a pass. The guide's token already has that right.

### 4.4 The step in the CI gate

[NEEDS CLARIFICATION: where may the new checks stop a merge? Option A: only in the guard, which the main session runs before "ready" and before the merge; nothing shows when it was skipped. Option B: also as a step of the CI gate, so GitHub refuses the merge of a ready pull request whose plan is open or whose last check is older than its code. Recommendation: B. The rule is not new, only its enforcement; it costs a second per run. The price: a forgotten record then needs one more commit and one more CI run.]

With B, a step "The plan of a ready pull request is closed" goes into `drift-check` in `root/dot-github/workflows/ci.yml` and into `quick` in the kit's own `ci.yml`, both with `fetch-depth: 0`. The step always runs. On a draft or a manual run, its script prints that it does not apply. On a ready pull request, or one whose draft flag cannot be read, it runs `closeout-guard.mjs --plan-closed`. Commit, branch and base come in as environment variables, never pasted into the script: a branch name is text from outside.

### 4.5 A merge with open work

Plan 001 merged unfinished, on purpose. [NEEDS CLARIFICATION: may a plan merge with open tasks when you say so? Option A: yes, with a line in the plan's header, `**Merge with open tasks:** "<your words>" (YYYY-MM-DD)`. The guard then prints the open tasks, the Status and the line instead of refusing them. A verdict and a green run are still needed. The script cannot tell whether the words are yours; the verifier compares them with your ruling. Option B: no; unfinished work goes into a plan of its own first. Recommendation: A, because it happened in one of three plans.]

### 4.6 The linter

A box in section 6 (`- [ ]` or `- [x]`) that is not written `- [x] **` gives one WARN per plan: `<n> task boxes in section 6 cannot be read (line <a>, …): write "- [x] **ABC-001** …"`. It is never a FAIL.

### 4.7 Old plans and projects already set up

- **No finished plan is ever judged.** The guard and the CI step look only at the plan of the pull request in hand. The drift check gains nothing but the linter's warning, and a WARN stops nothing, in `--strict` neither.
- **A plan in progress when the kit is updated** needs a readable verdict line. The old template's lines have the form that is read, so a record made from it passes as it is.
- **An update** (Plan 006) replaces the two scripts and merges `ci.yml`. A project that rebuilt its `ci.yml` may see a conflict there and settles it like any other.
- **Not on GitHub:** `--plan-closed` works with any host; its CI can run the same command.

### 4.8 The order of a close-out

`milestone-gate` §1, `orchestrator` §5 and `CLAUDE.template.md` ("Close-out order", steps 1 to 7) get the same order:

1. The final code commit, with every task but the close-out ticked.
2. Verifier and full run at that commit. A fix makes a new final code commit: re-check and run again.
3. One commit with records only: verdict, run, last tick, Status DONE. The local gates once more, because a changed Status has broken tests before.
4. Guard, ready, the ready run at the head, guard, merge.

This removes a contradiction; no check gets weaker. The last commit was tested by nobody before "ready", and is tested by the ready run before the merge.

## 5. Non-Goals

- **Running a plan's acceptance commands by script and storing the results.** 20 of 49 acceptances so far hold a command, most with a condition in prose. It would need a new form for every plan, and would run text from a document. The verifier repeats them by hand.
- Proof of "red first", of who reviewed, of breaks by hand: a script would only read an agent's sentence.
- Comparing each run in `gates.md` with GitHub, or looking for a last line in the review history: the review found no error that this would stop today.
- Protection against an agent that writes false lines on purpose, or that edits the guard (Plan 007).
- A judgement of finished plans.

## 6. Tasks

Each case is run as `node --test --test-reporter=tap --test-name-pattern='<pattern>' tests/closeout.test.mjs`. "Prints `# pass n`" also means `# fail 0` and exit 0. On c41d3d1 the file does not exist and each such command exits 1.

- [ ] **PRF-001** — Write `tests/closeout.test.mjs` (12 cases, §7) and add their names to `tests/cases.json`. Expected results come from §4. The answers of GitHub are fixtures cut from the real runs named in §7, without names or addresses. *Acceptance:* `node --test --test-reporter=tap tests/closeout.test.mjs` prints `# tests 12` and `# fail 12`, each because the option, the refusal, the step or the warning does not exist, not because of an error in the test.
- [ ] **PRF-002** — `root/scripts/eng/closeout-guard.mjs`: `--plan-closed` and the plan checks in `--may-ready-or-merge` (§4.1, §4.2, §4.5), and the header text. *depends: PRF-001.* *Acceptance:* pattern `^plan:` prints `# pass 6`.
- [ ] **PRF-003** — The same file: the complete green run (§4.3). *depends: PRF-002.* *Acceptance:* pattern `^ci:` prints `# pass 4`; `node --test tests/guard.test.mjs` exits 0 (Codex still reaches the guard).
- [ ] **PRF-004** — `root/scripts/eng/plan-lint.mjs`: the warning (§4.6). In `docs/plans/002_install_components.md` move each `✅` behind the task's name, nothing else. *depends: PRF-001.* *Acceptance:* pattern `^lint:` prints `# pass 1`; `grep -cE '^- \[x\] \*\*CMP-' docs/plans/002_install_components.md` prints 19 (today 0); the linter on plans 001, 002, 005 and 009 prints `4 file(s), 0 FAIL, 0 WARN`; `node tests/goldens/create-goldens.mjs --check` exits 0.
- [ ] **PRF-005** — The CI step in both workflow files (§4.4). *depends: PRF-002.* *Acceptance:* pattern `^wiring:` prints `# pass 1`; `node --test tests/ci.test.mjs` exits 0; `grep -lF -- --plan-closed root/dot-github/workflows/ci.yml .github/workflows/ci.yml | wc -l` prints 2 (today 0).
- [ ] **PRF-006** [P] — The order of §4.8 and the new refusals in `root/dot-claude/skills/milestone-gate/SKILL.md`, `root/dot-claude/skills/orchestrator/SKILL.md`, `root/CLAUDE.template.md`, `root/docs/templates/gate_report.md` (one verdict line per check, newest last) and the guard and linter rows of `MANIFEST.md`. *depends: PRF-003.* *Disjoint writes:* those five files only. *Acceptance:* `grep -lF 'records-only commit' root/dot-claude/skills/milestone-gate/SKILL.md root/dot-claude/skills/orchestrator/SKILL.md root/CLAUDE.template.md | wc -l` prints 3 (today 0); `grep -c 'the one that will merge' root/dot-claude/skills/milestone-gate/SKILL.md` and `grep -c 'nothing is committed after it' root/CLAUDE.template.md` print 0 (today 1 each); `grep -cF -- --plan-closed MANIFEST.md` prints 1 (today 0).
- [ ] **PRF-007** [P] — Put the kit's records right (review, F4 to F6, M3, M5, M6): a dated note in `docs/gate-reports/plan-002/gates.md` with the final code commit, its three runs, and that no other agent checked it; the missing run in Plan 005's `gates.md`; the state of `docs/gate-reports/plan-002/memory.md` and the "Active" note in Plan 002; `docs/follow_ups.md` (the stale sentence closed with a note, the two items owed added). Old rows stay. *depends: PRF-004.* *Disjoint writes:* those five files only. *Acceptance:* `for r in 52162849337 52162856071 52316641137; do grep -q $r docs/gate-reports/plan-002/gates.md || exit 1; done; grep -q 52327685004 docs/gate-reports/plan-005/gates.md && grep -q 'Plan 002' docs/follow_ups.md` exits 0 (today 1).
- [ ] **PRF-008** — Write the base-install record again. Then an agent that built nothing works in its own clone: it breaks each rule by hand and records the red case, and tries to get an unchecked change past the guard. The rules: Status; open box; missing result; last verdict; code after the PASS; `docs/authority/` as a record; the conflict in a merge; the branch's number; a skipped job; a cancelled run; a newer failed run; an earlier commit before the merge; `gh` failing; the step on a ready pull request. *depends: PRF-003 to PRF-007.* *Acceptance:* `grep -c '^| B[0-9]' docs/gate-reports/plan-009/breaks.md` prints at least 14, each row naming the case that failed; `node --test tests/install.test.mjs` exits 0.
- [ ] **PRF-009** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-009/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. This plan is the first that its own guard judges. *Acceptance:* `grep -q 009_step_checks .github/workflows/ci.yml && node root/scripts/eng/closeout-guard.mjs --plan-closed HEAD --branch plan/009_step_checks` exits 0 (today 1); the run that GitHub shows for the final code commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

Checked on c41d3d1 on 2026-12-28: every command above that must fail does (no such test file, exit 1; `--plan-closed` is an unknown argument, exit 2; each `grep` gives the count in brackets). With Option A, PRF-005 and its case fall away.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/009_step_checks.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; the full CI on Linux and Windows. No database, type check or lint lane exists. The kit is not an installed project, so the drift check runs only inside the tests.

**The 12 cases** (each runs the script as a process in a throwaway repository, and each refusal has a control that passes):

- `plan:` (6) a closed plan passes and the answer names its commits · an open Status, an open box, a tick without a result, no readable task and a marker are each refused by name · no record, no verdict, a FAIL after a PASS and an unknown commit are refused; a PASS after a FAIL is not · code after the PASS is refused, `docs/authority/` too, and records are not · a clean merge of the default branch keeps the PASS, a resolved conflict does not · the plan is found by the branch's number or as an added file; records only, no plan, and the owner's line of §4.5.
- `ci:` (4) the rules of §4.3 on ten recorded answers (runs of `d68fe21`, `bc56ff4`, `0f9ebc4`, `5e61180`, `c141d8e`, `b0c9c53`, `cf95d3e`, `04c9f6d`, `d0ae348`, `af5d087`), a run still going, a green run without `CI gate`, a red run newer than a green one · before "ready" an earlier commit counts only when records alone follow, and before the merge never · no workflow file, and one that cannot be started by hand · `gh` missing, signed out or refused gives exit 2.
- `wiring:` (1) in both workflow files the step has no condition, has the whole history, takes its values from the environment, and its script gives the right exit code for a draft, a ready pull request, an unreadable flag and a manual run.
- `lint:` (1) boxes that cannot be read are named with their lines, a plan in the right form gives nothing, and the exit code stays 0.

**A stand-in for `gh`** that works on Windows too: a copy of the Node program named `gh` (`gh.exe`) in a temporary folder on PATH, and a preloaded script that answers when the program has that name. Tried on Linux; the `windows` job proves it there, so dispatch it after PRF-003.

**Windows cases inside these:** a checkout with CRLF line endings, a project path with a space and an accent (`tests/helpers.mjs`), a file name with an accent in the list of changed files (`-z`).

**Existing results that change.** Found by running `install`, `components`, `goldens`, `context`, `ci` and `guard` on a clone with trial edits in the seven installed files below (and the plan template); nothing else failed.

| Test or golden | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | Today's digests | Seven new digests: the two scripts, `ci.yml`, `milestone-gate`, `orchestrator`, `CLAUDE.md`, `gate_report.md`. No file is added under `root/` |
| Goldens | — | None |

The trial did not hold the linter's new warning; PRF-004 runs the goldens for that.

## 8. Follow-ups / Out of Scope

- The owner's two choices (§4.4, §4.5) are needed before the build.
- Plan 006 and Plan 007 also write the base-install record, `tests/cases.json`, `MANIFEST.md` and, for 007, `CLAUDE.template.md` in another paragraph. The three plans are built one after the other.

## 9. Authority Note

None — no authority surface touched. The new refusals enforce `milestone-gate` §4 as it stands; §4.5 Option A adds an exception to it, which is why it is a question.

## 10. Review history

See `docs/gate-reports/plan-009/review-history.md`.
