# Plan 009: The close-out guard and the CI gate prove that a plan is closed, checked and tested at its final code, and the drift check finds leaked keys

**Status:** DONE
**Created:** 2026-12-28
**Risk class:** Class A — changes the scripts and the CI gate that decide whether a pull request may merge, in every installed project, and adds a security check to them. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/009_step_checks, new off `main` c41d3d1, with `main` 68444d5 (Plans 006, 007, 010 and 011) merged in before the build
**Task ID prefix:** PRF-NNN
**Total tasks:** 12 (PRF-001 … PRF-012)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Scripts that confirm the steps an agent reports"). Owner, 2026-12-28: "proceed with plans 6,7,9". The scope comes from a review of the kit's own records; the leaked-keys check was added by ruling.
**Owner's rulings, 2026-12-28:** "1a; 2a; 3a; 4a; 5a". For this plan: 3a, GitHub blocks the merge too when a plan is unfinished or its latest code is unchecked (§4.4). 5a, "Check for leaked keys: (a) add it for $4 to $8", after the warning that "it only catches well-known formats" (§4.9).
**Settled by the main session, 2026-12-28:** a plan may merge with open tasks when the owner says so in dated words (§4.5). The owner is told; it is not one of their rulings.
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The process says when a plan may merge, and an agent says that the rule was met. [The review of the kit's own records](../gate-reports/plan-009/records-review.md) asked whether that worked, for the three plans built so far.

**Mostly it did.** No recorded result was false, and each merge had a complete green run. The errors are at the close:

- **Plan 002 merged as "IN PROGRESS",** although DONE is required.
- **Plan 002's last code change was checked by no other agent.** The last check read `0f9ebc4`; `5e61180` then changed 33 lines of the installer. The rule forbids that.
- **Plan 001 merged with 17 of 17 boxes open and no gate record,** on purpose.
- **The plan linter read none of Plan 002's 19 tasks,** because of a different way to write the tick, and reported "0 FAIL, 0 WARN".
- **`closeout-guard.mjs` leaves no trace.** Nobody can tell whether it was run before any merge.

So this part extends the guard that already stands at this point, and builds nothing for steps that a script could only confirm by reading an agent's sentence.

**Leaked keys** have no such history here: no key was found in the kit's files or commits (§2). But nothing looks for one either.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1, and again on 2026-12-29 at b065026, where the build starts)

| What | Today | Evidence |
|---|---|---|
| The guard | `--may-ready-or-merge <N>` asks: is another pull request ready, is this one behind. Nothing about its plan, verifier or CI run | `root/scripts/eng/closeout-guard.mjs:7-13`, last block |
| Who runs it | The main session, before "ready" and before the merge | `root/CLAUDE.template.md:584`; `orchestrator` §5 steps 5 and 7 |
| The record | The template names the final code commit in one line, but the verdict stands in prose. None of the three finished gate records gives it in the same form | `root/docs/templates/gate_report.md:10`, `:36-37`; `plan-010/gates.md:37-38` |
| `gh` in a cloud session | `gh auth status`, `gh repo view`, `gh pr view` and `gh pr list` fail there (GitHub's GraphQL is refused); `gh api repos/…` answers. The guard uses all four and stops with exit 2; the Codex guard calls `gh repo view`, then passes the question on to it | `closeout-guard.mjs`, last block; `codex/.codex/guard.mjs:43-46`; tried 2026-12-28 |
| The CI gate | Red on a draft or when a job did not succeed. It runs no check of the plan's state | `root/dot-github/workflows/ci.yml`, `ci-gate` |
| The linter | A DONE plan with an open box gives no finding (tried). A box not written `- [x] **` is not seen | `root/scripts/eng/plan-lint.mjs`, "Tasks" |
| Leaked keys | Three rules in words, no check | `root/CLAUDE.template.md:668`; `HUMAN_GUIDE.md`, "Secrets"; `AI_SETUP_GUIDE.md:208` |
| The drift check | Reads files; one already asks git read-only | `root/scripts/eng/drift-check.mjs`, `gitRead`, `isMain` |
| GitHub, this repository | A ruleset on `main` requires `CI gate`, set by GitHub Actions, on an up-to-date branch, with nobody allowed past it. Secret scanning and push protection are on | `gh api repos/…/rulesets/29663319`, read 2026-12-28 |
| The kit's CI test | Forbids a condition on a step: a skipped step leaves its job green | `tests/ci.test.mjs`, first case |

**A contradiction in the texts.** `milestone-gate` says "nothing is committed after" the final commit, and the verdict and the run must stand in a record. A commit cannot name its own run. Plan 005 solved it: a final *code* commit, then one commit with records only.

**Prototype.** One script holds both parts as §4 describes them, except the allow list, `--only`, the WARNs and the CI step: those are not tried yet. It passes 103 checks of its own, in throwaway repositories, and was run on the kit's real history:

| Head | Plan and record | Complete green run |
|---|---|---|
| Plan 001's merge, `d68fe21` | Refused: IN PROGRESS, 17 of 17 tasks open, no `gates.md` | Yes |
| Plan 002's merge, `5e61180` | Refused: IN PROGRESS, no readable task, no line "Last check" | Yes |
| Plans 005 and 010, `d0ae348`, `879dc71` | Refused only for the line "Last check", which did not exist yet | Yes |
| Plan 006 on its way, `65cf258` | Refused: IN PROGRESS, 2 of 14 open, no line "Last check" | Yes |
| Plan 006 closed as §4.8 says, in a clone | **Passes** | — |
| The same after a clean merge of a newer `main` | Passes; refused against an old copy of `main` | A new run is due |
| Nine other commits | — | Right each time: 4 green, 3 red, 2 without a full run |

The whole guard took 6 calls and 3 seconds. `git log --remerge-diff` lists nothing after a clean merge of `main` that touched the same file, and lists the file after a conflict resolved in its text. It needs Git 2.36 (2022).

**Leaked keys, in the same prototype:** every sample of the nine kinds was found, also behind an escape such as `\n` or `%3D`, and with a colour code before it or a ruled line after it (tried with `github`). Twenty placeholders and near misses were not; `AKIA` followed by `1234567890ABCDEF` still was (since 2026-12-29 it is a placeholder, §4.9). Of 300,000 random keys 14 were lost, because they held one of the words of §4.9 by chance. The branches of Plans 006, 007, 009 and 010 with their history gave no hit, in 0.3 seconds each. 68,000 files (3.8 GB) of an installed system took 8 to 23 seconds and gave 14 hits, all private keys.

## 3. What This Plan Delivers

1. **`closeout-guard.mjs --may-ready-or-merge <N>` also refuses** when the plan of the pull request is not closed, when the last check is not a PASS for the code that would merge, or when GitHub holds no complete green run of that code. It names each reason and what to do, and it works where only `gh api` is allowed.
2. **The CI gate runs the part about the plan** on every ready pull request, so GitHub refuses the merge even when the guard was skipped (§4.4).
3. The linter warns about task boxes that it cannot read, the texts agree on the order of a close-out (§4.8), and the stale records found by the review are put right.
4. **The drift check fails on a well-known key** in a file that git tracks or in an earlier commit of the branch, in every project and in the kit's own CI (§4.9).

**What each check proves:**

| Check | Compared with | Proves | Does not prove |
|---|---|---|---|
| Complete green run | GitHub | These jobs ran and passed on this code | That the tests are good |
| Nothing but records changed after the PASS | git | The verdict is not older than the code | That a verifier ran, or was someone else: an agent wrote the line; that a conflict settled by keeping this branch's whole file (deleted on the other side, or binary) was re-checked |
| Status, ticks, results | The plan file | The plan says it is finished, with every task the checker saw | That a result is true (the verifier repeats the commands), or that code on a branch with another name belongs to a plan, when the pull request does not touch that plan |
| The CI step | GitHub ran it | The plan checks were not skipped | Anything more |
| Leaked keys | The files and commits in git | No text in one of nine well-known formats is there, or it is listed as allowed (the script cannot tell by whom) | That there is no secret: passwords, connection strings and other formats are not seen |

An agent that writes a false line still gets through. The checks catch forgetting.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write. Guesses.

| Step | Output tokens | Cached input | Dollars |
|---|---|---|---|
| Design review, one round, two revisions and two fix-checks (6 agents) | 80,000 | 10 million | $6 to $10 |
| PRF-001 to PRF-005, guard, linter, CI step, tests (1 agent) | 70,000 | 11 million | $4 to $8 |
| PRF-006 to PRF-010, leaked keys, texts, records (1 agent) | 55,000 | 9 million | $4 to $9 |
| PRF-011 and PRF-012, breaks, independent check, fixes, close-out (2 agents) | 60,000 | 10 million | $4 to $8 |
| Main session | 20,000 | 4 million | $2 to $3 |
| **Total** (before the review $16 to $31) | | | **$20 to $38** |

## 4. Design Detail

### 4.1 Which plan, and which commits

All reading is from git at the head commit of the pull request, never from the working folder. File lists are read with `-z` and `--full-tree`, and every `git log` and `git diff` has `--no-renames --no-relative --ignore-submodules=none`, and `git log` `--no-show-signature`: a code file moved into a records folder counts as changed code, and the user's git settings do not change a list.

- **The default branch.** `--may-ready-or-merge` takes its commit from GitHub. A name given with `--base` is read as `refs/remotes/origin/<name>` first, then `refs/heads/<name>`. Without `--base`: as `--may-push` does today (`ENG_DEFAULT_BRANCH`, `origin/HEAD`, `main`).
- **A commit that is not here** is refused with `git fetch origin`, for a fork `git fetch origin pull/<N>/head`. A git error is never read as "the file does not exist".
- **Records** are `docs/plans/`, `docs/gate-reports/plan-NNN/`, `docs/handoff/`, `docs/plan_sequence.md`, `docs/follow_ups.md`, `docs/manual_smoke_check.md` and `docs/operations/things_to_do_at_launch.md`. Everything else counts as code, `docs/authority/` and a kept rules folder included.
- **Only records changed** since the merge base: no proof is needed. **Nothing at all changed:** refused, `<head> has no change against <branch>: name the default branch with --base` (in `--may-ready-or-merge`: `there is nothing to merge, or ENG_DEFAULT_BRANCH names the wrong branch`). A default branch that already holds the head would otherwise pass an open plan.

Which plan is judged, when code changed:

| Branch | Judged |
|---|---|
| `plan/NNN_…` | Plan NNN. Without its file: refused |
| Any other name | Each plan file that the pull request adds or changes, except: DONE before and now (an old record is corrected); SUPERSEDED now; PROPOSED before and now with no box ticked. A new plan that is still PROPOSED beside code is refused as "not DONE". A removed plan file is refused: `set its Status to SUPERSEDED instead` |

When a plan that was DONE is removed or unfinished now, the refusal also names the way out of a revert, which brings the plan's old text back. Two commands, then a commit; the command guard lets both run (it refuses `git checkout <default branch> -- <folders>`):

```text
git diff --binary --output=../keep.patch HEAD <default branch> -- docs/plans docs/gate-reports
git apply --index ../keep.patch
```

A plan that is touched but not judged is named in the output. With no plan to judge (a dependency update, the setup), it prints `no plan found for this branch (a plan branch is named plan/NNN_…): the plan checks do not apply` and goes on.

### 4.2 The plan is closed and its code was checked

`--plan-closed <commit> --branch <name> [--base <branch>]` runs this alone, with git only and no network. `--may-ready-or-merge` runs the same function on the pull request's head.

**One line that a person and the script both read.** It stands in the header of `gates.md`, under "Final code commit":

`` **Last check:** PASS at `<hash>` ``

The hash has 7 to 40 characters and is the commit the check read; `FAIL` has the same form, and nothing else stands on the line. The script reads only this line, which is rewritten after each check; the history further down stays free text.

| Refused when | Message (after `NOT ALLOWED: `) |
|---|---|
| Status is not DONE | `<plan>: Status is "<text>", not DONE` |
| A box in §6 is open | `<plan>: <n> of <m> tasks are open: <first five ids>` |
| A ticked box has no `✅ Done` | `<plan>: <ids> ticked without "✅ Done" and a result` |
| §6 has no box the linter can read | `<plan>: no task in section 6 can be read` |
| A task id of §6 at the checked commit is gone | `<plan>: <ids> removed after the PASS` |
| `lintText` of `plan-lint.mjs` gives a FAIL | its message |
| No `gates.md` | `docs/gate-reports/plan-NNN/gates.md does not exist` |
| The header has no such line, or two, or it is not filled in | ``<gates>: its header needs exactly one line **Last check:** PASS at `<hash of the final code commit>` `` |
| It says FAIL | `<gates>: the last check is a FAIL: <check again>` |
| That commit is not in the history of the head | `<gates>: <hash> is not a commit of this branch: <check again>` |
| Code changed after it | `the PASS is for <hash>; changed since, without a check: <up to five paths>: <check again>` |

- `<check again>` stands for `have the head checked, then write its hash in "Last check"`.
- A box counts behind `-`, `*`, `+` or a number. An empty one (`[]`) and one with `~`, `-`, `/` or a no-break space in it is an open task. `✅ Done` may be bold, or have an emoji mark or a no-break space behind the sign. Comments and fenced code are removed first, in both files.
- "Changed after it" is `git log --remerge-diff --no-renames --name-only <hash>..<head> --not <default branch>`, without records. An older Git gives: `this check needs Git 2.36 or newer`.
- A pass names what it used: the plan, the checked commit, the head.
- Text from outside (a Status, a file name, a title, the owner's words) is printed with its control characters escaped, here and in §4.9: GitHub reads a log line that starts with `::` as a command.

### 4.3 The complete green run

Only in `--may-ready-or-merge`.

**`gh api` only.** The whole mode, the two questions it asks today included, reads `repos/{owner}/{repo}` (`default_branch`), `pulls/<N>` (state, draft, head), `pulls?state=open`, `compare/<default>...<head>` (how far behind, and the default branch's commit), `actions/runs?head_sha=…` and each run's `jobs`; lists page by page. `--repo owner/name` stands in the address in place of `{owner}/{repo}`. `gh auth status` goes. `codex/.codex/guard.mjs` reads the default branch in the same way.

The runs of `.github/workflows/ci.yml` at a commit are read from the newest to the oldest. **The first that fits decides:**

1. Not finished: refused, `run <id> is still going`. A draft's own run finishes in seconds.
2. It ended in success and its job `CI gate` succeeded: **proof**. That job is red on a draft and when a needed job did not succeed; the drift check `ci-gate` holds every job to it.
3. It ended in success and has no job `CI gate`: refused, `run <id> has no job "CI gate": see the drift check ci-gate`.
4. It failed, timed out or did not start, and a job other than `CI gate` failed, or there is no job at all: refused, `run <id> failed at <commit>: <jobs>. Fix it, then: gh workflow run ci.yml --ref <branch>`. Before the merge it says `Back to draft (gh pr ready --undo), fix it, then: …`, because a manual run does not count there.
5. Otherwise (cancelled, or a draft's run with skipped jobs): the next run.

None left before "ready": refused, `no complete green run of <commit>: gh workflow run ci.yml --ref <branch>, then watch it`.

- **Before "ready"** (the pull request is a draft): the head, or an earlier commit whose files differ from the head's only in records. The guard walks back along first parents, compares the two trees, and stops at the first that differs in code. So after a merge that brought code an older run no longer counts, though the PASS stays valid.
- **Before the merge** (not a draft): the head only, and only runs of the event `pull_request`. None left: refused, `no green ready run of <commit> yet: wait for it; if it was cancelled, run it again (gh run rerun <id>)`.
- **Nothing to ask for:** when `ci.yml` does not exist at the head, one line says that the CI run was not checked. When the default branch has no `ci.yml` that can be started by hand, the check before "ready" says so and passes; this is the setup's first pull request (`AI_SETUP_GUIDE.md`, phase 8 step 7). The check before the merge still applies.
- `gh` missing, failing or lacking the right to read Actions: exit 2 with its message, never a pass.

### 4.4 The step in the CI gate

Ruled 3a on 2026-12-28: GitHub blocks the merge too. The price of a forgotten record is one more commit and two more full runs: one before "ready", because the red ready run is newer than the green one, and the ready run.

A step "The plan of a ready pull request is closed" goes into `drift-check` in `root/dot-github/workflows/ci.yml` and into `quick` in the kit's own `ci.yml`, both with `fetch-depth: 0`. The step always runs, and its script asks for the event first:

- Any event but `pull_request` (a manual run, a push to `main`), or a draft: it prints that it does not apply.
- A ready pull request, or one whose draft flag cannot be read: `closeout-guard.mjs --plan-closed`.

The values are `github.event_name`, `github.event.pull_request.draft`, `github.event.pull_request.head.sha`, `github.head_ref` and `github.base_ref`; `github.sha` would be GitHub's test merge. They come in as environment variables, never pasted into the script: a branch name is text from outside. Both jobs are already in the gate's `needs`, so a refusal turns `CI gate` red.

**What must be set on GitHub for this to block.** A red check stops a merge only where the default branch requires it, and only the owner can set that.

- **This repository, and a project set up with the guide: nothing new.** The ruleset in §2 does it here, setup step 8 there.
- **A project without that rule** (a private repository on GitHub Free, or a step not yet done): the merge stays possible. `HUMAN_GUIDE.md`, "Branch protection", already gives the settings. It gains the missing sentence: `Without this rule a red check does not stop a merge.`

### 4.5 A merge with open work

Plan 001 merged unfinished, on purpose. So a plan may merge with open tasks when the owner says so, with one line in its header:

`**Merge with open tasks:** "<the owner's words>" (YYYY-MM-DD)`

The guard and the CI step then accept a Status IN PROGRESS and open boxes. They print the open tasks, the line, and `compare these words with what the owner wrote`. All other refusals stay.

**An agent cannot take this for granted:**

- Refused: a line without quoted words or a real date, and a line that the plan does not have, word for word, at the commit of "Last check".
- `milestone-gate` §4 says: only the owner's own words for this plan count, never a general "go on". The verifier brief asks for the words and where the owner wrote them; without that the verdict is FAIL. The main session tells the owner which tasks are open, before the merge.
- **What the script proves:** the line was there when the verifier passed the code. **What it cannot prove:** that the words are the owner's, or that a verifier compared them.

### 4.6 The linter

A box in section 6, behind `-`, `*`, `+` or a number, that is not written `- [x] **` or `- [ ] **` gives one WARN per plan: `<n> task boxes in section 6 cannot be read (line <a>, …): write "- [x] **ABC-001** …"`. It is never a FAIL.

### 4.7 Old plans and projects already set up

- **No plan that is already merged is judged.** For plans the drift check gains only the linter's warning, and a WARN stops nothing, in `--strict` neither. More code on a finished plan's own branch name is judged: it needs a check too.
- **In this repository** Plans 006, 007 and 010 close under the old wording before this is built. They are not judged, nor their records rewritten.
- **A plan in progress when a project updates its kit** adds the line "Last check" to its `gates.md`. The refusal prints the line to write.
- **An update** (Plan 006) replaces the three scripts, or merges them where the project changed them, and writes `ci.yml.new`. Until the AI has merged it, the step and the whole history are missing in CI; `kit-files` names the file.
- **A key already in a project's files** turns the drift check red after the update. That is wanted.
- **Not on GitHub:** `--plan-closed` works with any host; its CI can run the same command.

### 4.8 The order of a close-out

`milestone-gate` §1, `orchestrator` §5 and `CLAUDE.template.md` ("Close-out order", steps 1 to 7) get the same order. **The final code commit** is the last one that changes anything but records.

1. The final code commit, with every task but the close-out ticked. If the default branch has moved by then, merge it first: that saves a run.
2. Verifier and full run at that commit. A fix makes a new final code commit: re-check and run again.
3. One records-only commit: "Last check", the run, the last tick, Status DONE. The local gates once more, because a changed Status has broken tests before.
4. When it is next in the queue and the default branch has moved: merge it while the pull request is a draft. A clean merge keeps the PASS; a conflict resolved in code needs a re-check and its new "Last check" line. Both need a new full run when code came in.
5. Guard, `gh pr ready`, the ready run at the head, guard, merge. Nothing is committed after ready. After the last push, wait until the run that push started has ended before `gh pr ready`: within seconds of each other, the draft's run can cancel the ready run and leave a red gate on that commit, and GitHub then refuses the merge although a complete run is green (Plan 006, `0c8999c`).

No check gets weaker: the ready run tests the last commit before the merge.

### 4.9 The leaked-keys check

An entry `leaked-keys` in `CHECKS` of `drift-check.mjs`, about 60 lines, without a dependency or a network call. Each format has a fixed start:

| Kind | Found | Source (read 2026-12-28) |
|---|---|---|
| `github` | `ghp_ gho_ ghu_ ghs_ ghr_` and 36 letters or digits; `ghs_<number>_` and a JWT; `github_pat_` and 50 | docs.github.com, "About authentication to GitHub"; changelog 2026-10-02 (the long `ghs_` form) |
| `aws` | The access key ID only: `AKIA` or `ASIA` and 16 capitals or digits, not ending in `EXAMPLE`. The secret key beside it has no fixed start and is **not** found when it stands alone | IAM User Guide, "IAM identifiers" |
| `stripe` | `sk_live_ rk_live_ sk_org_live_`; not `pk_` (public) and not `_test_` | docs.stripe.com/keys |
| `slack` | `xoxb- xoxp- xoxe- xapp- xwfp-` and the `xoxe.` forms, then a digit; the last part that is not only `-` or `_` has at least 16 characters | docs.slack.dev, "Tokens", "Using token rotation" |
| `google` | `AIza` and 35, whatever follows | cloud.google.com, "Manage API keys" (its example) |
| `npm` | `npm_` and 36 | github.blog, "npm's new access token format" |
| `openai` | `sk-proj- sk-svcacct- sk-admin-`; the old `sk-…T3BlbkFJ…` | Only `sk-admin-` is in OpenAI's reference; the others come from OpenRouter's list of formats |
| `anthropic` | `sk-ant-` and 20 | platform.claude.com, "API keys" (`sk-ant-...`) |
| `private-key` | `-----BEGIN … PRIVATE KEY-----` followed within 200 characters, none of them `{`, `}` or `;`, by key text (40 characters of base64); the header alone is not a key | RFC 7468 |

**What may stand before a key** (all kinds but `private-key`, where anything may): nothing, any character but a letter or digit, or the end of an escape: `\n`, `\r`, `\t`, `\0`, `\xNN`, `\uNNNN`, `%NN`, or a colour code (`[`, at most 20 digits and `;`, `m`), as in saved logs. Test this on the match (in the expression it is 25 times slower); after a rejected match go on one character later.

**A placeholder is not a key.** A match is dropped in three cases. The first: the key itself (the match and the letters, digits, `_` and `-` that follow it) has one letter or digit eight times in a row, or contains `your`, `example`, `placeholder`, `replace`, `dummy`, `fake` or `abcdefghij` in any letter case. A path after the key, or a ruled line of `-` or `=`, does not count. The second: its text after the fixed start lacks a capital or a small letter. The third, for `openai` only: that text has no digit and fewer than 40 characters, as in a class name (`sk-admin-…`); a real key is longer. Exceptions: for `aws`, which has only capitals, and `slack`, where some old keys have only small letters, the second case does not apply. For `aws` a run `0123456789` or `1234567890`, or a group of four characters twice in a row, stands instead, and for `slack` the rule in the table. `private-key` is dropped only when its first 40 characters are all the same, because every OpenSSH key holds a long row of `A`, or when no key text stands before its END line.

Most lengths come from known keys; the vendors rarely publish them. Google's newer `AQ.` keys are undocumented and left out.

**Where it looks.**

- **Files:** each file git tracks (`git ls-files`), as it is in the working folder. Untracked files and links are left out.
- **Earlier commits of the branch:** every file version that `git rev-list --objects HEAD --not <default branch>` lists, read with `git cat-file --batch`. A key added in one commit and removed in the next is leaked: GitHub keeps the pull request's commits after a squash merge.
- **The default branch** is `ENG_DEFAULT_BRANCH`, or `main` where it is not set, on `origin` first.
- **WARN:** the default branch cannot be read, so only today's files were checked; or tracked files are not there (deleted, or a sparse checkout), with their number; a file that stands where a tracked folder was counts the same way. **FAIL:** git cannot list the files; or a tracked file cannot be read: `<file> could not be read (<code>)`, and the others are still checked.
- **Not looked at:** what the default branch already held in older commits, commit messages, file names, issues, and text put together at run time.

**Limits.** Binary files are read too. A file with a UTF-16 mark (Windows PowerShell's `>`) is read without its NUL bytes; UTF-16 without the mark is not recognised. Files over 100 MB are left out; GitHub refuses those too.

**A hit is a FAIL.** The key is never printed, only file, line, kind, its first four characters and a fingerprint (16 characters of the SHA-256 of the key without white space). The fingerprint is of the key itself; for `private-key` of everything from the header to its `-----END` line (at most 20,000 characters; without that line, all key text that follows):

`<file>:<line> looks like a <kind> key (starts "<four>", fingerprint <16>). Revoke it first, then remove it: drift-check skill, section 6`

For an earlier commit it adds `in an earlier commit of this branch, blob <10>`. At most 20 hits per file are printed, then the number of the rest. Two kinds have their own advice in place of "Revoke it first, then remove it":

- `google`: `If it is a web key made to be public (Firebase), restrict it and list it as allowed; otherwise revoke it first`.
- `private-key`: `If it is a certificate made only for tests, list it as allowed; otherwise revoke it first`.

**What to do on a hit** (new section 6 of the `drift-check` skill, short in `HUMAN_GUIDE.md`):

1. Do not push. Never copy the key into a message or record.
2. **Pushed already:** the owner revokes the key at its provider now; removing it from the file does not help. A public web key or a test certificate is not revoked but listed (below).
3. Remove it from the file and commit.
4. Its earlier commit still fails the check. If nothing was pushed, make the commit again without the key. Otherwise add an entry (below) that says when it was revoked.

**Allowed texts.** An example is best shortened or put together at run time. Otherwise `scripts/eng/allowed_keys.json` holds a list of `{ "file", "kind", "fingerprint", "reason", "words", "on" }`: a false alarm, an example, a key made for public use, a test certificate, or a revoked key.

- Each entry is an owner ruling: `change-control` §4 names it in the row on weakening a security property. `words` are the owner's, `on` the date.
- An entry allows exactly one text in one file. A new one, which the default branch does not have or which cannot be compared, gives a WARN with its file, kind, reason and words.
- A list that cannot be read, or an entry with a missing or empty field, is a FAIL.
- The script cannot tell whose words they are. So `verifier_brief.md` and `milestone-gate` §4 say: each new entry is listed with the owner's words and where they were written, else FAIL; the main session names each to the owner before the merge.
- The kit does not ship the file, so an update never touches it.

**Position.** Right after `kit-files`, before `authority-map`, with its functions above the array. At the end of `CHECKS` a project's own check, added there, no longer merges on an update (tried with Plan 006's cases).

**One check alone.** `--only <name>` runs one check; an unknown name is exit 2, and a known check that does not apply here prints `<name> does not apply` and exits 0. The kit's own `quick` job runs `node root/scripts/eng/drift-check.mjs --root . --only leaked-keys`, on drafts too. A project's `Drift Check` job gets `fetch-depth: 0` through §4.4.

## 5. Non-Goals

- **Running a plan's acceptance commands by script and storing the results.** That would run text from a document. The verifier repeats them by hand.
- Protection against an agent that writes false lines on purpose, or that edits the guard (Plan 007). A judgement of finished plans.
- Guessing secrets from randomness; passwords and connection strings; a hook before each commit; the older history of the default branch.

## 6. Tasks

Each case is run as `node --test --test-reporter=tap --test-name-pattern='<pattern>' tests/closeout.test.mjs`. "Prints `# pass n`" also means `# fail 0` and exit 0. The cases `keys:` are in `tests/leaked-keys.test.mjs` and are run the same way. Today neither file exists and each such command exits 1.

- [x] **PRF-001** — Write `tests/closeout.test.mjs` (14 cases, §7) and add their names to `tests/cases.json`. Expected results come from §4. GitHub's answers are fixtures without names or addresses. *Acceptance:* `node --test --test-reporter=tap tests/closeout.test.mjs` prints `# tests 14` and `# fail 14`, each because the option, refusal, step or warning does not exist, not because of an error in the test. ✅ Done — `# tests 14`, `# fail 14`: an unknown option, a `gh` command the stand-in refuses, a missing line, step or warning.
- [x] **PRF-002** — `root/scripts/eng/closeout-guard.mjs`: `--plan-closed` and the plan checks in `--may-ready-or-merge` (§4.1, §4.2, §4.5), and the header text. The line "Last check" in `root/docs/templates/gate_report.md`: a case fills in the template's own line. *depends: PRF-001.* *Acceptance:* pattern `^plan:` prints `# pass 8`; `grep -c '^\*\*Last check:\*\*' root/docs/templates/gate_report.md` prints 1 (today 0). ✅ Done — `# pass 8`, `# fail 0`; the template prints 1.
- [x] **PRF-003** — The same script: the complete green run, and `gh api` for every question (§4.3); `codex/.codex/guard.mjs`: its one `gh` call. *depends: PRF-002.* *Acceptance:* pattern `^ci:` prints `# pass 4`; `node --test tests/guard.test.mjs` exits 0; `grep -cE "'(repo|pr)', ?'(view|list)'|'auth', ?'status'" root/scripts/eng/closeout-guard.mjs codex/.codex/guard.mjs` prints 0 for both (today 4 and 1). ✅ Done — `# pass 4`, `# fail 0`; `guard.test.mjs` 6 of 6; both files print 0.
- [x] **PRF-004** — `root/scripts/eng/plan-lint.mjs`: the warning (§4.6). In `docs/plans/002_install_components.md` move each `✅` behind the task's name, nothing else. *depends: PRF-001.* *Acceptance:* pattern `^lint:` prints `# pass 1`; `grep -cE '^- \[x\] \*\*CMP-' docs/plans/002_install_components.md` prints 19 (today 0); the linter on plans 001, 002, 005 and 009 prints `4 file(s), 0 FAIL, 0 WARN`; `node tests/goldens/create-goldens.mjs --check` exits 0. ✅ Done — `# pass 1`; 19; `4 file(s), 0 FAIL, 0 WARN`; `19 goldens match`.
- [x] **PRF-005** — The CI step in both workflow files (§4.4), the word "final code commit" in the first, and this plan in the plan-lint line of the second: that file is code, so the line cannot wait for the close-out. *depends: PRF-002.* *Acceptance:* pattern `^wiring:` prints `# pass 1`; `node --test tests/ci.test.mjs` exits 0; `grep -lF -- --plan-closed root/dot-github/workflows/ci.yml .github/workflows/ci.yml | wc -l` prints 2 (today 0); `grep -c 009_step_checks .github/workflows/ci.yml` prints 1 (today 0). ✅ Done — `# pass 1`; `ci.test.mjs` 3 of 3; 2 files with the step; 1.
- [x] **PRF-006** — Write `tests/leaked-keys.test.mjs` (9 cases, §7), add their names to `tests/cases.json` and the file to `tests/README.md`. Every sample key is put together at run time from pieces, so that neither GitHub nor the check trips on this repository. *depends: PRF-005.* *Acceptance:* `node --test --test-reporter=tap tests/leaked-keys.test.mjs` prints `# tests 9` and `# fail 9`, each because no line `leaked-keys` or no option `--only` exists. ✅ Done — `# tests 9`, `# fail 9`: the unchanged check refuses `--only` as an unknown argument, or the workflow has no such step.
- [x] **PRF-007** — `leaked-keys` and `--only` in `root/scripts/eng/drift-check.mjs` with the header text (§4.9), the step in `quick` of `.github/workflows/ci.yml`, and the 11 goldens of §7 written again. *depends: PRF-006.* *Acceptance:* pattern `^keys:` prints `# pass 9`; `node root/scripts/eng/drift-check.mjs --root . --only leaked-keys` prints `PASS leaked-keys` and exits 0 (today: unknown argument, exit 2); `grep -cF -- '--only leaked-keys' .github/workflows/ci.yml` prints 1 (today 0); `node --test tests/update.test.mjs tests/goldens.test.mjs` exits 0; `git diff --unified=0 b065026` of the goldens shows only the added line `PASS leaked-keys` and the PASS count, except in `authority-removed` and `registry-deleted`: these two delete tracked files, so §4.9's own WARN with their number stands there, and the WARN count is one higher. ✅ Done — `# pass 9`, `# fail 0`; `PASS leaked-keys`, exit 0; 1; the two test files 28 passed, 0 failed; the goldens differ as described, 9 with PASS and 2 with the WARN.
- [x] **PRF-008** [P] — The texts on leaked keys: `root/dot-claude/skills/drift-check/SKILL.md` (row, count, `--only`, section 6), `root/dot-claude/skills/change-control/SKILL.md` (§4 row), `HUMAN_GUIDE.md` and the same in `HUMAN_GUIDE.html` ("Secrets": what the check finds and what to do; "Branch protection": the sentence of §4.4), `AI_SETUP_GUIDE.md` (a hit during the setup of an existing project). Each says that only well-known key formats are found; the skill and `HUMAN_GUIDE` also name the AWS secret key and the advice for a public web key. *depends: PRF-007.* *Disjoint writes:* those five files only. *Acceptance:* `for f in root/dot-claude/skills/drift-check/SKILL.md HUMAN_GUIDE.md HUMAN_GUIDE.html AI_SETUP_GUIDE.md; do grep -q 'only well-known key formats' $f || exit 1; done; for f in HUMAN_GUIDE.md HUMAN_GUIDE.html; do grep -q 'a red check does not stop a merge' $f && grep -q 'Firebase' $f && grep -q 'AWS secret' $f || exit 1; done; grep -q allowed_keys.json root/dot-claude/skills/change-control/SKILL.md` exits 0 (today 1); `grep -c 'eleven shipped checks' root/dot-claude/skills/drift-check/SKILL.md` prints 1 (today 0). ✅ Done — exits 0; 1.
- [x] **PRF-009** — The order of §4.8, the new refusals and "final code commit" in every text that describes the close-out. Order: `milestone-gate`, `orchestrator`, `root/CLAUDE.template.md`. Refusals: `milestone-gate` §4 and `root/docs/templates/verifier_brief.md` (the lines of §4.5 and §4.9). Word: `change-control:34,77`, `plan-authoring:80`, `root/docs/templates/plan.md:82-83`, `root/docs/gate-reports/README.md:31`, `root/dot-github/pull_request_template.md:1,31`, `AI_SETUP_GUIDE.md:862-875,1002`, `README.md:123,152`. `root/scripts/dashboard/common.mjs:84` is right as it stands: the ready run tests the last commit of all. Also the rows of the three scripts in `MANIFEST.md`. *depends: PRF-003, PRF-005, PRF-008.* *Acceptance:* `grep -rniE 'final commit' root AI_SETUP_GUIDE.md README.md | grep -vc dashboard/common.mjs` prints 0 (today 26); the order check below exits 0 (today 1); `grep -lF 'Merge with open tasks' root/dot-claude/skills/milestone-gate/SKILL.md root/docs/templates/verifier_brief.md | wc -l` and the same with `allowed_keys.json` print 2 (today 0); `grep -cF -- --plan-closed MANIFEST.md` and `grep -c 'leaked keys' MANIFEST.md` print 1 (today 0). ✅ Done — 0; the order check exits 0; 2 and 2; 1 and 1.
- [x] **PRF-010** [P] — Put the kit's records right (review, F4 to F6, M3, M5, M6): a dated note in `docs/gate-reports/plan-002/gates.md` with the final code commit, its three runs, and that no other agent checked it; the missing run in Plan 005's `gates.md`; the state of `docs/gate-reports/plan-002/memory.md` and the "Active" note in Plan 002; `docs/follow_ups.md` (the stale sentence closed with a note, the two items owed added). Old rows stay. *depends: PRF-004.* *Disjoint writes:* those five files only. *Acceptance:* `for r in 52162849337 52162856071 52316641137; do grep -q $r docs/gate-reports/plan-002/gates.md || exit 1; done; grep -q 52327685004 docs/gate-reports/plan-005/gates.md && grep -q 'Plan 002' docs/follow_ups.md` exits 0 (today 1). ✅ Done — exits 0; the linter on plan 002 gives 0 FAIL, 0 WARN.
- [x] **PRF-011** — Write the base-install record again. Then an agent that built nothing works in its own clone: it breaks each of the 53 rules below by hand and records the red case, and tries to get an unchecked change past the guard and a made-up key past the check. *depends: PRF-003 to PRF-010.* *Acceptance:* `for n in $(seq 1 53); do grep -q "^| R$n |" docs/gate-reports/plan-009/breaks.md || exit 1; done` exits 0 (today 1), each row naming the case that failed; `node --test tests/install.test.mjs` exits 0. ✅ Done — exits 0: 53 rules, each caught by at least one break; six findings, fixed but for the second part of F5 (`gates.md`); 28 breaks of the new rules, all caught; `install.test.mjs` 14 of 14.
- [x] **PRF-012** — Close-out in the order of §4.8: every §7 gate green at the final code commit, records written (`docs/gate-reports/plan-009/` with the line "Last check", `docs/plan_sequence.md`), the branch pushed and a draft pull request opened. *Acceptance:* `node root/scripts/eng/closeout-guard.mjs --plan-closed HEAD --branch plan/009_step_checks --base main` exits 0 (today 2); the run that GitHub shows for the final code commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open. ✅ Done — 2026-12-29, at `a77e542`: workflow run 52477372719 passed on `quick`, `linux`, `windows` and `CI gate`; the last check is a PASS; pull request #10 is open.

**The order check of PRF-009:**

```bash
node -e 'for (const f of process.argv.slice(1)) { const t = require("fs").readFileSync(f, "utf8"); const s = t.slice(t.search(/^#+ .*(Order of the close-out|Close-out order|Close-out and merge)/m)).replace(/\s+/g, " "); let at = 0; for (const w of ["final code commit", "records-only commit", "clean merge", "new full run", "gh pr ready"]) if ((at = s.indexOf(w, at)) < 0) { console.log(f, w); process.exit(1); } }' root/dot-claude/skills/milestone-gate/SKILL.md root/dot-claude/skills/orchestrator/SKILL.md root/CLAUDE.template.md
```

**The rules of PRF-011:**

- **Plan and record:** R1 Status · R2 open box · R3 the same behind `*` · R4 result · R5 no readable task · R6 linter FAIL · R7 one line "Last check" · R8 FAIL · R9 foreign commit · R10 code after the PASS · R11 code moved into records · R12 `docs/authority/` · R13 merge conflict · R14 task removed · R15 `origin` first · R16 branch number · R17 plan changed on another branch · R18 new PROPOSED plan · R19 plan removed · R20 missing commit · R21 §4.5 without a date · R22 §4.5 added after the PASS.
- **Runs and step:** R23 `CI gate` job, not green or not there · R24 cancelled, a manual run in its place before the merge · R25 newer failed · R26 still going · R27 no jobs · R28 earlier commit before the merge · R29 code merged in after the run · R30 `gh` failing · R31 the step on a ready pull request.
- **Leaked keys:** R32 to R40 one pattern each · R41 text before a key · R42 placeholders · R43 their exception for private keys · R44 Slack's last part · R45 UTF-16 · R46 white space in the fingerprint · R47 earlier commits · R48 exact match of an entry · R49 its WARN · R50 git failing · R51 four characters printed · R52 files not there · R53 control characters.

Checked at `1613fb8` on 2026-12-28, and again at `b065026` on 2026-12-29: every command above that must fail does, with the counts in brackets.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/009_step_checks.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; the full CI on Linux and Windows. No database, type check or lint lane exists. Of the drift check only `--only leaked-keys` runs on the kit itself.

**The 14 cases of `tests/closeout.test.mjs`** (processes in throwaway repositories; each refusal has a control that passes):

- `plan:` (8)
  - a closed plan passes and the answer names its commits, from a subfolder too
  - Status, open box (also behind `*` and a number), tick without a result (a heading ends the task), no readable task, a marker: each refused by name
  - "Last check": missing, twice, in a comment, FAIL, `FAIL (was PASS at …)`, an unknown commit, the template's own line not filled in, no record: refused; that line filled in passes
  - code after the PASS, `docs/authority/`, a code file moved into records: refused; records are not
  - a task removed after the PASS
  - a clean merge keeps the PASS, a conflict resolved in its text does not; the same answers from a subfolder with `diff.relative` set, and with `log.showSignature` set; `origin` before an older local branch; a commit that is not here
  - the table of §4.1, row by row, on a branch `claude/…`; records only; no plan; no change; a revert walked with the two printed commands; every command that a message names, given to the command guard
  - the line of §4.5: accepted, without a date, added after the PASS, with another Status; a file name and a Status with a line break and `::error::`
- `ci:` (4)
  - §4.3 on 13 recorded answers (`d68fe21`, `bc56ff4`, `0f9ebc4`, `5e61180`, `c141d8e`, `b0c9c53`, `cf95d3e`, `04c9f6d`, `d0ae348`, `af5d087`, `cb15709`, `4598040`, `879dc71`), and made-up ones: still going, no jobs, no `CI gate`, a job the gate lets skip, a red run newer than a green one, a cancelled or missing ready run beside a green manual one
  - an earlier commit before "ready": only records differ, also across a merge; the merge brought code; before the merge never; a red ready run of a forgotten record, one commit before the head, refused with its commit and the command, then accepted after a new full run
  - no workflow file, and one that cannot be started by hand
  - another ready pull request on the second page, a branch behind; `gh` missing or refused gives exit 2; the Codex guard passes the call on
- `wiring:` (1) in both workflow files the step has no condition, the whole history and the five values of §4.4 from the environment; its script gives the right exit code for a draft, a ready pull request, an unreadable flag, a manual run and a push, in a detached checkout with only `origin/*`
- `lint:` (1) unreadable boxes are named with their lines, the right form gives nothing, the exit code stays 0

**The 9 cases of `tests/leaked-keys.test.mjs`** (all `keys:`, in throwaway repositories):

- each kind is found and named by file, line, kind, four characters and fingerprint, and no output holds more; behind each escape, a colour code, an underscore and a rejected match; each kind directly before a ruled line, or a path with `example` in it; an OpenSSH key; an old Slack key
- near misses and placeholders pass, for each kind: a test key, a public key, a short prefix, AWS's example, a header without key text or in a line of code, `your-api-key-here`, rows of `x`; and by name `sk-ant-` + `api03-YOUR_API_KEY_HERE`, `sk-proj-` + `YourOpenAIApiKeyGoesHere`, `sk_live_` + `YourStripeSecretKeyHere`, `xoxb-` + `1234567890-your_bot_token_here`, `ghp_` + the alphabet in both cases; an empty private-key example before a certificate; invented keys with `fake`, `dummy`, `replace` or a counted row, and a class name `sk-admin-…`
- UTF-16, CRLF, a binary file, a link (where the system makes them), a tracked file that is gone, a file in the place of a tracked folder, a file that cannot be read
- a key added and removed on the branch, or made in a merge, fails, also behind the first 50 MB; one the default branch had does not
- an entry allows one text in one file (two OpenSSH keys with the same first 40 characters have different fingerprints), gives a WARN until the default branch has it or when that cannot be read; a list with a byte order mark is read; a broken list fails
- the output: 21 hits in one file, the advice for `google` and `private-key`, words with a line break and `::error::`
- no default branch gives a WARN, no commit yet does not, no git repository fails
- `--only` runs one check and refuses an unknown name
- the kit's own files pass, and its workflow has the step with the whole history and without a condition

**A stand-in for `gh`** that works on Windows too: a copy of the Node program named `gh` (`gh.exe`) in a temporary folder on PATH, and a preloaded script that answers when the program has that name. It answers `--version` and `api` and fails on everything else, as a cloud session does. Tried on Linux; dispatch the `windows` job after PRF-003 and PRF-007.

**Windows cases inside these:** CRLF line endings, a project path with a space and an accent (`tests/helpers.mjs`), a changed file with an accent in its name.

**Existing results that change.** Found by running `install`, `components`, `goldens`, `context`, `ci` and `guard` on a clone of Plan 006's branch with trial edits in the files below and in the Codex guard: 98 passed, 1 failed. The same with an earlier prototype of the leaked-keys check in place, `update` included.

| Test or golden | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | The digests then on `main` | Fifteen new digests: the three scripts, `ci.yml`, `pull_request_template.md`, `milestone-gate`, `orchestrator`, `drift-check`, `change-control`, `plan-authoring`, `CLAUDE.md`, `gate_report.md`, `verifier_brief.md`, `plan.md`, `docs/gate-reports/README.md`. No file is added under `root/` |
| 11 goldens: `drift-*` (4) and `drift-failures/*` (7) | — | The line `PASS leaked-keys` after `PASS kit-files`, and PASS one higher. In `authority-removed` and `registry-deleted`, which delete tracked files: `WARN leaked-keys` with the number of files (§4.9), and WARN one higher |

## 8. Follow-ups / Out of Scope

- **Order: 006, 007, 009**, one after the other. Plan 006 adds `kit-files` (ten checks, this plan makes eleven), changes the same goldens and the skill's count. Plan 007 changes `CLAUDE.template.md`, `change-control` §4 (the same row), `HUMAN_GUIDE.*`, `AI_SETUP_GUIDE.md` and `codex/.codex/guard.mjs`. All write the base-install record, `tests/cases.json` and `MANIFEST.md`.
- **At the build start**, on the `main` that holds both: merge it, then check again the counts of §7 and PRF-008, the line numbers of §2 and PRF-009, the red state of each acceptance, and that `leaked-keys` still stands right after `kit-files`. Correct this plan before PRF-001.

- **Known limits (tried on 2026-12-29):** the guard does not judge a plan that is still PROPOSED with no box ticked on a branch with another name, does not read sense (`DONE except …`, `✅ Done — NOT RUN`), counts the last of two Status lines, and lets an older green run count when a newer one of the same commit was cancelled after a job had failed. The leaked-keys check does not see a key that is glued to a letter or digit, stands after `\v`, an octal escape or `=3D`, is in base64, cut in two or built line by line with semicolons, or is directly followed by `_example` (Slack: by a short `-word`). It takes the bare header of a private key in a text for a key when 40 letters or digits in a row, such as a commit hash, follow within 200 characters. In a project that is a subfolder of its repository it names earlier commits by the path from the top.

## 9. Authority Note

None — no authority document touched. The new refusals enforce `milestone-gate` §4 as it stands. §4.5 adds an exception to it (settled by the main session). §4.9 adds a security property and weakens none.

## 10. Review history

See `docs/gate-reports/plan-009/review-history.md`.
