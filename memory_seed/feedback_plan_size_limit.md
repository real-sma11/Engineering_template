---
name: feedback-plan-size-limit
description: "Plans stay at or under 20,000 words and 30 tasks, one area, one pull request; review history lives in gate reports; split before the next review round"
metadata:
  type: feedback
---

A plan file holds at most 20,000 words and 30 tasks (aim for 15–25), covers one area and merges as one pull request.
Review dispositions and revision summaries go in `docs/gate-reports/plan-NNN/review-history.md`, never in the plan.
A plan over a limit is split before its next design review round; each part gets the next free number.

**Why:** much longer plans level off at dozens of findings per review round: an agent cannot keep a document that
long consistent, or review all of it, in one pass.

**How to apply:** check the word and task counts before every review round and in every revision brief. A plan
already being built is exempt until its next design change.
