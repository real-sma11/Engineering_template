# {{PROJECT_NAME}} — Glossary

**Status:** DRAFT  <!-- DRAFT until signed off; then SIGNED OFF -->
**Version:** 0.1
**Approved by:** {{OWNER_NAME}}  <!-- filled at sign-off -->
**Date:** {{TODAY}}  <!-- the sign-off date -->

---

One word per concept, used one way everywhere: documents, code names, screens and messages. The glossary carries no
law; it fixes meanings so the laws are read one way. When a term changes, the change needs an owner ruling (it changes
how every law using it reads).

<!-- FILL: one row per term. Sources: the owner's words for the main things (P-07), the user kinds (P-03), the stored
things (D-01), the roles (R-02), plus every term the constitution and architecture use in a special sense.
"Do not use" lists synonyms that must not appear, so one concept never has two names. Terms the template itself
uses are pre-filled below; keep, reword or delete them. Questions: P-03, P-07, D-01, R-02. -->

## Product terms

| Term | Meaning | Do not use | Defined by |
|---|---|---|---|
| | | | |

## People and roles

| Term | Meaning | Do not use | Defined by |
|---|---|---|---|
| Owner | {{OWNER_NAME}}, the person whose rulings decide product, pricing and authority questions. | | G-01 |
| | | | |

## Engineering terms used in the authority documents

| Term | Meaning |
|---|---|
| Authority document | A file in `docs/authority/`; read-only after sign-off. |
| Invariant | A rule in `invariant_registry.json` that a machine checks every time. |
| Law | A numbered rule in the constitution §3; enforced by invariants or by review. |
| Product contract | The one promise the product must never break: {{PRODUCT_CONTRACT}} |
| Class A | Work touching the product contract or {{CLASS_A_AREAS}}; stronger tests and builder. |
| Bound | A named numeric limit in `registries/bounds.json`. |
| Error code | A named refusal or failure in `registries/error_codes.json`. |
| Provider | An outside service reached through an interface, chosen by a selector variable. |
| Ruling | An explicit decision by the owner; it is the sign-off for the scoped edit it decides. |
| Plan | A numbered work file in `docs/plans/`; one area, one pull request. |
| `[NEEDS CLARIFICATION: …]` | An open question; blocks any plan that depends on it from starting. |
| `[PROVISIONAL: …]` | A default the owner accepted without a firm view; usable, revisited when it says. |

## Change log

| Version | Date | Ruling | Change |
|---|---|---|---|
| 0.1 | {{TODAY}} | — | Shell created from the engineering template |
