---
name: feedback-review-budget
description: "Review only the next 2-3 plans; at most two full rounds per plan; one fix-check per revision; no final owner approval of reviewed plans"
metadata:
  type: feedback
---

1. Only the next two or three plans in the work order get design review rounds; plans further back stay frozen.
2. At most two full review rounds per plan. After the last round, every remaining finding (blockers and majors
   included) is fixed in one revision; a finding only code can fix becomes a §6 task.
3. One quick fix-check per revision; a second only if the first found a blocker or a major.
4. Each agent gets only the rulings that name its plan, not the whole history.
5. No final owner approval: a reviewed plan goes straight to build. Real open questions still go to the owner.

**Why:** reviewing far ahead is wasted (the code it cites changes as earlier plans merge), and late rounds find mostly
small issues that tests, CI and the pre-merge verifier catch more cheaply. Plans that are only reviewed never ship.

**How to apply:** pick work by `docs/plan_sequence.md`; build what is ready. "Fix every finding" still holds
([[feedback-fix-every-finding]]).
