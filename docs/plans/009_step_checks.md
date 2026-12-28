# Plan 009: The close-out guard and the CI gate prove that a plan is closed, checked and tested at its final code, and the drift check finds leaked keys

**Status:** PROPOSED — no open question; design review is next
**Created:** 2026-12-28
**Risk class:** Class A — changes the scripts and the CI gate that decide whether a pull request may merge, in every installed project, and adds a security check to them. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/009_step_checks, new off `main` c41d3d1, with `main` 11ac5e0 merged in (built after Plans 006 and 007, on the `main` that holds them)
**Task ID prefix:** PRF-NNN
**Total tasks:** 12 (PRF-001 … PRF-012)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Scripts that confirm the steps an agent reports"). Owner, 2026-12-28: "proceed with plans 6,7,9". The scope comes from a review of the kit's own records; the leaked-keys check was added by ruling.
**Owner's rulings, 2026-12-28:** "1a; 2a; 3a; 4a; 5a". For this plan: 3a, GitHub blocks the merge too when a plan is unfinished or its latest code is unchecked (§4.4). 5a, "Check for leaked keys: (a) add it for $4 to $8", after the warning that "it only catches well-known formats" (§4.9).
**Settled by the main session, 2026-12-28:** a plan may merge with open tasks when the owner says so in dated words (§4.5). The owner is told; it is not one of their rulings.
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The process says when a plan may merge, and an agent says that the rule was met. [The review of the kit's own records](../gate-reports/plan-009/records-review.md) asked whether that worked, for the three plans built so far.

**Mostly it did.** No recorded result was false, and each merge had a complete green run at its commit. The errors are at the close:

- **Plan 002 merged as "IN PROGRESS",** although DONE is required.
- **Plan 002's last code change was checked by no other agent.** The last check read `0f9ebc4`; `5e61180` then changed 33 lines of the installer. The rule forbids that. The pull request mentioned it, the gate record did not.
- **Plan 001 merged with 17 of 17 boxes open and no gate record,** on purpose.
- **The plan linter read none of Plan 002's 19 tasks,** because of a different way to write the tick, and reported "0 FAIL, 0 WARN".
- **`closeout-guard.mjs` leaves no trace.** Nobody can tell whether it was run before any merge.

So this part is small: it extends the guard that already stands at this point, and builds nothing for steps that a script could only confirm by reading an agent's sentence. It would have stopped one of three merges for a good reason, and one that needed an explicit yes.

**Leaked keys** have no such history here: no key was found in the kit's files or commits (§2). But nothing looks for one either.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1; it holds at 11ac5e0 too)

| What | Today | Evidence |
|---|---|---|
| The guard | `--may-ready-or-merge <N>` asks: is another pull request ready, is this one behind. Nothing about its plan, verifier or CI run | `root/scripts/eng/closeout-guard.mjs:7-13`, last block |
| Who runs it | The main session, before "ready" and before the merge | `root/CLAUDE.template.md:563`; `orchestrator` §5 steps 5 and 7 |
| The rule | Not ready while a box is open, a needed job is red or skipped, or the PASS is for an older commit | `milestone-gate` §4 |
| The record | The template has `**Final code commit:**`, `- Verdict: … at <hash>` and `Narrow re-check: … at <hash>` | `root/docs/templates/gate_report.md:10`, `:36-37` |
| The CI gate | Red on a draft or when a job did not succeed. It runs no check of the plan's state | `root/dot-github/workflows/ci.yml`, `ci-gate` |
| The linter | A DONE plan with an open box gives no finding (tried). A box not written `- [x] **` is not seen | `root/scripts/eng/plan-lint.mjs`, "Tasks" |
| Codex | Passes `--may-ready-or-merge <N>` on to the same guard | `codex/.codex/guard.mjs:31-39` |
| Leaked keys | Three rules in words, no check | `root/CLAUDE.template.md:647`; `HUMAN_GUIDE.md`, "Secrets"; `AI_SETUP_GUIDE.md:130` |
| The drift check | Reads files; one already asks git read-only | `root/scripts/eng/drift-check.mjs`, `gitRead`, `isMain` |
| GitHub, this repository | A ruleset on `main` requires `CI gate`, set by GitHub Actions, on an up-to-date branch, with nobody allowed past it. Secret scanning and push protection are on | `gh api repos/…/rulesets/29663319`, read 2026-12-28 |
| The kit's CI test | Forbids a condition on a step: a skipped step leaves its job green | `tests/ci.test.mjs`, first case |

**A contradiction in the texts.** `milestone-gate` says "nothing is committed after" the final commit, and the verdict and the run must stand in a record. A commit cannot name its own run. Plan 005 solved it: a final *code* commit, then one commit with records only. The template already knows that commit; the skills do not.

Searches: the guard is used by `CLAUDE.template.md`, `orchestrator`, `milestone-gate`, `fixer`, the pull request template, `AI_SETUP_GUIDE.md`, `codex/.codex/guard.mjs` and `components.json` (a marker text). `codex/.codex/watch.mjs:30-41` also judges CI jobs, but only for one watched run, so it is not reused.

**Prototype (34 lines, run on the kit's real history):**

| Commit | Plan and record | Complete green run |
|---|---|---|
| Plan 001's merge, `d68fe21` | Refused: "IN PROGRESS", 17 of 17 tasks open, no `gates.md` | Yes |
| Plan 002's merge, `5e61180` | Refused: "IN PROGRESS", no verdict line. With the last check written as PASS at `0f9ebc4`: refused, `install.mjs` and tests changed since | Yes |
| Plan 005's merge, `d0ae348` | Refused for its form only: the verdict stands in prose, not on a `Verdict:` line. After the commit it names, only records changed | Yes |
| Seven commits in between | — | Right each time |

Asking GitHub took 1 to 2.5 seconds. **Merge probe:** `git log --remerge-diff` lists nothing after a clean merge of `main` that touched the same file, and lists the file after a resolved conflict. That is the kit's own rule for a new verifier pass. It needs Git 2.36 (2022).

**Prototype of the leaked-keys check (60 lines, on Plan 006's branch):** 13 samples of the nine kinds were each found, also in a CRLF and a UTF-16 copy; seven near misses were not. The kit's branches 006, 007 and 009 with their whole history gave no hit, in 0.3 seconds. A repository of 30,000 files and 575 MB took under 5 seconds.

## 3. What This Plan Delivers

1. **`closeout-guard.mjs --may-ready-or-merge <N>` also refuses** when the plan of the pull request is not closed, when its last verdict is not a PASS for the code that would merge, or when GitHub holds no complete green run of that code. It names each reason and what to do.
2. **The CI gate runs the part about the plan** on every ready pull request, so GitHub refuses the merge even when the guard was skipped (§4.4).
3. The linter warns about task boxes that it cannot read, the texts agree on the order of a close-out (§4.8), and the stale records found by the review are put right.
4. **The drift check fails on a well-known key** in a file that git tracks or in an earlier commit of the branch, in every project and in the kit's own CI (§4.9).

**What each check proves:**

| Check | Compared with | Proves | Does not prove |
|---|---|---|---|
| Complete green run | GitHub | These jobs ran and passed on this code | That the tests are good |
| Nothing but records changed after the PASS | git | The verdict is not older than the code | That a verifier ran, or was someone else: an agent wrote the line |
| Status, ticks, results | The plan file | The plan says it is finished | That a result is true. The verifier repeats the commands |
| The CI step | GitHub ran it | The plan checks were not skipped | Anything more |
| Leaked keys | The files and commits in git | No text in one of nine well-known formats is there, or it is listed as allowed | That there is no secret: passwords, connection strings and other formats are not seen |

An agent that writes a false line still gets through. The checks catch forgetting.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write. Guesses.

| Step | Output tokens | Cached input | Dollars |
|---|---|---|---|
| Design review, one round and a fix-check (3 agents) | 35,000 | 4 million | $2 to $5 |
| PRF-001 to PRF-005, guard, linter, CI step, tests (1 agent) | 65,000 | 10 million | $4 to $7 |
| PRF-006 to PRF-010, leaked keys, texts, records (1 agent) | 55,000 | 9 million | $4 to $9 |
| PRF-011 and PRF-012, breaks, independent check, fixes, close-out (2 agents) | 55,000 | 9 million | $4 to $7 |
| Main session | 20,000 | 4 million | $2 to $3 |
| **Total** (was $12 to $23, plus $4 to $8 for leaked keys) | | | **$16 to $31** |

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

Ruled 3a on 2026-12-28: GitHub blocks the merge too. The price: a forgotten record needs one more commit and one more CI run.

A step "The plan of a ready pull request is closed" goes into `drift-check` in `root/dot-github/workflows/ci.yml` and into `quick` in the kit's own `ci.yml`, both with `fetch-depth: 0`. The step always runs. On a draft or a manual run, its script prints that it does not apply. On a ready pull request, or one whose draft flag cannot be read, it runs `closeout-guard.mjs --plan-closed`. Commit, branch and base come in as environment variables, never pasted into the script: a branch name is text from outside. Both jobs are already in the gate's `needs`, so a refusal turns `CI gate` red.

**What must be set on GitHub for this to block.** A red check stops a merge only where the default branch requires it, and only the owner can set that.

- **This repository, and a project set up with the guide: nothing new.** The ruleset in §2 does it here; setup step 8 has the owner require `Drift Check` and `CI gate`.
- **A project without that rule** (a private repository on GitHub Free, or a step not yet done): the checks turn red, and the merge stays possible. The owner turns it on under Settings → Branches (or Rules → Rulesets), for the default branch: "Require status checks to pass before merging" with `CI gate` and `Drift Check`, and "Require branches to be up to date before merging". `HUMAN_GUIDE.md` gets this in "Branch protection".

### 4.5 A merge with open work

Plan 001 merged unfinished, on purpose. So a plan may merge with open tasks when the owner says so, with one line in its header:

`**Merge with open tasks:** "<the owner's words>" (YYYY-MM-DD)`

The guard and the CI step then accept a Status IN PROGRESS and open boxes. They print the open tasks, the line, and `compare these words with what the owner wrote`. Everything else is still refused: a tick without a result, no verdict, code after the PASS, no green run.

**An agent cannot take this for granted:**

- Refused: a line without quoted words or without a real date, and a line that the plan does not have at the commit of the last PASS.
- `milestone-gate` §4 says: only the owner's own words for this plan count, never a general "go on". The verifier brief asks for the words and where the owner wrote them; without that the verdict is FAIL. The main session tells the owner which tasks are open, before the merge.
- **What the script proves:** the line was there when the verifier passed the code. **What it cannot prove:** that the words are the owner's, or that a verifier compared them. An agent that invents them gets through; the line stays visible in the plan.

### 4.6 The linter

A box in section 6 (`- [ ]` or `- [x]`) that is not written `- [x] **` gives one WARN per plan: `<n> task boxes in section 6 cannot be read (line <a>, …): write "- [x] **ABC-001** …"`. It is never a FAIL.

### 4.7 Old plans and projects already set up

- **No finished plan is ever judged.** The guard and the CI step look only at the plan of the pull request in hand. For plans the drift check gains only the linter's warning, and a WARN stops nothing, in `--strict` neither.
- **A plan in progress when the kit is updated** needs a readable verdict line. The old template's lines have the form that is read, so a record made from it passes as it is.
- **An update** (Plan 006) replaces the three scripts and merges `ci.yml`; a conflict there is settled like any other.
- **A key already in a project's files** turns the drift check red after the update. That is wanted.
- **Not on GitHub:** `--plan-closed` works with any host; its CI can run the same command.

### 4.8 The order of a close-out

`milestone-gate` §1, `orchestrator` §5 and `CLAUDE.template.md` ("Close-out order", steps 1 to 7) get the same order:

1. The final code commit, with every task but the close-out ticked.
2. Verifier and full run at that commit. A fix makes a new final code commit: re-check and run again.
3. One commit with records only: verdict, run, last tick, Status DONE. The local gates once more, because a changed Status has broken tests before.
4. Guard, ready, the ready run at the head, guard, merge.

This removes a contradiction; no check gets weaker. The ready run tests the last commit before the merge.

### 4.9 The leaked-keys check

An entry `leaked-keys` in `CHECKS` of `drift-check.mjs`, about 60 lines, without a dependency or a network call. Each format has a fixed start:

| Kind | Found | Source (read 2026-12-28) |
|---|---|---|
| `github` | `ghp_ gho_ ghu_ ghs_ ghr_` and 36 letters or digits; `ghs_<number>_` and a JWT; `github_pat_` and 50 | docs.github.com, "About authentication to GitHub"; changelog 2026-10-02 (the long `ghs_` form) |
| `aws` | `AKIA` or `ASIA` and 16 capitals or digits, not ending in `EXAMPLE` | IAM User Guide, "IAM identifiers" |
| `stripe` | `sk_live_ rk_live_ sk_org_live_`; not `pk_` (public) and not `_test_` | docs.stripe.com/keys |
| `slack` | `xoxb- xoxp- xoxe- xapp- xwfp-` and the `xoxe.` forms, then a digit | docs.slack.dev, "Tokens", "Using token rotation" |
| `google` | `AIza` and 35 | cloud.google.com, "Manage API keys" (its example) |
| `npm` | `npm_` and 36 | github.blog, "npm's new access token format" |
| `openai` | `sk-proj- sk-svcacct- sk-admin-`; the old `sk-…T3BlbkFJ…` | Only `sk-admin-` is in OpenAI's reference; the others come from OpenRouter's list of formats |
| `anthropic` | `sk-ant-` and 20 | platform.claude.com, "API keys" (`sk-ant-...`) |
| `private-key` | `-----BEGIN … PRIVATE KEY-----` followed by key text; the header alone is not a key | RFC 7468 |

The vendors rarely publish lengths; most numbers come from known keys. Google's newer `AQ.` keys are not described in its documentation and are left out.

**Where it looks.**

- **Files:** each file git tracks (`git ls-files`), as it is in the working folder. Untracked files and links are left out.
- **Earlier commits of the branch:** every file version that `git rev-list --objects HEAD --not <default branch>` lists, read with `git cat-file --batch`. A key added in one commit and removed in the next is leaked: GitHub keeps the pull request's commits after a squash merge.
- **The default branch** is `ENG_DEFAULT_BRANCH`, or `main` where it is not set, on `origin` first. When it cannot be read, a WARN says that only today's files were checked. When git cannot list the files, the check FAILS.
- **Not looked at:** what the default branch already held in older commits, commit messages, file names, issues, and text put together at run time.

**Limits.** Binary files are read like any other. A file with a UTF-16 mark (Windows PowerShell's `>`) is read without its NUL bytes. Files over 100 MB are left out; GitHub refuses those too.

**A hit is a FAIL.** The key is never printed, only file, line, kind, its first four characters and a fingerprint (16 characters of the SHA-256 of the key without white space):

`<file>:<line> looks like a <kind> key (starts "<four>", fingerprint <16>). Revoke it first, then remove it: drift-check skill, section 6`

For an earlier commit it adds `in an earlier commit of this branch, blob <10>`.

**What to do on a hit** (new section 6 of the `drift-check` skill, short in `HUMAN_GUIDE.md`):

1. Do not push. Never copy the key into a message or record.
2. **Pushed already:** the owner revokes the key at its provider now. Removing it from the file does not help.
3. Remove it from the file and commit.
4. Its earlier commit still fails the check. If nothing was pushed, make the commit again without the key. Otherwise add an entry (below) that says when it was revoked.

**Allowed texts.** An example is best shortened or put together at run time. Otherwise `scripts/eng/allowed_keys.json` holds a list of `{ "file", "kind", "fingerprint", "reason", "words", "on" }`: a false alarm, an example, a key made for public use (a Firebase web key), or a revoked key.

- Each entry is an owner ruling: `change-control` §4 names it in the row on weakening a security property. `words` are the owner's, `on` the date.
- An entry allows exactly one text in one file. One that the default branch does not have gives a WARN with its file, kind, reason and words and is silent after the merge.
- A list that cannot be read, or an entry with a missing or empty field, is a FAIL.
- The script cannot tell whether the words are the owner's; the verifier compares them. The kit does not ship the file, so an update never touches it.

**Position.** Right after `kit-files`, before `authority-map`, with its functions above the array. At the end of `CHECKS` a project's own check, added there, no longer merges on an update (tried: Plan 006's case "older: real installations" failed; with this position it passes).

**One check alone.** `--only <name>` runs one check; an unknown name is exit 2. The kit's own `quick` job runs `node root/scripts/eng/drift-check.mjs --root . --only leaked-keys`, on drafts too. A project's `Drift Check` job gets `fetch-depth: 0` through §4.4.

In CI the push has already happened; run before a commit, the check comes in time.

## 5. Non-Goals

- **Running a plan's acceptance commands by script and storing the results.** It would need a new form for every plan, and would run text from a document. The verifier repeats them by hand.
- Protection against an agent that writes false lines on purpose, or that edits the guard (Plan 007). A judgement of finished plans.
- Guessing secrets from randomness; passwords and connection strings; a hook before each commit; the older history of the default branch.

## 6. Tasks

Each case is run as `node --test --test-reporter=tap --test-name-pattern='<pattern>' tests/closeout.test.mjs`. "Prints `# pass n`" also means `# fail 0` and exit 0. The cases `keys:` are in `tests/leaked-keys.test.mjs` and are run the same way. Today neither file exists and each such command exits 1.

- [ ] **PRF-001** — Write `tests/closeout.test.mjs` (12 cases, §7) and add their names to `tests/cases.json`. Expected results come from §4. GitHub's answers are fixtures cut from the runs named in §7, without names or addresses. *Acceptance:* `node --test --test-reporter=tap tests/closeout.test.mjs` prints `# tests 12` and `# fail 12`, each because the option, the refusal, the step or the warning does not exist, not because of an error in the test.
- [ ] **PRF-002** — `root/scripts/eng/closeout-guard.mjs`: `--plan-closed` and the plan checks in `--may-ready-or-merge` (§4.1, §4.2, §4.5), and the header text. *depends: PRF-001.* *Acceptance:* pattern `^plan:` prints `# pass 6`.
- [ ] **PRF-003** — The same file: the complete green run (§4.3). *depends: PRF-002.* *Acceptance:* pattern `^ci:` prints `# pass 4`; `node --test tests/guard.test.mjs` exits 0 (Codex still reaches the guard).
- [ ] **PRF-004** — `root/scripts/eng/plan-lint.mjs`: the warning (§4.6). In `docs/plans/002_install_components.md` move each `✅` behind the task's name, nothing else. *depends: PRF-001.* *Acceptance:* pattern `^lint:` prints `# pass 1`; `grep -cE '^- \[x\] \*\*CMP-' docs/plans/002_install_components.md` prints 19 (today 0); the linter on plans 001, 002, 005 and 009 prints `4 file(s), 0 FAIL, 0 WARN`; `node tests/goldens/create-goldens.mjs --check` exits 0.
- [ ] **PRF-005** — The CI step in both workflow files (§4.4). *depends: PRF-002.* *Acceptance:* pattern `^wiring:` prints `# pass 1`; `node --test tests/ci.test.mjs` exits 0; `grep -lF -- --plan-closed root/dot-github/workflows/ci.yml .github/workflows/ci.yml | wc -l` prints 2 (today 0).
- [ ] **PRF-006** — Write `tests/leaked-keys.test.mjs` (8 cases, §7), add their names to `tests/cases.json` and the file to `tests/README.md`. Every sample key is put together at run time from pieces, so that neither GitHub nor the check trips on this repository. *depends: PRF-005.* *Acceptance:* `node --test --test-reporter=tap tests/leaked-keys.test.mjs` prints `# tests 8` and `# fail 8`, each because no line `leaked-keys` or no option `--only` exists.
- [ ] **PRF-007** — `leaked-keys` and `--only` in `root/scripts/eng/drift-check.mjs` with the header text (§4.9), the step in `quick` of `.github/workflows/ci.yml`, and the 11 goldens of §7 written again. *depends: PRF-006.* *Acceptance:* pattern `^keys:` prints `# pass 8`; `node root/scripts/eng/drift-check.mjs --root . --only leaked-keys` prints `PASS leaked-keys` and exits 0 (today: unknown argument, exit 2); `grep -cF -- '--only leaked-keys' .github/workflows/ci.yml` prints 1 (today 0); `node --test tests/update.test.mjs tests/goldens.test.mjs` exits 0; `git diff --unified=0` of the goldens shows only the added line and the PASS count.
- [ ] **PRF-008** [P] — The texts: `root/dot-claude/skills/drift-check/SKILL.md` (row, count, `--only`, section 6), `root/dot-claude/skills/change-control/SKILL.md` (§4 row), `HUMAN_GUIDE.md` and the same in `HUMAN_GUIDE.html` ("Branch protection": §4.4; "Secrets": what the check finds and what to do), `AI_SETUP_GUIDE.md` (a hit during the setup of an existing project). Each says that only well-known key formats are found. *depends: PRF-007.* *Disjoint writes:* those five files only. *Acceptance:* `for f in root/dot-claude/skills/drift-check/SKILL.md HUMAN_GUIDE.md HUMAN_GUIDE.html AI_SETUP_GUIDE.md; do grep -q 'only well-known key formats' $f || exit 1; done; grep -q allowed_keys.json root/dot-claude/skills/change-control/SKILL.md` exits 0 (today 1); `grep -c 'eleven shipped checks' root/dot-claude/skills/drift-check/SKILL.md` prints 1 (today 0).
- [ ] **PRF-009** [P] — The order of §4.8 and the new refusals in `root/dot-claude/skills/milestone-gate/SKILL.md`, `root/dot-claude/skills/orchestrator/SKILL.md`, `root/CLAUDE.template.md`, `root/docs/templates/gate_report.md` (one verdict line per check, newest last), `root/docs/templates/verifier_brief.md` (the line of §4.5) and the rows of the three scripts in `MANIFEST.md`. *depends: PRF-003, PRF-007.* *Disjoint writes:* those six files only. *Acceptance:* `grep -lF 'records-only commit' root/dot-claude/skills/milestone-gate/SKILL.md root/dot-claude/skills/orchestrator/SKILL.md root/CLAUDE.template.md | wc -l` prints 3 (today 0); `grep -c 'the one that will merge' root/dot-claude/skills/milestone-gate/SKILL.md` and `grep -c 'nothing is committed after it' root/CLAUDE.template.md` print 0 (today 1 each); `grep -lF 'Merge with open tasks' root/dot-claude/skills/milestone-gate/SKILL.md root/docs/templates/verifier_brief.md | wc -l` prints 2 (today 0); `grep -cF -- --plan-closed MANIFEST.md` and `grep -c 'leaked keys' MANIFEST.md` print 1 (today 0).
- [ ] **PRF-010** [P] — Put the kit's records right (review, F4 to F6, M3, M5, M6): a dated note in `docs/gate-reports/plan-002/gates.md` with the final code commit, its three runs, and that no other agent checked it; the missing run in Plan 005's `gates.md`; the state of `docs/gate-reports/plan-002/memory.md` and the "Active" note in Plan 002; `docs/follow_ups.md` (the stale sentence closed with a note, the two items owed added). Old rows stay. *depends: PRF-004.* *Disjoint writes:* those five files only. *Acceptance:* `for r in 52162849337 52162856071 52316641137; do grep -q $r docs/gate-reports/plan-002/gates.md || exit 1; done; grep -q 52327685004 docs/gate-reports/plan-005/gates.md && grep -q 'Plan 002' docs/follow_ups.md` exits 0 (today 1).
- [ ] **PRF-011** — Write the base-install record again. Then an agent that built nothing works in its own clone: it breaks each rule by hand and records the red case, and tries to get an unchecked change past the guard and a made-up key past the check. The rules: Status; open box; missing result; last verdict; code after the PASS; `docs/authority/` as a record; the conflict in a merge; the branch's number; a skipped job; a cancelled run; a newer failed run; an earlier commit before the merge; `gh` failing; the step on a ready pull request; the line of §4.5 without a date, and added after the PASS; a pattern of each kind; the UTF-16 step; white space in the fingerprint; the earlier commits; the exact match of an entry; its WARN; git failing; the four printed characters. *depends: PRF-003 to PRF-010.* *Acceptance:* `grep -c '^| B[0-9]' docs/gate-reports/plan-009/breaks.md` prints at least 24, each row naming the case that failed; `node --test tests/install.test.mjs` exits 0.
- [ ] **PRF-012** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-009/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 009_step_checks .github/workflows/ci.yml && node root/scripts/eng/closeout-guard.mjs --plan-closed HEAD --branch plan/009_step_checks` exits 0 (today 1); the run that GitHub shows for the final code commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

Checked on 2eaf990 on 2026-12-28: every command above that must fail does, with the counts in brackets.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/009_step_checks.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; the full CI on Linux and Windows. No database, type check or lint lane exists. Of the drift check only `--only leaked-keys` runs on the kit itself.

**The 12 cases of `tests/closeout.test.mjs`** (processes in throwaway repositories; each refusal has a control that passes):

- `plan:` (6) a closed plan passes and the answer names its commits · an open Status, an open box, a tick without a result, no readable task and a marker are each refused by name · no record, no verdict, a FAIL after a PASS and an unknown commit are refused; a PASS after a FAIL is not · code after the PASS is refused, `docs/authority/` too, and records are not · a clean merge of the default branch keeps the PASS, a resolved conflict does not · the plan is found by the branch's number or as an added file; records only, no plan, and the line of §4.5: accepted, without a date, added after the PASS.
- `ci:` (4) the rules of §4.3 on ten recorded answers (runs of `d68fe21`, `bc56ff4`, `0f9ebc4`, `5e61180`, `c141d8e`, `b0c9c53`, `cf95d3e`, `04c9f6d`, `d0ae348`, `af5d087`), a run still going, a green run without `CI gate`, a red run newer than a green one · before "ready" an earlier commit counts only when records alone follow, and before the merge never · no workflow file, and one that cannot be started by hand · `gh` missing, signed out or refused gives exit 2.
- `wiring:` (1) in both workflow files the step has no condition, has the whole history, takes its values from the environment, and its script gives the right exit code for a draft, a ready pull request, an unreadable flag and a manual run.
- `lint:` (1) boxes that cannot be read are named with their lines, a plan in the right form gives nothing, and the exit code stays 0.

**The 8 cases of `tests/leaked-keys.test.mjs`** (all `keys:`, in throwaway repositories):

- each of the nine kinds is found and named by file, line, kind, four characters and fingerprint, and no output holds more of the key · near misses pass (a test key, a public key, a short prefix, AWS's example, a header without key text) · UTF-16, CRLF, a binary file, a link (where the system makes them) and a tracked file that was deleted · a key added and removed on the branch fails, also one made in a merge; one the default branch had does not · an entry allows one text in one file, gives a WARN until the default branch has it, and a broken list fails · no default branch gives a WARN, no commit yet does not, no git repository fails · `--only` runs one check and refuses an unknown name · the kit's own files pass, and its workflow has the step with the whole history and without a condition.

**A stand-in for `gh`** that works on Windows too: a copy of the Node program named `gh` (`gh.exe`) in a temporary folder on PATH, and a preloaded script that answers when the program has that name. Tried on Linux; dispatch the `windows` job after PRF-003 and PRF-007.

**Windows cases inside these:** a checkout with CRLF line endings, a project path with a space and an accent (`tests/helpers.mjs`), a file name with an accent in the list of changed files (`-z`).

**Existing results that change.** Found by running `install`, `components`, `goldens`, `context`, `ci` and `guard` on a clone with trial edits in the seven installed files below (and the plan template); nothing else failed. For the leaked keys: `install`, `components`, `goldens`, `context` and `update` on a clone of Plan 006's branch with the prototype in place.

| Test or golden | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | The digests then on `main` | Eleven new digests: the three scripts, `ci.yml`, `milestone-gate`, `orchestrator`, `drift-check`, `change-control`, `CLAUDE.md`, `gate_report.md`, `verifier_brief.md`. No file is added under `root/` |
| 11 goldens: `drift-*` (4) and `drift-failures/*` (7) | — | The line `PASS leaked-keys` after `PASS kit-files`, and PASS one higher |

## 8. Follow-ups / Out of Scope

- **Order: 006, 007, 009**, one after the other. Plan 006 adds `kit-files` (ten checks, this plan makes eleven), changes the same goldens and the skill's count. Plan 007 changes `CLAUDE.template.md`, `change-control` §4 (the same row), `HUMAN_GUIDE.*` and `AI_SETUP_GUIDE.md`. All write the base-install record, `tests/cases.json` and `MANIFEST.md`.
- **At the build start**, on the `main` that holds both: merge it, then check again the counts of §7 and PRF-008, the line numbers of §2, the red state of each acceptance, and that `leaked-keys` still stands right after `kit-files`. Correct this plan before PRF-001.

## 9. Authority Note

None — no authority document touched. The new refusals enforce `milestone-gate` §4 as it stands. §4.5 adds an exception to it (settled by the main session). §4.9 adds a security property and weakens none.

## 10. Review history

See `docs/gate-reports/plan-009/review-history.md`.
