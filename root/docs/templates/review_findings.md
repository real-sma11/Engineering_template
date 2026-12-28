<!--
REVIEW FINDINGS TEMPLATE. The file every reviewer writes: design reviewers (both lenses), fix-checkers and the
pre-merge verifier. One file per reviewer per round, e.g.
docs/gate-reports/plan-NNN/design-rounds/r1-design.md or a scratch file for the pre-merge verifier.

Severity:
- blocker — the plan or code is wrong in a way that breaks the product contract, loses data, opens a security hole,
  or makes a stated acceptance impossible.
- major   — a real defect or a missing test/requirement that would ship a bug or let one through.
- minor   — a smaller inaccuracy, unclear text, a weak test that still passes for the right reason.
Every finding is fixed, minor included. A claim without file:line evidence is not a finding.
-->

# Plan NNN — <design review round <k> | fix-check of revision <k> | pre-merge verification> — <lens>

**Reviewer:** <agent role and model> · **Date:** {{TODAY}} · **Against:** plan at `<commit>`, code at `<commit>`

**VERDICT: <PASS | FAIL> — <n> blocker, <n> major, <n> minor**

## Findings

### <B1 | M1 | m1> — <one-line claim> (<blocker | major | minor>)
- **Claim:** <what is wrong, in one or two sentences>.
- **Evidence:** `<path/file.ext:line>` — <what the line says or does>; <command run and its output, if any>.
- **Why it matters:** <the failure a user or the system would see>.
- **Why nothing caught it:** <code findings only: the test, gate or check that should have, and why it did not>.
- **Fix:** <the concrete change to the plan or code; if only code can fix it, the §6 task to add>.

<!-- Example:
### M1 — the new quantity check is bypassed by the bulk endpoint (major)
- **Claim:** §4 adds the minimum to `ItemInput`, but `POST /items/bulk` parses with `BulkItemInput`, which has no minimum.
- **Evidence:** `src/api/schemas.ts:31` declares `BulkItemInput.items[].quantity: number`; plan §4 names only `:14`.
- **Why it matters:** a zero-quantity item still reaches the database through the bulk route.
- **Fix:** §4 also changes `:31`; §6 adds a test "bulk rejects quantity below minimum".
-->

## Checked and sound

<What you examined and found correct, one line each with file:line, so the next round does not repeat it.>

- <area> — <file:line> — sound because <reason>.

## Not checked

<What you did not examine and why (out of time, needs a live system, outside the lens). Never leave this empty
silently: write "Nothing left unchecked within the lens." if true.>
