<!--
EPIC TEMPLATE. Use ONLY for a large effort that spans several waves or several plans (for example the first build of
the product from docs/authority/build_sequence.md). A normal plan does not need an epic: its §6 task list is the
tracker. Copy to docs/epics/NNN_epic.md, where NNN is the number of the plan that owns the effort.

Rules:
- Write the epic before any code. Every item the spec extraction found (schema, algorithm, invariant, error code,
  bound, test) becomes one row with an acceptance criterion that is a checkable result.
- Work rows in dependency order. Tick a row (Status `done`) only when its acceptance passes, with the evidence.
- If a later row breaks an earlier one, set the earlier row back to `open` and re-verify.
- Do not add rows during the build that the extraction did not find; tell the owner and amend the epic on purpose.
- The effort's gate cannot pass with any row not `done`.
-->

# Epic NNN: <name of the effort>

**Owning plan:** `docs/plans/NNN_descriptive_name.md`
**Created:** {{TODAY}}
**Governing documents:** <paths and sections, e.g. `docs/authority/build_sequence.md` §2 (stage 1)>
**Task ID prefix:** `<PREFIX>-NNN`
**Waves:** <count> — <one line per wave: what it delivers and its branch>

---

## Status legend

`open` (not started) · `in progress` · `done` (acceptance passed; evidence in the Notes column) · `blocked` (name
what blocks it) · `dropped` (owner ruling, date).

## Wave 1 — <what it delivers>

| ID | Description | Acceptance | Depends on | Status | Notes / evidence |
|---|---|---|---|---|---|
| <PREFIX>-001 | <imperative change, naming files> | <command and expected result> | — | open | |
| <PREFIX>-002 | <imperative change> | <checkable result> | <PREFIX>-001 | open | |

<!-- Example row:
| ABC-004 | Create the `items` table in `db/migrations/004_items.sql` | migration applies to an empty database; `items.test.ts` "table exists" passes | ABC-001 | done | 2026-03-04, 12/12 tests pass at a1b2c3d |
-->

## Wave 2 — <what it delivers>

| ID | Description | Acceptance | Depends on | Status | Notes / evidence |
|---|---|---|---|---|---|
| <PREFIX>-0NN | | | | open | |

## Gate

| Gate | Command | Result | Commit |
|---|---|---|---|
| Build | `{{BUILD_CMD}}` | | |
| Tests | `{{TEST_CMD}}` | | |
| Type check | `{{TYPECHECK_CMD}}` | | |
| Drift check | `node scripts/eng/drift-check.mjs` | | |

The gate passes when every row above is `done` and every gate is green at the same commit. Record the full gate in
`docs/gate-reports/plan-NNN/gates.md`.
