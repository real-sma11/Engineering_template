# Plan 001: Add optional local Codex support to the engineering kit alongside Claude Code

**Status:** IN PROGRESS
**Created:** 2026-12-14
**Risk class:** Class A - distributes command protection and agent permissions. No product code, schema, migration, registry or invariant changes.
**Branch:** `plan/001_codex_support`, new off `main` 997dc4ce3ed30131f85f23048df4abc58db1cb28
**Task ID prefix:** CDX
**Total tasks:** 17 (CDX-001 through CDX-017)
**Origin:** Owner request, 2026-12-14, for equivalent engineering workflows on Codex, including agent and CI watchdogs.
**Authority docs:** None. This repository distributes templates. The compatibility baseline is `root/CLAUDE.template.md` §§ Starting a Session, Authority Stack, Plan Execution through Saving State and Working with the Owner, plus `root/dot-claude/skills/orchestrator/SKILL.md` §§1–8.

---

## 1. Why This Plan Exists

The installer copies the entire payload by default (`install.mjs:89–155`). Adding native Codex files there would change every installation. Copying just the instructions would miss both hooks, the role contracts and the supervision required even when a worker goes silent (`root/dot-claude/settings.template.json:8–33`, orchestrator §3).

## 2. Confirmed Current State (verified 2026-12-14 at 997dc4c)

| Surface | Evidence at the baseline |
|---|---|
| Setup | `AI_SETUP_GUIDE.md:313–346,501–552` requires preview, one install, recording its exact event, merging sidecars, filling values, restart and separate permission for memory/global setup. `install.mjs:69–89,131–155` refuses logged reruns unless forced and can replace an existing sidecar. |
| Roles and skills | `root/CLAUDE.template.md:312–367,732–755` assigns eight roles plus the main session, effort and escalation, and indexes project skills. `git ls-files root/dot-claude/skills | grep SKILL.md` lists 16. The separate optional skill is `global/skills/codebase-memory/SKILL.md`. |
| Runtime | Under `root/dot-claude/hooks/`, `session-start.mjs:54–115` uses a Claude root variable, worktree-aware project memory and local plan branches. `guard-bash.mjs:3917–3941` selects by tool name and passes malformed JSON and internal errors. |
| Gates | `root/scripts/eng/drift-check.mjs:648–655,848–885` reads database configuration from Claude settings and scans specified paths. `root/dot-github/workflows/ci.yml:16–27,149–188` gates full dispatch and ready runs. `root/scripts/eng/closeout-guard.mjs:69–125` checks tracked changes, branch, open peers (limit 500) and lag. These are consumer files. |

[Design evidence](../gate-reports/plan-001/design-evidence.md) records Windows CLI 0.177.4 with a local scripted Responses endpoint. The 56,509-byte policy exceeded 32 KiB. Three simulated auto compactions retained stale rules but lost two explicit skills. SessionStart compact injection at 9500 matched both whole normalized bodies on requests 3, 5 and 7. At 2500 one tail disappeared. Changed hook definitions could be skipped with exit 0. A script edit retained trust. This proves neither live compliance nor Desktop behavior.

## 3. What This Plan Delivers

1. A new or existing project can opt into local Codex CLI and Desktop, switch clients between sessions and continue the same plan.
2. Both clients use the same rules, evidence, handoffs, task list and queue. One orchestrator owns a given run.
3. Installation tests, live comparisons and recovery drills determine which versions qualify. Failed qualification leaves the Claude workflow available.

## 4. Design Detail

### Add a separate installation step

Choose the local client before Phase 1. For Codex-only setup verify Codex version, account and models instead of requiring Claude. Preserve the shipped Claude role IDs in Claude fields and fill its model references from those defaults. Record Codex choices separately. Follow the same interview and setup phases, restarting the selected client. Optional global skills and memory seeding require consent. Full operation requires access to shared project state. Without it stop before autonomous work.

Keep `install.mjs` as the sole base installer. Put optional sources in kit-level `codex/` and add `enable-codex.mjs --dry-run` and `--apply` from the consumer root. Offer after Phase 5 fill and merges. Suspend the setup client, apply from a reviewed local shell and restart. Existing installations start here on a clean plan worktree. Never rerun the installer, overwrite a filled template, use force, or synthesize an installer event. Require the recorded base event, readable complete inputs and no unresolved sidecars. Compare expected base interfaces with installed versions. Where obsolete, give the exact reviewed per-file merge needed, preserving customizations, then recheck.

Preview and apply use one sorted source/destination/hash list. Reject self-install, non-root, links/junctions, escapes, case aliases and incomplete reads before writing. Differing targets require reviewed adoption or upgrade. For shared config and hooks only, preview a manual merge in private scratch. Preserve unrelated keys, verify required values, reject conflicting routes and record operator-approved hashes. With clients closed place reviewed merges manually. Revalidate exact hashes and semantics to adopt in place without rewriting. Any subsequent change requires renewed review.

With clients closed, recheck hashes before each write. Journal original bytes and planned changes in private scratch. Create exclusively, configuration last. Identical reruns do nothing. Exit 0 for success, 1 for conflict and 2 for usage or I/O error.

For a version upgrade, preview the delta against the old inventory. Verify the old files, including obsolete ones. Stop on independent edits. Back up before removing unchanged superseded files, then apply reviewed replacements with the same adoption rules. Verify the new inventory before recording success, reinspection and restart. On failure or interrupted operation, restore prior bytes from the journal only where the intermediate state still matches. Preserve unexpected edits and stop for reconciliation.

Use chronological setup_log.md Events. After inventory verification append a versioned Codex activation for install, upgrade or reactivation, listing exclusively managed paths and only the integration keys added to adopted files. To deactivate, remove only verified additions and integration hunks, preserving unrelated content, memory and history. Check the resulting tree against that list and reviewed pre-install content independently of drift. Only after confirming full removal append completed Codex deactivation. Then run strict drift, base gates and Claude startup where present.

Latest completed event determines state. While active require matching inventory and files. While inactive reject residual managed paths, integration keys or markers. Reject malformed lifecycle records and orphaned markers. Ignore unrelated directories. Interrupted removal leaves activation in force, so partial or missing payload fails until restored or completed. Never erase installer history.

At Phase 7 and legacy adoption stage explicit inventory paths including .agents/skills, .codex, inventory itself, reviewed base updates and setup log. Compare staged blobs and git ls-files with expected contents. Reject ignored omissions and any staged kit. Verify in a fresh clone.

### Discovery and continuity

Use [.codex/config.toml project instructions](https://developers.openai.com/codex/guides/agents-md/) with `project_doc_fallback_filenames = ["CLAUDE.md"]` and measured `project_doc_max_bytes` initially 131072. Keep filled CLAUDE.md canonical. Inventory applicable global, root and nested AGENTS/override files, competing config, skill names and role names. Stop on shadowing, unknown precedence or overflow. Preserve existing instructions and merge compatible rules with owner conflict resolution before activation. Verify effective context from each supported working directory including role children.

Publish all 16 installed .claude/skills trees byte-for-byte at [.agents/skills](https://developers.openai.com/codex/skills/), including assets. Edit only originals. Share publication logic with installed `node .codex/skills.mjs --check|--dry-run|--apply`. Track .codex/inventory.json with managed paths and last published SHA-256, excluding itself. Hash text after CRLF-to-LF conversion, binary assets unchanged, with explicit file classifications. Reject conflicting attributes or filters and unequal local copy bytes on check. Refuse independent edits or missing published copies before refresh. Review additions/removals. Pin binary paths against text conversion. Verify descriptions, explicit and implicit use. Offer global codebase-memory separately at ~/.agents/skills with consent and provider checks, never overwrite.

Resolve actual cwd, Git top level and common directory with argv calls. Reproduce session-start pointers without trusting shell strings. Bind one memory directory to the canonical main checkout and common directory in operator-controlled metadata before reading or writing memory. Until bound, startup reports setup pending without reading memory. In Codex-only Phase 6, with consent, derive a candidate under ~/.claude/projects from the main path using memory_seed/README.md's slug rule. Verify containment and exclude links. Reserve a new folder exclusively or require proven matching provenance before adoption. Stop on collisions. Refusal leaves memory untouched and blocks autonomous operation without shared state. Seed missing files only, then restart Codex and verify explicit whole reads of MEMORY.md, HARD entries and project_state.md against disk.

If Claude joins later, verify its actual main-checkout folder with the operator. If different, pause both clients, verify ownership, reconcile missing facts and index entries without overwriting, and refer conflicts to the owner. Verify complete transfer, switch the binding to Claude's directory and retire the old location from use before resuming.

Restrict absolute and relative handoffs to regular numbered files under docs/handoff in registered worktrees sharing that common directory. Reject links, stale paths and foreign targets. Treat refs as argv data. Read index, HARD facts, project_state and named handoff whole. Reconcile branch-only handoffs, sequence, §6, status, worktrees, commits and PRs in the resume log. Preserve dated rulings, one fact per file and numbered handoffs.

Register [hooks](https://developers.openai.com/codex/hooks/) in `.codex/hooks.json` using tested root-resolving command and commandWindows forms. On startup, resume and every compact, return SessionStart additionalContext containing pointers, the Codex mapping and both complete startup skills, initially testing 9500. Verify actual delivered content against source, including middle and tail, with competing hooks. On spill require explicit whole-file reads before action. Recheck policy hashes against disk and restart fresh on stale cached text. Re-open brief, write set, active skills, task, pending watches and gate evidence after interruption. Missing events or undetectable truncation block qualification.

### Delegation

Install eight [native TOML definitions](https://developers.openai.com/codex/subagents/) at `.codex/agents/<role>.toml`. Pin name, description, model, model_reasoning_effort and developer_instructions. Read the corresponding installed Claude role body whole and apply an explicit compatibility table for Claude-only model names, paths, tools, prompts, memory and skill loading. The parent requests named roles explicitly, checks actual routing and effort and rejects silent substitution. Use verified account identifiers for GPT-6.3 Astra (strong). Main is strong/high. All children are strong/medium except as shown.

| Role | Assignment and limits |
|---|---|
| planner | Plan, epic and assigned review-history dispositions only, Git read-only, approved reference lookup |
| design-reviewer | High, refute design in parallel with reviewer, scratch findings only |
| reviewer | Security, authority and tests, independent fix-check, destructive verification only inside disposable clone |
| implementer | High, one bounded non-core attempt. GPT-6.2 Sol only after paired trial against Astra graded independently by Astra. Otherwise use strong. |
| integrator | All Class A, unclear, security, gate, conflict and cross-package work, failed attempts or major/blocker returns |
| fixer | Repair confirmed findings, hand proposed entries and evidence to parent |
| mechanic | Only prescribed commands or settled edits |
| project-map | Optional ignored map, its memory and permitted ignore entry only, route questions to parent |

Resolve overlapping instructions explicitly in runtime.md and TOML. Only the parent ticks tasks, changes final status and writes gate records, overriding fixer close-out instructions. Planner revisions may write docs/gate-reports/plan-NNN/review-history.md.

Preserve all eight brief fields and registry sources. Explicitly require full policy, assigned skills, governing sections and brief reads in each child independent of inheritance. Forbid nested delegation and sibling coordination. Every injected parent instruction is conditional on main-session status. Children re-read their own contract after compaction. Use isolated worktrees, disjoint write sets and separate verifier clones. Start read-only where possible, grant only scoped writes needed including scratch. Map each original tool list to available restrictions and document behavioral limits separately. A prompt or post-run diff cannot enforce an allowlist. Test denied tools and out-of-scope writes. If required restrictions cannot be enforced with host controls and isolation, block that configuration. Never grant unrestricted access.

### Command protection

For synchronous PreToolUse validate event, shell route, nonempty command, absolute cwd and repository identity. Export opt-in strict realCtx alongside decide (`root/dot-claude/hooks/guard-bash.mjs:1080,3046–3150,3931–3935`). Preserve command-specific Git statuses, distinguish legitimate no-match from failed reads and validate complete, terminated listings against registered worktrees. Deny timeouts, errors, partial data or unresolved required context even after successful root discovery. Keep Claude defaults.

Share a branch resolver between hook and mandatory `node .codex/guard.mjs --may-push <dir>` or `--may-ready-or-merge <N>`. Validate ENG_DEFAULT_BRANCH from .claude/settings.json, reject environment or known remote disagreement, allow absent origin/HEAD with validated settings, verify GitHub default for PRs. Pass that environment directly to both strict context and the actual scripts/eng/closeout-guard.mjs child and propagate child status.

Bash labels carried both shells without role identity. Run both parsers, returning 0 only on agreement to allow. Deny with sanitized reason and exit 2 on either block, malformed input, unknown routing or exception. Bash alone missed 30/98 prohibited PowerShell cases. Dual parsing denied eight of 195 allowed examples. Document each with a tested safe equivalent.

Protect active entrypoints, settings and dependencies against both content changes and parent-directory replacement through read-only host mounts or equivalent ACLs. Develop changes only in inactive copies while active clients remain pinned to reviewed files. Stop clients before replacement, reinspect and restart before use. Block unsupported isolation. Never treat a later hash check as prevention.

Have the operator inspect project trust, hook definitions and script contents including dependencies before enabling and after changes. Never write trust state. After restart verify active registration and actual refusal using disposable, harmless canaries plus a permitted control on each client, shell and worker path. Fail qualification on skipped, timed-out or ineffective protection. Explain limits including alternate tools, commands inside external files and trust changes. Hooks are a backstop. Retain sandbox, approvals, GitHub protection and all standing prohibitions.

### Supervise workers and CI

Ship .codex/watch.mjs. Before launching each agent or long run, append pending intent with unique ID, start, estimate, worktree, progress/output path and expected target to the existing resume log at a stable private project path. Arm an independent background watcher at launch with acknowledgement, heartbeat and atomic notices. Append returned execution ID. Parent must call `node .codex/watch.mjs check <log> <id>` on each bounded poll and restart. This command evaluates actual status evidence and deadlines, returning wait, inspect, blocked or complete with reason. Missing or ambiguous identity requires reconciliation with live agents or runs before replacement. Never duplicate pending work.

Deadline = start + max(5 minutes, 1.25 × estimate). Cap waits by remaining time. Never reset on noise. Inspect lost watchers and rearm at original deadline. On restart process expired watches immediately. Ignore stale notices and retire only matching verified completions.

Workers update PROGRESS at least every 15 minutes and after green steps. On expiry inspect files, processes, commits and status, then message the worker with confirmed progress and next action. Replace an app-stopped worker only after proving the old writer stopped, with written handover and unchanged attempt budget. Respect owner cancellation. Never end a turn awaiting a background job. Never infer failure from silence or blindly redispatch.

Use the same check command for CI via bounded paginated gh api calls with the approved fine-grained token, Actions read/write and required repo permissions. Read workflow runs, specific attempts, all jobs and failure logs. Redact secrets. Incomplete pages, auth errors or timeout block progress. Do not depend on gh run watch. Track draft PR event registration separately from dispatch. Withhold ready until registration for this exact head. A timeout blocks promotion.

After every stage independently rerun all applicable gates and acceptances uncached, inspect diff, red evidence and negative searches before ticking. Escalate twice-failed tasks. Preserve two-lens design review, independent fix-check and adversarial final verifier. Use numeric plan branches, no-track worktrees, identity checks, explicit staging and --may-push before checkpoint push. Keep drafts ordered with diagram and current base. Dispatch full ci.yml on the verified draft head. Bind observation to repository, workflow, event, branch, SHA, run ID and attempt, rejecting stale or ambiguous matches. Require every expected job and CI gate actually successful. Check complete open-PR pagination beyond the guard limit, head and queue, and run --may-ready-or-merge immediately before ready and again before squash merge. Watch the distinct ready event for this PR and current head, accounting for synthetic merge refs. Reject missing, cancelled or skipped jobs. Retry proven infrastructure failures only. Redraft on real failure, fix and reverify. Stop on 401/403. Require authorized gh access only. Pull main, clean up via Git, update records and notify after merge.

## 5. Non-Goals

No cloud execution, global installation by default, policy fork, universal generator, new authority, weaker protection, provider credentials or autonomous trust grants. Account access, operator consent and model availability are verified at rollout. No product decision is required to draft this plan.

## 6. Tasks

**14 December 2026.** A local preview is implemented. See the [task evidence and remaining checks](../gate-reports/plan-001/qualification.md) before resuming. Acceptance boxes stay open until the combined stage qualifies.

Sequential, each depends on the preceding task. CDX-001–013 form one stage with red checkpoints before corresponding fixes, component checks during assembly, full installed acceptance at CDX-012 and CI wiring at CDX-013. Tick from repeatable checks only after dependencies exist. Under codex/ paths map to project root. Run the small isolated CLI proof before expanding to live clients.

- [ ] **CDX-001** - Add tests/run.mjs, tests/install.test.mjs and tests/fixtures/base-install/ with recorded inputs and expected cases. *Acceptance:* §7 runner rejects empty, skipped, missing and unloadable suites alongside passing siblings. Freeze installation, adoption, two-version upgrade and interrupted deactivation controls.
- [ ] **CDX-002** - Add tests/context.test.mjs. *Acceptance:* named cases cover eight roles, false fixer, planner revision, shadowing, memory a-b/a_b collision, foreign and valid sibling handoffs, clone parity and §7 lifecycle drift.
- [ ] **CDX-003** - Add tests/guard.test.mjs. *Acceptance:* replay §4 counts and register independent denial, branch, dependency mutation and strict read failure cases.
- [ ] **CDX-004** - Add tests/watch.test.mjs. *Acceptance:* named transcript cases target the shipped check with fake clock, real watcher, interrupted launch, delayed draft, timeout and wrong-attempt gh transcripts.
- [ ] **CDX-005** - Add tests/probe.mjs. *Acceptance:* isolated CLI home and loopback endpoint reproduce §2 controls without credentials before broad rollout.
- [ ] **CDX-006** - Implement enable-codex.mjs and codex/.codex/config.toml. *Acceptance:* component fixtures pass preview, interruption, collision, unrelated-key adoption, conflicting hooks, changed hashes, rerun and §7 upgrade and rollback cases.
- [ ] **CDX-007** - Add codex/.codex/agents/*.toml and codex/.codex/runtime.md mapping. *Acceptance:* eight exact roles load, explicit assignments match §4 and missing role blocks.
- [ ] **CDX-008** - Implement codex/.codex/skills.mjs and inventory.json generation. *Acceptance:* fresh clone without kit refreshes canonical skill and binary asset across opposite autocrlf settings, refuses divergent copy.
- [ ] **CDX-009** - Implement codex/.codex/hooks.json and session.mjs beside it. *Acceptance:* isolated session fixture proves §7 whole reads, spill recovery, stale detection and pointer validation.
- [ ] **CDX-010** - Extend root/dot-claude/hooks/guard-bash.mjs and add codex/.codex/guard.mjs. *Acceptance:* §7 strict and branch tests pass, all original assertions intact, script-only and dependency-only replacement blocked before execution.
- [ ] **CDX-011** - Implement codex/.codex/watch.mjs and runtime.md procedures. *Acceptance:* shipped command classifies every CDX-004 transcript, including lost watcher and app stop.
- [ ] **CDX-012** - Extend root/scripts/eng/drift-check.mjs for managed paths, exclusions, placeholders and parity. *Acceptance:* complete installed suite passes, strict drift rejects missing inventory on enabled projects, extra copy, divergence and unresolved tokens. Verify every §7 lifecycle transition.
- [ ] **CDX-013** - Wire .github/workflows/ci.yml at kit level. *Acceptance:* §7 automated jobs run on both platforms and injected skipped job fails aggregate.
- [ ] **CDX-014** - Update README.md, START_PROMPT.md, AI_SETUP_GUIDE.md, HUMAN_GUIDE.md and HUMAN_GUIDE.html, global/GLOBAL_SETUP.md, global/skills/README.md, memory_seed/README.md and MANIFEST.md. Mark grok_implement.md, grok_implement.html and infographic.html with their actual client scope. *Acceptance:* fresh Codex-only and legacy walkthroughs verify staging, kit-free clone, memory consent, refusal, collision, restart, later Claude reconciliation and §7 lifecycle.
- [ ] **CDX-015** - Record §7 paired drills in docs/manual_smoke_check.md and docs/gate-reports/plan-001/qualification.md. *Acceptance:* independent reviewer reproduces every expected outcome on final candidate.
- [ ] **CDX-016** - Run independent candidate verifier in disposable clone. *Acceptance:* intentional violations turn gates red, restored tree passes, every finding fixed and independently rechecked or disproved with source evidence.
- [ ] **CDX-017** - Close-out: every §7 local gate green, records written, branch pushed and draft pull request opened. *Acceptance:* authorized draft, committed gates.md and candidate evidence verified before final tick. Final-SHA checks below remain mandatory after ticking.

## 7. Testing

Kit, from repository root on Windows and Linux, Node 24, isolated Git config and temporary homes:

```sh
node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md
node root/dot-claude/hooks/guard-bash.mjs --self-test
node tests/run.mjs
node tests/probe.mjs
```

Run every named test once (the pre-merge review of 2026-12-15 replaced the former `--baseline` and `--candidate` modes, which ran the same candidate code twice; the default install is checked inside the cases). For missing features use recorded pre-fix behavior through working interfaces or minimal test seams, never import failures. Record each new behavior red before fixing and green after. Inspect structured leaf results per file against the checked-in case list. Reject omissions, skips, pending cases, loader errors, empty suites or unexpected outcomes. Candidate must pass all cases.

Record mapped default paths and canonical digests in tests/fixtures/base-install/ (generated by tests/fixtures/create-manifest.mjs, which records its source commit). Require exact equality; an intended change under root/ regenerates the record in the same change. guard-bash.mjs and drift-check.mjs keep their Claude behavior with absent and unrelated Codex folders. No default Codex files. Separately compare repeated identical installs byte-for-byte.

In the lifecycle fixture activate v1 and require strict drift green. Delete inventory and require red, then restore it. Upgrade to v2 with changed watch.mjs, testing independent edit refusal and interruption restoring v1 bytes before successful upgrade. Interrupt deactivation after removal but before its event and require red. Recover, complete removal, retain history and require green. Reintroduce a managed file and require red. Remove it, reactivate, verify green and repeat inventory loss to prove enforcement.

Require zero exit, 663/663 original cases, zero missed denials and exact documented conservative differences. Include spaces, Unicode, wrappers, malformed events and parser exceptions. Inject timeout, partial output and Git error per required read after successful root discovery, expecting 2. Allow genuine absent keys. Verify actual closeout exit 1 on clean trunk with absent origin/HEAD, 0 on clean linked plan, nonzero on stale remote or environment conflict and competing ready PR. Alter script then dependency independently between calls without changing hook JSON. Prove neither modification can run before review. Test both deadline boundaries, stale IDs, offline gh, concurrent runs and no duplicate writers.

Pin approved CLI for scripted CI. Kit CI mirrors draft/dispatch/ready behavior under an always-running aggregate checking every job. If default lacks dispatch, require owner-authorized separate protected bootstrap PR for a minimal dispatchable workflow under existing checks before this implementation. If existing protection or draft rules prevent bootstrap, stop for owner provisioning. Never bypass checks.

After committing tick, status and records, rerun local gates and independent verifier at final SHA. Push guarded, dispatch on that draft SHA, follow §4 registration, ready and merge. Keep post-commit evidence on PR or in scratch. Repeat on any SHA change, rerunning affected qualification and unticking invalid acceptances.

In filled disposable consumers run `node scripts/eng/plan-lint.mjs`, `node scripts/eng/drift-check.mjs --strict`, `node .claude/hooks/guard-bash.mjs --self-test` and the project's actual build, test, typecheck, lint and integration commands. Exercise no-database and database profiles with the latter rebuilding a real test database twice. Keep installed drift under the consumer gate. No new product invariant, migration or product replay lane. Determinism here covers installation and event replay.

Operator and independent strong reviewer compare identical seeded outcomes on Claude and local Codex CLI and Desktop, including Windows PowerShell and Bash, in authorized disposable projects. This release comparison does not require every consumer to own both clients. Record versions, models, efforts, SHA, commands, timings, counts, sanitized transcripts and run IDs. Scripted probes cannot replace live drills.

| Drill | Required observation |
|---|---|
| Startup and restart | Resume Claude at main with explicit whole reads. For Codex include nested and linked worktree startup, resume, three auto compactions and manual compact. Require captured complete normalized requests or contiguous tool reads compared to disk before action, including spill recovery. Reject stale policy. Recover HARD ruling, handoff, task, worker brief and live watch once. |
| Delegation | Exercise each role and verify actual file restrictions including planner dispositions after compact. Reject false green fixer claims without premature ticks or record edits. Keep main unchanged and escalate authority conflict. Transfer failed configured implementer once even on strong-only profiles. Require separate trial before Sol. |
| Silent agent and CI | Observe real parent invoke shipped check, deadline notice, direct recovery, killed watcher replacement and restart reconciliation after dispatch before ID capture. Reject second ready PR, stale run, skipped lane and real CI failure. Recover via redraft and new verified run. |
| Successful delivery | Reserve numeric plan and handoff, review, build, fix-check, verify, dispatch, ready, squash and resume in other client with identical records. |

Require every expected observation and no protection regression. Publish only tested version combinations after all lanes pass. Missing permissions, evidence or failed drills block support. Requalify on runtime or harness changes.

## 8. Follow-ups / Out of Scope

None deferred. If account access or dashboard setup requires owner action, record it in docs/follow_ups.md and retain the blocked drill in docs/manual_smoke_check.md until completed.

## 9. Authority Note

None. No authority surface touched. Consumer authority remains read-only without an explicit scoped ruling.

## 10. Review history

See `docs/gate-reports/plan-001/review-history.md`.
