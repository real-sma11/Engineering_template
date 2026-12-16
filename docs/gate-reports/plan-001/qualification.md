# Plan 001 implementation evidence

**Decision on 14 December 2026** · Local preview only. Release qualification remains open.

Parent-verified source and tests on Windows with Node 24.22.0, Git and Codex CLI 0.177.4, at a revision of the author's local history that is not in this repository; the same preview was imported here as commit `04051f8`. The [pre-merge review fixes](pre-merge-review-fixes.md) changed it after these results; their counts are in that record. The starting kit was `997dc4ce3ed30131f85f23048df4abc58db1cb28`. Only the shared guard and drift checker changed beneath `root/`. No native Codex paths are installed by default.

## Local results

| Check | Result and limits |
|---|---|
| Original guard | 663/663. Using both parsers retained all expected denials on the same corpus and conservatively denied 8 of 195 allowed fixtures. This is a regression check, not proof of universal command safety. |
| Baseline mode (removed) | 26 checks passed with no skips. Correction (pre-merge review): this mode ran the candidate code with two Codex assertions switched off, not the old parser or an old checkout, so it did not replay old behavior; it was removed, and the default install is checked inside the cases. |
| Candidate mode | 26 checks passed with no skips across seven named test files. Four context, four guard, seven installer, one collection, three watch, two CI and five additional safety tests. |
| Local discovery | The native app-server skills/list response included all 16 expected repository skills, enabled. A separate loopback request exposed spawn_agent and all eight exact TOML descriptions. Parsed eight role TOMLs, the project config and the workflow YAML. No authenticated model routing claim. |
| Scripted CLI | An isolated fixture with no provider credentials served scripted responses on loopback. Untrusted session registration yielded no startup briefing. A disposable test home modeled reviewed registration only for the fixture. Startup and three automatic continuations contained the entire normalized policy and both complete startup skills. The guard denied an ambiguous, harmless status expression three times. At 2,500 the compact control lost both whole skill bodies. At 9,500 both arrived. A script-only comment edit retained registration. |
| Agent monitoring | The installed command started a real child, observed a heartbeat and retired on matching completion. The parent used the shipped start, arm, attach and check commands for the integration, recheck and mutation runs. Timestamps and IDs remained local. |
| CI monitoring | Local REST transcripts exercised pagination, gaps, 401, failed jobs, log reads, mismatched IDs and attempts, late draft registration, prior draft identity and skipped lanes. A simulated check cannot establish GitHub-side permissions, event delivery or queue enforcement. |
| Destructive controls | A separate disposable clone detected all six deliberate defects and passed after each restoration. Its final Git status was clean. The parent performed these checks. An independent verifier has yet to repeat them. |

### Reproduce locally

Use a clean copy of the source kit and the native CLI executable. If it is outside PATH, set CODEX_BIN to the absolute executable. No external credentials are required for the loopback test. Inspect test code before running a checkout from a different author.

```powershell
node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md
node root/dot-claude/hooks/guard-bash.mjs --self-test
node tests/run.mjs
node tests/probe.mjs
```

The collection gate reads a checked-in manifest and compares individual test results by file and name. It rejects empty, skipped, pending, failed, missing and renamed test cases. The negative checks include a successful control so a broken child runner cannot give a false pass. Syntax checks covered 26 JavaScript modules in the disposable checkout.

### What was caught

The first capability assertion saw zero native roles, zero skill publications and no hooks, inventory or watcher. Later tests caught accidental acceptance of an unmanaged skill tree, unresolved skill placeholders and a ready observation missing its matching draft. Each of those tests passed after correction. Separate checks covered unfilled role input, interrupted upgrades, inactive residual files, reactivation and changed copies. The local Windows sandbox refused creation of a real junction. The code path was exercised with an injected link result. CI requires a real link.

| Deliberate mutation in disposable clone | Test that failed and passed after restoration |
|---|---|
| Increase the five-minute floor by 1 ms | deadline floors |
| Ignore a skipped job | CI requires exact attempt |
| Ignore the prior run ID | stale ready observation |
| Disable strict parser veto | strict hook handles malformed input |
| Replace drift validation with unconditional success | malformed lifecycle |
| Ignore the remembered policy digest | startup resume and compact |

## Remaining acceptance by task

The [implementation plan](../../plans/001_codex_support.md) groups CDX-001 through CDX-013 into one acceptance stage. Its release checks are outstanding, so task boxes remain open. This table distinguishes delivered code from unverified behavior.

| Task | Delivered locally | Evidence still needed |
|---|---|---|
| CDX-001 to 005 | Frozen manifest, named suite runner, installer, context, guard, watcher and real CLI transport tests | Independent replay, broader per-case red evidence, true host replacement controls and controlled paired comparison |
| CDX-006 | Preview, activation, reviewed adoption, lifecycle log, upgrade, rollback and journal recovery | Existing owner-customized project walkthrough |
| CDX-007 | Eight native role definitions and explicit runtime mapping | Live role/effort routing, host boundaries, false-green and conflict drills |
| CDX-008 | Inventory, text canonicalization, binary checks and kit-free refresh | Cross-platform clean clones with real Git attributes and project assets |
| CDX-009 | Hook registration, startup recovery, binding, digest and handoff checks | Real resume, manual compact, child recovery, collision and paired-client proof |
| CDX-010 | Strict adapter, two parser vetoes and branch-aware closeout | Host-enforced protection of active scripts and dependencies, timeouts and live PR checks |
| CDX-011 | Monitor and REST classification for agents and CI | Actual worker interruption and recovery, complete live draft and ready cycles |
| CDX-012 | Opt-in drift and same-source copy checks | Filled database and no-database consumer projects with all actual gates |
| CDX-013 | Windows and Linux workflow with aggregate failure checks | Protected bootstrap, both real runner results and draft dispatch |
| CDX-014 | Setup guides, model mapping, memory, upgrade and rollback instructions | Paired human walkthrough, consent and migration confirmation |
| CDX-015 to 017 | [Live checklist](../../manual_smoke_check.md) and [handoff](../../handoff/002_codex_preview.md) | Independent verifier, live receipts, authorized draft, exact-head dispatch and protected closeout |

The build agents stopped before editing code. The parent completed the implementation. The original design review cannot substitute for a release review. No GitHub CLI access was used. No remote publication, personal hook approval, system-wide installation or external service change occurred. See [follow-ups](../../follow_ups.md).
