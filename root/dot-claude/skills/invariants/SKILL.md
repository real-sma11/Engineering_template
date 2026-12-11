---
name: invariants
description: >-
  MANDATORY for any work touching an invariant of {{PROJECT_NAME}} — citing one in code, adding, moving or
  rewording code that enforces one (a database constraint or trigger, a middleware rejection, a validation rule, an
  assertion), writing its test, editing `docs/authority/invariant_registry.json` under an owner's ruling, or fixing
  a drift-check failure about enforcement links. Covers the registry ↔ code contract (enforcement surfaces matched
  by verbatim text), the citation comment form, the per-change update table, and the rule that an invariant is
  never invented in code. Triggers: "add an invariant", "enforcement link failing", "new constraint / rejection /
  validation rule", "cite the rule". Do NOT load for whether a new invariant is allowed at all (change-control §4 —
  it needs the owner), which test lanes apply (validation-and-qa), or migration mechanics (migration-authoring).
---

# Invariants

An invariant is a rule the system actively refuses to break. The only place invariants are defined is
`docs/authority/invariant_registry.json`, the highest authority document. Code enforces them, cites them and tests
them; code never creates one.

## 1. The registry entry

The fields are defined in `docs/authority/invariant_registry.md` (that page and the JSON are the truth; this skill
follows them):

```json
{
  "id": "ACC-2",
  "category": "access",
  "title": "A member removed from a project loses access at once",
  "statement": "<the rule in normative, testable prose>",
  "rationale": "<why, citing the constitution law L-n and the interview question id>",
  "risk_class": "A | B",
  "source_refs": [{ "doc": "system_constitution.md", "section": "5.3", "law": "L-2" }],
  "enforcement_surfaces": [
    { "file": "<path of the file that enforces it>",
      "kind": "db_constraint | db_trigger | middleware | schema_validation | core_assert",
      "match": "<text copied verbatim from that file: the error message or the expression>" }
  ],
  "tests": ["<test file path>#<test name>"],
  "status": "planned | active | deprecated"
}
```

- `enforcement_surfaces` links the rule to the code by **verbatim text**: `match` must appear in `file`. A line
  number is never the anchor (it changes on every edit). When several sites share a generic text, choose a longer
  `match` that is unique to the site.
- `status`: `planned` (law declared, enforcement not built; both lists may be empty), `active` (enforced and tested:
  both lists non-empty), `deprecated` (kept for history, never deleted).
- The registry carries `registry_version`, `status` (`draft | signed_off`), `approved_by` and `approved_on`. Template
  examples carry `"_example": true` and are deleted before sign-off.
- Code reads invariants only through the generated artifact; IDs in runtime code are imported and typed, never
  typed as string literals.

## 2. What the drift check enforces

`node scripts/eng/drift-check.mjs` keeps the link honest:

1. **Citations** — every `(invariant_registry: <ID>)` comment in source code names an id that exists in the
   registry (FAIL otherwise); ids are unique.
2. **Link integrity** — every `active` entry has at least one enforcement surface whose `match` is still present in
   its `file`, and lists at least one test (FAIL otherwise; WARN when only some surfaces are broken or a listed test
   file is missing). Move or reword the enforcement and the check names the invariant.
3. **Sign-off** — the registry carries its version and sign-off fields; a `signed_off` registry holds no
   `_example` entry.
4. (If the project adds them) **placement** of a citation next to the enforcing line, and **completeness** —
   enforcement code found by pattern that no registry entry claims. The template does not ship these.

The fix for a failure is to make the registry describe reality, never to delete the entry to silence the check.

## 3. Citing an invariant in code

Directly above the enforcing line, in the file's comment syntax, in this one form:

```
// ACC-2: a removed member loses access at once (invariant_registry: ACC-2).
```

- A citation is a pointer, not law. Never cite an ID the registry does not define.
- Move the comment with the code. A stranded citation fails the check.
- One citation per enforcement site; cite the canonical site, not every repetition.
- Do not edit applied migration files to add comments; annotate the living copy (the consolidated setup file, if
  the project has one) and the source code.

## 4. Testing an invariant

Every non-trivial invariant has a test that **tries to break it** through the real path and asserts the refusal
(the error code, the rejected write, the unchanged state). Prefer the integration lane for rules the database
enforces. A test that only reads the registry proves nothing about enforcement.

## 5. Changes and what they require

| Change | Do |
|---|---|
| Enforcement moves to another file | Update the surface's `file`; keep `match`; move the citation; run the drift check |
| Enforcement message or expression reworded | Update `match` to the new verbatim text in the same PR |
| New enforcement site for an existing invariant | Add a surface entry and a citation; add a test for the new site |
| Enforcement deleted | Stop. Either it is enforced elsewhere (update the surface) or the rule is being removed — that is an authority change for the owner |
| New invariant | Owner's ruling first (`change-control` §4, `decision-briefs`); then the entry, the enforcement, the citation, the generated artifact, the test |
| Statement, risk class or category changed | Authority change: owner's ruling, quoted in the plan's §9 |
| ID renamed | Effectively forbidden: the typed union breaks every consumer — that is the alarm. Owner's ruling and a full sweep |
| A bound an invariant relies on feels too tight | Never raise it. Flag it to the owner |

After any registry edit: regenerate the artifacts, run the drift check and the invariant tests.

## 6. Checklists

**Adding enforcement to an existing rule:** code → citation → surface entry with verbatim `match` → regenerate →
drift check → test that tries to break it.

**Reviewing a PR that adds a constraint, a rejection or a validation rule:** did it add or move enforcement? Then
the registry surface, the citation and the test are in the same PR, or it is a finding.

**A drift-check enforcement failure in a file you touched:** read which invariant and which text; find where the
enforcement went; update the surface; re-run. If the enforcement is genuinely gone, stop and escalate: it may be
an unapproved removal of a rule.

## 7. Hard rules

- Never invent, remove, relax or renumber an invariant on your own judgement.
- Never write enforcement code for a rule that is not in the registry; report the gap instead.
- Never hand-edit generated artifacts.
- When it is unclear whether something is an invariant or an ordinary defensive check, ask.

## Common mistakes

- **Line numbers as the link.** Every unrelated edit broke the registry. Use verbatim text.
- **Rewording an error message without updating `match`.** The drift check fails in CI; update both in one edit.
- **A "reasonable" rule added in code.** It became law nobody approved. Rules start in the registry.
- **Deleting an entry because its check fails.** That silently removes a rule. Find where the enforcement went.
