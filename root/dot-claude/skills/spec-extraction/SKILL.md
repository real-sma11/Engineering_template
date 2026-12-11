---
name: spec-extraction
description: >-
  Load when turning a governing document (an implementation spec under docs/implementation/, or an authority
  section) into implementable work — full-file reading first, then the seven-category extraction (schemas,
  algorithms, invariants touched, error codes, bounds, acceptance criteria, failure scenarios) that seeds a plan's §4 Design and §6
  Tasks. Also load when a brief tells you to read spec sections "in full". Triggers: "extract the spec", "what tasks
  does this spec imply", starting a plan from an implementation document. Do NOT load for the plan file's format and
  revision rules (plan-authoring), the invariant registry protocol itself (invariants), migration mechanics
  (migration-authoring), or numbering and sign-off (change-control).
---

# Spec extraction

A spec becomes a plan through a mechanical extraction. Done properly, nothing the spec requires is lost between the
document and the task list, and nothing is invented.

## 1. Full-file reading (hard rule)

Before extracting anything, read the governing document **whole**, start to end, in order.

- Use a plain read of the file (`cat`, or sequential reads with offsets) that together cover every line, in order,
  with no gaps. Only then start analysis.
- These do **not** count as reading: search results, `head` / `tail`, isolated sections, a heading list, another
  agent's summary.
- A brief that names sections ("§5.1–5.3") means: read those sections whole. Targeted search is allowed only after.
- If the document set is larger than fits, still read in full, in order, as far as possible, and say exactly what
  was and was not read. Never pretend a search is a reading.
- Registry JSON files under `docs/authority/registries/` are read raw only when changing codegen or checking drift.
  For implementation, import the generated artifacts (or loader modules) and read those.

## 2. Check the document is ready

1. Look for unresolved proposals or open questions in the spec (a "proposed invariant" block, a
   `[NEEDS CLARIFICATION]`, a "TBD"). If any exist in the part you need, stop and report them: they need the owner.
2. Check the spec against higher authority documents (`docs/INDEX.md` gives precedence). A conflict is flagged to
   the owner, never resolved by you.

## 3. The seven categories

Work through the document once per category. For each item, record the spec section it came from. The seven
categories are the same as the required sections 2–8 of a spec (`docs/implementation/README.md`).

| # | Category | Look for | Becomes |
|---|---|---|---|
| 1 | **Schemas** | Tables, payloads, state objects, config objects | Types / schemas in the package the architecture assigns; a migration task for any table (`migration-authoring`) |
| 2 | **Algorithms** | Numbered procedures, decision trees, state machines | A module whose steps are written as numbered comments from the spec, code under each, a unit test per step |
| 3 | **Invariants touched** | Rule IDs from the invariant registry, "must never", "always" | A wiring task in the path that must enforce it, plus a test that tries to break it (`invariants`). An invariant not in the registry is reported, not created |
| 4 | **Error codes** | Named errors the component returns | Confirm each is in the error-code registry; wire it at the response point; a test that triggers it |
| 5 | **Bounds** | Numeric limits, timeouts, sizes, depths, rates | Confirm each is in the bounds registry; import the generated constant (never a literal); tests at the limit and one over |
| 6 | **Acceptance criteria** | "must", "shall", "required", verification statements | An integration or end-to-end test per criterion |
| 7 | **Failure scenarios** (Class A) | Concurrency, crash, retry, partial failure, replay | A failure-injection or adversarial test per scenario the spec names |

If a needed value is not in any registry: check the registry JSON; if it is there but not generated, the task is
"extend codegen"; if it is nowhere, ask the owner. Never invent a value.

## 4. From extraction to plan

1. §4 Design Detail gets the shapes, algorithms (with their spec numbering), the error codes and bounds by registry
   name.
2. §6 Tasks gets one task per extracted item or a tight group of them, in dependency order, tests first, each with a
   checkable acceptance criterion (`plan-authoring`).
3. §7 Testing lists the lanes the items require (`validation-and-qa`).
4. Keep the extraction table itself in `docs/gate-reports/plan-NNN/extraction.md`, so the review can check that
   every spec item has a task.

## 5. Output checklist

- [ ] The governing sections were read in full; the record says which.
- [ ] Every schema has a type task, and stored ones a migration task.
- [ ] Every algorithm has a module task with the spec's steps as comments and a test per step.
- [ ] Every invariant referenced has wiring and a test; none was invented.
- [ ] Every error code is registered, wired and tested.
- [ ] Every bound is imported from generated artifacts and tested at the boundary.
- [ ] Every acceptance criterion has a test.
- [ ] Class A: every failure scenario the spec names has a failure-injection test.
- [ ] Open questions are written as markers and sent to the owner.

## Common mistakes

- **Extracting from search results.** A known failure: a requirement two paragraphs from the hit is missed and ships missing.
  Read the whole section.
- **A literal where a registry constant exists.** It drifts the next time the registry changes. Import it.
- **Testing the happy path only for a bound.** Test exactly at the limit and one over.
- **Filling a spec gap with a "reasonable" default.** That is inventing a rule. Write a marker and ask.
- **Extraction not kept.** Without the table, a reviewer cannot tell whether a spec item was dropped.
