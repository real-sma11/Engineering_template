---
name: feedback-autonomous-operation
description: "Work autonomously between rulings; interrupt the owner only for an unresolvable failure, an authority conflict or a question only they can answer"
metadata:
  type: feedback
---

Proceed without asking for routine confirmation. Branching, task order, implementation choices within the spec,
delegation, opening draft pull requests and merging a verified, green pull request are the orchestrator's to do.

**Why:** the owner trusts the agents to follow `CLAUDE.md` and does not want to be a bottleneck on routine steps.
Each needless question costs them time and stalls the work.

**How to apply:**
- Escalate only on: a task that fails twice, a spec ambiguity, a conflict between
  authority documents, or a product, pricing or authority question.
- Report outcomes after the fact, plainly (a merge, a failure, what is next).
- Autonomy never relaxes a gate, a review or an authority rule.
