---
name: drift-check
description: >-
  Load when the drift check fails, when you add a registry, an invariant enforcement site or a plan-format rule, or
  when you want to add a new check — what `scripts/eng/drift-check.mjs` verifies (its eleven shipped checks:
  plan-lint, kit-files, leaked-keys, authority-json, invariants, registry-signoff, placeholders, index-paths, ci-gate,
  db-setup-mirror, db-rls-coverage), the PASS / WARN / FAIL results and exit codes, `--strict`, how to read a failure
  and fix its cause, and how to add a check to the `CHECKS` array. Triggers: "drift-check failed", "drift check is red
  in CI", "kit-files", "a .new file waits", "leaked-keys", "looks like a … key", "add a drift check", "plan-lint error", "ci-gate", "db-setup-mirror",
  "db-rls-coverage". Do NOT load for triage of a failing test or CI job in general (debugging-playbook), which test
  lanes a change needs (validation-and-qa), or the invariant registry protocol (invariants).
---

# Drift check

Documents and code drift apart quietly: a registry edited without regenerating, a plan marked IN PROGRESS with an
open question, a value copied into code that later changes in the registry. The drift check turns each of those
into a failing line. It reads files, and git's history without changing it — fast, no database, no network — and runs
on every PR as part of the required checks ({{REQUIRED_CI_CHECKS}}). One of its checks looks for leaked keys instead (§6).

```bash
node scripts/eng/plan-lint.mjs                          # plan files only (also run by the drift check)
node scripts/eng/plan-lint.mjs docs/plans/NNN_name.md   # one plan
```

## 1. Results, options and exit codes

```bash
node scripts/eng/drift-check.mjs            # all checks
node scripts/eng/drift-check.mjs --strict   # leftover {{PLACEHOLDER}} tokens, FILL and SETUP comments become FAIL
node scripts/eng/drift-check.mjs --quiet    # print only WARN / FAIL lines and the summary
node scripts/eng/drift-check.mjs --only leaked-keys   # one check; one that does not apply here says so and exits 0
```

- Each check prints one line, `PASS <name>`, `WARN <name>` or `FAIL <name>`, then its finding lines indented. The
  last line is `drift-check: PASS n / WARN n / FAIL n` (counts are per check).
- **WARN** — a gap that does not block (a `[P]` tag with no write-set note, a missing test file, a leftover
  placeholder without `--strict`). Resolve it before the plan closes.
- **FAIL** — a divergence that blocks the merge. A check that crashes reports itself as FAIL.
- Exit `0` when no check failed, `1` on any FAIL, `2` on a usage error (an unknown argument, or an
  unknown name after `--only`).
- Run `--strict` once project setup is finished: after that, no placeholder, FILL or SETUP block may remain in
  `CLAUDE.md` or `docs/authority/`.

## 2. What it verifies (the checks the template ships)

| Check | Fails (or warns) when | Usual fix |
|---|---|---|
| **plan-lint** | Runs `scripts/eng/plan-lint.mjs` over `docs/plans/` (see its header): file name not `NNN_descriptive_name.md`; H1 not `# Plan NNN: …` or a different number; a metadata field missing (Status, Created, Risk class, Branch, Task ID prefix, Authority docs); Status not PROPOSED / IN PROGRESS / DONE / SUPERSEDED / BLOCKED; sections `## 1.` … `## 8.` missing or out of order; over 20,000 words or 30 tasks; an unresolved `[NEEDS CLARIFICATION: …]` while IN PROGRESS or DONE; two plans with one number. WARN: `[P]` without a `Disjoint writes:` / `Write set:` note; `[x]` without `✅`; Created not `YYYY-MM-DD`; Risk class not `Class A/B/C` | Fix the plan to the format (`plan-authoring`); get the ruling and replace the marker, or move the plan back to PROPOSED; split an oversized plan |
| **authority-json** | A JSON file under `docs/authority/` does not parse | Fix the JSON (an authority edit needs a ruling) |
| **kit-files** | Runs when the setup log records an installation. FAIL: `docs/gate-reports/authority-setup/kit_record.json` (the kit commit of each part, a digest of each kit file) is missing or damaged; `<path>.new` stands beside a kit file; a kit file has a conflict mark at the start of a line. WARN, with `--strict` too: a kit program (`.mjs`) is missing or differs from the kit's text | Settle the `.new` and move it over the original; restore the record from git, or run the kit's `install.mjs --update` when the project never had one. A changed program is allowed when the plan that changed it says why; otherwise restore it. Never edit the record |
| **leaked-keys** | A text in a well-known key format stands in a file git tracks, or in an earlier commit of this branch, and is not listed in `scripts/eng/allowed_keys.json`; that list is damaged; a tracked file cannot be read; git cannot list the files. It finds only well-known key formats (§6). WARN, with `--strict` too: an entry of the list that the default branch does not have yet, or cannot be compared with; the default branch cannot be read, so the earlier commits were not checked; tracked files that are not in the working folder | §6. Never copy the key anywhere |
| **authority-map** | Runs only when the owner keeps their own rules documents (`ENG_AUTHORITY_DIR` in `.claude/settings.json`, or a kept folder in the setup log). The setting, the record and the folder's `authority_map.json` disagree; a document is unlisted, missing or ignored by git; a document differs from the newest approval; an approval or record line that the default branch has was changed or removed; a kit file still names the kit's own rules folder; `docs/INDEX.md` leaves a document out. WARN: an approval the default branch does not have yet, or no default branch to compare with | Undo the edit; or, with the owner's ruling, add an `approvals` entry with their words and the new digests. Never edit an earlier entry |
| **invariants** | A source comment cites `(invariant_registry: <ID>)` for an id not in `docs/authority/invariant_registry.json`; a duplicate or missing id; an `active` entry (not `_example`) has no enforcement surface, none of whose `match` texts is still in its `file`, or lists no test. WARN: some surfaces broken, or a listed test file missing | Update the registry entry to where the enforcement went (`invariants`); if it is gone, stop and escalate |
| **registry-signoff** | A registry JSON lacks `registry_version`, `status` (`draft` / `signed_off`), `approved_by` or `approved_on`; a `signed_off` registry still holds an `"_example": true` entry. WARN: a `draft` one still holds examples | Add the fields; delete the example entries before sign-off |
| **placeholders** | A `{{PLACEHOLDER}}` token left in `CLAUDE.md` or in any text file (`.md`, `.json`, `.yml`, `.yaml`, `.txt`, `.toml`) under `.claude/`, `.github/` or `docs/` — except `docs/templates/` (filled each time a template is used), `docs/gate-reports/authority-setup/` (the setup records name the tokens they filled) and anything under an `engineering_template/` folder; a `<!-- FILL:` section in `docs/authority/**/*.md`; a `<!-- SETUP:` block in `CLAUDE.md` (WARN; FAIL with `--strict`). The literal `{{PLACEHOLDER}}` is ignored | Fill it from the setup values or the interview, or write `Not applicable — <reason>` |
| **index-paths** | A `docs/` path named in backticks in `docs/INDEX.md` does not exist | Fix the index row, or add the missing document |
| **ci-gate** | In `.github/workflows/ci.yml`: no job named `CI gate`; the gate lacks `if: always()`; a job is not in the gate's `needs`; the gate needs a job but never reads `needs.<job>.result`, or reads it only in a comment, an `echo` or a variable nothing tests; a needed job does not exist; a job still runs a setup placeholder step (`… yet — plan 001 adds it`) once any plan is `DONE`. WARN: such a step while no plan is `DONE` (with `--strict` too: plan 001 replaces it); another workflow whose `on:` triggers include `pull_request`; no `ci.yml` | Add the job to `needs`, add its `<JOB>: ${{ needs.<job>.result }}` env line and its `require_success` line; replace the placeholder with the real command; move the other workflow's jobs into `ci.yml` |
| **db-setup-mirror** | Settings (`.claude/settings.json` `env`) `ENG_DB_MIGRATIONS_DIR` / `ENG_DB_SETUP_SCRIPT` unset or still a token (WARN; FAIL with `--strict`); the setup script missing; a table, column, index, view, function, trigger, policy or row-level-security switch the migrations leave in place is not in the setup script; one a migration removed is still in it; the header line `Mirrors migrations: <N> (last: <file>)` is missing or its count or last name is wrong. WARN: an object only the setup script creates; a statement that would fail on a second run (an unguarded create, `ADD COLUMN`, `ADD CONSTRAINT`, `CREATE TYPE`, …); the setup script set to `none` (owner-ruled exception). Names are read as PostgreSQL reads them (case, quotes, schema: `migration-authoring` §2); a migration tool's undo part is not read | Mirror the migration's end state into the setup script and update the header (`migration-authoring` §4); for "would fail on a second run", use the run-twice form |
| **db-rls-coverage** | With `ENG_DB_REQUIRE_RLS` = `yes` (`.claude/settings.json` `env`): a table the migrations leave in place has no row-level security enabled by a migration, or a table only the setup script creates has none there; the value is not `yes` / `no`. WARN (FAIL with `--strict`): the setting unset or still a token. Skipped when both database paths are `none` | `ALTER TABLE <t> ENABLE ROW LEVEL SECURITY` in a migration, written plainly, mirrored into the setup script |

Checks a project usually adds as its rules are made (none of them ships with the template): registry ↔ generated
code byte-match; no hardcoded registry values; error codes emitted in code are registered; configurable variables
declared in a source listed in `variable_registry_sources.json`; placement and provider-SDK import rules.

## 3. Reading a failure

1. Read the FAIL line whole: it names the check, the file and the item (the registry key, the plan, the literal).
2. Find which source you (or the merge) changed. Usually: "edited a source, forgot to regenerate".
3. Fix the cause, never the check. Re-run the whole drift check, not only the failing item.
4. A FAIL that appears after merging `{{DEFAULT_BRANCH}}` into your branch is still yours to fix before ready: it is
   the combination that will merge.

Never: add the failing item to an allowlist to get green without a stated reason in the allowlist entry; weaken a
pattern; skip the check in CI; edit a generated file by hand.

## 4. Adding a check

1. Name the drift you want to stop, with the real example that happened.
2. Add an entry to the `CHECKS` array in `scripts/eng/drift-check.mjs` (plan rules go in `plan-lint.mjs` instead):
   `{ name, description, run(ctx) }`. `run` returns an array of `{ level: 'FAIL' | 'WARN', message }`; an empty
   array means PASS. `ctx` gives `root`, `strict`, `read(rel)`, `exists(rel)` and `walk(dir, filter)`. Keep it
   file-reading only and deterministic (sorted output, no clock, no network).
3. Choose the level: FAIL when the rule is mechanical and a violation is always wrong; WARN when it is a judgement
   call.
4. Write tests with small fixture repositories: one that passes, one per failure mode, and one where the pattern
   appears inside backticks or a code block (documentation about the rule must not trip it).
5. Run it against the real repository; fix or allowlist (with a reason) every existing hit in the same PR.
6. Add a row to the table in §2 of this skill, and mention the rule in `CLAUDE.md` if it enforces one.

## 5. Allowlists

An allowlist entry names the file (and the symbol, not a line number, so it survives edits) and a one-line reason.
An allowlist with no reasons, or one that grows every PR, means the rule is wrong: raise it with the owner.

## 6. A leaked key

The check finds only well-known key formats: GitHub, AWS key IDs, Stripe (live keys), Slack, Google (`AIza…`), npm,
OpenAI, Anthropic and private keys. A pass does not mean that there is no secret. **Not found:** passwords, connection
strings, every other kind of key, and the AWS secret key, which has no fixed start: when an AWS key ID is found, look for
the secret key beside it and treat it as leaked too. **Not looked at:** files git does not track yet, commit messages,
issues, and what the default branch already held in older commits.

So run `node scripts/eng/drift-check.mjs --only leaked-keys` after `git add` and before the commit. A FAIL names the file,
the line, the kind, the first four characters and a fingerprint, never the key.

**What to do on a hit:**

1. Do not push. Never copy the key into a message, a record or a command.
2. **Was it pushed already?** Tell the owner at once to revoke the key at its provider. Removing it from the file does
   not help: GitHub keeps the commit. Two kinds are not revoked but listed (below): a Google web key that is made to be
   public, such as Firebase's (the owner restricts it at Google first), and a certificate made only for tests.
3. Take the key out of the file and commit.
4. The commit that held it still fails the check. If nothing was pushed, make the commits again without the key
   (`git reset --soft <the commit before it>`, then commit). If it was pushed, add an entry that says when it was revoked.

**A false alarm, or a key that may stay.** Best is to shorten an example, or to put it together when the program runs.
Otherwise the owner may allow the text with one entry in the list `scripts/eng/allowed_keys.json`; make the file if it is
not there:

```json
[
  { "file": "<path as the FAIL names it>", "kind": "<kind>", "fingerprint": "<16 characters from the FAIL>",
    "reason": "<why it may stay, or when it was revoked>", "words": "<the owner's own words>", "on": "YYYY-MM-DD" }
]
```

- Each entry is an owner ruling (`change-control` §4). Ask first; never write the owner's words yourself.
- An entry allows this one text in this one file, in its earlier commits too. In another file it fails again.
- A new entry gives a WARN until it is on the default branch. The verifier compares its words with what the owner wrote.
  Name each new entry to the owner before the merge.

## Common mistakes

- **Line numbers as anchors.** Registry entries that pointed at line numbers broke on every unrelated edit. Anchor
  on verbatim text or a symbol name.
- **A check that trips on its own documentation.** The rule's description in CLAUDE.md contained the pattern; the
  checker now ignores backticks and code blocks.
- **Trusting a cached or local-only green.** The drift check is cheap: run it fresh after every edit and after every
  merge of `{{DEFAULT_BRANCH}}`.
- **A crash read as a pass.** A crashed check reports FAIL ("the check crashed"); exit 2 means the command line was
  wrong and nothing ran. Read the exit code.
