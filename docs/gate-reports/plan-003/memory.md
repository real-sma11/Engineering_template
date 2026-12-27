# Plan 003 · Working memory and handoff

> **PARKED by the owner, 27 December 2026. Do not continue this build.**
> The active work is Plan 002 on branch `install-components`. Start with `docs/gate-reports/plan-002/memory.md` there.

This page keeps what a session would need if the owner reopens the plan. Then read the [plan](../../plans/003_hybrid_runtime.md), the [gates](gates.md), the [review history](review-history.md) and the [17 December handoff](../../handoff/003_hybrid_runtime.md). Where this file and the older handoff differ, this file is newer.

## Owner direction

- **17 December 2026, confirmed 27 December 2026:** the normal installation stays the product. Close draft #3 without merging, keep this branch, put Plan 004 on hold and build Plan 002.
- Reasons: the shared engine shares two scripts, adds no skill, reviewer or check, makes installing harder and still needs several more plans.
- Reopen it only if the owner says so, for example because a simple update command proves not to be enough or because other people start using the kit.
- An earlier version of this page, in commit `76b0255`, said to continue Plans 003 and 004. That was withdrawn the same day.

## Where the work stands (as of 27 December 2026)

- Branch `plan/003_hybrid_runtime`, off `main` at `51f1b22`. The last code commit is `ae092c2`, the last commit before this file is `06b3eb7`. [Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) is closed without merging.
- HYB-001 to HYB-012 are ticked. **HYB-013 (close-out) is the only open task.**
- **The latest full run is red, and the other records do not say so yet.** [Dispatch 50189537416](https://github.com/real-sma11/Engineering_template/actions/runs/50189537416) at `06b3eb7`: quick and linux passed, windows failed, so `CI gate` failed.
- The last green full run is [50185268770](https://github.com/real-sma11/Engineering_template/actions/runs/50185268770) at `20c5e50`. It predates the fix in `ae092c2` and cannot close HYB-013.

## Next steps, only if the owner reopens this plan

First reopen draft #3 and bring in `main`, which will have changed.

1. **Fix the Windows failure, tests first.**
   - Case: `Git preflight blocks conversion filters and context overrides before inspecting content` in `tests/hybrid.test.mjs`.
   - It stops in the helper `checkLineEndings`, at line 139. A dry run that should succeed is refused with `Require a clean project without uncommitted changes`. That refusal is the `git status` check in `inspect()` in `enable-hybrid.mjs`.
   - It is **intermittent**: a local Windows run on 17 December failed once in three attempts. A single green rerun proves nothing.
   - The cause is **not established**. A lead to test: the helper changes `core.autocrlf`, `core.eol` and `.git/info/attributes` on a clone that already has CRLF files, so whether Git re-reads a file or trusts its cached timestamps may decide if the tree looks clean.
   - Find out whether the fault is in the test fixture or whether a real owner's clean checkout can be refused. Fix the one that is wrong. Do not add a retry, loosen the clean-tree check or skip the case.
   - Show the fix with repeated runs on Windows, not one.
2. **Get the independent recheck of `ae092c2`**, plus the fix from step 1. The review history ends with "Independent recheck follows" and no verdict is recorded. The review of the full draft at `20c5e50` found two faults, and `ae092c2` is the answer to them. No passing verdict on the whole change is recorded; the recorded passes cover single fixes. Use a reviewer that did not write the code, in its own clone at the exact head.
3. Fix every finding, then repeat all of the plan's §7 gates.
4. Record the red run, its cause, the fix and the verdict in `gates.md` and `review-history.md`. Update the plan, the [work order](../../plan_sequence.md) and the handoff.
5. Push, then run the workflow by hand (`workflow_dispatch`) on the exact final head. All four jobs must succeed. Any later commit, including a records commit, needs its own run.
6. Tick HYB-013 only when steps 1 to 5 hold on the same head. Then report to the owner and ask for the ready and merge decision. **Plan 004 cannot be built until this plan is on `main`.**

## Things that are easy to get wrong

- **A draft pull request event is always red.** It skips linux and windows and fails `CI gate` on purpose. Only a manual dispatch counts for a draft.
- **A Linux session cannot reproduce this failure or prove it fixed.** The windows job is the evidence. Every defect found late in this plan was specific to Windows: encodings, 8.3 short paths, junctions, line endings.
- Run the tests in a clean shell with Node 24, Git and Bash on PATH and no Git configuration overrides. Hybrid setup refuses `GIT_CONFIG_COUNT` and similar on purpose. If your host injects them, clear them for the test process and leave the refusal in place.
- `node tests/run.mjs` checks case names against `tests/cases.json`. A new case must be added there. Zero skips and zero leftover folders are required.
- The default installation must not change: `git diff --exit-code 51f1b22 -- root tests/fixtures/base-install` must be empty.
- The Codex CLI is pinned at 0.177.4. A different version failing the probe is expected; do not move the pin.
- Forking a session returns STOP. That is the intended result. Do not continue a fork.
- Use disposable projects only. Never enable hybrid in a real project or change real client trust settings.

## Known limits of the preview

A secondary review on 17 December tested `ac62954`. These are accepted limits of a supervised preview, and Plan 004 addresses the first four. They do not block HYB-013. Do not widen this plan to fix them.

| Limit | Detail |
|---|---|
| The verifier has no upgrade path | Any change to `hybrid/runtime.mjs` or the adapters makes a newer kit refuse to upgrade or deactivate an existing hybrid project. Weigh this before touching those files. |
| A digest does not prove approval | A replaced guard with a matching replaced lock passes `restore`, `doctor` and strict drift. |
| Strict drift does not check the engine | The restore and doctor steps in CI are added by hand. |
| The guard sees shell commands only | Editing tools do not reach it, and the Claude guard still allows malformed events, as it always has. |
| The payload is one line of about 248 KB | It cannot be reviewed as a diff. |
| Each project keeps a full copy | The cache is shared by version and digest. The copy in the project is what makes offline recovery work. |
| Two scripts only | The format cannot carry skills, roles or tools with several files. |

## Decisions to preserve

- Plan 002 is active again on `install-components`. The copy of it on this branch is out of date; use the one there.
- Plan 002 delivers what §5 of this plan left for later: installing only some parts and keeping an owner's own rules documents.
- If this plan is reopened, its installer and checks must be reconciled with Plan 002's first.

## Working rules

- This repository is **public**. No personal names, email addresses, machine paths, tokens or details of other projects in any file, commit message or pull request text. Search the diff and the messages before every push.
- On a GitHub 401 or 403, stop and ask the owner. Do not switch accounts or look for another credential.
- Write the failing test before the fix. Fix every review finding. Report a skipped or failed check as exactly that.
- Never force-push and never push to `main`.
