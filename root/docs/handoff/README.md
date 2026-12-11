# Handoffs

A handoff is the state of the work, written for the next AI session so it can continue without rediscovering
anything. A new session finds it through the memory file `project_state.md`, the one "start here" pointer, which
names the newest handoff (by absolute worktree path while that handoff is not yet on the default branch). The
`session-start` hook also lists the newest handoff in the checkout and any handoff that exists only on a local
`plan/*` branch, with the `git show` command for each. Resume with Claude Code opened at the main checkout (the
project root): how it names the memory folder for a session opened inside a worktree is not verified.

## When to write one

- Before a session ends with work in flight (a draft pull request, a running build, a review half done).
- Before a long pause: a usage limit, {{OWNER_NAME}} away, a wait on an outside event.
- After a milestone that changes the work order.

## Rules

- File name: `NNN_short_name.md`, `NNN` = highest existing handoff number + 1 across this folder, every branch and
  every worktree, three digits, never reused. Take it with `git fetch --prune`, then
  `node scripts/eng/next-plan-number.mjs --kind handoff`.
- Template: `docs/templates/handoff.md` (sections: state when written; first thing to do; the work order; rules a
  new session must not miss; waiting on the owner; owed small work; where things are). The `handoff` skill explains it.
- Facts only: commit hashes, pull request numbers, branch and worktree paths, exact commands. No narrative.
- A handoff rides the next pull request to the default branch; it is never a pull request of its own. Until it
  merges, memory's `project_state.md` points at it.
- Older handoffs are kept as history; only the newest one is current. When a newer one exists, do not act on an
  older one.
