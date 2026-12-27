# Plan 004: Qualify trusted hybrid releases and reversible upgrades before a pilot

**Status:** BLOCKED — on hold by the owner since 2026-12-27, together with Plan 003 (see `docs/gate-reports/plan-004/memory.md`)
**Created:** 2026-12-17
**Risk class:** Class A — release approval, installation, host enforcement and CI. No product schema, database migration, authority, registry or invariant edits.
**Branch:** `plan/004_hybrid_qualification`, new off `main` at `51f1b22`
**Task ID prefix:** QUA
**Total tasks:** 18 (QUA-001 … QUA-018)
**Origin:** Owner requested a separate plan on 17 December after a secondary review of Plan 003. This proposal covers the work between the two-hook preview and a controlled pilot.
**Authority docs:** None in the source kit. Preserve Plan 001 §§4, 7–9 and the proposed Plan 003 §§3–5, 7–9. Consumer authority, role restrictions, consent and branch protection remain binding.

---

## 1. Why This Plan Exists

A project can check that its payload matches its lock without knowing whether anyone approved that combination. A newer kit can refuse to deactivate an older installation if its verifier changed. A session can show old instructions alongside a stop message. Each of these can leave an operator with a green check that answers the wrong question.

A Windows control on the preview at `ac62954` restored fixture A in an empty home. Fixture B immediately passed doctor using the same cache. Removing B's bundled payload failed only B. Repacking a harmless session comment produced another accepted 0.1.0 with a distinct digest. The two cache entries coexisted. Keep that isolation and cold offline recovery. Add evidence of publication and approval before accepting a release.

**Dependency.** [Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) is separate. Its HYB-013 closes the preview only. It has no merge approval. Before implementation, verify the approved baseline on main, update this branch through normal change control, reconcile the queue and refresh every reference and failing test below. If the preview changes direction or does not land, revise this proposal and repeat design review. Do not copy unmerged implementation files into this branch.

## 2. Confirmed Current State (verified 2026-12-17 at 51f1b22 and 20c5e50)

- Main `51f1b22` has outstanding live checks for startup, workers and protected close-out (`docs/manual_smoke_check.md:5–31`, `docs/plans/001_codex_support.md:176–179`). Preserve these controls. The remaining references describe [the preview snapshot](https://github.com/real-sma11/Engineering_template/tree/20c5e50), which is absent from this proposal's starting branch.
- `hybrid/pack.mjs:28–48` emits two standalone sources, two local adapters, a verifier and a lock across five files. `hybrid/runtime.mjs:75–145` checks shape, hashes, project copies and cached bytes and parses the verified buffer. Both the lock and bootstrap are trusted inputs.
- `enable-codex.mjs:29–54,59–92` checks kit expectations and binds a briefing to policy and runtime. `HYBRID_SETUP.md:115–142` limits upgrades to a compatible pair. `HYBRID_SETUP.md:65–79` depends on operators installing required CI steps.
- `docs/gate-reports/plan-003/gates.md:71–90,98–111` records scripted delivery and fork STOP alongside inherited context. `docs/manual_smoke_check.md:35–74` leaves live controls unchecked. That evidence cannot establish worker isolation, permission enforcement or freshness before an action.

## 3. What This Plan Delivers

1. A maintainer can identify an approved release, review its contents, withdraw it and detect a substituted verifier, payload or required check.
2. An operator can preview an upgrade that changes the verifier, adapters and optional Codex files. Recovery preserves local settings and approved project documents, including after interruption.
3. An independent observer can tell which client, platform and version combinations qualify. The owner gets a disposable trial report and an explicit go or no-go decision before any real pilot.

## 4. Design Detail

### Entry and baseline

Resolve §5 first. Verify the dependency and review this plan before starting work. Re-run Plan 001's local control and equivalent hybrid workflow on the same synthetic project, one client at a time. Include fresh and existing installs, default and selected branches, linked worktrees, current and previous supported versions, with Codex enabled and absent. Capture Windows PowerShell and Linux Bash results separately. Do not assume that a documented lifecycle event works on the pinned version.

### Trust and recovery

Keep the local installation supported and hybrid opt-in. Keep an explicit restore from reviewed local bytes for a fresh offline checkout. No silent updates or fallback. Compare a reviewed vendor copy and an independently transported offline bundle in a disposable experiment before changing packaging. Compare decoded guard and startup sources with the canonical sources and prove deterministic repacking. Preserve execution from verified bytes. A multi-file alternative must cover dependencies and survive replacement between verification and use.

Proposed release record fields are schema, exact version, source commit, payload digest, canonical file digests, compatible bootstrap and adapter versions, compatible project format, issuer, approval identity and withdrawal status. Bind version to immutable content at publication. A developer's local pack is not a publication. Retain prior approved releases for rollback. Reject a second publication of different bytes at the same version. Explicitly test withdrawal, stale approval information and loss of the original kit.

The consumer chooses a pin. A required check outside the proposed change authenticates the release record and expected verifier, adapters, guard dependencies, registrations and CI coverage **before executing consumer code**. A pull request cannot bless itself by changing that check or its inputs. Prove the enforcement point with an isolated protected test project before claiming support. Keep the ordinary strict drift job, unconditional restore and doctor and aggregate gate. Bind successful evidence to the repository, PR, head, workflow, run, attempt and complete dependency list. A missing, stale, cancelled, skipped or substituted result cannot pass.

### Reversible transition

Use a trusted, independently obtained maintenance tool while all clients are closed. Compare current content with authenticated previous inventory and an explicit compatibility table. Support the previous two approved formats in fixtures, label synthetic predecessors honestly and refuse unknown or withdrawn paths. Do not execute an untrusted old verifier. Prove administrator recovery when the prior kit is unavailable. Preserve owner changes, including extra hooks and existing memory. Present conflicts and explicit reconciliation steps. Never auto-bind, silently adopt, clean or overwrite unknown content.

Preview lists paths, before and after hashes, required trust renewal and rollback source. Apply repeats validation, takes exclusive ownership, journals verified old and new state, stages the complete set and publishes the pin last. Include optional Codex inventory and receipts. Protected actions stay blocked during transition. On restart accept only journaled states with matching bytes. Recover forward or roll back to an approved version. Quarantine unexplained corruption with operator involvement. Reject a second writer. Compare managed and unmanaged bytes after recovery and exercise another project sharing the cache.

### Effective sessions and protected actions

Require independent preflight before a protected action. Bind project and worktree identity, approved release, policy, applicable skills, role, scope, active instructions and session to verified delivery. Check changes between events as well as on restart. A stop message, a self-report or a digest from disk alone cannot authorize action. Require a fresh verified session when stale. Keep unsupported fork paths blocked even when they inherit a complete old briefing.

Test each supported client and operating system with a healthy action and a matching denied action. Observe the actual subprocess or file effect using harmless markers. Include missing trust, malformed input, crash, timeout, output truncation and absent hooks. Verify host or operating system protection against shell, direct editor, alternate tools and children changing control files, dependencies or parent directories. A diagnostic that cannot establish protection must leave the profile unqualified. Never claim that shell hooks alone enforce these rules.

Record the actual worker model, effort, assignment, allowed writes, policy and effective tools. Recover one pending writer at the original deadline after monitor termination, suspension or compaction. Check authority conflicts, a broken enforcement link, stale reviews and false green worker reports. Keep evidence sanitized. Never retain credentials, actual private prompts or unrelated project contents.

## 5. Decision Required

See the [owner brief](../gate-reports/plan-004/decisions.md). Recommendations are proposals. No implementation begins on an assumed answer.

1. [NEEDS CLARIFICATION: When approval information is stale offline, block protected work until refreshed or allow an explicitly bounded offline window?] Recommend blocking protected work while keeping offline recovery available. This favors withdrawal safety and can delay disconnected work.
2. [NEEDS CLARIFICATION: For malformed protected events, require both hybrid clients to deny or keep legacy Claude behavior and restrict that profile to supervised use?] Recommend denial. A harmless action may need to be reissued after recovery.
3. [NEEDS CLARIFICATION: Who may approve and withdraw releases, the owner alone or named maintainers with independent approval?] Recommend the owner initially. This limits access but makes release timing dependent on owner availability.

## 6. Tasks

Start after the entry conditions in §4. Use the named paths as proposed write sets and revalidate them against the actual merged baseline.

- [ ] **QUA-001** — Add failing cases to `tests/hybrid-qualification.test.mjs` and register them in `tests/cases.json`. *Acceptance:* the §7 focused run detects substitution, incompatible upgrade and stale-action gaps on the baseline for the intended assertions, with successful healthy controls and no missing-module failures.
- [ ] **QUA-002** — Record paired live control results in `docs/gate-reports/plan-004/baseline.md` (depends: QUA-001). *Acceptance:* each proposed profile has versions, operator, actual delivery comparisons and negative evidence. Unsupported profiles are explicitly excluded. Resolve blockers for any required profile.
- [ ] **QUA-003** — Exercise release distribution and host capabilities in `tests/hybrid-qualification.test.mjs` and record the selected design in `docs/gate-reports/plan-004/design.md` (depends: QUA-002). *Acceptance:* two clean packs agree, a one-line change is readable, cold offline restore works and a dependency swap cannot execute. Document observed plugin limitations before relying on any client-native distribution.
- [ ] **QUA-004** — Implement reviewed release records and verification in `hybrid/release.mjs` and `hybrid/pack.mjs` (depends: QUA-003). *Acceptance:* altered bytes, unknown issuer, reused published version, expired evidence under the chosen rule and withdrawn releases fail. Two valid releases coexist.
- [ ] **QUA-005** — Specify and test the independent approval check in `HYBRID_SETUP.md` and `tests/hybrid-qualification.test.mjs` (depends: QUA-004). *Acceptance:* a disposable protected consumer rejects a changed lock plus matching payload, replaced loader, changed registration, changed check and a deleted workflow step before any fixture code runs. A valid control passes.
- [ ] **QUA-006** — Extend `root/scripts/eng/drift-check.mjs` and `hybrid/runtime.mjs` diagnostics (depends: QUA-005). *Acceptance:* strict drift detects each managed change and missing CI coverage. Missing cache names operator restore and doctor. Corruption cannot trigger overwrite. Stock projects retain their checks.
- [ ] **QUA-007** — Add upgrade, rollback and power-loss cases to `tests/hybrid-upgrade.test.mjs` and register in `tests/cases.json` (depends: QUA-004). *Acceptance:* before implementation a changed verifier blocks the legacy route. Test every publication boundary, two prior fixtures, both Codex states and user modifications with byte snapshots.
- [ ] **QUA-008** — Implement preview, compatibility and recovery in `enable-hybrid.mjs`, `enable-codex.mjs` and `hybrid/transition.mjs` (depends: QUA-006, QUA-007). *Acceptance:* no preview writes, no old verifier execution, deterministic recovery after each interruption, no mixed release usable and approved rollback restores all managed bytes.
- [ ] **QUA-009** — Exercise concurrent restores, old installs, custom hooks, disputed memory ownership and shared-cache damage in `tests/hybrid-upgrade.test.mjs` (depends: QUA-008). *Acceptance:* one writer completes, refusals preserve snapshots, no silent binding or data loss occurs and an unrelated pin remains usable.
- [ ] **QUA-010** — Extend `tests/hybrid-host.test.mjs` and `tests/probe.mjs` with event and permission controls (depends: QUA-002). *Acceptance:* a deliberately stale session, missing role and truncated briefing each fail the intended test against the prior behavior. Capture before and after marker state.
- [ ] **QUA-011** — Enforce session freshness and agreed event behavior in `hybrid/guard-bash.mjs`, `hybrid/session-start.mjs`, `hybrid/runtime.mjs` and generated Codex paths in `enable-codex.mjs` (depends: QUA-008, QUA-010). *Acceptance:* changing release, policy, role or required skill independently blocks the next protected action. A fresh verified session resumes allowed work.
- [ ] **QUA-012** — Run the lifecycle matrix in `docs/manual_smoke_check.md` and save `docs/gate-reports/plan-004/hosts.md` (depends: QUA-011). *Acceptance:* compare complete required text on root, subdirectory, linked tree, restart, resume, clear, fork, manual compact and three automatic compactions including mid-turn. No inherited stale context authorizes action.
- [ ] **QUA-013** — Qualify worker and machine isolation in `docs/gate-reports/plan-004/isolation.md` (depends: QUA-012). *Acceptance:* every claimed role has effective scope evidence, denied writes leave hashes unchanged, delegation fails outside authority, authorized scratch edits succeed and monitor recovery preserves one writer and its deadline.
- [ ] **QUA-014** — Wire collection into `.github/workflows/ci.yml`, `tests/ci-probe.mjs` and `tests/README.md` (depends: QUA-009, QUA-011). *Acceptance:* both heavy jobs collect every new case, verify both package pins, exercise stock and hybrid and feed the aggregate. An omitted suite, stale receipt or skipped job fails a negative control.
- [ ] **QUA-015** — Record protected workflow trials in `docs/gate-reports/plan-004/protected-ci.md` (depends: QUA-014). *Acceptance:* in an authorized disposable repository, verify draft registration, full dispatch, competing ready refusal, separate ready run, failed-job recovery and protected close-out. Deliberately stale or incomplete evidence cannot advance. No merge of this kit is authorized.
- [ ] **QUA-016** — Update `HYBRID_SETUP.md`, `CODEX_SETUP.md` and `docs/manual_smoke_check.md` (depends: QUA-013, QUA-015). *Acceptance:* an independent operator follows the published install, update, withdrawal, recovery and deactivation steps in a fresh disposable clone with no global trust edit.
- [ ] **QUA-017** — Run a paired disposable pilot and record `docs/gate-reports/plan-004/pilot.md` (depends: QUA-016). *Acceptance:* record per-profile pass, fail or unsupported, cold and warm timings, regressions, false denials, costs and rollback evidence. A missing mandatory observation yields no-go. A successful disposable trial still requires owner authorization for a real pilot.
- [ ] **QUA-018** — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened (depends: QUA-017). *Acceptance:* independent verification and every required job on the exact final head pass without skips. Record gates and review history under `docs/gate-reports/plan-004/`. Leave ready and merge decisions separate.

## 7. Testing

For the proposal itself run the first command. Run the complete list only after implementing the approved plan on the verified baseline. Use Node 24, Git, Bash and isolated homes. For the CLI probe supply the reviewed pinned installation under RUNNER_TEMP as described in the kit tests.

```sh
node root/scripts/eng/plan-lint.mjs --root . docs/plans/004_hybrid_qualification.md
node root/scripts/eng/plan-lint.mjs --root .
node --test tests/hybrid-qualification.test.mjs tests/hybrid-upgrade.test.mjs
node --test tests/hybrid.test.mjs tests/hybrid-host.test.mjs
node tests/run.mjs
node root/dot-claude/hooks/guard-bash.mjs --self-test
node root/scripts/dashboard/selftest.mjs
node tests/ci-probe.mjs
git diff --check origin/main...HEAD
```

During QUA-001 run only the first new test file with `node --test tests/hybrid-qualification.test.mjs`. Require failure for the stated reasons before each fix and successful controls after it. Run every case with zero skips or leftovers after integration. Repeat after final records. In disposable consumers run `node .engineering/runtime.mjs restore`, `node .engineering/runtime.mjs doctor`, `node scripts/eng/drift-check.mjs --strict`, the installed guard self-test and the complete project gates. Preserve default behavior and require an explained, reviewed fixture update for any intentional installed-tool change. No product schema, new registry or database change is proposed. Retain existing database and invariant controls wherever applicable to a test consumer.

An independent verifier reruns all relevant commands in a fresh clone, deliberately breaks and restores each important check, and records the failed assertions and restored clean state. Require exact-head quick, Linux, Windows and aggregate results and all consumer checks. Save sanitized evidence per profile, including actor, date, source and release identities, host build, role, model, effort, expected and observed outcome, timing, worktree identity and before/after hashes. Never classify scripted probes as authenticated sessions.

## 8. Follow-ups / Out of Scope

[Owner decisions and operator access](../follow_ups.md) are required for approval policy, isolated live clients and a protected test repository. The [manual checklist](../manual_smoke_check.md) governs human observations. A real pilot, publishing to users or changing production trust requires independent explicit approval after reviewing the disposable results.

## 9. Authority Note

No authority edits or consumer authorization. Project rules outrank runtime defaults. Preserve Plan 003 §5's separate work on generic source separation, component selection and keeping existing documents, including the Plan 002 §4.6 registry decision. This plan qualifies the two-hook boundary. Additional providers, browser tooling, changes to packaging scope and broader feature adoption require separate proposals. The secondary review supplied evidence and suggestions only.
