---
name: feedback-usage-is-a-constraint
description: "Model usage (tokens) is the scarce resource, not wall-clock time; trade time for tokens when usage is tight, never at the cost of a gate"
metadata:
  type: feedback
---

The binding constraint is the usage limit, not how soon work finishes.

**Why:** the owner's plan has a usage limit per period. Finishing faster has little value when tokens run out before
the work does.

**How to apply:**
- Finish what is in flight before starting anything new; do not start a large build near the limit.
- Keep briefs short and name the exact files and sections to read; give agents only the rulings for their plan.
- Prefer one small fresh agent per stage over one long-lived agent with a huge context.
- Batch cheap-to-defer work (one status-page refresh for several merges).
- Ask the owner for the current usage figure when planning what fits.
- This never relaxes a review or a gate.
