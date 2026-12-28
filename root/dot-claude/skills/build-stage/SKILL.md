---
name: build-stage
description: >-
  Load when you are a builder agent (implementer, integrator or fixer) doing one stage of a plan — reading the
  brief and the named spec sections, working only in your own worktree and write set, writing tests first and
  showing them fail for the stated reason, running the full gates, committing by file name, keeping a progress line
  current every 15 minutes, writing the hand-over file, never ticking a task without its acceptance passing, and the
  stop conditions. Triggers: "you are the implementer", "complete tasks ABC-003..ABC-006", "build stage", "fix these
  findings". Do NOT load for coordinating several stages (orchestrator), reviewing someone else's change
  (pre-merge-verifier), deciding which tests a change needs (validation-and-qa, load it alongside), or the plan's
  close-out gate (milestone-gate).
---

# Build stage

One stage: a set of tasks from one plan, one worktree, one write set, one hand-over.

## 1. Before you change anything

1. Read the brief whole. Note: task IDs and their acceptance commands, the worktree, the branch, the write set,
   the tests that must pass, the stop conditions.
2. Load the skills it names, plus `validation-and-qa`. Read the named spec sections in full (`spec-extraction` §1).
3. `cd` to your worktree. Confirm: `git status` is clean, `git branch --show-current` is the brief's branch,
   `git log -1 --oneline` is the commit you expect. If not, stop and report.
4. Never work in the main checkout. Never run `git checkout`, `reset`, `restore`, `stash`, `clean` or `switch`
   anywhere but your own worktree — and never `stash` at all (stashes are shared across worktrees).
5. Create your progress file (`notes.md` in the scratch directory) with a first line
   `PROGRESS: <time> started <task IDs>`.

## 2. Tests first

For each behaviour change or fix:

1. Write the test that proves the acceptance criterion.
2. Run it on the unchanged code and **see it fail for the stated reason** (the assertion you wrote, not an import
   error or a typo). Paste the failing line into the progress file.
3. Write the code. Run the test again; see it pass.
4. A test that passes before the fix proves nothing. Fix the test until it is red for the right reason.

Find the existing tests that touch the same code by searching for the function, route or file name — never from
memory — and run them too.

## 3. Rules while building

- **Write only inside the write set.** If a file outside it must change, either stop and report, or (if the brief
  allows it) change it and name it in the hand-over.
- **No invented values.** Error codes, limits, types and configurable values come from the generated registry
  artifacts. A value that is not there: check the registry JSON; if absent, stop and report.
- **No authority edits.** Nothing under `docs/authority/` changes without an owner's ruling quoted in the plan.
- **No shortcut paths.** Every write goes through the path the architecture names; no bypassing a check "for now".
- **No stubs or placeholders.** Do the real work; a stub that returns nothing is not the task.
- **A question the specs do not settle** is a stop condition, not a choice for you.

## 4. Gates after every stage

```bash
{{BUILD_CMD}}
{{TYPECHECK_CMD}}
{{LINT_CMD}}
{{TEST_CMD}}
node scripts/eng/drift-check.mjs
{{INTEGRATION_TEST_CMD}}      # when the stage touched data access, migrations, or anything the lane covers
```

- Use uncached runs. Quote the counts the run printed, not "all green".
- A gate result expires when you edit code. Any edit after a run means that run cannot be quoted.
- Heavy suites run one at a time, and only when the brief asks; other agents may share the machine.

## 5. Commits

- After each green step: `git add <file> <file> …` by name (never `git add -A` or `git add .`), then commit with the
  task ID in the message: `ABC-003: <what changed>`.
- Author and committer `{{GIT_USER_NAME}} <{{GIT_USER_EMAIL}}>`. Push to the brief's branch if it says so.
- If `git commit` reports `index.lock`, another process is committing; wait a few seconds and retry.

## 6. Progress and ticks

- Update the `PROGRESS:` line at least every 15 minutes and after each green step: what is done, what is running,
  what is next.
- Never end your turn waiting on a background process. Start long runs detached, then poll their output in the
  foreground with bounded waits until they finish.
- Tick a task `[x]` in the plan only when its acceptance command passed after your last edit; append
  `✅ Done — <result with counts>`. Never tick a task whose test has not run.

## 7. Stop conditions (report, don't push through)

- A test outside your write set fails and the fix would be outside it.
- The spec or brief does not settle a decision, or two documents conflict.
- The work needs an authority edit, a new invariant, a raised bound, or a price or limit change.
- The task turns out to be Class A, security or cross-cutting work and you are the cheaper-tier builder.
- The same failure survives two honest attempts at a root fix.
- A task's acceptance is wrong or cannot be met as written. Never edit its text or its command to fit what you built.
  Report it; the orchestrator decides what the plan says.

## 8. Hand-over

Write it to the scratch directory (never name a file `report*` or `summary*`; use `notes.md` or `findings.md`):

- Commits (hashes and messages).
- Each task: ticked or not; the acceptance command and its result with counts; the red-first output.
- Gates run, with counts. **What you did not run**, plainly.
- Every file changed outside the write set, and why.
- Any claim that something does not exist carries the search command and its output.
- Open questions, each with the options you see.

## Common mistakes

- **Ticking early.** A known failure: a task is ticked whose test never ran. The orchestrator re-runs every acceptance.
- **A red test for the wrong reason.** A test failing on an import error proves nothing about the fix.
- **Tests found from memory.** After reordering checks in a route, the builder ran a remembered list and missed one;
  CI failed a full cycle later. Search for the route or function name.
- **Tests that read real git history.** They fail in a shallow CI clone and after a squash merge. Use fixtures.
- **Platform differences.** A local OS that passes is not the CI runner. Commands that commit in tests set their own
  author identity; paths and line endings are not assumed.
- **Retrying your own failed work as the cheaper tier.** One attempt; a failure goes to the integrator.
