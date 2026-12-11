# Follow-up backlog

The durable record of what {{OWNER_NAME}} still owes the project. Pull request descriptions are the conversation; this
file is the record that survives the merge.

## What goes here (and nothing else)

Add an entry **in the same pull request** for:

- a decision only {{OWNER_NAME}} can make that is still owed (link the decision brief), including a `[PROVISIONAL: …]`
  default accepted during setup and not yet revisited;
- work that is truly impossible in the same pull request because it needs {{OWNER_NAME}} (an account, a dashboard
  setting, a ruling) — plan §8 lists exactly these.

Fixable work is fixed in the same pull request, never parked here: no known limitation, stub or "later" item that an
agent could do. Checks only a human can run go to `docs/manual_smoke_check.md`; "for now, no users" decisions go to
`docs/operations/things_to_do_at_launch.md`.

## Entry fields

`### <ID> — <one-line summary>` (ID: the originating task id plus `-FU-NNN`, or a short stable name), then:
**Source** (plan path and section, pull request #), **Date**, **Status**, **What** needs to happen, **Why** it needs the
owner, **Owner** if known.

Status: `OPEN` · `IN PROGRESS` · `CLOSED` · `SUPERSEDED` · `DEFERRED` (explicitly out of scope for the foreseeable
future, by an owner ruling).

## Closing an entry

Move it from `## Open` to `## Closed` and add a **Resolved by:** line (pull request #, date, one line of what was
done). **Never delete an entry** — the history is the audit trail.

<!--
Example entry:

### ABC-FU-001 — the bulk import endpoint has no rate limit

- **Source:** Plan 014 (`docs/plans/014_bulk_item_import.md` §8), pull request #31. **Date:** 2026-03-04.
  **Status:** OPEN. **Owner:** the owner (decision brief Q3).
- **What:** add a per-user rate limit to `POST /items/bulk`, sized from `docs/authority/registries/bounds.json`.
- **Why it needs the owner:** the limit's value is a product question; decision brief Q3 is waiting on the owner.
-->

---

## Open

_None yet._

## Closed

_None yet._
