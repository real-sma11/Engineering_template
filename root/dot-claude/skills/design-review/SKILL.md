---
name: design-review
description: >-
  Load when running or taking part in a design-review round on a plan before any code is written — the two lenses
  (design; security / authority / tests) and their briefs, what counts as a finding (claim + file:line evidence +
  severity blocker / major / minor + exact fix), refute-don't-confirm, saving findings to a file as you go, the fix
  pass, the single fix-check, the two-round budget and where review history lives. Triggers: "review the plan",
  "design review round", "fold the findings", "fix-check", "is the review finished". Do NOT load for reviewing
  finished code before merge (pre-merge-verifier), writing or revising the plan text (plan-authoring), or the
  close-out of a built plan (milestone-gate).
---

# Design review

A plan is reviewed against the code as it is, before anyone builds it. The reviewers' job is to prove the design
wrong. A design that survives is built; what remains is caught by tests written first and by the pre-merge
verifier.

## 1. Which plans, and how many rounds

- Review only the next two or three plans in `docs/plan_sequence.md`. Plans further back stay frozen: the code they
  cite changes as earlier plans merge.
- **At most two full rounds per plan** (one more for a plan that already had two or more).
- The review is **finished** when a full round finds no blocker and no major, or when the last allowed round is
  done. Every remaining finding of that round, blockers and majors included, is fixed in one last revision.
- No final owner approval of a reviewed plan. It goes to build. Questions only the owner can answer go to the owner
  as decision briefs, at any point.

## 2. The round

1. **Freeze the input.** Record the plan's commit and the `{{DEFAULT_BRANCH}}` commit the review reads.
2. **Launch two reviewers side by side**, each in its own worktree or under a total ban on git state commands:
   - **Design lens** — the `design-reviewer` agent (the one high-effort role). Does the design work against the
     code as it is? Wrong file:line claims, missing callers, broken data flow, edge cases, concurrency, migrations,
     a simpler design with the same guarantees, tasks whose acceptance cannot fail.
   - **Security / authority / tests lens** — the `reviewer` agent. Permission and isolation checks, secrets,
     fail-closed behaviour, audit records; conflicts with `docs/authority/` and the invariant registry; hardcoded
     registry values; whether §6 and §7 actually test every invariant, error code and bound; red-first ordering.
3. **Each brief** (from `docs/templates/verifier_brief.md`) names: the plan file, the commits, the lens, the skills
   (`design-review`, `validation-and-qa`, plus domain skills), the findings file path, the format below, and "do not
   edit any repository file".
4. **Watchdog** on each reviewer (see `orchestrator`).
5. **Merge the two findings files** into `docs/gate-reports/plan-NNN/review-history.md` under "Round N".

## 3. What a finding is

```
### F-<round>-<n> — <one-line claim>        [blocker | major | minor]
Evidence: <file:line at <sha>, or the command and its output>
Failure scenario: <what goes wrong, for whom, when>
Fix: <the exact change to the plan>
```

- **Refute, don't confirm.** Start from "this is wrong" and look for the input, caller or state that breaks it. A
  review that only agrees has not been done.
- **Evidence or nothing.** A claim without a file:line or a reproducible command is a suspicion, not a finding.
  Say "not checked" instead.
- **Severity:** *blocker* — the plan as written breaks the product contract, loses data, opens a security hole, or
  cannot be built; *major* — a feature or guarantee the plan promises would not hold, or a task's acceptance cannot
  fail; *minor* — wording, a wrong reference, a missing small test. All three get fixed.
- **Rulings are not findings.** A product, pricing or authority question is reported as "needs the owner", with the
  options you see. Reviewers never decide it.
- **Save as you go.** The findings file has a `PROGRESS:` line at the top and is written after each finding, so a
  cut-off run still leaves its work.

## 4. The fix pass

1. A planner or fixer agent revises the plan (`plan-authoring` §6 revision rules): fix every finding, simplify
   machinery, never cut a feature or a security property, fix the class not the example.
2. For each finding it writes a disposition in the review history: fixed (where), or rejected with file:line proof
   that the finding is wrong.
3. Code-only fixes become explicit §6 tasks.
4. It re-reads its own edits before handing back.

## 5. The fix-check (one per revision)

- One reviewer reads only the changed sections and the round's dispositions. It checks that each fix is correct and
  complete and introduced nothing new.
- A second fix-check runs only if the first found a blocker or major.
- If a full round is still allowed and the fix-check found something serious, run the next full round. Otherwise
  the plan goes to build.

## 6. Records

- `docs/gate-reports/plan-NNN/review-history.md`: rounds, findings, dispositions, fix-check results, what was
  simplified. Never in the plan; the plan keeps one pointer line.
- The commit at which the review finished (after the last fix-check), as the last line of the review history. The
  verifier's brief names it, and the verifier compares the plan with it.
- Owner questions raised: in the plan as markers and in the orchestrator's decision brief.

## Common mistakes

- **Rounds without end.** Plans reviewed until a round came back empty ran eight or nine rounds; the late rounds
  found small things a running test would catch cheaper. Two rounds, then build.
- **Fixes that add mechanism.** One round found most of the previous round's fixes wrong or partial: they added
  guards, treated examples not causes, and rested on untested assumptions about outside tools. Simplify; probe.
- **Reviewing from the plan's own description of the code.** Read the code at the frozen commit.
- **Reviewers editing the plan.** Reviewers write only their findings file. The fixer edits.
- **Accepting minors.** Every finding is fixed; "accepted residual" is not a disposition.
- **One reviewer per round.** Two lenses side by side in one round find more than one lens across two rounds.
