---
name: feedback-decision-briefs
description: "Ask the owner with a mini-brief per question (plain context, options, recommendation), one group at a time; never a bare list of IDs"
metadata:
  type: feedback
---

When the owner must rule, give each question a short brief: what they need to know (what the thing is, what happens
today, what each choice changes for users), the options, and your recommendation with its reason. Work through a list
group by group, then stop and wait for a plain-text answer. A single weighty escalation (an authority conflict) gets
a fuller brief: summary, why it came up, options, the authority text quoted, the code facts, the recommendation.

**Why:** a one-line list of question IDs with recommendations does not give a non-engineer enough to decide; a long
formal brief per item is more than they want. They rule quickly when the evidence is verified and the effect is
explained.

**How to apply:**
- Research each item before writing; quote authority documents and code from the real files, not from an agent's
  summary.
- Decision criteria the owner uses: correct, efficient, achieves the product's purpose. How much code changes is not
  a criterion.
- Record each ruling the same day: in the plan it affects, and as a memory file.
- Use `docs/templates/decision_brief.md` and the `decision-briefs` skill.
