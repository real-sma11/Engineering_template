# Design review history for Plan 001

[Implementation plan](../../plans/001_codex_support.md) | [Planning evidence](design-evidence.md)

## Outcome

Both review rounds are complete. The independent checks closed all 23 finding IDs. Two reviewers independently reported the same rollback defect in round 2. Counts below refer to reports. The original verdicts describe the frozen drafts, and the checks describe the revisions.

| Round | Frozen draft | Design | Security and testing | Orchestrator | Revised plan | Independent check |
|---|---|---|---|---|---|---|
| 1 | `df474d4` | 1 blocker, 8 major, 1 minor | 2 blockers, 4 major | 2 major, 1 minor | `67a6dd0` | 19 closed |
| 2 | `67a6dd0` | 2 major | 1 major | 1 major | `de6e7ce` | 4 closed |

The review covers the design. No implementation or live-client acceptance is claimed.

## Round 1

Review input df474d4a421749f1e8a8b18ea2aaef1e458fe983 against 997dc4ce3ed30131f85f23048df4abc58db1cb28. Both reviewers worked independently without repository writes.

### Design review

**Reviewer:** design-reviewer, Codex (high effort). **Date:** 2026-12-14. **Against:** docs/plans/001_codex_support.md at df474d4a421749f1e8a8b18ea2aaef1e458fe983, code at 997dc4ce3ed30131f85f23048df4abc58db1cb28. "Plan" below denotes that frozen file.

**VERDICT: FAIL - 1 blocker, 8 major, 1 minor**

#### Findings

##### F-1-D1 - The last task depends on evidence from its own future commit (blocker)
- **Claim:** CDX-017 cannot be ticked with evidence under the prescribed close-out order.
- **Evidence:** Plan:84,109-110 requires a verifier before close-out and exact-head full dispatch to accept the last tick. root/CLAUDE.template.md:225-229,553-569 and root/dot-claude/skills/milestone-gate/SKILL.md:20-27 require the tick and records committed before final verifier and dispatch.
- **Why it matters:** Ticking after a successful dispatch changes the SHA and invalidates that evidence. Ticking before dispatch claims an unverified result. CDX-016 alone covers an older tree.
- **Fix:** Separate CDX-016 candidate verification from the mandatory recheck at the final commit. Make CDX-017 tickable on the verified local gates, committed records, draft and candidate evidence. Explicitly require a second local run, independent final-SHA verification and full draft dispatch on the pushed final SHA before ready. Keep post-commit evidence on the PR or in scratch. Repeat on a new SHA if anything changes.

##### F-1-D2 - The first stage cannot finish green and its acceptances are transient (major)
- **Claim:** CDX-001 through CDX-005 form a tests-only stage with mandatory red checks, and several tasks depend on absence of files that later tasks install.
- **Evidence:** Plan:84,92-105,117-123. root/CLAUDE.template.md:229,468-478 and root/dot-claude/skills/milestone-gate/SKILL.md:48-49 require full stage gates and repeatable acceptances after the last edit.
- **Why it matters:** The suite must fail on missing modules to pass this stage's stated red checks. Running those checks against the final tree invalidates them. CDX-006 cannot test a complete installation or CDX-009 a working hooks file before CDX-010 through 012 deliver the payload.
- **Fix:** Make red evidence a pre-fix checkpoint within a stage spanning the corresponding green work. Specify commands with two separate inputs, an immutable baseline fixture with exact expected failures and the candidate where every case must pass. Split component tests from a complete installed-payload acceptance after CDX-012. Reject import errors as proof of behavioral failures.

##### F-1-D3 - The published skills lose their maintenance path after setup (major)
- **Claim:** CDX-008 puts refresh only in a source-kit command. CDX-014 omits installation of a durable refresh path and proof that the setup commit contains the full payload.
- **Evidence:** Plan:39,47,99-101,105,107. AI_SETUP_GUIDE.md:569-573 stages specific directories excluding .agents and .codex and forbids committing the kit. AI_SETUP_GUIDE.md:695-696 and README.md:34-35 explicitly allow deleting it. root/scripts/eng/closeout-guard.mjs:78 checks only tracked changes.
- **Why it matters:** A local opt-in can work yet vanish in a fresh clone. Even when staged, an ordinary edit of a canonical skill after kit deletion must fail parity with no available refresh command.
- **Fix:** Add exact opt-in staging and tracked-file verification to Phase 7 and legacy steps. Install a consumer refresh/check command sharing the inventory logic. In CDX-001/002/008/014 test a new clone without the source kit, refresh after changing a canonical skill and asset, and verify strict drift and independent-edit refusal.

##### F-1-D4 - No path from installed settings to the close-out process (major)
- **Claim:** CDX-010 covers the hook but does not deliver the common branch selection promised in section 4.
- **Evidence:** Plan:74,84,103-104. root/dot-claude/hooks/guard-bash.mjs:3042-3057 and root/scripts/eng/closeout-guard.mjs:45-49,63-68,106 use process environment and fallbacks. Neither reads .claude/settings.json. A child hook cannot set the environment of a later independent invocation.
- **Why it matters:** With trunk configured and origin/HEAD missing, a clean checkout on trunk passes the default branch test of --may-push when called directly outside Claude. The hook's own fixtures can all pass.
- **Fix:** Specify a Codex-side runner or mandatory checked invocation for both guard modes, parsing and validating the installed branch and passing ENG_DEFAULT_BRANCH to the real guard process. Cover missing or stale origin/HEAD, environment and remote conflicts, non-main and linked worktree execution with actual exit assertions.

##### F-1-D5 - Byte-identical publication has no cross-checkout hash contract (major)
- **Claim:** CDX-008 and CDX-012 compare installed bytes to a tracked hash without defining how Git checkout conversions affect that hash.
- **Evidence:** Plan:41,47,101,105,114-125. install.mjs:116,132 compares and copies raw bytes. MANIFEST.md:64-131 lists no installed line-ending policy. Repeating an install from identical inputs does not exercise checkout conversion.
- **Why it matters:** A CRLF checkout can publish matching skill copies and a CRLF digest. A clean LF checkout of the same commit still has equal copies but a different digest. Refresh then misidentifies owner edits or Linux CI rejects the installation.
- **Fix:** Keep local byte equality and define stable inventory digests over Git-canonical bytes, with binary assets unchanged and incompatible attributes rejected, or pin reviewed per-path attributes. Test a commit rechecked with opposite autocrlf settings, binary assets, and a deliberately divergent copy.

##### F-1-D6 - The installed role bodies conflict over who may tick tasks (major)
- **Claim:** CDX-007 instructs children to read and follow existing roles, but the compatibility table does not resolve a concrete parent-only duty.
- **Evidence:** Plan:55,64,68,84,100. root/dot-claude/agents/fixer.md:12-14,26-31 directs the fixer to tick and record. root/CLAUDE.template.md:428-431 reserves both to the orchestrator. root/dot-claude/agents/planner.md:28-30,42-45 allows review dispositions in addition to the plan.
- **Why it matters:** A fixer can mark work done before parent verification or both parties can edit the same records. A literal plan-only planner cannot write dispositions.
- **Fix:** In runtime.md and TOML explicitly assign ticks, gate records and final status to the parent. A fixer hands over proposed entries and evidence. Permit the planner its exact review-history path for revisions. Test a deliberately false fixer result and a revision after compaction, asserting actual file permissions and outcomes.

##### F-1-D7 - The paired startup drill specifies an unsupported Claude path (major)
- **Claim:** The identical surface drill demands complete startup bodies on linked-worktree and compact continuation without specifying how unchanged Claude can meet or prove this.
- **Evidence:** Plan:49-51,62,127-136. The unconditional failed cheap attempt in the role drill also conflicts with the explicitly allowed strong-only fallback. root/CLAUDE.template.md:35-41 directs Claude resume from the main checkout. root/dot-claude/hooks/session-start.mjs:58-71,109-129 emits capped pointers only, including a preference for a worktree index alone. docs/gate-reports/plan-001/design-evidence.md:18-29 captured full bodies only for the simulated Codex endpoint.
- **Why it matters:** A compliant Claude baseline can fail the mandatory matrix. Conversely a tester could call a pointer or a model's assertion a full read, which the baseline evidence explicitly rejects.
- **Fix:** Separate shared outcome checks from surface-specific delivery checks. Resume Claude at main and check explicit whole reads there. Exercise native Codex worktree and compact events separately. Specify admissible evidence per client for complete normalized reads before substantive action, including recovery reads for spill. For strong-only profiles, exercise the one-attempt failover on the actual configured implementer. Require separate trial evidence before enabling a cheaper model. Missing evidence blocks the corresponding claim.

##### F-1-D8 - Pre-existing Codex files have no convergent merge path (major)
- **Claim:** The existing-install procedure rejects differing targets on every run without defining how a preserved compatible customization becomes accepted.
- **Evidence:** Plan:39-45,99,107. AI_SETUP_GUIDE.md:327-335 merges settings and hooks by key. The new preview rejects all differing targets while apply creates exclusively.
- **Why it matters:** Preserving an unrelated key in an existing .codex/config.toml means the file still differs from the template after a correct manual merge. A second apply conflicts again. Overwriting the file would discard the user's key.
- **Fix:** Define an explicit reviewed adoption route for existing shared config and hooks. Preview the merged artifact in scratch, validate mandatory values, capture approved hashes, then recheck before accepting already-merged files without rewriting them. Test unrelated settings, conflicting hooks, failed adoption and reapplication after edits.

##### F-1-D9 - The supervision tests can pass without exercising the parent (major)
- **Claim:** The only executable watch deliverable is a timeout notifier, while CDX-004/011 claim deterministic transcript tests of parent-controlled CI correlation and recovery.
- **Evidence:** Plan:80-84,97,104,123,133. The two parent procedures live in runtime.md. root/scripts/eng/closeout-guard.mjs:100-115 checks open PRs and lag, not workflow identity, attempt or job results.
- **Why it matters:** A test-only classifier can reject a wrong SHA while the published procedure still follows a stale green attempt. A process killed after worker launch but before storing the ID has no defined replay path.
- **Fix:** Put the decision logic used by the parent in watch.mjs, with explicit inputs and outcomes for ambiguous launches, deadlines, run identity, attempts and job completeness. Require the actual parent to call it. Persist a pending launch in a discoverable per-project log before dispatch and reconcile after interruption before any replacement. Exercise the shipped command against the transcripts, plus the actual parent in paired drills.

##### F-1-D10 - The default-install baseline is ambiguous (minor)
- **Claim:** CDX-001 does not distinguish payload compatibility from exact byte equality.
- **Evidence:** Plan:94,103,105. install.mjs:124-137 copies files from root unchanged. Both guard-bash.mjs and drift-check.mjs will change.
- **Why it matters:** A literal baseline snapshot fails on two intended changes, while just counting files misses an accidental replacement.
- **Fix:** Compare exact path sets, .gitignore additions, unchanged bytes outside the two named files and behavior for both changed modules under Claude-only fixtures. Require zero newly installed Codex paths by default.

#### Owner questions

None identified for this design. Live permissions and qualification remain rollout prerequisites.

#### Checked and sound

- Frozen commits verified by git log -1. git diff --stat main HEAD lists three docs files only. docs/plan_sequence.md:9 keeps the build open.
- node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md printed "plan-lint: 1 file(s), 0 FAIL, 0 WARN". Plan:8,92-110 has 17 sequential tasks within the cap.
- install.mjs:49-51,89-105,124-148 supports keeping optional payload separate. AI_SETUP_GUIDE.md:319-326 confirms the one-install rule.
- root/dot-claude/settings.template.json:8-33 and root/dot-claude/hooks/guard-bash.mjs:3916-3941 support the cited current hook behavior. Eight role files and sixteen skill directories were present.
- root/dot-github/workflows/ci.yml:40-50,149-188 and root/scripts/eng/closeout-guard.mjs:100-113 support the need for separate draft/ready checks and pagination. Plan:80 matches root/dot-claude/skills/orchestrator/SKILL.md:68-72 on deadline arithmetic.

#### Not checked

No client, network, account, live CI, destructive test or simulated server execution. The recorded experiment and parser counts were read as prior evidence only. Implementation does not yet exist. External product documentation was outside this local-only review.

### Security, authority and tests
**Reviewer** reviewer, 2026-12-14. Plan docs/plans/001_codex_support.md at df474d4a421749f1e8a8b18ea2aaef1e458fe983, source at 997dc4ce3ed30131f85f23048df4abc58db1cb28.
**VERDICT: FAIL - 2 blocker, 4 major, 0 minor**

#### Findings

##### F-1-S1 - Context failures silently become permission (blocker)
- **Claim** Exporting realCtx and checking exceptions and dual parser agreement cannot guarantee denial for unresolved context.
- **Evidence** Plan lines 74, 96, 103, 123. root/dot-claude/hooks/guard-bash.mjs:3046-3051 collapses all Git failures to null. Lines 3080-3084, 3095-3107 and 3130-3150 treat failed upstream, push config and worktree queries like absent data.
- **Why it matters** A timeout reading saved push rules can look like no risky config in both parsers even when the branch and initial repository lookup succeeded.
- **Fix** Give Codex an opt-in strict context path preserving exit status, separating expected missing keys from failure, denying unresolved required reads. Keep Claude defaults unchanged. CDX-003/010 must inject each timeout, partial listing and error after successful root discovery and assert exit 2 plus benign controls for genuinely absent config.

##### F-1-S2 - Unverified handoff pointers cross project boundaries (major)
- **Claim** The plan requires whole reads of absolute handoff pointers without defining how to establish provenance.
- **Evidence** Plan lines 49-51, 95, 130-131. root/dot-claude/hooks/session-start.mjs:57-66 maps all punctuation to hyphens. Two distinct sibling repositories named a-b and a_b map to one memory folder. Lines 81-98 interpolate Git names in displayed commands.
- **Why it matters** A sole stale memory file pointing into another repository produces no main/worktree conflict. Following it can expose unrelated data or carry a different project's ruling into this run.
- **Fix** Before reading or writing memory verify project identity, refuse collisions, resolve handoff targets under docs/handoff of verified worktrees sharing the common Git directory, reject links and foreign or stale paths, and treat Git names as data via argv. Add CDX-002 paired collision, foreign target and valid sibling cases.

##### F-1-S3 - Operator review has no enforced lifetime (blocker)
- **Claim** A trusted hook's implementation can change between inspection and execution.
- **Evidence** Plan lines 68, 74-76, 102-103. docs/gate-reports/plan-001/design-evidence.md:33 reports a script-only edit retained trust. The plan instructs the operator to inspect after changes but defines no barrier before the next invocation.
- **Why it matters** During a harness update the next tool call can already run a modified dependency. A startup canary and tracked inventory checked later cannot protect this transition.
- **Fix** Isolate all active hook entrypoints, settings and dependencies from worker writes. Require changing these only in an inactive copy with the running client pinned to reviewed code, or suspend execution until reinspection and restart. Add CDX-003/005 controls for a script-only and dependency-only alteration between calls with unchanged hook JSON. Prove altered code does not run before review, otherwise block qualification.

##### F-1-S4 - No-skip and red-first checks have no executable gate (major)
- **Claim** The listed combined Node command does not enforce suite-level collection, skips or red reasons.
- **Evidence** Plan lines 92-98, 106, 114-123. root/dot-claude/skills/validation-and-qa/SKILL.md sections 5-6 require per-test red for the right reason, no skips and nonzero collection. CDX-001 to 004 accept absence of components without distinguishing loader failure from failing assertions.
- **Why it matters** A missing import can hide all negative cases. One green suite can mask an empty file or skipped cases in another.
- **Fix** Add a test-runner check in the first stage with exact local and CI command. Inspect structured per-file leaf results against named expected cases, reject no cases, skips, TODOs, import errors and missing suites. Record each expected assertion red before implementation and green after. Include empty and skipped suite controls alongside passing siblings.

##### F-1-S5 - Baseline equivalence lacks a stable oracle (major)
- **Claim** CDX-001 does not define what can differ from baseline once two files under root change.
- **Evidence** Plan lines 94, 103, 105, 123. install.mjs:98-107,125-152 copies both scripts. root/dot-claude/skills/validation-and-qa/SKILL.md section 6 forbids relying on live Git history.
- **Why it matters** A byte-for-byte baseline test fails on planned edits. Two identical new installs would both pass determinism despite the same unwanted change.
- **Fix** Freeze a fixture manifest from 997dc4c with mapped paths, digest policy and ignore entries. Require exact comparison except for the two reviewed scripts, whose unchanged Claude-only behavior must be fixture-tested with both absent and unrelated unmanaged Codex directories. Keep same-input determinism separate.

##### F-1-S6 - Draft registration race omitted from the gating procedure (major)
- **Claim** A successful manual dispatch alone does not prove the draft push run has registered.
- **Evidence** Plan lines 84, 97, 104, 133. root/CLAUDE.template.md:569-572 and root/dot-claude/skills/orchestrator/SKILL.md:145-146 require waiting for registration. root/dot-github/workflows/ci.yml:14-17 describes per-ref cancellation.
- **Why it matters** A delayed draft run can supersede the ready run on the same commit, leaving the PR ready with a cancelled required lane.
- **Fix** Before promotion verify registration of the draft PR event for its current head separately from successful dispatch. Add a delayed draft transcript in CDX-004/011 proving the parent withholds ready until registration and blocks on timeout.

#### Checked and sound

- Frozen plan and parent verified via git log -1. Node plan-lint --root . on the specified plan printed 1 file(s), 0 FAIL, 0 WARN.
- Plan lines 80-82 keep the original deadline on rearm and match orchestrator lines 65-70. Lines 84 and 136 correctly reject skipped required lanes and unverified live support. Plan section 9 retains root/CLAUDE.template.md:63-66 owner-only authority edits.
- Read-only parser check with synthetic context and zero through seven env prefixes blocked the prohibited fixture in both modes (16/16). No shell fixture executed.

#### Not checked

- No implementation, destructive mutations, live credentials, remote CI or model/Desktop calls. Existing evidence is experimental only. No new owner ruling identified. Dispatch bootstrap remains an explicit authorization dependency under plan line 123.

### Orchestrator checks

#### F-1-O1 - Fresh setup still assumes Claude is running (major)

- Evidence at 997dc4c in AI_SETUP_GUIDE.md lines 105-135, 355-390, 501-552 and 569-573. The setup instructions check Claude, choose its model and write those choices to source files.
- A Codex-first owner can be blocked before reaching the enablement step or overwrite Claude model choices with incompatible names.
- Provide a fresh path without a local Claude account or executable. Preserve correct Claude defaults, distinguish optional memory consent from required shared state for full operation, cover both clients in qualification, and reconcile all shipped guides.

#### F-1-O2 - CI observation must work with the recommended token (major)

- Evidence at 997dc4c in AI_SETUP_GUIDE.md lines 109-116 and 575-626. On gh 2.100.0, `gh run watch --help` explicitly excludes fine-grained PATs.
- A scripted watch can fail even with the recommended credentials. The kit lacks a default-branch dispatch workflow for its first PR.
- Specify bounded REST polling with pagination, attempts, logs, permission controls and failure handling. Give an authorized route to initialize dispatch without weakening the draft rule.

#### F-1-O3 - Use the literal task prefix (minor)

- At df474d4 the header includes the numeric format in the prefix. See root/CLAUDE.template.md line 188 at 997dc4c. Use CDX for tools that append the sequence number.

### Revision 1 dispositions

All findings fixed in the proposed design on 2026-12-14. Implementation and live proof remain pending.

| Finding | Change |
|---|---|
| F-1-D1 | CDX-016–017 and §7 separate candidate evidence from mandatory final-SHA verification, with subsequent evidence outside the commit. |
| F-1-D2 | One red-to-green stage through CDX-013, with replayable baseline assertions, component tests and installed acceptance at CDX-012. |
| F-1-D3 | CDX-008 and 014 install refresh and verify explicit staging and a kit-free clone. |
| F-1-D4 | CDX-010 passes validated branch to both real guard modes. §7 tests actual exits. |
| F-1-D5 | §4 defines local equality and canonical hashes. CDX-008 exercises cross-platform checkouts and binary assets. |
| F-1-D6 | §4 assigns records to parent and dispositions to planner. CDX-002 and 015 challenge this division. |
| F-1-D7 | §7 separates Claude main resume and Codex lifecycle proof, testing failover with either tier. |
| F-1-D8 | CDX-006 adopts reviewed merged settings and hooks by approved hash, retaining unrelated keys. |
| F-1-D9 | CDX-004 and 011 exercise the actual parent command and pending launch recovery. |
| F-1-D10 | CDX-001 freezes default payload and two behavioral exceptions with S5. |
| F-1-S1 | CDX-003 and 010 add strict Git results and fault injection without altering Claude defaults. |
| F-1-S2 | §4 validates memory binding and handoff provenance before reads, tested by CDX-002. |
| F-1-S3 | §4 isolates active code and requires inactive updates. §7 tests mutation between calls. |
| F-1-S4 | CDX-001 and §7 check structured named leaf results in both modes and reject invalid suites. |
| F-1-S5 | §7 freezes paths, ignore lines and file digests separately from determinism and Claude behavior. |
| F-1-S6 | CDX-004 and 011 block promotion pending separate draft event registration. |
| F-1-O1 | CDX-014 covers Codex-first setup, separate model settings, consent and shared state. |
| F-1-O2 | §4 specifies paginated REST polling. §7 requires authorized protected dispatch bootstrap or stops. |
| F-1-O3 | Header uses CDX. |

Simplified by sharing one inventory implementation, one supervision decision command, one branch resolver and one fixture runner across both modes. No feature or security property removed. No owner ruling assumed.

### Independent fix-check 1

Revision 67a6dd01c5fc3803848a12e037ca6c2f7987df56.

#### Plan 001 - fix-check of revision 1 - both lenses

Reviewer Codex, independent reviewer, 2026-12-14. Plan docs/plans/001_codex_support.md at 67a6dd01c5fc3803848a12e037ca6c2f7987df56, kit 997dc4ce3ed30131f85f23048df4abc58db1cb28.

**VERDICT: PASS - 0 blocker, 0 major, 0 minor**

#### Findings

None. No owner question.

#### Checked and sound

All IDs below have prefix F-1-. References are revised plan lines unless otherwise specified.

- D1, S6, O2 closed at 96-98, 111, 118, 123-124, 144-146. Candidate and final verification are separate. Bounded API checks require draft registration before promotion and protected bootstrap where needed. Compare kit root/CLAUDE.template.md:553-572.
- D2, D10, S4, S5 closed at 106-120, 130-140. One assembly stage with named baseline and candidate assertions, invalid suite controls and two behavior-tested exceptions. Kit install.mjs:124-157 copies the payload and root/gitignore.append.txt:1-3 supplies three entries.
- D3, D5, D8, O1 closed at 39-51, 109, 113, 115, 119, 121. Codex-only setup, reviewed merge adoption, staging, installed refresh and opposite-checkout clone tests are specified.
- D4, S1, S3 closed at 78-86, 110, 117, 142. Both modes receive validated settings directly, with strict failures, real exit checks and active code isolation. Compare kit root/scripts/eng/closeout-guard.mjs:45-49,63-78,106.
- D6, D7, S2 closed at 53-55, 63-74, 109, 150-155. Project binding precedes reads, parent owns ticks and evidence, separate client recovery and tier checks are defined.
- D9 closed at 90-98, 111, 118, 156. Pending launch reconciliation and shipped decision command are exercised by transcripts and parent drill.
- O3 closed at 7. Literal CDX prefix.

git log -1 confirmed the specified revision. Reviewed df474d4..67a6dd01 changes and docs/gate-reports/plan-001/review-history.md dispositions. node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md printed "plan-lint: 1 file(s), 0 FAIL, 0 WARN".

#### Not checked

Plan fix-check only. No implementation, deliberate mutations, live clients, credentials, remote CI or unrelated sections checked.

## Round 2

Review input 67a6dd01c5fc3803848a12e037ca6c2f7987df56 against 997dc4ce3ed30131f85f23048df4abc58db1cb28. Both reviewers worked independently without repository writes.

### Design review

**Reviewer:** design-reviewer, Codex, high effort. **Date:** 2026-12-14. **Against:** docs/plans/001_codex_support.md at 67a6dd01c5fc3803848a12e037ca6c2f7987df56, code at 997dc4ce3ed30131f85f23048df4abc58db1cb28. Plan references below denote that frozen file.

**VERDICT: FAIL - 0 blocker, 2 major, 0 minor**

#### Findings

##### F-2-D1 - Preserved activation history can keep drift red after rollback (major)
- **Claim:** CDX-012 detects activation from a setup event or managed marker. A successful rollback must preserve history, yet no event ends an activation.
- **Evidence:** Plan:45,113,119,121. AI_SETUP_GUIDE.md:85 specifies chronological Events. The only specified Codex event is activation.
- **Why it matters:** After activating and removing the additions, a fresh installation still has the activation event but no inventory. Strict drift must reject that state. Ignoring the event when files vanish would also miss an accidental deletion.
- **Fix:** Specify paired activation and deactivation events. Append deactivation only after verified rollback. Derive active state from the newest valid event, failing on inconsistent surviving managed files. In CDX-006/012 test strict drift after activation, accidental inventory loss, rollback with preserved history, and reactivation.

##### F-2-D2 - The upgrade drill lacks a path for changed managed runtime files (major)
- **Claim:** The activation procedure can adopt merged config and hooks, but all other differing targets are conflicts and writes are exclusive. No upgrade transition is specified for e.g. an updated watch.mjs.
- **Evidence:** Plan:41-45 permits merges for obsolete base interfaces and shared configuration, line 51 covers skill refresh only, line 84 requires stopped clients for replacements, and line 121 requires an upgrade walkthrough.
- **Why it matters:** A clean version-one consumer upgrading to a release with a changed managed script will hit a conflict even when the installed script matches the recorded digest. A same-version rerun cannot prove upgrade.
- **Fix:** Define one reviewed path for version changes, e.g. verify old inventory, stop clients, back up and remove only unchanged obsolete managed files, apply reviewed new files, validate inventory and restart. Restore prior bytes on interruption and stop on independent edits. Include a two-version fixture with a changed non-skill script in CDX-006 and the CDX-014 walkthrough.

#### Owner questions

None. Both fixes concern the promised install lifecycle.

#### Checked and sound

- git log -1 confirmed the frozen plan and main commits. git diff --stat df474d4 HEAD showed only the plan and review history changed since round one. Baseline code, governing texts and design evidence remain unchanged.
- node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md printed "plan-lint: 1 file(s), 0 FAIL, 0 WARN".
- Plan:72-74,80,90-98 explicitly assigns records to the parent, supplies branch settings to both consumers and requires the shipped watcher check. Plan:106,138-146 separates red checkpoints, repeatable acceptance and final-SHA verification. Plan:150-159 distinguishes live client evidence from probes.

#### Not checked

No implementation, live client, external documentation, model, credentials, destructive operation, GitHub or CI execution. Baseline experiments were reviewed as reported evidence.

### Security, authority and tests
**Reviewer** reviewer, 2026-12-14. Plan docs/plans/001_codex_support.md at 67a6dd01c5fc3803848a12e037ca6c2f7987df56, source at 997dc4ce3ed30131f85f23048df4abc58db1cb28.

**VERDICT: FAIL - 0 blocker, 1 major, 0 minor**

#### Findings

##### F-2-S1 - Completed rollback still signals an enabled installation (major)
- **Claim** The drift opt-in rule cannot distinguish a historical activation from a currently enabled installation after rollback.
- **Evidence** Plan line 45 preserves setup history on rollback and requires base gates to pass. Line 119 detects opt-in by setup event OR managed marker and rejects missing inventory. Lines 113, 121 and 148 require rollback and strict installed checks.
- **Why it matters** Activate, then remove all reviewed optional files including the inventory on a fresh installation. The retained activation event still triggers the enhanced base drift check. Legitimate rollback fails the same way as accidental inventory deletion.
- **Fix** Append a completed deactivation event only after validating full rollback. Use the latest valid lifecycle event plus any remaining managed marker. Fail closed on partial rollback, residual managed files or missing inventory while active. In CDX-001/002/012/014 test active inventory loss, interrupted rollback, complete rollback preserving history with strict drift green, and reactivation restoring enforcement.

#### Checked and sound

- Verified frozen HEAD and unchanged source against main. Rechecked the entire revised plan and unchanged design evidence. Plan lint reported 1 file, 0 FAIL, 0 WARN.
- Lines 53, 78-86, 96 and 138-142 now bind memory provenance, require strict Git reads and host isolation, distinguish draft registration and enforce named leaf results. Lines 150-159 separate live qualification from synthetic observations.

#### Not checked

- No live client or remote authorization checks, implementation tests or deliberate breaks in design review. No new owner ruling identified. Protected bootstrap remains conditional on owner authorization at line 144.

### Orchestrator check

#### F-2-O1 - Codex-only setup needs a way to establish the first memory path (major)

The memory_seed/README.md instructions at 997dc4c lines 22-28 and 35-42 require a Claude session to identify the correct directory and test automatic loading. Plan lines 39, 53 and 121 at 67a6dd0 allow a Codex-only operator yet do not address this prerequisite in the seed guide. Include that guide in CDX-014. Specify how a consenting operator safely establishes the main checkout binding without Claude present, verifies explicit reads and later reconciles a real Claude folder without overwriting or maintaining two state stores. Include refusal and collision in the fresh setup drill.

### Revision 2 dispositions

| Finding | Change |
|---|---|
| F-2-D1 | Fixed in §4 and CDX-006/012. Verify removal independently before appending deactivation, then require strict drift green with history intact. |
| F-2-D2 | Fixed in CDX-001/006/014 and §7. The v1 to v2 watch.mjs change exercises reviewed replacement, edit conflicts and byte restoration after interruption. |
| F-2-S1 | Fixed with D1. CDX-001/002/012/014 cover inventory loss, incomplete removal, surviving files, completed rollback and reactivation. |
| F-2-O1 | Fixed in §4 and CDX-014. The seed guide covers a consented first binding without Claude, explicit reads, refusal, collisions and later reconciliation into one location. |

One event timeline covers both rollback findings. Upgrades reuse the existing preview and journal. No feature or protection removed and no new owner decision assumed.

### Independent fix-check 2

Revision de6e7ce52c79e004235a2d4564cc6d4a2951fade.

#### Plan 001 - fix-check of revision 2 - both lenses

Reviewer Codex, 2026-12-14. Plan docs/plans/001_codex_support.md at de6e7ce52c79e004235a2d4564cc6d4a2951fade, kit at 997dc4ce3ed30131f85f23048df4abc58db1cb28.

**VERDICT: PASS - 0 blocker, 0 major, 0 minor**

#### Findings

None. No owner question.

#### Checked and sound

- F-2-D1 and F-2-S1 closed. Plan lines 49-51, 120-121, 125, 131, 133 and 154 distinguish interrupted removal from verified deactivation. Tests require preserved history, rejection of residual files and renewed enforcement after reactivation. Kit AI_SETUP_GUIDE.md:85 orders events newest last.
- F-2-D2 closed. Plan lines 43-47, 120, 125, 133 and 154 specify verified replacements, preserving unexpected edits, recovery of prior bytes and a changed watch.mjs between versions.
- F-2-O1 closed. Plan lines 61-63, 121 and 133 cover consent, refusal, collision, explicit reads before Claude is present and later reconciliation to one binding. CDX-014 includes the seed guide whose original instructions assume Claude at memory_seed/README.md:22-28,35-42.

git log -1 confirmed de6e7ce. Checked 67a6dd0..de6e7ce plan changes and Round 2 dispositions in docs/gate-reports/plan-001/review-history.md. node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md printed "plan-lint: 1 file(s), 0 FAIL, 0 WARN".

#### Not checked

Design fix-check only. No implementation tests, deliberate mutations, live clients, credentials, remote CI or unrelated changes.
