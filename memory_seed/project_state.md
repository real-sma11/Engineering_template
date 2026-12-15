---
name: project-state
description: "Where the project stands: the active plan, the next steps, what waits on the owner; points to the newest handoff"
metadata:
  type: project
---

<!-- SETUP: fill after the first session; the orchestrator keeps this current. Keep it short: the handoff in
docs/handoff/ holds the detail. -->

- **Default branch tip:** (commit)
- **Active plan:** (none yet)
- **Next in `docs/plan_sequence.md`:** (none yet)
- **Waiting on the owner:** (none)
- **Dashboard:** off — `on` once the owner has said yes to the live dashboard (`scripts/dashboard/README.md`)
- **Newest handoff:** `docs/handoff/` (none yet) — an absolute worktree path, plus its branch, while the handoff is
  not yet on the default branch

**Why:** a new session needs one place that says where to start. This file is that place; there is no second
pointer file.

**How to apply:** read this, then the handoff it names. Update it at every merge and every handoff (the `handoff`
skill).
