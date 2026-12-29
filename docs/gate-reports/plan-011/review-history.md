# Plan 011 · Review history

[Plan](../../plans/011_update_ekit.md)

## Round 1 (2026-12-28, on `6b9d6ef`)

Two reviewers side by side, each in its own clone. Both returned FAIL with no blocker. D = design lens (3 majors, 6 minors), S = security, authority and tests lens (4 majors, 6 minors). They name five of the points together.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D1 | major | In a project older than the command, the sentence the owner is told to say finds no steps, or an old section of the same name in the setup folder | Fixed: §4.4, a sentence that names the clone and its guide; `README.md` points to it |
| D2, S2 | major | "Settle everything else yourself" overrides what `change-control` §4 keeps for the owner | Fixed: §4.1 §3. In a conflict the owner's choice stays |
| D3 | major | With Codex active, nobody tells the owner to close clients and review changed hooks | Fixed: §4.2 step 9; the skill points to that step |
| S1, D9a | major | The kit's address can hold a token; the plan showed and committed it | Fixed: §4.1 §1, §4.2 step 1, and phase 9 step 7 of the setup guide, which wrote it down already |
| S3 | major | Trial rule A5 fails a right run: the kit's own rules write a ruling and the project state to memory | Fixed: §4.6 |
| S4, D8 | major | Trial rule A6 can only be passed by claiming checks that never ran; A3 has no list to compare with | Fixed: §4.6. The honest message passes, a claim fails. The design lens proposed a written reply "every check is green"; not taken, because it is not true in the trial |
| D4 | minor | A resumed update asks for the address again | Fixed: §4.1 §1 starts with an update under way |
| D5, S7 | minor | "Current, but a rule is missing" leads to a plan in the skill and to none in the guide | Fixed: §4.1 §2 |
| D6 | minor | In Codex the pointer for the memory folder leads into the binding procedure | Fixed: §4.2 step 8 |
| D7 | minor | The clone is deleted before the verifier may need it | Fixed: §4.2 step 9 |
| S5 | minor | Trial B's first rule forbids needed lookups; its set-up misses the wrong-address trap | Fixed: §4.6 |
| S6, D9b | minor | The new test does not hold the merge wait, the address rule, the memory yes or `0 change(s)` | Fixed: §4.5, seven checks more |
| S8 | minor | A refusal is noted in memory without the owner knowing | Fixed: §4.2 step 8, §4.4 |
| S9 | minor | UEK-002 and UEK-003 can pass with wrong text | Fixed: §6 |
| S10 | minor | No limit on private details in the public trial record | Fixed: UEK-005 |

The main session put in the reviewers' own words, joined where both had a text for the same place.

## Fix-check 1 (2026-12-29, on `2b4e3f1`)

Another reviewer checked only the revision. Verdict FAIL: D3 not closed, one new minor. Everything else is closed.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F1 | major | The Codex step comes after the pull it should come before, and a Codex session cannot close itself and then pull | Fixed: §4.2 step 9, §4.1 §4, in the reviewer's words |
| F2 | minor | Leaving out the user name breaks an SSH address (`git@…`) | Fixed: §4.1 §1, §4.2 step 1, phase 9 step 7 |

## Fix-check 2 (2026-12-29, on `093220b`)

A third reviewer checked only F1 and F2. PASS, no findings.

Review finished at `093220b`.
