# {{PROJECT_NAME}} — Build Sequence

**Status:** DRAFT  <!-- DRAFT until signed off; then SIGNED OFF -->
**Version:** 0.1
**Approved by:** {{OWNER_NAME}}  <!-- filled at sign-off -->
**Date:** {{TODAY}}  <!-- the sign-off date -->
**Authority level:** 4 of 5 (below `architecture.md`, above implementation specs)

---

> **Sequencing only — this document grants no scope.** It orders work that the invariant registry, the constitution
> and the architecture already authorise. A milestone listed here does not make a feature in scope; a feature absent
> from the levels above is not built because it appears here.

<!-- How to fill this shell: FILL comments name the content and the question ids (authority interview question
bank) that fill it. Delete this comment at sign-off. -->

## 1. Purpose

This document fixes the order of milestones, what each must prove before the next starts, and what may run in
parallel. Plans (`docs/plans/NNN_*.md`) are drafted in this order; `docs/plan_sequence.md` records the ruled order of
individual plans within a milestone.

## 2. Milestones in order

<!-- FILL: milestone 0 is always "authority freeze and generated registries" (registries, code generator, drift
check, CI gates green with real commands and a first real test, the database setup script if there is a database).
Milestone 1 is the smallest showable product (O-01). Then the order from O-02, the launch milestone (L-01, L-04),
and post-launch milestones (O-05). For each: goal in one line, the capabilities, the Class A areas it touches ({{CLASS_A_AREAS}}), the invariants it must move from `planned` to
`active`, and the implementation specs it needs. What would show that the product worked (P-10) goes with the milestone
that can show it. Questions: O-01, O-02, O-05, L-01, L-04, S-01, P-04, P-06, P-10, D-08;
repository facts (what already exists). -->

| # | Milestone | Delivers | Class A areas touched | Invariants made active | Specs needed |
|---|---|---|---|---|---|
| 0 | Authority freeze | Registries, code generator, generated artifacts, drift check, CI gates with real commands, the test runner and first tests, the consolidated database setup script and the integration job that builds from it (if there is a database) | — | — | — |
| 1 | <first showable version> | | | | |
| 2 | | | | | |
| L | Launch readiness | Every item on `docs/operations/things_to_do_at_launch.md` done | | | |

## 3. Gates (what each milestone must prove)

<!-- FILL: per milestone, the checkable proof required before the next starts (O-03). Every gate includes: all plans
of the milestone merged with their tasks ticked; build, tests, type check and drift check green; every invariant the
milestone made active has an enforcement surface and a passing test; every error code it emits has a test; every
bound it uses has an at-limit and over-limit test. Class A milestones add: replay or state-reconstruction tests
where the write path keeps change records, failure-injection tests, and a security review of the touched area. Add
what the owner personally wants to see (a demo, a record). Questions: O-01, O-03, C-07. -->

| Milestone | Gate (all must pass) | Evidence recorded in |
|---|---|---|
| 0 | Generated artifacts match registries; drift check green with `--strict` (no setup placeholder left in CI, every CI job under the gate, the setup script mirroring the migrations); CI required checks {{REQUIRED_CI_CHECKS}} green on a run whose printed test count is above zero | `docs/gate-reports/` |
| 1 | | |

## 4. Dependencies

<!-- FILL: which milestone or spec depends on which (O-02). Foundations first: data model and write path before
features; permissions before sharing; billing before paid limits. Write it as a list or a small diagram; no cycles.
Questions: O-02. -->

```
0 -> 1 -> 2 -> ... -> L
```

## 5. Parallel work

<!-- FILL: which milestones or areas may be worked on at the same time and the limit on work in flight (O-07). Two
pieces of work may run in parallel only if they write disjoint files and neither depends on the other's result.
Only one pull request is marked ready to merge at a time. Questions: O-07. -->

## 6. Hard blockers

<!-- FILL: conditions that stop work regardless of order: fixed dates and outside dependencies (O-04); "no Class A
work before its invariants are in the registry"; "no feature on an area whose spec is missing"; "no plan IN
PROGRESS with an open NEEDS CLARIFICATION marker". Questions: O-04, C-07. -->

- No plan starts building while it carries an unresolved `[NEEDS CLARIFICATION: …]` marker.
- No Class A work starts before the invariants it touches are in the registry.
- <owner-specific blockers>

## 7. Change procedure

Reordering milestones, adding one or changing a gate needs an explicit owner ruling; the ruling is the sign-off for
that scoped edit. Reordering plans *within* a milestone is recorded in `docs/plan_sequence.md` by the owner's ruling and
does not edit this document.

## Change log

| Version | Date | Ruling | Change |
|---|---|---|---|
| 0.1 | {{TODAY}} | — | Shell created from the engineering template |
