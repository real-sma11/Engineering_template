# Plans

Every piece of work on {{PROJECT_NAME}} is a numbered plan in this folder. One plan becomes one pull request.

## Naming and numbering

- File name: `NNN_descriptive_name.md` — three digits, an underscore, a snake_case description
  (e.g. `014_shared_list_survives_owner_deletion.md`). Numbering starts at `001`.
- The next number is the **highest existing number + 1**, counted across this folder, every local and
  remote-tracking branch, every worktree, and the names of `plan/NNN_*` branches. Always take it with `node scripts/eng/next-plan-number.mjs` (run
  `git fetch --prune` first; `--explain` shows where the highest number was found), never by listing this folder:
  plans drafted in parallel worktrees would otherwise share a number. Create the branch and worktree straight after:
  the branch name reserves the number before the plan file exists.
- Numbers are never reused, even when a plan is deleted, split or superseded.
- A plan split for size becomes two plans with two new numbers; task ids carried over may keep their old prefix.
- The branch is `plan/NNN_short_name`. The plan's tracking lives in its §6; a separate epic
  (`docs/epics/NNN_epic.md`) is only for a large multi-wave effort.

## The template

Copy `docs/templates/plan.md`. Keep its title line, metadata header and the numbered sections 1–9 in order. The
`plan-authoring` skill explains how to fill it; `change-control` explains risk classes and gates.

## Statuses

| Status | Meaning |
|---|---|
| `PROPOSED` | Being drafted or reviewed. Open questions are allowed as `[NEEDS CLARIFICATION: ...]` markers. Name the decision awaited, e.g. `PROPOSED — awaiting owner decision on Path A vs. Path B (§5)`. |
| `IN PROGRESS` | Being built. Every question has a ruling; **no marker may remain** (the plan lint fails). |
| `DONE (YYYY-MM-DD)` | Merged. Every §6 task ticked with its evidence. |
| `SUPERSEDED` | Replaced; name the plan that replaces it. |
| `BLOCKED` | Cannot proceed; name what blocks it. |

## Limits and review

- At most 20,000 words and 30 tasks; one area of the system; one pull request.
- Design review just before building: at most two full rounds, every finding fixed in one revision, one fix-check per
  revision. Review history goes in `docs/gate-reports/plan-NNN/review-history.md`, never in the plan.
- The order plans are built in is `docs/plan_sequence.md`; only {{OWNER_NAME}} reorders it.
- `node scripts/eng/plan-lint.mjs` checks the format, the markers and the `[P]` notes.
