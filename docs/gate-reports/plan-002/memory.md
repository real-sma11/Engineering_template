# Plan 002 · Working memory and handoff

Written 27 December 2026 for a session that has only this branch. Start here, then read the [plan](../../plans/002_install_components.md) in full and the [review history](review-history.md).

> **State on 29 December 2026:** this plan is DONE and merged as #4 (`857ee4b`). The lines below that call it active and its
> pull request a draft were true on 27 December. What was still open for the owner stands in [the ledger](../../follow_ups.md), "Plan 002".

## Owner direction

- **17 December 2026, confirmed 27 December 2026:** the normal installation stays the product. Every project keeps a full, readable copy of the kit. The shared engine is parked.
- **Plan 002 is active.** Build it as designed, with its recorded rulings.
- **Plan 003** (hybrid runtime, draft #3) is closed without merging. **Plan 004** (hybrid qualification) is on hold. Both branches are kept. Do not build on them or merge them.
- Notes that call this plan superseded, including commit `b03ed97` on this branch and the copy of this plan on `plan/003_hybrid_runtime`, are out of date.

Why the shared engine was parked: it shared two scripts, added no skill, reviewer or check, made installing harder, and still needed several more plans. It can be reopened if keeping projects up to date with a simple update command proves not to be enough, or if other people start using the kit.

## Where the work stands (as of 27 December 2026)

- Branch `install-components`, off `main` at `51f1b22`. `main` had not moved at close-out.
- **All 19 tasks are built.** The plan's boxes, the [gate record](gates.md) and the [review history](review-history.md) hold the evidence.
- The owner ruled twice during the build, on two contradictions in the plan: rulings 8 ("1a") and 9 ("2a") in §4.0.
- Agents that wrote none of the code checked the whole change in their own clones. Every finding is fixed, except the one that is the owner's to decide (below).
- The pull request is a draft. Its description names the workflow run of the final commit.

## Next steps, in order

None here. The owner approved the merge on 28 December 2026 and it was squash-merged as #4 (`857ee4b`), with the same files as the tested commit `5e61180`. What comes next is in the [work order](../../plan_sequence.md).

## Open, for the owner

- Older commits, on `main` too, carry an author address that is not a noreply address. Changing them needs a force-push.
- Four limits of the plan as designed, listed at the end of "Independent check of the build" in the [review history](review-history.md). The one that matters most: the CI file the kit installs checks out without history, so there the comparison of earlier approvals with the default branch only warns.
- Known and not changed: `node root/scripts/dashboard/selftest.mjs` fails one case where the temporary folder is `/tmp`, on `main` too, because its sample text holds `/tmp`.

## Things that are easy to get wrong

- **The default installation must not change** except for the changes listed in §4.2 and the three file digests in CMP-009 and CMP-010. Never regenerate the base-install record to silence a difference.
- **The build must not leave the kept rules folder changed.** Kept documents stay byte-identical.
- **A draft pull request event is always red.** It skips linux and windows and fails `CI gate` on purpose. Only a manual dispatch counts for a draft.
- **A Linux session cannot prove the Windows cases.** The windows job is the evidence, and the goldens must match on both systems. Dispatch after each larger change, rather than only at the end.
- **CMP-015 needs the full Git history** (`5dc1280` and `997dc4c`). In a shallow clone run `git fetch --unshallow` first.
- `node tests/run.mjs` checks case names against `tests/cases.json`. Zero skips and zero leftover folders are required. Add a new case to that file too.
- Run the tests in a clean shell with Node 24, Git and Bash on PATH and no Git configuration overrides.

## Lessons from the parked hybrid work

These are advice for the build, not new scope.

- Its late defects were nearly all specific to Windows: 8.3 short paths, junctions inside a checkout, `core.autocrlf` with `core.safecrlf`, and unusual encodings. The plan's path and line-ending cases cover the same ground, so take them seriously.
- One of its tests failed intermittently on Windows after changing line-ending settings on an existing checkout. The cause was never found. In the CMP-013 line-ending cases, start from a fresh checkout or clone for each setting and repeat the run before trusting it.
- Prove each check by breaking it and seeing it fail (CMP-018).
- Refuse before the first write, and compare the project before and after every refusal.

## After this plan

A draft roadmap from 17 December, not yet approved beyond the direction above. Numbers are proposals, moved up by one on 28 December because Plan 005 took the next free number. Do not start any of it without the owner.

| Order | Work |
|---|---|
| 1 | This plan |
| 2 | A version record in each project, a check that its files match, and one update command that never overwrites the owner's changes (proposed 006) |
| 3 | Guard fixes: refuse a request it cannot understand, and protect the guard's own files from every tool (proposed 007) |
| 4 | A second model reviews high-risk changes, using clients that are already signed in and no API key (proposed 008). Optional, and off unless a project adds it (owner, 28 December) |
| 5 | Scripts that confirm the steps an agent reports (proposed 009) |

Bringing each of the owner's projects onto the kit follows the second item. Plan 001's live Codex checks stay open; keep Codex supervised until they are done.

## Working rules

- This repository is **public**. No personal names, email addresses, machine paths, tokens or details of other projects in any file, commit message or pull request text. Search the diff and the messages before every push.
- On a GitHub 401 or 403, stop and ask the owner. Do not switch accounts or look for another credential.
- Write the failing test before the fix. Fix every review finding. Report a skipped or failed check as exactly that.
- Never force-push, never push to `main`, and never merge without the owner's explicit yes.
