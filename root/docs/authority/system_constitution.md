# {{PROJECT_NAME}} — System Constitution

**Status:** DRAFT  <!-- DRAFT until signed off; then SIGNED OFF -->
**Version:** 0.1
**Approved by:** {{OWNER_NAME}}  <!-- filled at sign-off -->
**Date:** {{TODAY}}  <!-- the sign-off date -->
**Authority level:** 2 of 5 (below `invariant_registry.json`, above `architecture.md`)

---

<!-- How to fill this shell: every "FILL" comment names what goes in the section and which question ids from the
authority interview's question bank fill it. Replace the comment with the content. A section with no content gets
"Not applicable — <reason>". Unanswered LATER questions stay as [NEEDS CLARIFICATION: ...]. No FILL comment may
remain at sign-off. This document states laws, not technology: no product names of tools, no file paths.
Delete this comment at sign-off. -->

## 1. Purpose and product contract

<!-- FILL: one paragraph on what the product is, for whom (P-02, P-03) and the problem it solves (P-09), then the
product contract as one sentence, then what the product is not (P-05). Questions: P-02, P-03, P-05, P-09, C-01. -->

**{{PROJECT_NAME}}** — {{PROJECT_ONE_LINE}}

**Product contract.** {{PRODUCT_CONTRACT}}

Every change that can break the product contract is Class A work. The Class A areas are: {{CLASS_A_AREAS}}.

**The product is not:**
<!-- FILL: bullet list from P-05. -->

## 2. Definitions

<!-- FILL: the 5–15 terms this document relies on, one line each, identical to glossary.md. The glossary holds the
full list; this section repeats only the terms the laws use. Questions: P-07, D-01, R-02. -->

| Term | Meaning |
|---|---|
| | |

## 3. The laws

<!-- FILL: the numbered non-negotiables, L-1, L-2, ... Each is one or two normative sentences ("must", "never").
Derive them from the product contract, the worst outcomes, the promises about losing work and consistency, the
deny-by-default rule and the speed-versus-correctness tie-break. After each law, list the invariant ids that enforce
it, or "(not machine-checked — enforced by review)". Typically 6–15 laws. Questions: C-01, C-02, C-03, C-04, C-07,
C-08, R-04. -->

- **L-1** — <law>. *Enforced by:* <INVARIANT-ID, ...>
- **L-2** — <law>. *Enforced by:* <...>

**Precedence between laws.**
<!-- FILL: if two laws can conflict, which wins (C-08 gives the default tie-break: correctness over speed). -->

## 4. Data ownership and lifecycle

<!-- FILL: who owns each kind of stored thing (D-02), which data is sensitive and how it is protected in principle
(D-03), what deletion means and for how long things are recoverable (D-04), what happens when an account closes
(D-05), the export guarantee (D-06), legal obligations (C-09), what operators may see (R-07), who pays versus who
owns (M-04), what may be sent to outside AI providers (A-05). Retention numbers live in registries/bounds.json and
are cited by name here. Questions: C-03, C-09, D-02, D-03, D-04, D-05, D-06, R-07, M-04, A-05. -->

### 4.1 Ownership

| Kind of data | Owned by | Notes |
|---|---|---|
| | | |

### 4.2 Sensitive data

### 4.3 Deletion and retention

### 4.4 Account closure

### 4.5 Export

## 5. Identity, roles and permissions

<!-- FILL: how people are identified (R-01, principle only), the user kinds (P-03), the roles (R-02), the permission
matrix (R-03), deny-by-default (R-04), sharing (R-06), operator powers and their logging (R-07, T-07), the
last-owner rule (R-08), how fast revocation applies (R-09), what happens to a departing member's shared data (D-05).
Questions: P-03, R-01 ... R-04, R-06 ... R-09, D-05, M-04, T-07 (separation between customers fills §7). -->

### 5.1 Who the actors are

### 5.2 Roles

### 5.3 Permission matrix

| Action | <role> | <role> | <role> |
|---|---|---|---|
| | | | |

### 5.4 Default rule

### 5.5 Operators (staff)

### 5.6 Ownership changes

## 6. Write-path law (how state may change)

<!-- FILL: the one path every change to stored state must take (D-07: latest-state only, change records, or both);
that every change records who and when (C-05); that every writer — person, background job, AI, outside app —
passes the same validation and permission checks (A-03); offline edits and how they rejoin (C-06), or "no offline".
State which component is the single owner of writes in principle (architecture.md §3 names it). Questions: C-03,
C-05, C-06, D-07, A-03. -->

1. <the single write path>
2. <what every write records>
3. <no other path may change stored state>

## 7. Isolation boundaries (tenancy)

<!-- FILL: the unit of isolation (a person's space, a team, an organisation), the rule that nothing crosses it
except by an explicit share (R-05), and every allowed exception (R-06: invites, public links). Each exception names
its own permission rule. Questions: P-03, R-05, R-06. -->

## 8. AI behaviour law

<!-- OPTIONAL. FILL if A-01 is yes: what AI may do without the user's confirmation (A-02); that every AI-proposed
change is shown before it is applied and applied only on the user's confirmation; that it passes the same checks
as a person's change (A-03); whose account it runs on (A-04); what data may leave to an AI provider (A-05). If A-01
is no, replace the body with: "Not applicable — A-01: no AI features. Adding AI requires an owner ruling that fills
this section first." Questions: A-01 ... A-05. -->

## 9. External apps and integrations law

<!-- OPTIONAL. FILL if I-04 is yes: what outside apps may do (I-05), that they act only within what the user granted,
that the grant is revocable, that they never get operator or admin powers, and that any change to the user's data
needs the user's approval where I-05 says so. If I-04 is no, write "Not applicable — I-04 ..." as in §8.
Questions: I-04, I-05. -->

## 10. Failure and degradation policy

<!-- FILL: what the product does when something fails: a limit is hit (S-06), an outside service is down (I-02:
degrade or stop, per service), a payment fails (M-05), the servers fail badly (D-10), a release goes wrong (L-03).
The universal rules: a failure never leaves a half-applied change; a refusal always names its cause with a code
from registries/error_codes.json and a plain message; no failure path deletes user data. Questions: S-06, I-02,
M-05, D-10, L-03. -->

| Situation | Behaviour | Error code(s) |
|---|---|---|
| | | |

## 11. Change procedure for this document

<!-- FILL: who may rule (G-01, G-02); that only an explicit ruling changes this document and the ruling is the
sign-off for exactly the scoped edit; that prices, plan limits and bounds change only by the authority named in
bounds.json `may_be_raised_by` (S-08, M-02); version rules. Questions: G-01, G-02, S-08, M-02. -->

- Only {{OWNER_NAME}} rules on this document. <delegates, if any>
- An explicit ruling that decides a change is the sign-off for that scoped edit; anything beyond it needs a new ruling.
- Every edit appends a change-log row and bumps the version (minor: clarification or addition; major: a law changed
  or removed).
- A conflict between this document and code or a lower document is reported to the owner, never resolved by an agent.

## Change log

| Version | Date | Ruling | Change |
|---|---|---|---|
| 0.1 | {{TODAY}} | — | Shell created from the engineering template |
