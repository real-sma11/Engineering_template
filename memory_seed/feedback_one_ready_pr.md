---
name: feedback-one-ready-pr
description: "Only one pull request is ready at a time; others stay drafts; bring the next draft up to date with the default branch before marking it ready"
metadata:
  type: feedback
---

Only one pull request in the repository is marked ready at any moment. Every other pull request stays a draft
(drafts run only the light checks). After the ready one merges, bring the next draft up to date with the default
branch while it is still a draft, let its draft run register, then mark it ready.

**Why:** with "require branches to be up to date" on, every ready pull request left waiting re-runs its full CI after
each merge. Serialising "ready" gives exactly one full CI run per pull request, against the code it merges into.

**How to apply:**
- Queue order follows `docs/plan_sequence.md`.
- Nothing is committed after the CI run the merge relies on.
- Work on other drafts continues in parallel; only "ready" is serial.
