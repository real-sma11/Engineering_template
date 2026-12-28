# Plan 006 · Review history

[Plan](../../plans/006_update_command.md)

## Round 1 (2026-12-28)

Two reviewers side by side, each in its own clone, against the plan as drafted (`d527a39`) and the kit at `c41d3d1`. Neither wrote any of the plan. Both returned FAIL: 1 blocker, 8 majors, 15 minors. D = design lens, S = security, authority and tests lens. The planner confirmed each finding before fixing it; none was rejected.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D1, S2 | blocker, major | An edit that `git status` does not show (skip-worktree, assume-unchanged, ignored) is overwritten, or read as "deleted" | Fixed: §4.5 checks every path the plan reads with the installer's own `uncommitted()`; on disk but not in `HEAD` is refused; `--untracked-files=all` is explicit; UPD-007, UPD-013 |
| D2 | major | Without a record, a version chosen per file undoes the owner's deletion and calls the file untouched | Fixed: §4.3 rule 5, one version for the whole part, summed over every candidate's files; a guess is marked as one. The count in the setup log's line rules out versions with fewer files. Measured, that count is 63, 83, 83, 83 and 84; the finding said one more each |
| S3 | major | A file partly updated by hand is taken as current, and the kit changes left out go unsaid | Fixed: the same rule merges them in; whatever still differs is listed for every file of the part; the claim that a wrong guess is always older is gone |
| D3 | major | A recorded commit that was squash-merged or rewritten leaves the project stuck | Fixed: §4.3 rule 2 finds the version by the recorded digests; the refusal names the nearest version; `--from` no longer replaces a version that is known |
| D4 | major | Line endings taken from the committed text are wrong in a Windows checkout | Fixed: §4.4 writes the bytes git would check out at that path. Taking them from the working file, as proposed, leaves new files unsolved: git refuses them under `core.safecrlf=true` (tried) |
| D5 | major | The kit's new check collides with a project's own, and the old check then says nothing about the waiting `.new` | Fixed: §4.7 fixes the place of the entry; §4.9 settles that file first and runs the kit's copy of the check |
| D6 | major | "No temporary folder is left" cannot fail | Fixed: a case of its own with its own temporary folder (UPD-004) |
| S1, D7 | major, minor | A clean merge can name a key twice, and one side's rules are dead | Fixed: §4.4 "Valid": duplicate keys in `.json` go to `.new`; `ci.yml` changed on both sides always does |
| D8 | minor | How old text is made without a kept folder is not said | Fixed: §4.2 |
| D9, S5 | minor | The git helper drops the separate index, so unpacking writes the kit folder's own | Fixed: §4.2, UPD-003; a case compares the kit's index |
| D10 | minor | "Nothing to do" contradicts a record that must be written | Fixed: §4.4, Output |
| D11 | minor | A new ledger or rules file never arrives | Fixed: §4.4, class table |
| D12 | minor | A project that ignores `*.new` gets a refusal it cannot follow | Fixed: §4.6, its own message |
| D13 | minor | The third conflict mark is not looked for | Fixed: §4.7 |
| S4 | minor | The recorded commit and `--from` reach git unchecked | Fixed: §4.6, below the table |
| S6 | minor | An ignored file in the kit folder is installed and the kit still counts as clean | Fixed: §4.1 |
| S7 | minor | Deleting the record switches the check off | Fixed another way: a record line in the setup log without a record fails (§4.7). Comparing with the default branch would not work in the project's CI, whose checkout has one commit. The 109 existing cases do not meet this failure (tried) |
| S8 | minor | The record itself is not said to come from `HEAD` | Fixed: §4.5 |
| S9 | minor | Refusals and the classes lack a named test | Fixed: §7 names each; law is now every path of the rules part instead of a list; UPD-002 holds one class per path |
| S10 | minor | `# pass 1` appears when no case matches | Fixed: §6 counts the cases by name; four patterns tried, one that matches nothing gives 0 |
| S11 | minor | The dry run hides the record file | Fixed: §4.1, and the dry-run golden in §7 |
| Marker | — | Should a changed kit program warn or block? | Not an owner question, as both reviewers found: it warns (§4.7). The owner is told |

**Found while fixing:** the record listed only files of class kit, so the version of the rules part could not be found by digests. It now lists every installed path (§4.1).

**Simplified:** one version per part replaces one per file; law needs no list; one rule gives the line endings of every written file. No feature and no security property was removed.

## Fix-check 1 (2026-12-28, on `57bdd0e`)

A third reviewer checked every disposition against the text, with probes. Verdict FAIL: 0 blockers, 2 majors, 5 minors, all from fixes of round 1. Confirmed resolved: the other findings.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F1 | major | The setup fills rules, index and record files inside the kit folder before it installs, so the record holds no commit, no digest rule matches, and a later update takes the filled text for the kit's | Fixed: §4.1, those files do not make the commit `null` and have no digest; §4.2, the new text is the kit's `HEAD`; §4.3, parts of one setup-log line share one version; §4.9, an update runs from a fresh clone. The walk from the setup to an update is a case (§7). Tried: 30 updates, every state of the kit folder, with and without a record (§2) |
| F2 | major | The file count of the setup log can rule out the right version, or all of them | Fixed: the count is gone (§4.3). Tried again: one project of 34 falls to an older version, which is marked and listed; §2 corrected; a stray file and a deleted dashboard are in the cases |
| F3 | minor | A version given with `--from` is not treated as a guess | Fixed: §4.3, and its case |
| F4 | minor | A `.new` can get the line endings of the wrong path | Fixed: §4.4, the form of the path it will replace; in the line-endings case |
| F5 | minor | The list of differing lines covers files where it is only noise | Fixed: §4.3, files of class kit that the project still has |
| F6 | minor | A `.new` without marks does not say why it exists | Fixed: §4.4 Output gives the reason, §4.9 step 3 settles it; asserted in the case |
| F7 | minor | The missing-record message sends a hand-merged project the wrong way first | Fixed: §4.7, the message and the sentence about when a project gets the check |

**Found while fixing F1:** a stray file in the kit folder, such as macOS's `.DS_Store`, had the same effect: no commit and no match. It is now left out of the record (§4.1), which replaces the fix of S6. `git pull` in a filled kit folder is refused, so the refusals of §4.6 name a fresh clone instead.

**Simplified:** no file count; no digests for filled files; old and new text are made the same way; one way to get the kit for every state of its folder, so `README.md` need not ask for a clone at setup. No feature and no security property was removed.

Because of the majors, a second fix-check follows, on these changes only.

## Fix-check 2 (2026-12-28, on `4f42207`)

Another reviewer checked the second revision and walked setup, first update and second update with probes. Verdict PASS: 0 blockers, 0 majors, 7 minors, all wording. F1 to F7 confirmed resolved.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| G1 | minor | A kit clone committed by accident in the project keeps the working tree unclean for ever | Fixed: §4.5; in the walk of §7 |
| G2 | minor | The lists added to a kept rules folder would spoil the match by digests once filled | Fixed: §4.1, not recorded |
| G3 | minor | The record that the installer writes in the temporary repository would count as kit text | Fixed: §4.2 |
| G4 | minor | Parts of one log line can have different recorded commits | Fixed: §4.3 |
| G5 | minor | No case uses the record that an update wrote with a later kit | Fixed: the walk of §7 |
| G6 | minor | For a zip folder, `origin` is the project's own address | Fixed: §4.9 |
| G7 | minor | Three places where two builders would build different things | Fixed: §4.3, §4.4, §4.7 |

The main session put in the reviewer's own words. The marker of §4.7 (a changed kit program: warn or block) was settled as "warn" by the main session: both reviewers of round 1 found that it is no owner's question, and the owner is told.

Review finished at `3effcb6`.
