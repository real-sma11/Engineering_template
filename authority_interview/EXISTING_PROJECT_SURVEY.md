# Existing project — the as-built survey

For a project that already has code or documents. The setup AI runs this survey in phase 2 of `AI_SETUP_GUIDE.md`,
before the interview, and writes the result to `docs/gate-reports/authority-setup/as_built_survey.md` in the project.
The interview then confirms what the survey found instead of asking it open (`FILLING_PROTOCOL.md` §0a), and after
sign-off the survey is compared with the signed law (`AI_SETUP_GUIDE.md` phase 4, the conformance gap list).

A greenfield project (no code, no documents) skips this file.

When the owner keeps their own rules documents (`AI_SETUP_GUIDE.md`, "Choosing parts"), do only the documents inventory
(item 8 below), and only for the folder they named: for each file the role it could have (`FILLING_PROTOCOL.md` §0b) and
its place in the order, both proposed for the owner to confirm. Skip the handling column: nothing is adopted, merged or
archived.

## Rules

- **Read-only.** Use read-only commands only: read files, list trees, `git log`, `git ls-files`, search. Never run the
  product, its migrations or its tests against a real database; never install anything.
- **No secrets.** Never copy a secret, key, password, token, connection string or environment value. Record the
  *name* of a setting and the file that reads it, never its value.
- **Evidence for every finding.** Each rule, limit, error code or claim cites `file:line` (or a document name and
  section). A finding without a source is not written down.
- **Found is not law.** The survey records what the code does and what old documents say. Nothing in it becomes
  product law without the owner's yes in the interview.
- **Large codebases.** Split the survey by area (one area per component or top-level folder) and give each area to a
  sub-agent with this file and a write set of one scratch file each; merge their results. Say in the survey's
  "Not read" section exactly which folders or files were not read, and why (size, generated code, vendored code).
  Never present a partial survey as complete.

## What to record

1. **Components and who writes what.** Each deployable part or package: its folder, its job, which data it writes
   (tables, files, queues, outside services). Name any data written by more than one component.
2. **Data model summary.** The main entities, where they are defined (schema, migrations, models) and how they
   relate; how deletion works (hard, soft, retained).
3. **Rules the code already enforces.** Database constraints and triggers, validation schemas, permission checks,
   the paths through which state changes (one write path, or several). One row each, with `file:line` and a
   one-line plain statement of the rule.
4. **Limits found as constants.** Sizes, counts, rates, timeouts, retention periods: name, value, unit,
   `file:line`.
5. **Error codes in use.** Code or name, HTTP status or kind, where defined, where raised.
6. **Outside services and provider seams.** Each outside service, the SDK or client used, the files that import it,
   and whether it sits behind an interface (a seam) or is called directly.
7. **Tests.** The test folders and frameworks, the test commands, what each suite covers (unit, integration, end to
   end) and what has no test.
8. **Documents inventory.** Every existing spec-like document: README sections that state rules or design, product
   requirement documents, architecture notes, decision records (ADRs), API documents, rules or policy files, an
   existing `CLAUDE.md` or other AI-agent instructions. For each:
   - path, title and date (last change from `git log -1 --format=%cs -- <path>` when tracked);
   - the authority level it corresponds to: 1 invariant registry, 2 system constitution, 3 architecture, 4 build
     sequence, 5 implementation spec or registry, or `none` (notes, how-tos);
   - a currency spot-check: three claims from it that can be checked against the code, each `holds` or `stale`,
     with the `file:line` that shows it. The spot-check only classifies the document as current or stale; if the
     owner later adopts or merges it, EVERY factual claim about the code carried into a shell is checked then
     (`FILLING_PROTOCOL.md` §0a).
9. **Contradictions.** Two documents that say different things, or a document that says something the code does
   not do: list each with both sources. These become owner rulings in the interview; the survey never decides.

## Output format

```markdown
# As-built survey — <project name> (<date>)

Scope: <folders read> · Not read: <folders or files, with the reason> · Method: <one agent / per-area agents>

## 1. Components and write ownership
| Component | Folder | Job | Writes |

## 2. Data model
| Entity | Defined in | Relations | Deletion |

## 3. Rules the code enforces
| # | Rule (plain words) | Kind (db constraint / trigger / validation / permission check / write path) | file:line |

## 4. Limits
| Name | Value | Unit | file:line |

## 5. Error codes
| Code | Kind or HTTP status | Defined at | Raised at |

## 6. Outside services
| Service | Client or SDK | Imported in | Behind a seam? |

## 7. Tests
| Suite | Command | Covers | Gaps |

## 8. Documents inventory
| Document | Date | Level (1–5 / none) | Claim 1 | Claim 2 | Claim 3 | Proposed handling (adopt / merge / archive) |

## 9. Contradictions for the owner
| # | Source A says | Source B (document or code) says | Sources |

## 10. Not read
<folders and files not read, and why>
```

The proposed handling in §8 is only a recommendation for the per-document decision brief (`FILLING_PROTOCOL.md`
§0a); the owner decides. Whatever is chosen, the filled kit shell is what is signed and installed, and the original
moves to `docs/archive/`.
