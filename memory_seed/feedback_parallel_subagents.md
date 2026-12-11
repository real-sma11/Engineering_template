---
name: feedback-parallel-subagents
description: "Spread build work across parallel sub-agents with disjoint write sets; never one serial builder when the work splits cleanly"
metadata:
  type: feedback
---

Run plan work across as many sub-agents as the write sets allow, in parallel, without hurting the work.

**Why:** a single builder reads the plan, the specs and every file, then runs the suites, all serially. Splitting by
disjoint write sets roughly divides the wall-clock time.

**How to apply:**
- Tag parallel-safe tasks `[P]` in §6 with an explicit `Disjoint writes:` line.
- One builder per disjoint write set; each brief states its exclusive set and "another agent edits other files in the
  same worktree; do not touch files outside your set; report, do not fix".
- Shared files (a router, a factory, a barrel export) go to one agent. The verifier and fix passes stay single-agent
  over the whole diff.
- Commit partial work before restructuring a run.
- When usage is tight ([[feedback-usage-is-a-constraint]]), parallelism costs the same tokens; prefer it for time,
  not as an excuse to start more work.
