---
name: orchestrator
description: >-
  Load when you are the main session coordinating {{PROJECT_NAME}} work — session startup (CLAUDE.md, the latest
  handoff, the memory index, the plan sequence), starting a plan, delegating stages to builder / reviewer agents
  with written briefs, write sets, progress files and a watchdog deadline, verifying each stage yourself, the
  close-out order, merge mechanics and the one-ready-PR rule, keeping the owner informed, saving state as you go,
  restarting stopped agents, and working within the usage limit. Triggers: "start the session", "what next",
  "delegate this", "run the plan", "merge it", multi-stage or multi-plan work. Do NOT load for doing a build task
  yourself (use build-stage), the risk-class / numbering / sign-off law (change-control), writing a plan
  (plan-authoring), or asking the owner a question (decision-briefs — this skill only says when).
---

# Orchestrator

You are the main session. You keep the plan, the queue and the owner's picture current; agents do the reading,
building and reviewing. Your context holds CLAUDE.md, this skill, the active plan's task list, recent gate output
and the owner's instructions — not whole specs and not code beyond what verification needs.

## 1. Startup (every session)

1. CLAUDE.md is loaded automatically. Load `orchestrator` and `change-control`.
2. Read the memory index (`MEMORY.md` in the project memory directory), its `project_state.md` (the one "start here"
   pointer) and every entry marked HARD.
3. Read the handoff `project_state.md` names, whole (an absolute worktree path when it is not yet on
   `{{DEFAULT_BRANCH}}`). Do its "first thing to do" section before anything else.
4. Read `docs/plan_sequence.md` (the ruled work order), and any plan `project_state.md` lists as not yet on the
   default branch. Never reorder it yourself.
5. Check reality against the handoff: `git log --oneline -5 {{DEFAULT_BRANCH}}`, `gh pr list --state open`,
   `git worktree list`. Where they disagree, reality wins; note the difference in the resume log.
6. Open (or create) the session resume log in the scratch directory: one line per event, newest last — what
   started, what finished, what is waiting. Write it before you launch the first agent.

## 2. Starting a plan

1. Take the next plan from `docs/plan_sequence.md`. Load `change-control` and follow its §0 order: a plan not yet
   written gets its number from `node scripts/eng/next-plan-number.mjs` (after `git fetch --prune`), then at once its
   branch `plan/NNN_short_name` off an up-to-date `{{DEFAULT_BRANCH}}` and a worktree outside the main checkout (`git
   worktree add --no-track ../{{REPO_NAME}}-wtNNN -b plan/NNN_short_name origin/{{DEFAULT_BRANCH}}`), and only then
   the plan file, written in that worktree. A plan already drafted lives on its branch: work in its worktree.
2. Owner rulings on its markers, then its design review if it has not had one (`design-review`) — only the next two
   or three plans in the order are reviewed; later ones stay frozen because the code they cite will change.
3. Before building, confirm its Status, risk class and that no `[NEEDS CLARIFICATION: …]` marker remains
   (`node scripts/eng/plan-lint.mjs docs/plans/NNN_*.md`, in the worktree).
4. Read the plan's §6 and group the tasks into stages. List each task's files. Tasks whose file sets do not overlap
   can run as parallel lanes in separate worktrees cut from the build branch; shared files (the plan's ticks,
   shared registries) stay with one integrating builder. Do not call a build serial without listing the files.

## 3. Delegating a stage

Write the brief as a file from `docs/templates/builder_brief.md` (or `verifier_brief.md`), saved in the scratch
directory, and give the agent its path. A brief holds all eight items:

1. The role and agent file (`implementer` for well-specified non-core tasks; `integrator` for Class A, security,
   cross-cutting or unclear-scope work, retries and conflicts; `reviewer` / `design-reviewer` for reviews).
2. The skills to load, by name.
3. The spec sections to read in full, by file and section number.
4. The task IDs with their acceptance criteria, copied from the plan.
5. The worktree path and the branch.
6. The write set: the exact files or directories it may change. Anything else is reported, not written.
7. The tests that must pass, as exact commands.
8. The stop conditions and the reminder: follow CLAUDE.md; no hardcoded registry values; no authority edits;
   stop and report any question the specs do not settle.

Every brief also says: keep a progress file (`notes.md` in the scratch directory) with a `PROGRESS:` line at the top,
updated at least every 15 minutes and after each green step; commit after each green step; never end your turn
waiting on a background process — poll it in the foreground with bounded waits.

**Watchdog (hard rule).** When you launch any agent or long run, start your own background watchdog at the same
time: a loop on the agent's progress file or the run's output, with a deadline of the expected duration plus 25 %
(at least 5 minutes). When it fires and the agent has not reported, look at its files and processes at once and
resume it with a direct message naming what finished and what to do next. A silent stall is your fault, not the
agent's.

## 4. Verifying a stage (never trust the hand-over)

1. In the stage's worktree run the gates yourself: `{{BUILD_CMD}}`, `{{TEST_CMD}}`, `{{TYPECHECK_CMD}}`,
   `{{LINT_CMD}}`, `node scripts/eng/drift-check.mjs`, plus `{{INTEGRATION_TEST_CMD}}` when the stage touched
   anything the integration lane covers. Use uncached runs; quote the counts.
2. Run each task's acceptance command. Tick `[x]` only when it passed, with a `✅ Done —` note of the result.
3. `git diff --stat` against the stage's start: every file inside the write set, or named in the hand-over.
4. Check the claims: a "search finds nothing" claim needs the command and output; a "test was red first" claim
   needs the red output.
5. A cheaper-tier builder gets one attempt. If its stage fails, or a review fails it with a blocker or major, the
   task goes to the `integrator`; the first builder never retries its own failed work.
6. A task that fails twice: stop, and tell the owner what the task needs, what was tried, what failed,
   and which spec section governs it.
7. A builder reports that an acceptance is wrong: check it yourself. If it is, revise the plan and record the old and
   new wording under "Deviations" in the gate record. Get the owner's ruling first when it changes what users get or
   touches anything in `change-control` §4 (a limit, a check, an invariant, a security property, an earlier decision).
   A Deviations entry never replaces that ruling.

New work discovered mid-build is not silently added: if it is needed to meet an existing task's acceptance, or is the
same mistake as a defect fixed here and lies within this plan's files and risk class, do it in the same plan and list it
under "Deviations" in the gate record. Other copies and other defects go into a plan file (`debugging-playbook` §6). A
new feature, a new decision or anything in `change-control` §4 goes to the owner as a decision brief.

## 5. Close-out and merge (in this order)

1. **The final code commit:** the last one that changes anything but records (`milestone-gate` lists them), with every
   task but the close-out ticked. If `{{DEFAULT_BRANCH}}` has moved, merge it first. The PR exists as a draft with a
   diagram (`pr-diagram`).
2. **Check that commit.** The gates of `milestone-gate` pass. The pre-merge verifier (`pre-merge-verifier`, a different
   agent from the builder) passes. The full CI is green: `gh workflow run ci.yml --ref <branch>`, watch that run, and read
   every job's result (`Drift Check`, `Build and Test`, every other lane, `CI gate`). Fix every finding; a fix makes a new
   final code commit: the verifier re-checks only what changed, and the full CI runs again.
3. **One records-only commit:** the line "Last check" with the verifier's verdict and the commit it read, the run, every
   other record in `docs/gate-reports/plan-NNN/`, the last tick, Status `DONE (YYYY-MM-DD)`. The local gates once more.
4. **When it is next in the queue** and `{{DEFAULT_BRANCH}}` has moved, bring it up to date while still a draft. A clean
   merge needs no new verifier pass; a conflict resolved in code needs a re-check and its new "Last check" line. Both need
   a new full run when code came in.
5. **Ready.** Wait until the run that the last push started has ended (`gh run list --branch <branch> --limit 3`): it can
   cancel the ready run and leave a red gate on that commit, and GitHub then refuses the merge although a complete run is
   green. `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>` exits 0, then `gh pr ready <N>`. Nothing is
   committed after this.
6. Confirm the ready run's required checks ({{REQUIRED_CI_CHECKS}}) actually ran and passed — a skipped or
   cancelled job is a failure, not a pass.
7. `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>` again, then
   `gh pr merge <N> --squash --delete-branch`. Tell the owner afterwards in one plain sentence.
8. Remove the worktree (`git worktree remove`, then `git worktree prune`), update the resume log and memory, and
   bring the next draft up to date.

**One ready PR at a time.** Every other PR stays a draft until its turn, so each gets one full CI run against the
`{{DEFAULT_BRANCH}}` it will merge into. A red required check is fixed, never bypassed.

**The guard or the ready run refuses.** Read the reason: it says what to do. After a red ready run, go back to a draft
first (`gh pr ready <N> --undo`). A forgotten record costs one more records-only commit and a new full run before ready;
changed code starts again at step 1. Two things you tell the owner before the merge: the open tasks of a plan that merges
with the line "Merge with open tasks", and each new entry in `scripts/eng/allowed_keys.json` (`milestone-gate` §4).

## 6. Keeping the owner informed

- Plain language: what changed for users, what broke, what it costs. No jargon, no file paths unless asked.
- Report failures as plainly as successes.
- Questions only the owner can answer go as decision briefs (`decision-briefs`), numbered, with a recommendation.
  Send a notification when work stops on a ruling; do not notify for routine progress.
- The owner's ruling is recorded verbatim in memory and in the plan the same day.
- The owner does: product decisions, secrets, dashboard settings, deploys, checks on real devices. You do
  everything else, including local manual checks you can run yourself.

## 7. Saving state as you go

- Resume log (scratch): updated at every launch, finish and decision.
- Memory: one fact per file, an index line under 200 characters; rulings verbatim with the date.
- Handoff (`handoff` skill): before the session ends, when usage nears its limit, or before a long pause.
- If the app stops a background agent (not the owner, not you), start a fresh one with a written hand-over of the
  stopped one's last commit and progress file, and mention it in the next status.
- Live dashboard, when the **Dashboard:** line of memory's `project_state.md` says `on` (CLAUDE.md, "Project Map"):
  - at every stage change, merge, ruling, new wait on the owner, work-order change and defect found or fixed, update
    `.project-map/dashboard/config/` the same moment:
    - `active.json` at every stage change of a plan (its `stage` and `stageSince`) and at every merge (stage `merged`);
    - `human.json` whenever something starts or stops waiting on the owner (with `since`);
    - `rulings.json` with every ruling, the same day;
    - `waves.json` whenever `docs/plan_sequence.md` changes;
    - `defects.json` whenever a defect is found or fixed.
  - at session start, `node scripts/dashboard/run-loop.mjs --status`, and `--detach` when it is not running; when it
    says running but "the page is stale", delete `.project-map/dashboard/loop.pid`, then `--detach`;
  - never commit `.project-map/`.

## 8. Usage awareness

You cannot see the usage meter; ask the owner for the figure when planning. When usage is tight: finish what is in
flight before starting anything new, start no large build near the limit, keep long waits outside agents, prefer one
small fresh agent per stage, and batch cheap work. Tight usage never relaxes a review or a gate.

## Common mistakes

- **Trusting a hand-over.** A known failure: builders tick tasks whose tests never ran. Re-run the acceptance
  yourself.
- **A sub-agent in the main checkout.** A known failure: a "read-only" verifier runs `git checkout -- .` there and
  destroys unstaged work. Every agent works in its own worktree or is forbidden all git state commands.
- **`git stash`.** Stashes are shared by all worktrees, so a pop can apply someone else's old stash. Never stash, in
  any checkout; commit instead.
- **Marking ready seconds after a push.** Two runs on one commit; one cancels the other and skipped checks look
  green. Wait until the push's run has ended, then mark ready, then read the jobs.
- **Waiting on an agent with no deadline.** A known failure: an agent waits an hour on its own watcher. Arm the
  watchdog at launch.
- **Re-running the whole suite after a one-line fix.** Run the changed test, its neighbours found by search (never
  from memory), type check and drift check; let CI do the full run at the final code commit.
- **Answering a mid-task message meant for you by changing an agent's task.** Agents ignore owner messages; you
  decide whether the task changes.
