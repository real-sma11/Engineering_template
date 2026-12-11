# {{PROJECT_NAME}} — the authority stack

The documents in this folder are the law of the project. Code, plans and specs follow them; they do not follow code.
They are written once through the authority interview, signed off by {{OWNER_NAME}}, and then read-only.

## The five levels (precedence, highest first)

| Level | File | What it is | What belongs here | What does NOT belong here |
|---|---|---|---|---|
| 1 | `invariant_registry.json` (+ `invariant_registry.md`) | Machine-checked system law | Rules a machine can check every time, each with where it is enforced and which tests prove it | Wording, process, preferences, anything not testable |
| 2 | `system_constitution.md` | The product's laws and non-negotiables | Product contract, numbered laws, data ownership, roles and permissions, write-path law, isolation, AI and outside-app law, failure policy | Technology choices, component names, file paths, phase order |
| 3 | `architecture.md` | Scope and structure of the platform | Scope / non-scope, components and who writes what, data model overview, interfaces, providers, environments, security, performance targets, deployment, deferred items | New laws (they go to level 2), task order (level 4) |
| 4 | `build_sequence.md` | Order of work only | Milestones in order, gates between them, dependencies, what may run in parallel | Any scope: it never grants a feature the levels above do not |
| 5 | `../implementation/*.md` | Per-area blueprints | Schemas, algorithms, error codes and bounds used, acceptance criteria for one area | Laws or limits that are not already in levels 1–3 or the registries |

**Registries** (`registries/*.json`) hold the exact values the levels refer to — error codes, bounds (limits), and the
list of places configurable variables may be declared. A registry entry carries the authority of the document that
introduced it (usually level 2 or 3); a number in a registry outranks the same number written anywhere else.

The glossary (`glossary.md`) defines words; it carries no law of its own, but every document uses its words with its
meanings.

## Conflict rule

If two documents disagree, the higher level wins — but nobody silently applies that. When an agent finds a conflict
(between two documents, or between code and a document):

1. Stop the affected work.
2. Describe the conflict to the owner as a decision brief: both texts quoted, where each lives, options,
   recommendation.
3. Wait for the owner's ruling. Never assume the code is right and the document wrong, and never edit the document to
   match the code.

## Edit rule

- These files are **read-only** after sign-off. No agent edits them during ordinary work.
- The only way to change one is an **explicit owner ruling** that decides the change. The ruling is itself the
  sign-off for the scoped edit it describes; no second approval is needed.
- The edit is limited to exactly what the ruling decided. The pre-merge verifier compares the diff with the ruling;
  anything beyond it goes back to the owner.
- Every edit appends a line to the document's change log and bumps its version.
- Inventing an invariant, relaxing a bound, or changing a price, plan or permission without a ruling is always wrong.

## How registries feed code

```
docs/authority/invariant_registry.json  ─┐
docs/authority/registries/*.json         ├─> code generator script ─> generated artifacts (constants, types,
                                         ┘                            validators, error objects)
                                                                        │
                                              application code imports ─┘   (never hardcodes the values)
```

- The generator and the generated directory are named in `architecture.md` §3. Generated files are never edited by
  hand; change the registry (with a ruling) and regenerate.
- Code cites an invariant by its id in a comment next to the enforcing line, in one form:
  `// PERM-2: <short rule> (invariant_registry: PERM-2)`. The comment is a citation, not law; only the registry
  defines invariants.
- The drift check (`scripts/eng/drift-check.mjs`) fails when registries and code disagree: a citation of an unknown
  id, an active invariant whose enforcement `match` text is gone or that lists no test, a registry JSON that does not
  parse or lacks its sign-off fields. Checks for stale generated files and hardcoded registry values are added to it
  once the generator exists (`drift-check` skill).
- If a value code needs is not in any registry, ask the owner — do not invent it.

## Summary

| Question | Answer |
|---|---|
| Which document wins? | The higher level. Invariants > constitution > architecture > build sequence > specs. |
| Who may change them? | Only the owner, by an explicit ruling scoped to the change. |
| Where do numbers live? | In `registries/*.json`; code imports generated constants. |
| Where do new invariants come from? | Only from the owner's ruling, recorded in the registry. |
| Found a conflict? | Stop, brief the owner, wait. |
| Unanswered question in a document? | `[NEEDS CLARIFICATION: …]` — blocks any plan that depends on it from starting. |
| Default accepted without a firm view? | `[PROVISIONAL: …]` — usable, revisited before the milestone it names. |

## Sign-off log

Append-only. One row per document per approval (first sign-off and every later ruled edit).

| Document | Version | Approved by | Date | Owner's words | Record |
|---|---|---|---|---|---|
| <!-- FILL at sign-off; see authority_interview FILLING_PROTOCOL §7 --> | | | | | |

A document adopted or merged from an earlier one says so in its row's Record column:
`adopted from <old path> (<date of the old document>); original in docs/archive/` or `merged from <old path>;
original in docs/archive/`, plus the interview-record reference. The signed document is always the kit's filled
shell. An archived document gets no row; its archive note names what replaced it.
