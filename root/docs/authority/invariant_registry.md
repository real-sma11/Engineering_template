# {{PROJECT_NAME}} — Invariant registry (how to read and change it)

`invariant_registry.json` is level 1 of the authority stack: the rules a machine checks every time. This page explains
its fields and the rules around it. The JSON file is the source of truth; this page carries no law of its own.

## The rule

**Only the registry defines invariants. Code cites the id.**

- No agent creates an invariant in code, in a plan or in a spec. A new invariant needs an owner ruling and a registry
  entry first; the code that enforces it comes after (or in the same pull request, citing the ruling).
- Enforcing code carries a comment with the id next to the enforcing line, in the file's comment syntax:
  `// ISO-1: no cross-customer reads (invariant_registry: ISO-1)`. The comment is a citation; the registry entry is
  the law. If the enforcement moves, the comment moves with it, and the entry's `enforcement_surfaces` is updated in
  the same edit.
- Code that needs the list of ids imports it from the generated artifacts (see `architecture.md` §3), never a
  hand-written copy.

## Top-level fields

| Field | Meaning |
|---|---|
| `_instructions` | Filling notes for the AI. May stay after sign-off. |
| `registry_version` | `MAJOR.MINOR`. Minor: new entry or clarified wording. Major: a statement changed or an entry deprecated. |
| `status` | `draft` until sign-off, then `signed_off`. |
| `approved_by`, `approved_on` | Who signed off this version and when. |
| `categories` | Every category in use, one line each. |
| `invariants` | The entries. |

## Entry fields

| Field | Required | Meaning | Rules |
|---|---|---|---|
| `id` | yes | `<CATEGORY>-<n>`, e.g. `PERM-3` | Unique, never reused, never renumbered. A removed rule is `deprecated`, not deleted. |
| `category` | yes | Short lowercase area name | Must appear in `categories`. |
| `title` | yes | A few words | For tables and comments. |
| `statement` | yes | The rule, normative and testable | Precise enough that a test can fail on a violation. No "should". |
| `rationale` | yes | Why, in plain words | Cites the constitution law (`L-n`) and the interview question id. |
| `risk_class` | yes | `A` or `B` | `A` if it guards the product contract or a Class A area ({{CLASS_A_AREAS}}). |
| `source_refs` | yes | `[{doc, section, law}]` | At least the constitution law it enforces. |
| `enforcement_surfaces` | yes (may be `[]` while `planned`) | `[{file, kind, match}]` | `file`: repository path. `kind`: `db_constraint`, `db_trigger`, `middleware`, `schema_validation`, `core_assert`. `match`: a substring copied verbatim from the file (an error message, a constraint expression, an error-code literal). Never paraphrased. |
| `tests` | yes (may be `[]` while `planned`) | Test paths, optionally `#name` | Each test fails if the rule is broken. Class A entries also need a failure-injection or reconstruction test where applicable. |
| `status` | yes | `planned` / `active` / `deprecated` | `active` needs non-empty `enforcement_surfaces` and `tests`. Every `planned` entry is reached by a milestone in `build_sequence.md`. |
| `_example` | template only | Marks a template example | Delete every `_example` entry before sign-off. |

## How it is checked

The drift check (`scripts/eng/drift-check.mjs`) fails when:

- an `active` entry has no enforcement surface or no test;
- an enforcement surface's `match` text is no longer present in its `file` (the enforcement moved or was reworded —
  update the entry to the new reality, never delete it to silence the check);
- a code comment cites an id that is not in the registry;
- (once the project adds that check) the generated artifacts no longer match the registry;
- an `_example` entry remains after `status` is `signed_off`.

## How it changes

1. Something needs a new or changed invariant → the agent writes a decision brief for the owner (the law it would
   enforce, the proposed statement, the cost of enforcing it).
2. The owner rules. The ruling is the sign-off for exactly that edit.
3. The edit lands in a plan's pull request: the entry, the enforcement, the citation comment and the tests together.
   The pre-merge verifier checks the registry diff matches the ruling.
4. `registry_version` is bumped and the change log in the constitution notes the ruling if a law changed.
