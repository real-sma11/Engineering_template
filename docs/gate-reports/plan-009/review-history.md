# Plan 009 · Review history

[Plan](../../plans/009_step_checks.md)

## Round 1 (2026-12-28)

Two reviewers side by side, each with its own probes, against the plan at `1613fb8`. Neither wrote any of the plan. Both returned FAIL: 0 blockers; 6 majors and 6 minors (design), 7 majors and 6 minors (security). D = design lens, S = security, authority and tests lens. Six points were found by both. The planner replayed them with one prototype of both parts; none was rejected.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D-1-1, S-1-4 | major | The guard stops with exit 2 where GitHub's GraphQL is refused, as in the cloud sessions the kit is built in | Fixed: §4.3, `gh api` only, for the two questions it asks today too; the Codex guard's call; the stand-in for `gh` refuses everything else (§7); PRF-003 |
| D-1-2, S-1-3 | major | The verdict is read from prose, so honest records are refused and "FAIL (was PASS at …)" could pass | Fixed: §4.2, one line "Last check" in the header of `gates.md`, one form, the only thing read; §4.7 corrected; PRF-002 changes the template, and a case fills in the template's own line |
| D-1-3, S-1-1 | major | A plan already on the default branch is not judged on a branch with another name; a superseded plan is refused | Fixed: §4.1, the table. The two proposals differ on a new plan still PROPOSED beside code: refused, as S proposes, since passing it would leave ruling 3a open. An old record corrected, a superseded plan and a draft reworded pass |
| D-1-4, S-1-2 | major | A code file moved into a records folder after the PASS is not seen | Fixed: §4.1, `--no-renames` everywhere; R11 |
| D-1-5 | major | The close-out leaves out the update with the default branch; "only records changed" is unclear across it | Fixed: §4.8 step 4; §4.3 compares trees along first parents; case and R29 |
| D-1-6 | major | An old copy of the default branch refuses an honest close | Fixed: §4.1, the commit comes from GitHub, or `origin` before the local branch; detached checkout in the wiring case |
| S-1-5 | major | Keys behind an escape are missed | Fixed: §4.9, tested on the match as proposed; also `\0`, `\xNN` and `\uNNNN`, and the search goes on right after a rejected match |
| S-1-6 | major | Usual placeholders turn an old project red | Fixed another way: §4.9. The proposed rule would drop every OpenSSH private key (a row of `A`), and old Slack keys, which have no capital. So: eight equal characters instead of five, the whole key is looked at, and `slack` and `private-key` have their own rule. Corrected by fix-check 1, F2: not all usual placeholders passed, and some random keys are lost now |
| S-1-7 | major | Nobody is told to compare the owner's words of an allowed key | Fixed: §4.9, PRF-009 (`verifier_brief.md`, `milestone-gate` §4, the owner is told); §3's table; an entry that cannot be compared counts as new |
| S-1-8 | minor | "Revoke it first" is harmful for a public web key | Fixed: §4.9, own advice for `google` and `private-key`, in section 6 and `HUMAN_GUIDE` too |
| D-1-7, S-1-9 | minor | A task can vanish, or its box be written another way, after the PASS | Fixed: §4.2, every task id of the checked commit must be there; boxes behind `*`, `+` and numbers count, in §4.6 too |
| D-1-8 | minor | The close-out changes `ci.yml`, which the plan's own guard refuses | Fixed: the line moved to PRF-005 |
| D-1-9 | minor | More texts describe the old order | Fixed: PRF-009 lists each and searches for "final commit"; it no longer runs beside PRF-008; fifteen digests (§7), found with trial edits |
| D-1-10, S-1-13 | minor | Acceptances that pass while the text is missing or a rule is untried | Fixed: PRF-008 searches for the missing sentence, PRF-009 checks the order of the steps, PRF-011 numbers 53 rules and wants each |
| D-1-11 | minor | A push to `main`, the names of the values, a fork, a subfolder | Fixed: §4.4, §4.1; in the wiring and `plan:` cases |
| D-1-12 | minor | The green-run rule is stricter than the gate it reads | Fixed: §4.3, as proposed |
| S-1-10 | minor | Outside text reaches the CI log unescaped | Fixed: §4.2, for both parts; two cases; R53 |
| S-1-11 | minor | Many hits are slow, and all are printed | Fixed: §4.9, at most 20 per file. Lines are counted onward: 20,000 hits took 0.05 seconds instead of 5 |
| S-1-12 | minor | `aws` reads as if the secret were found; files that are not there pass silently | Fixed: §4.9, the row, the limits and a WARN with the number |

**Found while fixing:**

- The prototype first read "commit not here" as "no `ci.yml` here" and let it pass. §4.1 now says that a git error is never read as a missing file; R20.
- A plan file deleted beside code would have left nothing to judge. It is refused (§4.1).

**Simplified:** one line is read instead of a grammar for prose; the green run is the gate's own answer instead of a second judgement of each job; one way to ask GitHub. No feature and no security property was removed.

A fix-check follows, on these changes only.

## Fix-check 1 (2026-12-28)

One reviewer, which wrote none of the plan, against `60adf4e`. Verdict FAIL: 0 blockers, 2 majors, 7 minors, all of them wording. It found the other dispositions of round 1 correct and complete. The planner fixed all nine and rejected none; the prototype carries the changes and passes 103 checks of its own (80 before).

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F1 | major | A forgotten record ends in a refusal that names no way out, and costs two full runs, not one | Fixed: §4.3 rule 4, §4.4, second `ci:` case. Changed: before the merge the message says to go back to draft first, because since F3 a manual run no longer helps there |
| F2 | major | Usual placeholders such as `YOUR_API_KEY_HERE` behind `sk-ant-` + `api03-` are still reported | Fixed: §4.9, four telling words; the five texts stand in the second `keys:` case. The claims in §2 and in S-1-6 are corrected: 14 of 300,000 random keys were lost. Changed: the words are looked for in the key itself, not in a path after it, since a real key before `/example/` would have been dropped |
| F3 | minor | After "ready" a manual run is accepted in place of the ready run | Fixed: §4.3, "Before the merge"; first `ci:` case; R24. The recorded merges of pull requests 4 to 6 still find their run |
| F4 | minor | The user's git settings change the file lists | Fixed: §4.1; a `plan:` case |
| F5 | minor | A conflict settled by keeping one side whole is not seen in two cases | Fixed as a stated limit: §2, §3, §7 |
| F6 | minor | A real key is dropped for what follows it, or missed behind a colour code | Fixed: §4.9; first `keys:` case. A colour code may have 20 digits and `;`, enough for the long form |
| F7 | minor | A program that only names the header can be reported | Fixed: §4.9, the `private-key` row. A SHA-1 on the next line is still reported |
| F8 | minor | A green run without a job `CI gate` gets advice that never helps | Fixed: §4.3 rule 3; R23 |
| F9 | minor | Four gaps in the text | Fixed: §4.1 (`--base`), §4.3 (`--repo`), §4.2 (three messages say what to do), §2 (what the prototype leaves out) |

The number of cases (14 and 9) and of rules (53) is unchanged. A second fix-check follows, because this one found majors.

## Fix-check 2 (2026-12-28, on `d2a026b`)

Another reviewer checked only the third revision. Verdict FAIL: 0 blockers, 1 major, 5 minors, all a line or two of wording. `design-review` §5 allows no third fix-check: the text went in as the reviewer wrote it, and the plan goes to the build.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| G1 | major | The plan does not say where a key ends, so one allowed private key could let another through | Fixed: §4.9, and a case in §7 |
| G2 | minor | A Google or Slack key directly before `-` or `_` is missed | Fixed: §4.9, §7, §2 |
| G3 | minor | A git setting can hide a changed submodule | Fixed: §4.1 |
| G4 | minor | The case for `diff.relative` cannot fail from the top folder | Fixed: §7 |
| G5 | minor | Plan 006 does not merge a `ci.yml` changed on both sides | Fixed: §4.7 |
| G6 | minor | `--only` with a check that does not apply is undefined | Fixed: §4.9 |

Review finished at `aedd3f8`.
