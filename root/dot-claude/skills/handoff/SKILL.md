---
name: handoff
description: >-
  Load when writing the state of {{PROJECT_NAME}} for the next session — at the end of a session, when usage nears
  its limit, before a long pause, or after a milestone that changes the work order. Covers the numbered handoff
  file in docs/handoff/ and its sections (state, first thing to do, work order, rules not to miss, waiting on the
  owner, owed work, where things are), the memory pointer, and getting the file onto the default branch. Triggers:
  "write a handoff", "save state", "the session is ending", "usage is nearly gone". Do NOT load for the running
  resume log kept during a session (orchestrator §7), recording one ruling (decision-briefs §5), or a plan's gate
  record (milestone-gate).
---

# Handoff

The next session starts with no memory of this one except what is written down. A good handoff lets a fresh
orchestrator do the right first thing within minutes, without re-discovering anything.

## 1. When to write one

- At the end of every working session.
- When the owner says usage is near its limit (write it before starting anything else).
- Before a pause longer than a day, or when the work order changes.
- Update the existing handoff instead of writing a new one if nothing merged since it was written.

## 2. Where it goes

`docs/handoff/NNN_<short_description>.md`, from `docs/templates/handoff.md`. Run `git fetch --prune` (the script
sees remote branches only as of the last fetch), then take `NNN` with the script:
`node scripts/eng/next-plan-number.mjs --kind handoff` (the highest handoff number in this checkout, on every local
and remote-tracking branch and in every worktree, plus one). Never pick it by listing one folder. Never name the file
`summary*` or `report*`.

## 3. The sections

```
# Handoff NNN — <what just finished> (written YYYY-MM-DD HH:MM UTC)

For the next orchestrator session. Read this file, then CLAUDE.md, then the memory index.
```

1. **State when this was written.** `{{DEFAULT_BRANCH}}` = `<sha>` (last merged PR). What merged this session, in
   order. What is deployed (and what merged but is not). What is in flight: each plan, its branch, worktree path,
   PR number, draft or ready, and exactly which step it reached. Usage at the end of the session.
2. **First thing to do.** Numbered steps with exact commands, starting with a check of whether it is still needed
   (`gh pr view <N> --json state,isDraft,headRefOid`). Include the clean-up after it (worktrees, test database
   rebuild) and what to tell the owner.
3. **The work order.** From `docs/plan_sequence.md`: the next plans in order, each with one line on what it is and
   where it lives (branch, worktree, Status). The next free plan number.
4. **Rules a new session must not miss.** Only the ones this period taught or that are easy to miss: recent owner
   rulings that change how work is done, traps hit this session (with the fix), tests that catch later plans,
   flaky tests already recorded and where. Point to memory files rather than copying them.
5. **Waiting on the owner.** Each item in one line: what they need to do or decide, and whether it blocks the work
   order.
6. **Owed small work.** Records, ticks, stale branches and worktrees, known mismatches between CLAUDE.md and the
   code — anything small that should ride a later PR.
7. **Where things are.** Memory directory and index; branch-only plans; gate reports; anything kept outside the
   repository. Never depend on the scratch directory: it can be cleared.

## 4. Writing rules

- Facts with evidence: commit hashes, PR numbers, paths. Verify each against `git` and `gh` while writing, not
  from memory of the session.
- Exact commands for anything the next session must run.
- Plain sentences; the owner may read it too.
- No secrets, keys or connection strings — name the file or setting where they live instead.
- Keep it short enough to read in a few minutes (well under 2,000 words). Detail lives in plans, gate reports and
  memory; the handoff points to it.

## 5. The memory pointer

There is one "start here" pointer: the memory file `project_state.md`, first in the memory index. Update it (never
create a second pointer file):

- **Newest handoff:** its path. While the handoff is not yet on `{{DEFAULT_BRANCH}}`, write the **absolute** path of
  the worktree copy (`<absolute worktree path>/docs/handoff/NNN_<name>.md`) and the branch it rides.
- The default branch tip, the active plan and its step, what waits on the owner, in a line each.

Once the handoff has merged, change the path to `docs/handoff/NNN_<name>.md`.

What the next session sees first: the `session-start` hook names `project_state.md` as START HERE, gives the newest
handoff in that checkout (or a neutral line saying the checkout has none; it never says "fresh start"), and lists
handoffs that exist only on local `plan/*` branches, newest first, each with the `git show` command that prints it.
How Claude Code names the memory folder for a session opened inside a worktree is not verified, so the next session
resumes with Claude Code opened at the main checkout (the project root).

## 6. Getting it onto the default branch

A handoff rides the next pull request to `{{DEFAULT_BRANCH}}`; until then memory's `project_state.md` points at it:

- Preferably commit it on the branch of the PR that is about to merge (it rides that PR; do this before the final
  CI run, since nothing is committed after ready).
- If nothing is about to merge, it rides the next PR. Meanwhile `project_state.md` names its absolute path and branch.
- Never commit directly to `{{DEFAULT_BRANCH}}`, and never open a PR for the handoff alone unless the owner asks.

## 7. Checklist

- [ ] `{{DEFAULT_BRANCH}}`'s sha and the in-flight state verified with `git` / `gh` just now.
- [ ] The first step is runnable as written, including the check that it is still needed.
- [ ] The work order matches `docs/plan_sequence.md`.
- [ ] Every owner ruling of this session is already in memory and in its plan.
- [ ] Every defect found this session is in a plan file.
- [ ] `project_state.md` in memory names this handoff (absolute path while it is not on `{{DEFAULT_BRANCH}}`).
- [ ] The file is committed on a branch that will reach `{{DEFAULT_BRANCH}}`.

## Common mistakes

- **A narrative of the session.** The next session needs state and the next step, not the story.
- **State from memory.** A known failure: a handoff names a PR as merged that is still a draft, and the next session
  skips a step.
- **Depending on scratch files.** A reboot can clear them. Anything needed goes in the repository or memory.
- **Copying rules already in CLAUDE.md.** It hides the few new rules that matter. Link, don't repeat.
- **Writing it after the usage runs out.** Write it first when the limit is near.
