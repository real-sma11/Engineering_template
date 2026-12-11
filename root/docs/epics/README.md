# Epics

An epic tracks a **large effort that spans several waves or plans** — for example the first build of
{{PROJECT_NAME}} from `docs/authority/build_sequence.md`. A normal plan needs no epic: its §6 task list is the tracker.

## Rules

- File name: `NNN_epic.md`, where `NNN` is the number of the plan that owns the effort. Nothing else in the name.
- Template: `docs/templates/epic.md`.
- Write the epic from the spec extraction (`spec-extraction` skill) **before any code**. Every extracted item —
  schema, algorithm, invariant, error code, bound, test — becomes a row with an acceptance criterion that is a
  checkable result.
- Work rows in dependency order. A row is `done` only when its acceptance passes; write the evidence in the row.
- If a later change breaks an earlier row, set it back to `open` and re-verify.
- Do not add rows the extraction did not find; tell {{OWNER_NAME}} and amend the epic on purpose.
- The effort's gate (`milestone-gate` skill) cannot pass while any row is not `done`.
- The epic is committed with the work; git history is the audit trail.
