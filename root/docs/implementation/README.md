# Implementation specs (level 5)

An implementation spec is the engineering blueprint for one area of {{PROJECT_NAME}} (for example "permissions",
"billing", "file import"). It sits at level 5 of the authority stack: it applies the invariant registry, the
constitution and the architecture to one area in enough detail that plans can be written from it without guessing.

## What a spec may and may not do

- **May:** define schemas, algorithms, state machines, API shapes and acceptance criteria for its area; choose among
  options the higher documents leave open; cite invariants, error codes and bounds by id or name.
- **May not:** create an invariant, a law, an error code or a bound that is not already in the registries or higher
  documents. When a spec needs one, it writes `[PROPOSED: <id or name> — <statement or value> — why]` and the item
  goes to the owner as a decision brief. The spec is not used for building until every `PROPOSED` item is ruled on
  and, if accepted, added to the registry (by the owner's ruling) — then the marker is replaced by the id.
- **May not:** contradict a higher document. A conflict is flagged to the owner, never resolved in the spec.

Specs are not read-only like levels 1–4: they are revised as the area is built, through plans. A change that alters a
cited invariant, bound or error code still needs the owner's ruling on the registry first.

## Naming and placement

- File: `docs/implementation/<area_name>.md` (snake_case, one area per file).
- Every spec has a row in `docs/INDEX.md` (milestone, purpose, risk class, depends on, main code location).
- Risk class of the spec = the highest class of the work it governs (A if it touches the product contract or a Class
  A area: {{CLASS_A_AREAS}}).

## Required sections

Plans extract their design and tasks from a spec in seven categories (the `spec-extraction` skill does this
mechanically). A spec therefore has one section per category, after its scope:

```markdown
# <Area name> — implementation spec

**Status:** DRAFT / ACTIVE / SUPERSEDED
**Risk class:** A / B / C — <one line why>
**Milestone:** <build_sequence.md milestone>
**Depends on:** <specs or milestones that must exist first>
**Authority:** <the constitution, architecture and registry sections this spec applies, precisely>

## 1. Scope
What this area covers and explicitly does not. The components (architecture §3) it touches and which of them
writes what.

## 2. Schemas
Every data structure: stored tables or documents (fields, types, keys, tenancy key, indexes), request and response
payloads, events and job payloads, configuration shapes. Validation rules per field.

## 3. Algorithms
Every procedure, decision tree and state machine, as numbered steps. Ordering, concurrency, retries and idempotency
are stated, not implied.

## 4. Invariants touched
Each invariant id this area enforces or relies on, where it is enforced (the planned enforcement surface) and how it
is tested. No new invariants (see "May not").

## 5. Error codes
Each code from registries/error_codes.json this area emits, the exact condition that triggers it, and the response.

## 6. Bounds
Each bound from registries/bounds.json this area uses, where it applies, and the behaviour at the limit and one over.

## 7. Acceptance criteria
Every "must" of this area as a checkable statement. Each becomes a test: unit, integration or end-to-end.

## 8. Failure scenarios
What happens when each dependency fails mid-operation (outside service down, timeout, crash between two steps,
concurrent conflicting change). Required for Class A specs; each becomes a failure-injection test.

## 9. Open questions
`[NEEDS CLARIFICATION: …]` and `[PROPOSED: …]` items. Empty before any plan from this spec starts building.
```

## Seven-category extraction checklist (for the plan author)

- [ ] Every schema has a type, and stored ones a migration task.
- [ ] Every algorithm has a module task whose tests assert each step.
- [ ] Every invariant touched has an enforcement task and a test task.
- [ ] Every error code has a task that triggers it in a test.
- [ ] Every bound is imported from generated code (never typed in) and has at-limit and over-limit tests.
- [ ] Every acceptance criterion has a test.
- [ ] Every failure scenario (Class A) has a failure-injection test.
