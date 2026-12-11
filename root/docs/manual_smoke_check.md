# Manual smoke checks

Checks that **cannot** run inside a non-interactive AI session: a real device, a real browser on a real account, a
hosting or provider dashboard, a production sign-in, a payment in a test mode, a DNS change. The orchestrator runs
everything it can itself (a local stack, read-only queries); only what truly needs a human goes here.

## Rules

- When a plan or pull request defers such a check, add an entry under `## Pending` **in the same pull request**,
  and mention it in the pull request description.
- Copy the procedure exactly, step by step, with the exact commands, URLs (placeholders for secrets) and clicks. Do
  not paraphrase: {{OWNER_NAME}} follows it literally.
- When {{OWNER_NAME}} reports a check done, move the entry to `## Completed`, tick it, and add a **Result:** line with
  the date and notes. **Never delete an entry** — the history is the audit trail.
- A check that also waits on an owner decision goes in `docs/follow_ups.md` too; that cross-reference is intended.

## Entry fields

`### <ID> (Plan NNN) — <one-line summary>` (ID: the originating task id), then: **Queued** (date), **Plan / PR**
(plan path, pull request #), **Why deferred** (what only a human can do here), **Procedure** (numbered steps),
**Acceptance** (what the human must see for it to pass).

<!--
Example entry:

### ABC-012 (Plan 014) — the reset-password e-mail arrives and its link works on a phone

- **Queued:** 2026-03-04
- **Plan / PR:** `docs/plans/014_password_reset.md` (ABC-012), pull request #31.
- **Why deferred:** needs a real inbox and a real phone; the test suite uses a fake mail provider.
- **Procedure:**
  1. On the staging site, choose "Forgot password" and enter your own test address.
  2. Open the e-mail on a phone within 10 minutes and tap the link.
  3. Set a new password and sign in with it.
- **Acceptance:** the e-mail arrives within 2 minutes, the link opens the reset page on the phone, and the new
  password signs you in.
-->

---

## Pending

_None yet._

## Completed

_None yet._
