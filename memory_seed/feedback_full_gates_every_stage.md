---
name: feedback-full-gates-every-stage
description: "Every build stage runs the full gates (build, all tests, type check, lint, drift check); the whole suite runs before the pre-merge verifier, not first at close-out"
metadata:
  type: feedback
---

After every build stage the orchestrator itself re-runs the full gates: build, the whole test suite, the type check,
lint and the drift check. Not a subset chosen to save time. The whole suite runs before the pre-merge verifier.

**Why:** tests written by earlier plans that list what exists (every route, every permission read) catch a later plan
only when the whole suite runs. Running it first at close-out turns a small fix into a late, expensive one. A
sub-agent's "all green" is a claim; the orchestrator's own run is the evidence.

**How to apply:**
- Heavy runs one at a time on a shared machine.
- After merging the default branch into a plan branch, re-run the whole suite before CI.
- A small fix after the full gates: test the change itself, and let the final CI run be the full check.
