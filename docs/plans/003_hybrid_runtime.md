# Plan 003: Share pinned hook engines offline while keeping project governance local

**Status:** PROPOSED
**Created:** 2026-12-16
**Risk class:** Class A — changes trusted startup, command enforcement and installation paths in an opt-in preview. No product code, migration, database schema, authority, registry or invariant changes.
**Branch:** `plan/003_hybrid_runtime`, new off `main` at `51f1b22`
**Task ID prefix:** HYB
**Total tasks:** 13 (HYB-001 … HYB-013)
**Origin:** Owner direction on 2026-12-16 to pursue hybrid installation. Supersedes Plan 002 before implementation and preserves its decisions in §5.
**Authority docs:** None in the source kit. Compatibility requirements come from Plan 001's shipped interfaces (§2), `CODEX_SETUP.md` and the live checks in `docs/manual_smoke_check.md`.

---

## 1. Why This Plan Exists

Two installations copy the same guard and startup programs independently (`install.mjs:124–149`). Updating the kit leaves each installed copy on its own maintenance path. Sharing an unpinned directory would let one update change multiple projects without review. A clean runner also needs to reproduce the exact behavior without access to a developer's machine.

## 2. Confirmed Current State (verified 2026-12-16 at 51f1b22)

- The installer copies from `root/` and refuses recorded reruns unless forced (`install.mjs:49–88,124–149`). The default fixture checks installed digests and the guard self-test (`tests/install.test.mjs:20–27`).
- Claude registers both hooks by project path (`root/dot-claude/settings.template.json:8–31`). Startup locates memory and branch handoffs and emits bounded context (`root/dot-claude/hooks/session-start.mjs:46–143`). The guard's direct-entry test depends on a file URL. Some malformed events and internal exceptions pass through (`root/dot-claude/hooks/guard-bash.mjs:3937–3972`).
- Codex checks for a literal guard export, builds a managed inventory and records activation (`enable-codex.mjs:39–41,158–207`). Its guard dynamically imports the Claude guard and checks both parsers (`codex/.codex/guard.mjs:17–25,48–65`). Startup records the policy digest and checks both skill copies (`codex/.codex/session.mjs:110–131`).
- Probe under Node 24.24.0 with the §4 entry replacement and an in-memory base64 module import returned `decide, guardCases, realCtx, runGuard, strictGit, tokenize`. The engine can expose a callable entry without invoking it on import.

## 3. What This Plan Delivers

A maintainer can enable two shared hook engines on a completed installation, retain the local default elsewhere, and pin different releases in two projects. A fresh clone can restore and diagnose its exact runtime offline. Each project retains its own approvals, registrations, instructions, models, roles, skills, plans, dashboard, CI, settings and memory bindings. Codex remains a separate choice.

## 4. Design Detail

### Release and trust

Build only from the kit's canonical `root/dot-claude/hooks/` sources. Normalize UTF-8 CRLF to LF. Keep session-start intact. Replace exactly one guard `if (isMain()) {` with `export function runGuard() {`, aborting on mismatch. Use only Node built-ins. Never pack filled project files, addresses, timestamps or machine state.

The consumer commits five reviewed files. Two are the existing hook paths with new adapters. Three live under `.engineering/`.

| File | Contract |
|---|---|
| `runtime.json` | Deterministic compact JSON plus LF in key order `{schema:1,version,guard,session}`. Both sources are strings. |
| `runtime-lock.json` | `{schema:1,version,sha256,adapters:1}`. Exact numeric major.minor.patch from `hybrid/version.txt`, initially `0.1.0`. Digest is 64 lowercase hex digits over the LF payload. |
| `runtime.mjs` | Self-contained local verifier and recovery CLI. Synchronous `load(root)` verifies the project lock, vendor and exact cached artifact and returns the verified cached object. |

Treat the reviewed commit, bootstrap, lock and registrations as trusted inputs. Digest verification cannot authenticate a rewritten trust root. Require operator isolation of these files, their dependencies and parent directories, and the cache from agents. Close clients for changes and review trust again before reopening.

Validate shape, version, adapter compatibility and hash before use. Reject floating pins, mismatched releases, unsafe links, hard-linked files, special files and paths outside their intended roots. Resolve from the adapter's real worktree, including linked checkouts. Never search parent projects. The cache is outside the repository at `~/.engineering-runtime/<version>/<sha256>/runtime.json`. No network, mutable alias, automatic fallback or startup installation.

`node .engineering/runtime.mjs restore` verifies the vendor before populating a missing cache entry exclusively. Reuse identical bytes. Never overwrite corruption or prune historical entries. `doctor` reads only, identifies the verified release and digest or returns nonzero with a cause and remedy. Restore missing entries, recover damaged project files from a trusted revision, or have the operator quarantine damaged cache entries before restoring.

### Activation and recovery

Run `node engineering_template/enable-hybrid.mjs --dry-run` then `--apply` from a clean committed project root with all clients closed. Require a tracked installer event, filled policy and settings, original hook registrations, current unmodified hooks and no active Codex inventory, activation or pending recovery. Compare hooks after LF normalization, allowing only the filled branch name in the guard placeholder comment. Refuse customized targets, existing runtime paths, ignored outputs, Git context overrides, incomplete installs and dirty trees before writes. Never run consumer code during installation.

Preview reports paths and hashes without writes. Apply repeats checks, prepares the cache and publishes the fixed files with exclusive creation for new paths and adjacent temporary files for hook replacement. Recheck original bytes immediately before replacement. Publish the lock last. Verify the result. Return nonzero on failure. There is no force mode. A partial checkout remains offline. Preserve and inspect unexpected edits, then start from the last reviewed commit in a fresh worktree. Never clean or reset the interrupted checkout automatically.

Review and commit the five paths. In the same consumer change explicitly add unconditional `restore` and `doctor` commands after Node setup in the required drift job and any job using these hooks. Preserve the aggregate gate, strict drift and exact-head checks. No automated workflow or host configuration edits. Commit hybrid before optionally invoking the existing Codex installer.

For compatible upgrades generate a new pair of lock and payload from a reviewed kit on a separate clean base. Compare bootstrap and adapters, stop on incompatibility, and review the pair together in a numbered change. Run restore, doctor, guard, startup, drift and project gates before adoption. Roll back by reviewing the previous pair from its commit and repeating the checks. Returning to local hooks requires a coordinated reversal of activation and CI steps, including prior Codex deactivation if present.

### Host paths

Import the verified source buffer through a base64 data URL without reopening a path. Claude adapters bind the project directory to their own checkout. Preserve startup output, guard CLI, self-test and all five original exports including literal `export const strictGit`. Run the guard entry only on direct invocation. A loading fault denies with exit 2 on the CLI and throws on import so the Codex guard denies too.

When enabling Codex on hybrid, generate the managed session file with a mandatory runtime check before briefing. Detect partial hybrid installations even if the lock is missing. Bind the existing session record to policy **and** runtime digest while keeping the reported policy hash accurate. Reject stale resume and compact. Preserve native discovery, adoption, mirror, inventory, binding and recovery. No changes to legacy session bytes. Both hybrid session hooks return a single SessionStart JSON object containing STOP and repair instructions on runtime failure. STOP is advisory. Independent enforcement and full delivery remain qualification requirements.

## 5. Non-Goals

No default migration, automatic updates, new engineering features or live qualification claims. The following stages need separate numbered plans.

1. Separate generic validation tools, role and skill sources from project parameters. Render discoverable copies from one source and prove drift detection and paired parity.
2. Carry Plan 002's four components, optional dashboard, list/select/skip/show, later additions, older-install merges and collision safeguards into that model. Keep Codex dependent on a compatible base and memory subject to consent.
3. Preserve owner-selected in-project authority, skipped interview, precedence map, single approval, document hashes and folder-aware drift and startup. Retain option B from Plan 002 §4.6. Preview and approve missing invariant, error, bounds and variable-source registries and the schema page. Preserve existing documents byte-for-byte. None of these component options ships here.
4. Qualify effective host context, worker isolation, protected CI, recovery and upgrades independently before a controlled pilot. Keep the local installation supported.

## 6. Tasks

Write tests first, then integrate the disjoint implementations as one build stage. Run all §7 local gates after integration and again after documentation and review fixes.

- [ ] **HYB-001** — Add the §7 cases to `tests/hybrid.test.mjs` and register each in `tests/cases.json`. *Acceptance:* run the focused suite against the starting tree. Record failures for missing activation and runtime behavior, with passing legacy controls and no fixture failures.
- [ ] **HYB-002** [P] — Pack deterministic sources (depends: HYB-001). *Disjoint writes:* `hybrid/version.txt`, `hybrid/pack.mjs`. *Acceptance:* two independent packs yield identical payloads and digests. A changed entry seam refuses packaging.
- [ ] **HYB-003** [P] — Implement resolution, restore and doctor (depends: HYB-001). *Disjoint writes:* `hybrid/runtime.mjs`. *Acceptance:* offline restore succeeds twice, doctor diagnoses each damaged input, and no other release changes.
- [ ] **HYB-004** [P] — Implement both local adapters (depends: HYB-001). *Disjoint writes:* `hybrid/guard-bash.mjs`, `hybrid/session-start.mjs`. *Acceptance:* paired outputs, exports and guard replay agree. Corrupted code cannot write the test marker.
- [ ] **HYB-005** [P] — Implement activation (depends: HYB-001). *Disjoint writes:* `enable-hybrid.mjs`. *Acceptance:* only five project paths differ after apply. Preview and preflight refusals leave project and cache snapshots unchanged.
- [ ] **HYB-006** [P] — Generate hybrid-aware Codex startup and session identity (depends: HYB-001). *Disjoint writes:* `enable-codex.mjs`. *Acceptance:* both Codex paths refuse missing pins, new sessions accept a valid upgrade and stale sessions stop. Existing lifecycle tests stay green.
- [ ] **HYB-007** — Integrate HYB-002 through HYB-006 and run §7. *Acceptance:* registered hybrid cases pass, including fresh-clone recovery, with unchanged default fixtures.
- [ ] **HYB-008** [P] — Wire kit quick lint (depends: HYB-007). *Disjoint writes:* `.github/workflows/ci.yml`. *Acceptance:* both plan 001 and 003 lint commands are present and both heavy jobs still run the manifest suite.
- [ ] **HYB-009** [P] — Publish operator instructions, CI steps, rollback and source ownership (depends: HYB-007). *Disjoint writes:* `HYBRID_SETUP.md`, `README.md`, `MANIFEST.md`, `CODEX_SETUP.md`. *Acceptance:* follow the linked procedure on a disposable base through recovery without any global host edit.
- [ ] **HYB-010** [P] — Extend qualification procedures (depends: HYB-007). *Disjoint writes:* `docs/manual_smoke_check.md`. *Acceptance:* every §8 condition has an unchecked procedure with evidence requirements.
- [ ] **HYB-011** — Break verification in an isolated copy (depends: HYB-008 through HYB-010). *Acceptance:* a named negative case goes red when cache verification is bypassed and green after restoration.
- [ ] **HYB-012** — Record results in `docs/gate-reports/plan-003/gates.md` and update `docs/plan_sequence.md` (depends: HYB-011). *Acceptance:* each task has evidence or explicit pending status, with local and hosted results distinguished.
- [ ] **HYB-013** — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened. *Acceptance:* independent verification and a full dispatched run on that exact head pass, with no skipped required job.

## 7. Testing

Run from the kit root on Node 24 with Git. Each command must exit zero after integration.

```sh
node --test tests/hybrid.test.mjs
node tests/run.mjs
node root/scripts/eng/plan-lint.mjs --root . docs/plans/003_hybrid_runtime.md
node root/dot-claude/hooks/guard-bash.mjs --self-test
node root/scripts/dashboard/selftest.mjs
git diff --exit-code 51f1b22 -- root install.mjs tests/fixtures/base-install
```

Use disposable homes and repositories. Require zero skips and leftovers. Cover dirty, unfilled, customized and active-Codex refusals with positive controls. Replay startup from root, subdirectory and worktree, guard self-test, allowed and denied commands, malformed Codex events, resume and compact. Check skill parity and Codex integrity. Exercise two releases, cache reuse, missing and malformed pins, wrong schema/version/hash, path escapes, links, vendor and cache tampering, interrupted activation or update, rollback and a kit-free clone. Verify neither project state nor unrelated user files leak between projects.

Require hosted quick, Linux and Windows jobs including pinned CLI probes and CI gate. No database or product invariant lane applies.

## 8. Follow-ups / Out of Scope

Live host qualification remains open. Independently observe complete policy delivery across startup, resume, fork where supported, clear, manual and repeated automatic compaction and worker launches. Test truncation, timeout, absent trust, alternate tools, denied control-file edits, stale runtime, handoff and watch recovery and protected close-out. Record per-client and platform evidence before relying on unattended operation.

## 9. Authority Note

No authority edits. Plan 002's registry decision carries forward without authorizing changes in any consumer.

## 10. Review history

See `docs/gate-reports/plan-003/review-history.md`.
