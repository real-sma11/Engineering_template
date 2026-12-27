# Plan 004 · Working memory and handoff

> **ON HOLD by the owner, 27 December 2026. Do not continue this plan.**
> The active work is Plan 002 on branch `install-components`. Start with `docs/gate-reports/plan-002/memory.md` there.

This page keeps what a session would need if the owner reopens the plan. Then read the [plan](../../plans/004_hybrid_qualification.md) and the [three owner decisions](decisions.md).

## Owner direction

- **17 December 2026, confirmed 27 December 2026:** the normal installation stays the product. Plan 003, which this plan depends on, is parked and draft #3 is closed without merging. This plan waits with it.
- The three decisions do not need an answer while the plan is on hold.
- An earlier version of this page, in commit `5c95df9`, said to continue. That was withdrawn the same day.

## Where the work stands (as of 27 December 2026)

- Branch `plan/004_hybrid_qualification`, off `main` at `51f1b22`. It holds a proposal only: **0 of 18 tasks built and no design review done.**
- The hybrid code is **not on this branch**. It is on `plan/003_hybrid_runtime`, [draft #3](https://github.com/real-sma11/Engineering_template/pull/3). References to `hybrid/`, `enable-hybrid.mjs`, `HYBRID_SETUP.md` and the hybrid tests point there. Do not copy those files here.

## What blocks the build

| # | Blocker | Who clears it |
|---|---|---|
| 1 | **Plan 003 is parked and not on `main`.** Its last task, HYB-013, is open and its latest full run was red on Windows. Its own memory file, `docs/gate-reports/plan-003/memory.md` on that branch, has the steps. | The owner, by reopening Plan 003; then a session on that branch and a merge decision |
| 2 | **Three decisions are open:** stale approval while offline, requests the guard cannot understand, and who approves or withdraws a release. The plan recommends 1a, 2a and 3a. A recommendation is not an answer. | The owner |
| 3 | **Design review has not been done.** | A session, after 1 and 2 |
| 4 | **Live clients and a protected disposable test repository** are needed for QUA-002, QUA-005, QUA-012, QUA-013, QUA-015 and QUA-017. | The owner or an operator |

## Next steps, only if the owner reopens Plans 003 and 004

1. Ask the owner for the three answers, for example "1a, 2a, 3a".
2. Record them in `decisions.md`, with the date and the owner's words. Remove the three markers in the plan's §5 and write the chosen behavior into §4.
3. When Plan 003 is on `main`, bring `main` into this branch by a merge. Reconcile `docs/plan_sequence.md`, which both branches changed. Recheck every file and line reference in the plan's §2: it cites the preview at `20c5e50`, and later commits changed `enable-hybrid.mjs` and `hybrid/pack.mjs`.
4. Run the design review: correctness and security, by reviewers who did not write the plan. Fold in every finding before any code.
5. Start QUA-001: write the failing cases and show each one red for its stated reason, with healthy controls green.
6. Follow the task order in the plan's §6. Stop and report at each task that needs a live client or the test repository. Never replace a live observation with a scripted one.

Until step 3 is possible, only the decisions, the plan text and its review can move. Do not start implementation on an assumed answer or an unmerged baseline.

## Evidence behind this plan

A secondary review on 17 December tested the preview at `ac62954` in disposable projects. A second assessment checked it and corrected some claims. Use these to design the failing cases, and reproduce each one before relying on it.

| Finding | What was seen | Task |
|---|---|---|
| Verifier cannot be upgraded | One added comment in `hybrid/runtime.mjs` made the newer kit refuse to upgrade Codex, remove Codex, re-enable hybrid or reinstall. Only the old kit could remove Codex. | QUA-007, 008 |
| A disabled guard passes every check | An allow-everything guard with a matching lock passed `restore`, `doctor` and strict drift. | QUA-004, 005 |
| Strict drift ignores the engine | A wrong digest in the lock gave 0 failures. | QUA-006 |
| CI steps are manual | Nothing checks that restore and doctor were added. Looking for their names is not enough: a skipped job would still pass. | QUA-005, 006 |
| Malformed events pass on Claude | A malformed event, or one with no command, is allowed. | Decision 2, QUA-010, 011 |
| The guard covers shell only | File-editing tools never reach it, and a shell command that overwrites the lock is allowed. | QUA-013 |
| Claude does not notice a changed engine or policy mid-session | Codex binds a session to both. Claude has no equivalent. (Read in the code.) | QUA-010, 011 |
| Workers are not covered | Neither client registers a hook for a starting worker. A start event alone would not prove that rules arrived or limit what a worker can do. (Read in the code.) | QUA-013 |
| Same version, different bytes | Changed code can be packed again as 0.1.0 with a new digest. | QUA-004 |
| Half-written cache file | Needs manual removal. Treat interruption and corruption as different cases. | QUA-007, 009 |
| Unhelpful remedy | With a missing cache the message says `doctor`; the command that fixes it is `restore`. | QUA-006 |
| Migration is rough | Hooks from before the 16 December Codex merge are refused as customized. Populated Claude memory causes STOP until it is bound. | QUA-009 |
| Startup time | About 0.66 s against 0.26 s, the median of 15 runs on one Windows machine. A baseline, not a target. | QUA-017 |
| Payload is one line of about 248 KB | A reviewer cannot read the change. | QUA-003 |

Corrections to keep in mind:

- The cache **is** shared by version and digest. The copy in each project is deliberate: it is what lets a fresh clone recover offline.
- The test of a block is that the harmless side effect **did not happen**. Refusal text alone is not proof.
- Offline availability and withdrawal of a release conflict. Decision 1 settles which one wins.
- Loading verified bytes from memory prevents a swap between check and use. A design with several files must keep that property.
- Plugin support, worker events and timing targets are unproven ideas. Test them on the pinned client versions first.

## Out of scope here

- Installing only some parts, and keeping an owner's existing rules documents. Plan 002 delivers this and is active on `install-components`. Reconcile this plan with it before any build.
- Separating generic text from project values, and adding new skills or reviewers. Each needs its own plan.

## Working rules

- This repository is **public**. No personal names, email addresses, machine paths, tokens or details of other projects in any file, commit message or pull request text. Search the diff and the messages before every push.
- On a GitHub 401 or 403, stop and ask the owner. Do not switch accounts or look for another credential.
- Write the failing test before the fix. Fix every review finding. Report a skipped or failed check as exactly that.
- Use disposable projects only. No real project, client trust setting or production system changes.
- Never force-push, never push to `main`, and never merge without the owner's explicit yes.
