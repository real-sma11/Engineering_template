---
name: feedback-worktree-hygiene
description: "Builders work in their own worktree; reviewers never run git state commands in a checkout they do not own; never git stash anywhere; remove worktrees safely when done"
metadata:
  type: feedback
---

- Every builder works in its own git worktree on the plan branch, never in the main checkout.
- A reviewer or verifier runs in its own worktree or clone, or runs only read-only git (`show`, `diff`, `log`,
  `status`) in the main checkout.
- Never `git stash` / `stash pop`, in any checkout or worktree: stashes are shared by all worktrees. Commit work in
  progress on a branch instead.
- When a worktree's work has merged: `git worktree remove --force <path>`, `git worktree prune`, delete the branch.

**Why:** a reviewer that reset or checked out a shared checkout loses other agents' uncommitted work. Stale worktrees
fill the disk. On Windows, a recursive shell delete of a worktree can follow a `node_modules` junction into another
checkout and empty it.

**How to apply:** never delete a worktree folder with `rm -rf` (or a recursive PowerShell delete) on Windows; use
`git worktree remove --force`, and for leftovers (a folder left after `git worktree remove`, no longer a worktree)
`cmd /c "rmdir /s /q <path>"`; the command guard refuses a recursive delete of a live worktree. Run git in a worktree
as `git -C <absolute worktree path> …` (in Bash also `cd <path> && git …` in one command; in PowerShell only `git
-C`): the guard blocks a commit, merge or push without a refspec when a `cd` on an earlier line or after `;` leaves
the branch unknown. Give a verifier worktree its own dependency install rather than a link to another checkout's.
