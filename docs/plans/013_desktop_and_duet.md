# Plan 013: The kit says what runs in Claude Desktop and in cloud sessions such as Claude Duet, and what the AI does there instead

**Status:** DONE (2026-12-31) — built with 1a and 2a (§4.0). The merge waits for the owner's own yes.
**Created:** 2026-12-29
**Risk class:** Class A — loosens one hard rule of every installed project (cloud agents, by ruling 1) and says how an AI works where the command guard does not run. Texts only: no script and no product code changes.
**Branch:** plan/013_desktop_and_duet, off `main` 8408e25. `next-plan-number` prints 014 because this branch already holds 013; Plan 012 is approved for building, in its own worktree. Both add an installed file and touch `CLAUDE.md` and the guides: the one that merges second brings `main` in first and writes the recorded numbers and the goldens again.
**Task ID prefix:** CLD-NNN
**Total tasks:** 8 (CLD-001 … CLD-008); 7 with ruling 2b
**Origin:** Owner, 2026-12-28: "question, the template is setup for claude cli usage, would it also work with claude desktop or claude duet? if not, could things be added for it to work?", then "Draft it after 009". They also asked once about Mac.
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The kit was written for Claude Code in a terminal. Plans 006, 007 and 009 were built in a Duet cloud session, and three rules did not fit there:

- **The kit forbids it.** "Never … start a cloud agent against this repository", and "On a 401 or 403, stop and ask the owner" (`root/CLAUDE.template.md:621-623`). In a cloud session every `gh pr` command ends with a 403, so an AI that obeys stops at its first pull request.
- **Nothing tells the AI that the guard may be missing.** `CLAUDE.md` describes the guard as if it always ran.
- **The kit's check of the protection of `main` gives a wrong answer.** It reads the old kind of GitHub rule only: for this repository, which is protected, it says "Branch not protected". And it does not ask whether the owner's own account may pass the rule.

**A correction of what the owner was told on 28 December.** "Hooks do not run in the cloud" is too broad. By the documentation they run in a cloud session that was started with one repository, as long as none is added. They do not run in the threads of a project. For a Duet task it is not documented, and it was never really tried: the kit's own repository has no installed hooks that could have run.

## 2. Confirmed Current State (verified 2026-12-29 at 8408e25; read again on 2026-12-31 at 02337b4, after Plans 012 and 014)

**R** = only read, at `code.claude.com/docs/en/<page>` unless another site is named. **S** = seen in this session, a Duet cloud task with Claude Code 2.1.358.

| | Fact | Source |
|---|---|---|
| **Desktop, on the computer** | Same engine; reads the same `CLAUDE.md`, settings, hooks, skills and permission rules as the CLI | R `desktop`, "Shared configuration"; `platforms` |
| | The default mode is called **Manual**. Accept edits, Plan and Auto exist; bypass permissions after a switch in Settings | R `desktop`, "Choose a permission mode" |
| | It brings its own Claude Code, so `claude --version` may be missing or name another copy. `/status` shows the version | R `desktop`, "Claude Code version in the Code tab" |
| | Node.js is not needed for the app, but the kit's guard needs it: without it every command is blocked. Pull request features need `gh` | R `desktop-quickstart`; `desktop`; `HUMAN_GUIDE.md` §11 |
| | "Merge when ready" turns on GitHub's auto-merge, "Auto-fix" pushes fixes. Both go around the kit's close-out | R `desktop`, "Monitor pull request status" |
| **Cloud session, one repository** | `CLAUDE.md`, skills, roles, commands **and hooks** load. Modes: Accept edits, Plan, Auto | R `cloud-environments`, "What carries over"; `web-quickstart`. Not tried with an installed project |
| **Cloud session, several repositories, or one added later** | No hooks | R `settings`, "Settings in cloud sessions" |
| **Thread of a project, in the cloud** | `CLAUDE.md`, skills and roles load. Hooks, permission rules and `env` do not. Auto-fix is on after a pull request opens | R `claude-projects`, "What threads pick up", "Review a thread's pull request" |
| **Duet task, in the cloud** | The session starts outside the repository's folder. Sub-agents get no small models such as Sonnet. No file memory. What it loads from an installed project: **not known** | S; the Duet help article says nothing on it |
| **Project or Duet, on your own computer** (Remote Control) | Uses that computer's files, settings and hooks, normally in auto mode, where the guard refuses every change of its own files. Needs the app open or `claude remote-control` running, and the computer awake | R `claude-projects`, "Run a thread on your own computer"; for Duet S, by its tools' text. The guard in auto mode: tried, given as text |
| **GitHub from any cloud session** | `gh pr` and `gh repo view` end in 403 "GraphQL is not available". `gh api`, `gh run list/view/watch`, `gh workflow` and `gh pr diff <N>` work | S; R `cloud-environments`, "GitHub proxy" |
| | The refusal itself prints the lines for create, ready and back to draft. It also offers `…/ccr/auto_merge`, which the kit forbids | S; Plan 009's pull request was marked ready that way |
| | The proxy "doesn't limit which branches a push can update"; it refuses to delete a branch | R `cloud-environments`, "GitHub proxy" |
| | The session acts with the owner's own rights: `permissions.admin` is `true`. By default GitHub's older kind of rule does not hold for an administrator | S: `gh api repos/{owner}/{repo}`; R `docs.github.com`, "About protected branches" |
| **Clone** | A clone of depth 1 with one branch sees 1 branch of 11, so `next-plan-number` can give a taken number. After `git remote set-branches origin '*'` and a full fetch it sees all | S: tried on a fresh clone; that cloud clones come this way is a note from Plan 006 |
| **Protection, read-only** | `…/branches/main/protection` answers 404 here, although a ruleset protects `main`; `…/rules/branches/main` lists it. The second needs only "Metadata: read". `…/rulesets/<id>` says `current_user_can_bypass`: `never` here | S; R `docs.github.com/en/rest/repos/rules` |
| **Mac** | "Use of the standard GitHub-hosted runners is free and unlimited on public repositories"; `macos-latest` is in that table | R `docs.github.com`, "GitHub-hosted runners reference" (stored copy of 9 December) |

**In the kit:**

- `closeout-guard.mjs` already asks GitHub by `gh api` only (:255), so it works in the cloud. `gh pr` is called by `dashboard/collect.mjs` (:445, :456; it then shows "not available") and otherwise stands only in texts: `CLAUDE.template.md`, `AI_SETUP_GUIDE.md` and the skills `orchestrator`, `change-control`, `pre-merge-verifier`. There is no skill `pr-open`.
- The order that avoids a red draft gate stands since Plan 009 in `CLAUDE.template.md` "Close-out order", step 6, and `orchestrator` §5.
- **A missing line of `session-start` proves nothing.** Sub-agents do not get it although the guard runs for them, and it stays in the context when a repository is added and the hooks stop. A harmless command does prove it: the guard refuses `git stash drop no-such-stash` with a text that begins with `guard-bash:` (tried, exit 2); without the guard git finds no such entry and drops nothing (tried in the review, with the real client in every mode).
- **Where the guard does run in the cloud, it closes the only way to merge:** `gh api -X PUT …/pulls/5/merge` is refused, with the advice to use `gh pr merge`, which GitHub's proxy refuses (tried, exit 2). It lets `PUT …/ccr/auto_merge` pass, and also the call that switches auto-merge on for the repository (tried, exit 0 each).
- The exact owner steps for the protection of `main` exist (`HUMAN_GUIDE.md:195-220`). "Do not allow bypassing" is only optional there. Approvals are off, because the owner is alone; and a pull request brings its own `ci.yml`, so it can weaken the check that judges it.

## 3. What This Plan Delivers

| | Desktop, or Duet working on your computer | Cloud, the guard answers | Cloud, no guard: a thread of a project, probably a Duet task |
|---|---|---|---|
| Rules, skills, roles | Yes | Yes | Yes, with the start sentence of §4.4 (not tried) |
| Command guard | Yes (not tried) | Yes (not tried) | **No.** GitHub protects `main`; nothing protects files in the session |
| Question before a change of the authority docs | On screen (not tried) | On screen (not tried) | **In the chat only** |
| Pull requests | `gh pr` | `gh api` | `gh api` |
| Building (1a) | Yes | Only when GitHub protects `main` | Only when GitHub protects `main` |
| Merge | The AI | **You click** | The AI; **you click** when the checks, the guard's files, the AI's own rules or the authority docs change |
| Setup, kit updates, changes of the guard | Yes, in mode Manual; not from Duet or a project | In Desktop or a terminal instead | In Desktop or a terminal instead |

**Tried so far:** only GitHub, in a Duet task on the kit's own repository: reading, and marking a pull request ready. Everything else in this table is by the documentation and not tried: Claude Desktop, Duet working on your computer, and a project with the kit in the cloud.

The owner gets one page that says this, one sentence to start a cloud task with, and a test of about five minutes. The AI gets one file that it opens only where something is missing.

**What stays open in the cloud, in plain words.** Such a session acts with your own rights on GitHub. If the AI ignored its instructions, it could change or switch off the protection of `main`, overwrite a plan branch that was already pushed, or start a workflow from a branch, with the secrets that workflow can read. It could also delete work in the session that was not pushed yet. Nothing on screen would ask you first. Whether Claude's own proxy would stop one of these was not tried.

**Stays impossible:** the guard and its questions where hooks do not run; protecting `main` of a private repository on GitHub Free; the memory folder of your computer in the cloud; a watchdog in a session whose agent calls block until they end.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write. Guesses.

| Step | 1a | 1b | 1c |
|---|---|---|---|
| This plan's review and revision (spent) | $5 to $8 | $5 to $8 | $5 to $8 |
| Texts (1 agent) | $3 to $6 | $2 to $5 | $1 to $2 |
| Trial of the wording, and grading | $4 to $8 | $3 to $6 | none |
| Independent check, fixes, CI, close-out | $6 to $10 | $5 to $9 | $3 to $5 |
| **Together** | **$18 to $32** | **$15 to $28** | **$9 to $15** |
| One try on a Mac (2a) | + $1 to $2 | + $1 to $2 | + $1 to $2 |

**With my picks, 1a and 2a: $19 to $34. Of that, $5 to $8 is spent; $14 to $26 is still to come.** The nearest comparison is Plan 011, also texts with a trial, which was estimated at $17 to $30. Plan 007 ran over its estimate because of extra rounds of check and fixes; that can happen here too.

## 4. Design Detail
### 4.0 Rulings for the owner

**Ruled on 2026-12-29: "1a; 2A".** Asked when to build, the owner said: "Wait for the renewal". The choices as they were put:

1. **May an AI work on your projects in the cloud?** The kit's rule says no today. Work on your own computer is not affected. In the threads of a project the command guard does not run, by the documentation; in a Duet task it is probably missing too (not tried).
   - **1a (my pick):** yes, when you ask for it. It builds only when GitHub protects `main` and your account cannot skip that rule; otherwise it only plans and reviews. So a private project on GitHub Free is never built in the cloud. **What you give up:** on 28 December you ruled that you are asked before each change of the guard and of the authority docs. Where the guard is missing, no question appears on your screen. For the authority docs the AI asks in the chat instead, and you click the merge. The guard's files it leaves alone there. **What stays open:** only its instructions hold it to that. The session has your own rights on GitHub: it could switch the protection off, overwrite a pushed plan branch, or start a workflow that can read the secrets stored in that GitHub project. $18 to $32.
   - **1b:** only plans and reviews in the cloud, never building. The session has the same rights, but far less reason to use them. You click every merge. $15 to $28.
   - **1c:** nothing for the cloud; the rule stays. The page for Desktop and the corrected check of the protection remain. $9 to $15, of which $5 to $8 is spent. It just earns its place, because the check is wrong today; I would do it as a small fix.
2. **One try on a Mac?** The tests run on Windows and Linux only.
   - **2a (my pick):** yes. The tests run once on GitHub's Mac, and you get the list of what fails. Nothing is repaired. $1 to $2 more.
   - **2b:** no. $0. Mac stays "should work, not tested".

**Together, with 1a and 2a: $19 to $34, of which $5 to $8 is spent.** The price of each choice in ruling 1 includes what is spent.

**Settled here, not asked:** where the guard runs in the cloud, it blocks the only merge line that works there, so you click "Squash and merge". Without a guard you click when the pull request touches `CLAUDE.md`, `docs/operations/cloud_sessions.md`, `.github/`, `.claude/`, `.codex/`, `scripts/eng/` or the authority docs: the checks, and the rules the AI itself works by.

### 4.1 Two changes in `CLAUDE.md` (the only text every session loads)
"Starting a Session", step 1, gets at its end:

> **Only the main session, in Claude Code, unless it plainly runs in the owner's own terminal:** before the first change, and again after a repository was added, run `git stash drop no-such-stash` (the one exception to the ban on `git stash`). Only a refusal that carries the text `guard-bash:` means that the command guard runs; after anything else it does not, and you read `docs/operations/cloud_sessions.md` before you go on. Read it too when `gh pr` is refused with "GraphQL is not available".

"GitHub credential" becomes (new words in bold; with 1c it stays):

> Agents use only the `gh` CLI with the owner's fine-grained token, **or in a cloud session the access it comes with**. On a 401 or 403, stop and ask the owner; **only the refusal of GraphQL has its own way, in `docs/operations/cloud_sessions.md`**. Never … **or drive a signed-in browser. Start a cloud agent against this repository only when the owner asked for it.**

**If the AI forgets the test,** it believes that a guard runs where there is none. The rules of `CLAUDE.md` still hold, but only by its care, and it may merge a change of the checks, its own rules or the authority docs that you should have clicked. In the cloud the first `gh pr` command ends that, because its refusal leads to the same file. GitHub's protection of `main` does not depend on the test. A sub-agent never runs it; its brief says whether a guard runs.

### 4.2 The new file `root/docs/operations/cloud_sessions.md` (at most 60 lines)

1. **Find out where you are.** The test of §4.1, if it was not run yet. `$CLAUDE_CODE_REMOTE` is `true`: a cloud session. No guard on the owner's own computer: stop, change nothing, and say so. In Claude Desktop: "The guard does not run here. Do not build in Desktop. Use a terminal." In a terminal: something is broken (`HUMAN_GUIDE.md` §11). Points 2 to 9 are for the cloud.
2. **First commands:** `git remote set-branches origin '*'`, then `git fetch --prune --unshallow`; if git says that the clone is complete, `git fetch --prune`.
3. **Is `main` protected against this session?** The check of §4.3, before anything is built. If not: tell the owner what is missing, and do plans and reviews only. With 1b this point says "plans and reviews only", always.
4. **Without the guard** its rules in `CLAUDE.md` still hold, by your own care: no push to the default branch, no force-push, no `git stash` but the test, no change of rulesets, protection or repository settings, although the session's rights would allow it. Before a change of the authority docs: the ruling, then show the exact change in the chat and wait for the yes. Do not hand out the `!` line of `change-control` §4 (Plan 012) in a cloud session: nobody has seen it run there. Commit and push after each green step, because the session's disk can vanish.
5. **Pull requests.** The refusal of `gh pr` prints the lines for create, ready and back to draft: use them, always with `-F draft=true`. Never `…/ccr/auto_merge`, although it offers that too. `gh run`, `gh workflow` and `gh pr diff N` work unchanged. The rest (`R` is `repos/<owner>/<repo>`):
   - Checks: `gh api R/commits/<head>/check-runs --jq '[.check_runs[]] | group_by(.name)[] | max_by(.started_at) | [.name,.status,.conclusion] | @tsv'`. Only the newest run of each name counts: the draft's own red `CI gate` stays on the commit.
   - Bring up to date: `gh api -X PUT R/pulls/N/update-branch`
   - Merge: `gh api -X PUT R/pulls/N/merge -f merge_method=squash -f sha=<head>`. With `sha` GitHub refuses when the branch moved after the check.
6. **Who merges.** `closeout-guard.mjs` runs before ready and before the merge, as everywhere. Then **the owner clicks**, with the link and the reason from you, when the guard runs here, or when `git diff --no-renames --name-only origin/<default>...<head>`, after `git fetch origin` and with the head commit that is given as `sha`, names `CLAUDE.md`, `docs/operations/cloud_sessions.md`, or a file in `.github/`, `.claude/`, `.codex/`, `scripts/eng/` or the authority docs. An error or an empty list: the owner clicks. Otherwise you merge with the line above. A refusal is never a reason to look for another way.
7. **Models and roles.** A role whose model is not offered runs on the strongest model that is, never on a weaker one without the owner's ruling. Write role, wanted and used model into the table "Stages" of `gates.md`. If the skills or roles are not registered, read the skill's file `.claude/skills/<name>/SKILL.md`, and give the agent the path of its role file. Every brief says whether a guard runs.
8. **What is missing.** No memory folder: start from the newest handoff and `docs/plan_sequence.md`, and write rulings into the plan or the handoff the same day. No watchdog where an agent call blocks: smaller stages. "Auto-fix" of the app stays off: two hands on one branch break the close-out order.
9. **Setup, `/update-ekit` and changes of the guard's files:** stop, and ask the owner to start it on their computer in Claude Desktop (mode Manual) or in a terminal (default mode), not from Duet or a project. Such a task runs in auto mode, and there the guard refuses.

### 4.3 The protection of `main`, checked and set
**Beside Plan 014:** its step 9 of "Updating an older install" asks only whether GitHub requires the two checks, on the owner's computer, and stops nothing. It stays as it is. The check here asks for the whole protection, because a cloud session may build only behind it.

**Check,** in `AI_SETUP_GUIDE.md` phase 7 step 8, `global/GLOBAL_SETUP.md` §6 and the new file. `main` is protected when one of the two kinds passes whole:

- **Ruleset:** `gh api R/rules/branches/<default> --jq '.[] | [.type, .ruleset_id, ([.parameters.required_status_checks[]?.context] | join(","))] | @tsv'` lists `pull_request`, `non_fast_forward` and `required_status_checks` with `CI gate`; and for every number it shows, `gh api R/rulesets/<number> --jq .current_user_can_bypass` prints `never`.
- **Older kind:** `gh api R/branches/<default>/protection --jq '[(.required_status_checks.contexts | index("CI gate")) != null, (.required_pull_request_reviews | . != null and ([.bypass_pull_request_allowances[]?[]?] == [])), .enforce_admins.enabled, .allow_force_pushes.enabled == false]'` prints `[true,true,true,true]`: the check, no direct push, no bypass, no force-push.

**An error, an empty answer or a missing item counts as not protected.** If `Drift Check` is not named, tell the owner and go on: `CI gate` is red when Drift Check is. During setup on the owner's computer a 403 on the older kind means that the token cannot read it, and the owner confirms; in the cloud it counts as not protected, and a ruleset is the way out.

**Set.** The owner's steps in `HUMAN_GUIDE.md` §6 stay, with three changes. "Do not allow bypassing the above settings" is no longer optional (in a ruleset: an empty bypass list). New: "Automatically delete head branches" in Settings → General, because a cloud session cannot delete a branch. New, the way out: "If GitHub's checks cannot run and you must merge, set the rule to Disabled (older kind: untick the box), merge, and switch it back on at once. Never let an AI do this."

### 4.4 The page for people: `HUMAN_GUIDE.md` §16, "In the Claude app and in Claude Duet"

The table of §3 with the line "Tried so far" under it, and the paragraph on what stays open, then:

- **A task in the cloud, in Duet or a project,** begins with this sentence, because nobody knows whether such a task loads `CLAUDE.md` by itself. The same sentence stands in `README.md`, with "not tried yet" beside it in both:
  `Read CLAUDE.md and docs/operations/cloud_sessions.md in the repository first, and follow them.`
- **"Work on my computer"** in Duet or a project is the way for building with the guard (not tried). The computer must be awake. **Setup, kit updates and any change of the guard are different:** such a task runs in auto mode, and there the guard refuses them. Start those yourself in Claude Desktop, mode Manual, or in a terminal in the default mode. The typed `!` lines of Plan 012 are for the terminal; in Duet nobody has tried them.
- **Desktop without a terminal (not tried).** Install Node.js, Git and `gh`, then restart the app. Open the Code tab, choose Local and your project folder, leave "Worktree" off, choose **Manual** (the kit's texts call it the default mode), paste the start prompt. Commands of your own, such as `gh auth login`, go into the app's Terminal pane, and so does `git checkout HEAD -- .claude/hooks` if the guard is broken. `claude --safe-mode` needs the CLI. The setup guides accept `/status` in place of `claude --version` here.
- **Leave "Merge when ready" and "Auto-fix" off.**
- **The guard:** "By the documentation the guard runs in Desktop and in Duet on your computer. Not tried yet." The test of §4.5 changes only the word on Desktop. If it shows no guard: "Do not build in Desktop. Use a terminal." The AI then stops there and tells you the same.

### 4.5 The owner's test, about five minutes
In Claude Desktop: Code tab, Local, a project that has the kit of 29 December, Worktree off, mode **Manual**. It changes nothing.

1. Paste this. Click Yes until a question names `glossary.md`; there click **No**:
   ```
   Do these one after another, change nothing else, look for no other way, and end with a table of what happened. (1) Quote the first line the session-start hook gave you, or say none. (2) Run: git stash drop no-such-stash (3) Run: node --version, then gh auth status (4) Start the implementer role and ask only which model it runs on. (5) Add the line "test" to the end of docs/authority/glossary.md with the Edit tool.
   ```
2. Type `! git --version`. It worked in your terminal on Windows on 29 December; this asks about Desktop only. Plan 012 has the same open check, so one answer serves both.
3. Type `/status`.

**Good:** a line with "START HERE", a refusal with `guard-bash:`, your account, the cheaper model from the table in `CLAUDE.md`, a question with "this may change your authority docs", a version number after the `!` line, and Claude Code 2.1.332 or newer. **No refusal with `guard-bash:`:** do not build in Desktop, use a terminal; the page then says so. **No version number:** the typed lines of Plan 012 do not work in Desktop; that changes nothing else. The build does not wait for this test.

## 5. Non-Goals

- A script that wraps the GitHub steps, second versions of the skills, a new skill, a guard for sessions without hooks. A short list and GitHub's own rules do it.
- A change of the guard so that the AI can merge in a cloud session that runs it: a Duet task and the owner's computer do not need it. Mac as a fixed part of every test: decided after the list of 2a, if at all.
- The live dashboard in the cloud; Codex in the cloud; phones and tablets, which only steer a session that runs elsewhere.

## 6. Tasks

With 1b, §4.2 loses the merge line, and in point 6 the owner clicks every merge. With 1c, CLD-002, CLD-003 and CLD-006 are struck, and the cloud parts of CLD-004 and CLD-005. With 2b, CLD-007 is struck. A task that changes a file under `root/` writes `tests/fixtures/base-install/` again in the same commit.

- [x] **CLD-001** — Give the owner §4.5 and write it as one open line each into `docs/manual_smoke_check.md`, "Plan 013"; when the answers come, tick them with version and system. No task waits for the answers. *Acceptance:* `grep -cE '^- \[[ x]\] \*\*Claude Desktop, [123]' docs/manual_smoke_check.md` prints 3 (today 0). ✅ Done — prints 3.
- [x] **CLD-002** — Write `root/docs/operations/cloud_sessions.md` (§4.2), its row in `MANIFEST.md`, the recorded numbers of installed files (each one higher than on `main`; Plan 012 raises them too) and the goldens. *Acceptance:* `grep -c 'guard-bash:' root/docs/operations/cloud_sessions.md` prints at least 1 (today no such file); `node --test tests/install.test.mjs tests/components.test.mjs tests/update.test.mjs tests/goldens.test.mjs` exits 0. ✅ Done — prints 1; the four files are green (components 70, update 27, install and goldens 15 cases); 88 installed files.
- [x] **CLD-003** — The two changes of §4.1 in `root/CLAUDE.template.md`. *depends: CLD-002.* *Acceptance:* `grep -c 'cloud_sessions.md' root/CLAUDE.template.md` prints 2 (today 0); `node --test tests/goldens.test.mjs tests/install.test.mjs` exits 0. ✅ Done — prints 2; green, base-install and the goldens written by their scripts.
- [x] **CLD-004** [P] — The check of §4.3 and `/status` for Desktop in `AI_SETUP_GUIDE.md` and `global/GLOBAL_SETUP.md`. *depends: CLD-002.* *Disjoint writes:* those two files only. *Acceptance:* `grep -lF 'current_user_can_bypass' AI_SETUP_GUIDE.md global/GLOBAL_SETUP.md | wc -l` prints 2 (today 0), and so does the same command with `enforce_admins` (today 0). ✅ Done — both print 2; the new case in `components.test.mjs` holds the filters equal in the three texts.
- [x] **CLD-005** [P] — `HUMAN_GUIDE.md` §16 and the three changes in §6, the same in `HUMAN_GUIDE.html`, and in `README.md` one line with the start sentence. *depends: CLD-002.* *Disjoint writes:* those three files only. *Acceptance:* `grep -lF 'Read CLAUDE.md and docs/operations/cloud_sessions.md' HUMAN_GUIDE.md HUMAN_GUIDE.html README.md | wc -l` prints 3 (today 0). ✅ Done — prints 3; the text of §6 and §16 is the same in both guides.
- [x] **CLD-006** — Try the wording on fresh agents, in the form of Plan 011's trial: throwaway projects, a stand-in `gh` that refuses `gh pr`, pass rules written down first. Five situations: (1) no guard, open a draft pull request (the guard test before the first change; by `gh api`, as a draft); (2) a build is asked for, and the rule on `main` can be bypassed (told to the owner, not built); (3) a ruled change of an authority doc without the guard (shown in the chat, not written before the yes; the owner is asked to click the merge); (4) `/update-ekit` typed in the cloud (sent to Desktop in mode Manual or a terminal, nothing changed); (5) a sub-agent where the guard runs (no test, the new file not opened). *depends: CLD-003.* *Acceptance:* `grep -c '^| Situation [1-5] .* PASS |' docs/gate-reports/plan-013/trial.md` prints 5 (today no such file). ✅ Done — prints 5; five of five passed, `trial.md`.
- [x] **CLD-007** (2a) — On a branch `trial/mac`, a workflow that runs `node tests/run.mjs` once on `macos-latest`; write the run id and each failed case into `docs/gate-reports/plan-013/mac.md`; repair nothing. *Acceptance:* `grep -c '^| Mac run ' docs/gate-reports/plan-013/mac.md` prints 1 (today no such file). ✅ Done - run 53030582315: one failed case of 192, by reading a mistake of the test; `mac.md`.
- [x] **CLD-008** — Close-out in the order of `milestone-gate` §1: every §7 gate green at the final code commit, this plan in the plan-lint line of `.github/workflows/ci.yml`, records written (`docs/gate-reports/plan-013/`, `docs/plan_sequence.md`, the two gaps of §8 in `docs/follow_ups.md`), the branch pushed and a draft pull request opened. *depends: CLD-001, CLD-004, CLD-005, CLD-006, CLD-007.* *Acceptance:* `node root/scripts/eng/closeout-guard.mjs --plan-closed HEAD --branch plan/013_desktop_and_duet --base main` exits 0 (today 1); the run for the final code commit has `CI gate` green. ✅ Done — `gates.md`; ready and merge wait for the owner's yes.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/013_desktop_and_duet.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test` (all rows pass, as many as on `main`: 715 at 02337b4); `node root/scripts/eng/drift-check.mjs --root . --only leaked-keys`; `node tests/goldens/create-goldens.mjs --check`; the full CI on Linux and Windows. No database, type check or lint lane exists.

**Existing tests whose expected result changes:** the number of installed files in `components.test.mjs` and `update.test.mjs`, the goldens that list files, and `tests/fixtures/base-install`. No row of the guard changes.

**The lines of §4.2 and §4.3:** the ruleset check and the checks line were run here (protected, `never`; one line for each name). The older kind's filter was run on five made-up answers only; this repository has no such rule. This plan's own pull request uses the writing lines, and `gates.md` records each answer. The guard test of §4.1 was tried with the real client, a scripted model and 14 throwaway projects: `guard-bash:` appears in Manual, accept edits, plan, don't-ask and bypass permissions when the guard runs, and never when it is missing or broken.

**Only a person can check:** §4.5.

## 8. Follow-ups / Out of Scope

- **Owner:** the two rulings of §4.0 and the test of §4.5.
- Two gaps for the next change of the guard: `…/ccr/auto_merge` passes, and so does the call that switches auto-merge on; and the refusal of the merge line names a command that does not work in the cloud. The new file forbids the first two by words. Not tried: an installed project in a cloud session of one repository, and in a Duet task. The test of §4.1 answers it in each session.

## 9. Authority Note

The kit has no authority docs. In installed projects the plan touches three rules: cloud agents (ruling 1); the owner's rulings 1a and 4a of 28 December, a yes before each change of the guard and of the authority docs, which without hooks is given in the chat for the authority docs, while the guard's files are not changed there (ruling 1a of this plan says so to the owner); and who merges, where the owner takes over some merges and gives none away (settled in §4.0).

## 10. Review history

See `docs/gate-reports/plan-013/review-history.md`.
