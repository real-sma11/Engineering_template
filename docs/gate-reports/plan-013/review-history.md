# Plan 013 · Review history

[Plan](../../plans/013_desktop_and_duet.md)

## Round 1 (2026-12-29)

Two reviewers side by side, each with its own probes, against the uncommitted first draft on `8408e25`. Neither wrote any of the plan. Both returned FAIL: 0 blockers, 4 majors and 4 minors (design); 1 blocker, 4 majors and 2 minors (security). D = design lens, S = security lens. The main session accepted every finding and ruled where the two lenses meet.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D-1-1 | major | The trigger in `CLAUDE.md` fires in every sub-agent of a normal local session | Fixed with S-2: §4.1, only the main session, and a test instead of a missing line; a sub-agent takes it from its brief (§4.2 point 7). CLD-006, fifth situation |
| D-1-2 | major | In a Duet task everything hangs on a file that nobody knows to be loaded | Fixed: §4.4, one start sentence the owner pastes, also in `README.md`; CLD-005. The Duet step of the test is gone |
| D-1-3 | major | The test of 12 steps blocks the build and mostly decides nothing | Fixed: §4.5, one pasted prompt and two typed lines, about five minutes, no clone. CLD-001: no task waits for the answers. The prompt uses the test of §4.1, not `git clean` |
| D-1-4 | major | Ruling 1 and option 3b are not the owner's to answer now | Fixed: §4.0 has two rulings, each with its price. The change of the guard (old 1b, §4.6, CLD-002) and the fixed Mac test (old 3b) are gone; who clicks the merge is settled |
| D-1-5 | minor | The price is below the nearest finished plan and shows no comparison | Fixed: §3, the higher price, one total with the picks, Plan 011 beside it |
| D-1-6 | minor | The line for the checks shows `CI gate` both green and red | Fixed: §4.2 point 5, the newest run of each name. Run again on pull request 10: one line for each name, all green |
| D-1-7 | minor | The table repeats what the refusal itself prints | Fixed: §4.2 point 5, three lines instead of nine rows |
| D-1-8 | minor | One product fact is too short, one is only assumed | Fixed: §2, "or one added later"; §3, "not tried" |
| S-1 | blocker | The check calls `main` protected when the session can walk past the protection | Fixed: §4.3, `CI gate`, no direct push, no force-push and no bypass for this account, in both kinds of rule; an error or a missing item counts as not protected. The acceptance of CLD-004 no longer forbids the call for the older kind |
| S-2 | major | "No line of the hook means no guard" is wrong in both directions | Fixed: §4.1, `git stash drop no-such-stash`; only a refusal with the text `guard-bash:` counts, and the test is run again after a repository was added. §2 says why the line proves nothing. §4.1 also says what a forgotten test leads to |
| S-3 | major | A pull request can rewrite the check that judges it, and the AI merges it | Fixed: §4.2 point 6, the owner clicks when the pull request touches the five places; §3 and "Settled here" in §4.0. The list of files is read with `--no-renames`, so a file moved away counts too |
| S-4 | major | The owner is not told what cloud building leaves open | Fixed: ruling 1a, and a paragraph of its own in §3 that also goes into the page for people |
| S-5 | major | The check fails for a repository that is protected well | Fixed: §4.3, a missing `Drift Check` is reported and stops nothing |
| S-6 | minor | Auto-merge and its switch are in the session's reach | Fixed: §4.2 points 4 and 5 forbid both by words; §8 names both gaps for the next change of the guard |
| S-7 | minor | Without a bypass the owner has no written way out | Fixed: §4.3, third change of `HUMAN_GUIDE.md` §6 |

**Changed against a proposed fix:**

- S-1 lets the owner confirm where the token may not read the older kind (403). That stays for the setup on the owner's computer only. In the cloud it counts as not protected, as ruled.
- S-2 runs the test in every main session. It is left out where the session plainly runs in the owner's own terminal, as ruled.

**Simplified:** 9 tasks became 8, three rulings became two, 12 test steps became 3. No script changes at all.

**Run again for the revision:** the guard, given as text (nothing executed): the test line is refused with `guard-bash:` (exit 2), the new reading lines and `update-branch` pass, the merge line is refused, both auto-merge calls pass. On GitHub, reading only: the ruleset check of §4.3 gives `pull_request`, `non_fast_forward`, `CI gate` and `never`. The filter for the older kind, on three made-up answers: only the fully protected one gives four times `true`. The acceptance commands that must fail today do.

**Not run:** the writing lines (create, ready, merge); a repository with the older kind of rule; Desktop; an installed project in a cloud session.

## Fix-check (2026-12-29)

One reviewer who wrote none of the plan, both lenses, on the changes after round 1 only. FAIL, by words only: 0 blockers, 3 majors, 2 minors. All 15 findings of round 1 are closed; what was left of D-1-2, D-1-4, S-3 and S-4 is in F-1, F-3 and F-4. The main session accepted all five.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F-1 | major | Ruling 1a does not say that it takes back two of the owner's rulings of 28 December | Fixed: §4.0, "What you give up" and "What stays open"; §9 agrees. The guard's files are not changed in the cloud at all |
| F-2 | major | "Work on my computer" is named for setup, updates and the guard, but runs in auto mode, where the guard refuses them | Fixed: §2, the table of §3, §4.2 points 4 and 9, §4.4: Desktop in mode Manual, or a terminal in the default mode. CLD-006, fourth situation |
| F-3 | major | `CLAUDE.md` and `cloud_sessions.md` are missing from the places where the owner clicks the merge | Fixed: §4.0 "Settled here", §4.2 point 6, the table of §3 |
| F-4 | minor | The owner's table states as fact what nobody has seen run | Fixed: "not tried" in ruling 1, the table of §3 with a line under it, §4.4 and the `README.md` line; §4.2 point 7 has a way for skills that are not registered |
| F-5 | minor | Without a guard in Desktop, two texts say opposite things | Fixed: §4.2 point 1, §4.4 and §4.5: do not build in Desktop, use a terminal; the AI stops and says so |

**Tried by the reviewer:** the guard test of §4.1 with the real client, a scripted model and 14 throwaway projects: it holds with the guard present, missing and broken. The check of §4.3: the ruleset lines here, and the older kind's filter on five made-up answers; it holds.

**Added with these repairs:** the owner's answer of 29 December, `! git --version` works in Claude Code in their terminal on Windows, so §4.5 asks it for Desktop only. Plan 012, now approved for building: its `!` line is not handed out in a cloud session, and the recorded numbers and the guard's row count follow `main`.

**Still not run:** a real model reading the new text (CLD-006); the lines that create and merge a pull request; a repository with the older kind of rule; Desktop; Duet on a computer; an installed project in a cloud session.

## Pre-merge check (2026-12-31)

FAIL at `d57e322`, by an agent that built, drafted and reviewed nothing: one major and four minor findings. All were fixed with the words it gave.

| Id | Severity | Finding | Done |
|---|---|---|---|
| M-1 | major | Who merges was read from `HEAD`. In the main checkout, where the main session sits, that list is empty, so the AI would merge a change of `CLAUDE.md` or `.github/` itself | Read from the pull request's head commit, after a fetch; an error or an empty list: the owner clicks. The commit it reads is held by the case for this page; the fetch and the empty list are not |
| m-2 | minor | "unless the owner asked for it" could be read with the whole list of forbidden credentials | A sentence of its own for the cloud agent |
| m-3 | minor | The filter for the older kind of rule passed when a list lets the owner skip the pull request | The second item also asks that this list is empty; tried on four answers |
| m-4 | minor | Two sentences could change without a red test | Both are asserted in all three texts; each break is red |
| m-5 | minor | Two changed places of the plan are not listed as deviations | In `gates.md` |

## Narrow re-check (2026-12-31)

PASS at `f2a2d08`, by an agent that built, drafted and graded nothing. M-1 and m-2 to m-4 are closed in every text, with no new hole. It tried the who-merges lines on a pull request that changes `CLAUDE.md`, one that changes only `src/`, a protected file that was moved away and a bad commit, and the filter on ten answers. It judged the five runs from the logs: five PASS. Four minor findings:

| Id | Finding | Done |
|---|---|---|
| R-1 | The rows of `trial.md` do not match the acceptance search of CLD-006 | Written in its form |
| R-2 | `trial.md` said two things that the logs do not show | Corrected with its words |
| R-3 | The list of deviations was not complete | All in `gates.md` |
| R-4 | No test holds the fetch and "An error or an empty list: the owner clicks" | Open, in `docs/follow_ups.md`; not needed for this merge |

The words for R-4, after the last assert of the case in `tests/components.test.mjs`:

```js
assert.match(cloud.replace(/\s+/g, ' '), /from any folder: `git fetch origin`, then `git diff .* An error or an empty list: the owner clicks\./);
```
