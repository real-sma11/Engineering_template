---
name: feedback-always-checkpoint
description: "Every session runs save-as-you-go: frequent commits in worktrees, progress files for agents, a resume note; the AI cannot see the usage meter"
metadata:
  type: feedback
---

Every working session is safe to cut off at any moment:

1. Builders commit and push in-progress work in their plan worktree after every green step (a branch with no pull
   request costs no CI). An optional checkpoint loop may commit worktrees every few minutes — never the main checkout,
   and only named paths.
2. Every agent brief carries a save-as-you-go clause: reviewers write findings progressively with a `PROGRESS:` line;
   authors save section by section with `TODO` markers; builders keep a resume note.
3. The orchestrator keeps a resume note saying what to restart and in what order, and writes a handoff
   (`docs/handoff/`) before a session ends.

**Why:** a usage limit or crash can stop a session mid-programme, and the AI has no tool that reads the usage meter.

**How to apply:** set this up at session start before launching agents. When the owner reports usage near the limit,
start no new large jobs; let running agents finish with their saves.
