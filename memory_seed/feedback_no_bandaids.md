---
name: feedback-no-bandaids
description: "Do the real fix (migration, cross-cutting change, real implementation), never a stub plus a follow-up"
metadata:
  type: feedback
---

When a task surfaces an underlying gap — a missing column, missing wiring, an existing bug that affects more than this
plan — do the full fix rather than shipping half of it and deferring the rest.

**Why:** the owner wants fixes, not bandaids. A deferred half leaves the product inconsistent, and deferred items are
rarely cheaper later.

**How to apply:**
- A stub that returns an empty result where the plan asks for real behaviour is not the task done.
- When a fix benefits several paths, fix all of them in one pass.
- If the real fix crosses the plan's declared scope, say so and do it properly (or ask the owner when it changes
  product behaviour); do not quietly defer it.
- If you are about to write "deferred to a follow-up" for something the plan literally requires, stop and deliver it.
