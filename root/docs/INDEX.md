# {{PROJECT_NAME}} — Document index

Which document to load for which task. Consult this before loading documents: load the ones the task needs, in full,
and no others. Load order = precedence order. Documents for milestones that have not started are not loaded.

Risk class key: **A** — touches the product contract or a Class A area ({{CLASS_A_AREAS}}); needs invariant audit,
failure-injection tests and the strongest builder. **B** — ordinary product work; cross-document consistency review.
**C** — tooling, docs and tests only; standard review.

---

## Authority documents (precedence, highest first)

| Level | File | Purpose | When to load | Risk class | Depends on |
|---|---|---|---|---|---|
| 1 | `authority/invariant_registry.json` (+ `.md`) | Machine-checked system law | Through the generated artifacts for all code; the raw JSON in full for registry edits, code-generation and drift-check work | A | Constitution §3 (each entry cites a law) |
| 2 | `authority/system_constitution.md` | Product contract, laws, data ownership, permissions, write path, isolation, AI and outside-app law, failure policy | In full before any Class A plan and before any plan touching data, permissions or the write path; targeted sections otherwise | A | — |
| 3 | `authority/architecture.md` | Scope, components and write ownership, data model, interfaces, providers, environments, security, SLOs, deployment, deferred items | In full when drafting a plan that adds a component, provider, interface or environment; targeted sections otherwise | B | Constitution |
| 4 | `authority/build_sequence.md` | Order of milestones and their gates; grants no scope | At milestone transitions and when choosing the next plan | B | Constitution, architecture |
| — | `authority/glossary.md` | One meaning per term | Whenever writing a plan, spec, screen text or message | C | Constitution §2 |
| — | `authority/README.md` | How the stack works; sign-off log | First session of any new context | C | — |

## Registries (source of truth for generated code)

| File | Generates | Purpose | When to load | Risk class | Depends on |
|---|---|---|---|---|---|
| `authority/invariant_registry.json` | invariant ids, validator metadata | Level-1 law | See above | A | Constitution §3 |
| `authority/registries/error_codes.json` | typed error objects | Every refusal and failure, with status, retriability, user message | Raw JSON only when adding a code (needs a ruling); code imports the generated objects | B | Constitution §10 |
| `authority/registries/bounds.json` | named constants | Every numeric limit and who may raise it | Raw JSON only when adding or changing a bound (needs a ruling); code imports the generated constants | A | Constitution §3, architecture §9 |
| `authority/registries/variable_registry_sources.json` | a reference page at the file's `output_path` (once a generator exists) | Where configurable values may be declared | When adding any configurable value or provider selector | B | Architecture §6 |

The generator script and the generated directory are named in `authority/architecture.md` §3.

## Implementation specs (level 5; load only while their area is being built)

<!-- FILL: one row per spec in docs/implementation/, added when the spec is written. Order rows by build-sequence
milestone. "Depends on" names the specs or milestones that must be built first. -->

| Milestone | Spec | Purpose | When to load | Risk class | Depends on | Main code location |
|---|---|---|---|---|---|---|
| | `implementation/<area_name>.md` | | In full at the start of each plan in this area | | | |

See `implementation/README.md` for what a spec contains.

## Working records (not authority; load when the task names them)

| File | Purpose | When to load |
|---|---|---|
| `plans/NNN_*.md` | One plan per piece of work | The active plan, in full |
| `epics/NNN_epic.md` | Task tracking for a plan that needs a separate epic | With its plan |
| `plan_sequence.md` | The ruled order of plans | When choosing the next plan |
| `gate-reports/plan-NNN/` | Gate evidence and review history | At gates and reviews of that plan |
| `follow_ups.md` | Decisions and work still owed | Before drafting a plan; when deferring anything |
| `manual_smoke_check.md` | Checks only a human can run | When deferring an interactive check |
| `operations/things_to_do_at_launch.md` | "For now, no users" decisions and launch prerequisites | When making such a decision; before launch |
| `handoff/NNN_*.md` | State for the next session | At the start of a fresh session (newest first) |
| `archive/*` | Earlier documents replaced during setup or by a later ruling; never law; never edited | Only to trace where an earlier rule or text went |
