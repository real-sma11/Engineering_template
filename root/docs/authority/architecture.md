# {{PROJECT_NAME}} — Architecture

**Status:** DRAFT  <!-- DRAFT until signed off; then SIGNED OFF -->
**Version:** 0.1
**Approved by:** {{OWNER_NAME}}  <!-- filled at sign-off -->
**Date:** {{TODAY}}  <!-- the sign-off date -->
**Authority level:** 3 of 5 (below `system_constitution.md`, above `build_sequence.md`)

---

<!-- How to fill this shell: every "FILL" comment names what goes in the section and which question ids (authority
interview question bank) or repository facts fill it. This document may name technologies, components and paths;
it may not create laws (those go to the constitution) or limits not in registries/bounds.json (cite bounds by
name). Delete this comment at sign-off. -->

## 1. Scope and non-scope

<!-- FILL: what the platform covers (P-02, P-04), expected scale (S-01), whether money is involved (M-01), and an
explicit non-scope list (P-05, P-08). Questions: P-02, P-04, P-05, P-08, S-01, M-01. -->

**In scope:**

**Not in scope:**

**Scale assumed:** <users at launch> / <users in a year>.

## 2. System context

<!-- FILL: one diagram (text or mermaid) and a short paragraph: the users and clients (P-06), the product's
components as one box or a few, every outside service (I-01), and the direction of each data flow. State the
consistency model in one line (C-04: refresh / seconds / live). Questions: P-04, P-06, C-04, I-01. -->

```
<users / clients>  ->  <product>  ->  <outside services>
```

## 3. Components and their single ownership of writes

<!-- FILL: the components (apps, services, packages, jobs) from the repository facts and T-01, each with its
responsibility and the stores it may WRITE. Each store (table group, bucket, queue, cache) has exactly ONE writing
component; others read through it. Name the single write path the constitution §6 requires. Name the code
generator script and the generated-artifacts directory that registries feed. Background jobs (S-07, I-03, M-07) are
components too. Questions: T-01, S-07, I-03, M-07, D-07; repository facts. -->

**Stack:** {{STACK_SUMMARY}}

| Component | Location in repo | Responsibility | Writes (sole owner) | Reads |
|---|---|---|---|---|
| | | | | |

**Single write path:** <component> — every change to canonical state goes through it (constitution §6).

**Registries → code:** generator `<script path>` writes `<generated directory>`; code imports from there only.

## 4. Data model overview

<!-- FILL: the main entities (D-01) and their relationships, which entity carries the tenancy key (constitution §7),
how history/change records are stored (D-07, C-05), plans and subscriptions if any (M-03). Overview only — table
definitions belong in implementation specs and migrations. Database: {{DATABASE}}. Questions: D-01, D-07, C-05, T-03,
M-03. -->

**Database:** {{DATABASE}}

| Entity | Owned by (constitution §4.1) | Tenancy key | Key relationships |
|---|---|---|---|
| | | | |

**Change records:** <how every change is recorded>

**Identifiers:** <id format and who mints ids>

**Schema files:** migrations in `{{MIGRATIONS_DIR}}`; the consolidated setup script `{{DB_SETUP_SCRIPT}}` builds an
empty database and is what CI builds its test database from (CLAUDE.md, Database Migration Workflow). With no SQL
database: "Not applicable — no database". Going without the setup script needs a dated owner ruling here.

## 5. Interfaces

<!-- FILL: the API surface (style, versioning, authentication, the headers or fields every write must carry),
each client (P-06) and how it talks to the API, export (D-06), import (D-08), offline sync (C-06), public API and
outside apps (I-04), outgoing webhooks (I-06). Each refusal returns a code from registries/error_codes.json.
Questions: P-06, C-06, D-06, D-08, I-04, I-06. -->

### 5.1 API

### 5.2 Clients

### 5.3 Import, export and sync

### 5.4 Outside apps and webhooks

## 6. Provider abstraction

<!-- FILL: one row per outside service. Every service is reached through an interface in one place; only the
provider implementation files there may import the provider's SDK; the active provider is chosen at startup by
a selector variable declared in a source listed in registries/variable_registry_sources.json; every service has a
local stand-in so the product runs on a developer's machine with no paid account (T-05). Behaviour when a provider is
unavailable follows constitution §10. Questions: R-01, S-04, I-01, I-02, I-03, M-06, A-01, A-04, T-03, T-04, T-05. -->

| Service | Interface location | Local provider | Production provider(s) | Selector variable | When unavailable |
|---|---|---|---|---|---|
| Database | | | {{DATABASE}} | | |
| Auth | | | | | |
| | | | | | |

**Rules:** consumers use the interface only; SDK imports only inside the interface location; switching provider is a
configuration change with zero consumer code changes; production startup rejects local-only providers.

## 7. Environments

<!-- FILL: the environments (T-06), where each runs ({{HOSTING}}), how configuration and secrets reach each (names
only — never values), data region (D-09), budget assumptions and free-tier limits (T-04; every free-tier limit also
goes on the launch list). Questions: T-02, T-04, T-05, T-06, D-09. -->

| Environment | Runs on | Providers | Who can deploy | Notes |
|---|---|---|---|---|
| local | developer machine | local stand-ins | anyone | |
| production | {{HOSTING}} | | {{OWNER_NAME}} | |

## 8. Security posture

<!-- FILL: authentication method (R-01), how sensitive data is protected (D-03: encryption, redaction from logs,
no secrets in code or documents), who holds secrets (T-07), operator access and its logging (R-07), legal
obligations (C-09), AI data egress (A-05), the main threats and the control for each, and "for now, no users"
relaxations (each also on the launch list). Questions: D-03, D-09, R-01, R-07, S-04, T-07, C-09, A-05. -->

| Threat | Control | Test / evidence |
|---|---|---|
| Cross-customer data access | | |
| Secret leaks into logs or code | | |
| | | |

**Row-level security:** <required on every table (`ENG_DB_REQUIRE_RLS` = `yes`, enforced by the drift check's
`db-rls-coverage`) / not used, because: <the database has none, or the owner's dated ruling and the control that
replaces it>>

## 9. Performance targets (SLOs)

<!-- FILL: measurable targets for the common actions (S-03), background-job delay (S-07), uptime (S-09), worst-case
data loss and restore time (D-10), consistency delay (C-04). Each number is a bound in registries/bounds.json and is
cited here by name; this section says how it is measured. Questions: C-04, S-01, S-03, S-07, S-09, D-10. -->

| Target | Bound name | Measured by |
|---|---|---|
| | | |

## 10. Observability

<!-- FILL: what is logged, measured and traced; that logs never carry secrets or sensitive content; who is alerted
and how (T-09); which alerts exist at launch. Questions: T-09, S-09. -->

## 11. Deployment and release

<!-- FILL: code hosting {{REPO_OWNER}}/{{REPO_NAME}}, default branch {{DEFAULT_BRANCH}}, the required CI checks
{{REQUIRED_CI_CHECKS}} (repository facts: always `Drift Check` and `CI gate`), where it is hosted (T-02), backups
and the worst-case loss (D-10), who deploys production and how (L-02), whether merges deploy automatically, rollback
(L-03), database migration order relative to deploys, the current users posture (L-01), app stores (T-10).
Questions: T-02, T-10, D-10, L-01, L-02, L-03. -->

- **Repository:** {{REPO_OWNER}}/{{REPO_NAME}}, default branch `{{DEFAULT_BRANCH}}`.
- **Required checks before merge:** {{REQUIRED_CI_CHECKS}}.
- **Who deploys production:**
- **Rollback:**
- **Users today:**

## 12. Deliberately deferred

<!-- FILL: everything consciously left for later (P-05, P-08, D-08, I-06, O-05) and every launch prerequisite (L-04),
each with the trigger that brings it back (a milestone, first users, a ruling). Deferred items are not built early.
Questions: P-05, P-08, D-08, I-06, O-05, L-04, T-10. -->

| Item | Why deferred | Comes back when |
|---|---|---|
| | | |

## Change log

| Version | Date | Ruling | Change |
|---|---|---|---|
| 0.1 | {{TODAY}} | — | Shell created from the engineering template |
