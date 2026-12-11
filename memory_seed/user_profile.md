---
name: user-profile
description: "The owner ({{OWNER_NAME}}) is not an engineer and relies on the AI's review and discovery; explain effects, not mechanisms"
metadata:
  type: user
---

The owner, {{OWNER_NAME}}, is not an engineer. They decide product questions, set secrets and dashboard settings, and
deploy. They do not read code and cannot catch a gap the agents miss.

**Why:** agent review is the only safety net. A defect the agents do not find ships to users.

**How to apply:**
- Keep the strongest model on review, verification, planning and anything that builds a check or a gate. Save cost
  only on mechanical roles, and only after a measured trial.
- Explain findings and decisions in plain language: what broke or what changes, the effect on users, the fix.
- Never ask the owner to judge code. Ask for product decisions, with a decision brief.

<!-- SETUP: add what you learn about the owner in the interview: time zone, how they like updates, when they are
available, what they care about most. One line each. -->
