# Plan 003: Share pinned hook engines offline while keeping project governance local

**Status:** BLOCKED — parked by the owner on 2026-12-27; draft #3 closed without merging, HYB-013 open (see `docs/gate-reports/plan-003/memory.md`)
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

Export synchronous `pack()` from `hybrid/pack.mjs` returning a Map of consumer-relative slash paths to Buffers. `node hybrid/pack.mjs --out <new-directory>` creates that tree exclusively without a consumer checkout. Copy adapters from `hybrid/` with marker `// engineering-hybrid-v1`. Render the verifier from `hybrid/runtime.mjs` by replacing the single literal `"__HYBRID_HASHES__"` with a JSON object mapping Claude hook basenames to SHA-256 of LF-normalized adapter bytes.

The consumer commits five reviewed files. Two are the existing hook paths with new adapters. Three live under `.engineering/`.

| File | Contract |
|---|---|
| `runtime.json` | Deterministic compact JSON plus LF in key order `{schema:1,version,guard,session}`. Both sources are strings. |
| `runtime-lock.json` | `{schema:1,version,sha256,adapters:1}`. Exact numeric major.minor.patch from `hybrid/version.txt`, initially `0.1.0`. Digest is 64 lowercase hex digits over the LF payload. |
| `runtime.mjs` | Self-contained local verifier and recovery CLI. Synchronous `load(root, expected)` verifies both adapters, lock, vendor and exact cached artifact and returns the verified cached object. |

Export synchronous `seed(root, lockBytes, payloadBytes, dryRun)` for preflight and cache preparation, `restore(root, expected)` for seeding from disk and `checkMemory(root)` for startup. The optional `expected` adapter hashes default to embedded values. Kit callers supply trusted hashes. Validate UTF-8 strictly. The only checkout variation allowed for the compact payload is a terminal CRLF. Verify canonical LF bytes and require the cache byte-for-byte. Doctor also verifies generated Codex guard and session markers when active.

Treat the reviewed commit, bootstrap, lock and registrations as trusted inputs. Digest verification cannot authenticate a rewritten trust root. Require operator isolation of these files, their dependencies and parent directories, and the cache from agents. Close clients for changes and review trust again before reopening.

Validate shape, version, adapter compatibility and hash before use. Reject floating pins, mismatched releases, unsafe links, hard-linked files, special files and paths outside their intended roots. Resolve from the adapter's real worktree, including linked checkouts. Never search parent projects. The cache is outside the repository at `~/.engineering-runtime/<version>/<sha256>/runtime.json`. No network, mutable alias, automatic fallback or startup installation.

`node .engineering/runtime.mjs restore` verifies the vendor before populating a missing cache entry exclusively. Reuse identical bytes. Never overwrite corruption or prune historical entries. `doctor` reads only, identifies the verified release and digest or returns nonzero with a cause and remedy. Restore missing entries, recover damaged project files from a trusted revision, or have the operator quarantine damaged cache entries before restoring.

### Activation and recovery

Run `node engineering_template/enable-hybrid.mjs --dry-run` then `--apply` from a clean committed project root with all clients closed. Require a tracked installer event, filled policy and settings, original hook registrations, current unmodified hooks and no active Codex inventory, activation or pending recovery. Compare hooks after LF normalization, allowing only the filled branch name in the guard placeholder comment. Refuse customized targets, existing runtime paths, ignored outputs, Git context overrides, incomplete installs and dirty trees before writes. Never run consumer code during installation.

Before status or any content conversion, disable Git optional locks, lazy fetch, external monitors and hooks. Reject executable filters and unsupported submodule recursion before they run. Check all five targets for filter, ident or working-tree-encoding transformations. Verify using kit code only. The current base installer must refuse hybrid traces even under `--force`, detecting any managed runtime path or either marker before copying. Older installers cannot be trusted to make that check.

Preview reports paths and hashes without writes. Apply repeats checks, prepares the cache and publishes the fixed files with exclusive creation for new paths and adjacent temporary files for hook replacement. Recheck original bytes immediately before replacement. Publish the lock last. Keep a single `// after-write` test seam after each publication. Verify the result. Return nonzero on failure. There is no force mode. A partial checkout remains offline. Preserve and inspect unexpected edits, then start from the last reviewed commit in a fresh worktree. Never clean or reset the interrupted checkout automatically.

Review and commit the five paths. In the same consumer change explicitly add unconditional `restore` and `doctor` commands under a dedicated Node 24 step, restoring the project Node version for other steps, in the required drift job and any job using these hooks. Preserve the aggregate gate, strict drift and exact-head checks. No automated workflow or host configuration edits. Commit hybrid before optionally invoking the existing Codex installer.

For compatible upgrades generate a new pair of lock and payload with the reviewed kit-only pack command. Compare bootstrap and adapters, stop on incompatibility, and review the pair together in a numbered change. Run restore, doctor, guard, startup, drift and project gates before adoption. Roll back by reviewing the previous pair from its commit and repeating the checks. Returning to local hooks requires a coordinated reversal of activation and CI steps, including prior Codex deactivation if present.

### Host paths

Import the verified source buffer through a base64 data URL without reopening a path. Claude adapters bind the project directory to their own checkout. Preserve startup output, CLI, self-test and all original exports. Export `strictGit` by name without the literal `export const strictGit` anywhere in the adapter so pre-hybrid Codex installers refuse it. Run the guard entry only on direct invocation.

Before importing Claude startup, `checkMemory` validates registered Git main and worktree identity. Evaluate the engine's worktree and main slug candidates under the canonical home. Permit absent memory. Reject ambiguous ownership, unsafe links and any populated candidate without matching `.engineering-binding.json` in the existing Codex format `{main,common}` using canonical paths. Never prefer an unverified linked-tree folder. For Claude-only memory the operator confirms ownership and runs `node .engineering/runtime.mjs bind --consent --existing` at the main checkout. Create the binding exclusively in existing safe memory, never replace or auto-bind. Preserve Codex consent.

On Codex activation and upgrade detect hybrid by managed paths or markers, including damaged installations. Lazily load kit modules only on that path. Compare bootstrap and both adapters against pack output, then verify the release with kit code. Generate and inventory both managed files `.codex/guard.mjs` and `.codex/session.mjs` with the same hybrid marker. Require load independently before every guard route (including close-out) and before briefing. Bind the session record to policy **and** verified runtime content while reporting the real policy hash. Reject stale resume and compact without replacing records. Preserve discovery, adoption, mirror, recovery and legacy bytes. Require a hybrid-aware kit for subsequent operations.

Catch dynamic bootstrap import and load failures. Both guards deny with exit 2, Codex reporting `Engineering guard denied`. Imported Claude guard rejects. Both session hooks return exit 0 and one SessionStart JSON object containing STOP with a repair instruction. Never echo source, secrets or raw exceptions. STOP is advisory. Independent enforcement and full delivery remain qualification requirements.

## 5. Non-Goals

No default migration, automatic updates, new engineering features or live qualification claims. The following stages need separate numbered plans.

1. Separate generic validation tools, role and skill sources from project parameters. Render discoverable copies from one source and prove drift detection and paired parity.
2. Carry Plan 002's four components, optional dashboard, list/select/skip/show, later additions, older-install merges and collision safeguards into that model. Keep Codex dependent on a compatible base and memory subject to consent.
3. Preserve owner-selected in-project authority, skipped interview, precedence map, single approval, document hashes and folder-aware drift and startup. Retain option B from Plan 002 §4.6. Preview and approve missing invariant, error, bounds and variable-source registries and the schema page. Preserve existing documents byte-for-byte. None of these component options ships here.
4. Qualify effective host context, worker isolation, protected CI, recovery and upgrades independently before a controlled pilot. Keep the local installation supported.

## 6. Tasks

Write tests first, then integrate the disjoint implementations as one build stage. Run all §7 local gates after integration and again after documentation and review fixes.

- [x] **HYB-001** — Write §7 cases in parallel with one author for `tests/hybrid.test.mjs` (installer, cache, rollback and portability) and one for `tests/hybrid-host.test.mjs` (adapters, memory and Codex lifecycle). The orchestrator then registers each in `tests/cases.json`. *Acceptance:* run the focused suite against the starting tree. Record failures for missing activation and runtime behavior, with passing legacy controls. Demonstrate independent red controls for dependent fault paths once their prerequisites exist. ✅ Done — Two legacy controls passed, nineteen hybrid cases failed before implementation. All five dependent mutations failed and recovered as intended.
- [x] **HYB-002** [P] — Pack deterministic sources (depends: HYB-001). *Disjoint writes:* `hybrid/version.txt`, `hybrid/pack.mjs`. *Acceptance:* two independent packs yield identical payloads and digests. A changed entry seam refuses packaging. ✅ Done — Identical packs, exact source bytes and both malformed entry tests passed.
- [x] **HYB-003** [P] — Implement resolution, restore, memory checks, binding and doctor (depends: HYB-001). *Disjoint writes:* `hybrid/runtime.mjs`. *Acceptance:* offline restore succeeds twice, doctor diagnoses each damaged input, and no other release changes. ✅ Done — Offline cache restore, corruption checks, separate releases and memory ownership passed.
- [x] **HYB-004** [P] — Implement both local adapters (depends: HYB-001). *Disjoint writes:* `hybrid/guard-bash.mjs`, `hybrid/session-start.mjs`. *Acceptance:* paired outputs, exports and guard replay agree. Corrupted code cannot write the test marker. ✅ Done — All 663 decisions replayed. Startup matched and tampered payloads were denied.
- [x] **HYB-005** [P] — Implement activation (depends: HYB-001). *Disjoint writes:* `enable-hybrid.mjs`, `install.mjs`. *Acceptance:* only five project paths differ after apply. Preview and preflight refusals leave project and cache snapshots unchanged. ✅ Done — All 21 hybrid tests passed on Windows, including five output paths, raw snapshots, interrupted writes, forced reinstall and the branch and encoding regressions.
- [x] **HYB-006** [P] — Generate hybrid-aware Codex guard, startup and session identity (depends: HYB-001). *Disjoint writes:* `enable-codex.mjs`. *Acceptance:* both Codex paths refuse missing pins, new sessions accept a valid upgrade and stale sessions stop. Existing lifecycle tests stay green. ✅ Done — Nine host cases passed, including stock controls, independent denial and stale compaction.
- [x] **HYB-007** — Integrate HYB-002 through HYB-006 and run §7. *Acceptance:* registered hybrid cases pass, including fresh-clone recovery, with unchanged default fixtures. ✅ Done — At `b0f504c` all 61 kit tests passed with zero skips. Default fixture and root diff were empty.
- [x] **HYB-008** [P] — Extend the pinned CLI probe and wire quick lint (depends: HYB-007). *Disjoint writes:* `.github/workflows/ci.yml`, `tests/probe.mjs`, `tests/ci-probe.mjs`. *Acceptance:* both plan 001 and 003 lint commands are present and both heavy jobs run the manifest suite and both §7 CLI profiles. ✅ Done — Dispatch 50131154712 ran three plan lints, 61 tests and both pinned profiles on each heavy job. All four jobs passed.
- [x] **HYB-009** [P] — Publish operator instructions, CI steps, rollback and source ownership (depends: HYB-007). *Disjoint writes:* `HYBRID_SETUP.md`, `README.md`, `MANIFEST.md`, `CODEX_SETUP.md`. *Acceptance:* follow the linked procedure on a disposable base through recovery without any global host edit. ✅ Done — Fresh activation, cold restore, damaged cache refusal and recovery passed in disposable projects.
- [x] **HYB-010** [P] — Extend qualification procedures (depends: HYB-007). *Disjoint writes:* `docs/manual_smoke_check.md`. *Acceptance:* every §8 condition has an unchecked procedure with evidence requirements. ✅ Done — Operator procedures are recorded and unchecked pending live evidence.
- [x] **HYB-011** — Break verification in an isolated copy (depends: HYB-008 through HYB-010). *Acceptance:* a named negative case goes red when cache verification is bypassed and green after restoration. ✅ Done — Disabling cache equality made the tampered cache case fail. Restoring it returned the case to green.
- [x] **HYB-012** — Record results in `docs/gate-reports/plan-003/gates.md` and update `docs/plan_sequence.md` (depends: HYB-011). *Acceptance:* each task has evidence or explicit pending status, with local and hosted results distinguished. ✅ Done — Local results, outstanding checks and work order recorded.
- [ ] **HYB-013** — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened. *Acceptance:* independent verification and a full dispatched run on that exact head pass, with no skipped required job.

### Windows review · 17 December

HYB-005 was reopened for two preflight checks and fixed in `f134ec3`. Git can report literal working-tree encodings named `unset` or `unspecified` like absent or disabled attributes. A clean preview can therefore lead to an unstageable release. Also require the configured default branch to pass the same branch-name check as the installed guard. Verify both refusals before writes with working controls. See the [review record](../gate-reports/plan-003/review-history.md).

Windows CI exposed a second issue in HYB-002 through HYB-004. A short directory name above the checkout made valid kit sources and the bootstrap appear foreign, blocking packing and recovery. Tests in `13f8f58` reproduce the failures. The fix in `2f62680` resolves the root's identity while retaining checks on every managed path below it. Verify alias and redirect controls under §7.

A further HYB-002, HYB-005 and HYB-006 review redirected the entire `hybrid/` directory within an otherwise valid kit. Regression tests in `22ffe8d` exposed a foreign release and both installers importing redirected modules. Require the pack command to verify the entry relative to the requested kit before emitting a release. Both installers must check both kit module paths before importing either. Preserve valid aliases above the kit and Codex-only setup for stock projects.

Independent review of `20c5e50` reopened HYB-005. A clean CRLF checkout with strict Git line-ending checks accepted activation and then refused staging. Require a pre-write refusal for incompatible output conversion and a successful staging control for compatible settings. A second control activated without the required orchestrator skill and reviewer role. Require individually tracked, populated base skills and roles and filled settings environment entries. Exercise preview and apply, including snapshot comparisons.

## 7. Testing

Run from the kit root on Node 24 with Git. Each command must exit zero after integration.

```sh
node --test tests/hybrid.test.mjs tests/hybrid-host.test.mjs
node tests/run.mjs
node root/scripts/eng/plan-lint.mjs --root . docs/plans/003_hybrid_runtime.md
node root/dot-claude/hooks/guard-bash.mjs --self-test
node root/scripts/dashboard/selftest.mjs
git diff --exit-code 51f1b22 -- root tests/fixtures/base-install
```

Use disposable homes and repositories. Require zero skips and leftovers. Cover dirty, unfilled, customized and active-Codex refusals with positive controls. Replay startup from root, subdirectory and worktree, guard self-test, allowed and denied commands, malformed Codex events, resume and compact. Check skill parity and Codex integrity. Exercise two releases, cache reuse, missing and malformed pins, wrong schema/version/hash, path escapes, links, vendor and cache tampering, interrupted activation or update, rollback and a kit-free clone. Verify neither project state nor unrelated user files leak between projects.

- Compare raw project, index and cache snapshots on preview and refusal. Use harmless filter and monitor markers to detect execution. Test forced reinstall, checkout with autocrlf on and off, and upgrades via pack with a changed engine.
- Exercise colliding slugs, unbound and linked memory, verified main ownership and linked checkout precedence. After a healthy control require exact §4 refusal status, JSON, remedy, rejected import, unchanged records and absent execution and diagnostic canaries for missing or malformed bootstrap, absent vendor, pin faults and corrupted cache. Substitute the stock Claude guard with and without the lock. Require independent Codex denial before command and close-out execution.
- Prove old Codex setup refuses activation and upgrade. Exercise no-op reruns, valid and stale receipts for both shared files, owner edits, interrupted upgrade and recovery, preserving unrelated keys and events on deactivation, reactivation and kit-free strict drift. Independently change policy and runtime to invalidate resume and compact.
- Require hosted quick, Linux and Windows jobs and CI gate. Run `node tests/ci-probe.mjs` under the existing pinned setup on each heavy job. Use distinct isolated homes for stock and committed hybrid profiles. Restore before hybrid launch. Assert discovery, complete policy and skills, startup, compact, canary refusal and existing untrusted and spill controls. Also observe missing-pin STOP and denial through the hybrid CLI.

No database or product invariant lane applies.

## 8. Follow-ups / Out of Scope

Live host qualification remains open. Independently observe complete policy delivery across startup, resume, fork where supported, clear, manual and repeated automatic compaction and worker launches. Test truncation, timeout, absent trust, alternate tools, denied control-file edits, stale runtime, handoff and watch recovery and protected close-out. Record per-client and platform evidence before relying on unattended operation.

## 9. Authority Note

No authority edits. Plan 002's registry decision carries forward without authorizing changes in any consumer.

## 10. Review history

See `docs/gate-reports/plan-003/review-history.md`.
