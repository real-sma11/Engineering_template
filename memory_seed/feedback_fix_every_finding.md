---
name: feedback-fix-every-finding
description: "Every review finding is fixed whatever its severity; no accepted residuals; reject only with file:line proof"
metadata:
  type: feedback
---

Every problem a review or verifier finds is fixed, minor or not. Never label a finding an "accepted residual" and
never stop a verification loop because only minors are left. A finding is rejected only with file:line proof that it
is wrong.

**Why:** the owner cannot judge which minor findings are safe to leave, and minor findings compound. Long review loops
come from reactive patching, not from fixing too much.

**How to apply:**
- Fix minors in the same pass as majors.
- Confirm a finding before fixing it: a finding is a claim until reproduced.
- Design a gate before writing it: list every way it could pass while broken, and prefer a deterministic script over
  trusting an agent's numbers. Write the adversarial tests first.
- For plan design review this works with the review budget ([[feedback-review-budget]]): at most two rounds, then
  every remaining finding fixed in one revision.
