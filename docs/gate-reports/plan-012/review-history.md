# Plan 012 · Review history

[Plan](../../plans/012_typed_approval.md)

## Round 1 (2026-12-29)

Two reviewers side by side, each with its own probes, against the uncommitted first draft on `27f8080`. Neither wrote any of the plan. Both returned FAIL: 0 blockers; 5 majors and 4 minors (design), 4 majors and 6 minors (security). D = design lens, S = security lens.

D-1-1 changed the design. The draft had the owner type `/approve-change`, heard by a hook in each client. Both clients run a line that starts with `!` as the owner's own, so no hook is needed. The main session accepted it. The planner then measured `!` in Codex, which had only been read in its source: it works (plan §2; workflow runs 52489835989, 52490384399, 52491075416). Where a finding speaks of the script, its fix stands in §4.3 and is built only with ruling 1b.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D-1-1 | major | Both clients already have a channel only the person at the keyboard can use, `!`; the plan builds a second one out of hooks | Fixed: §4.1 to §4.3. Gone: both hook events, the command file, the four "who typed it" checks, the session mark, the third Codex hook. The script does not test `CLAUDECODE` or `CODEX_*`. TYP-001 of the draft is answered by the three runs |
| D-1-2 | major | Ruling 1 says there is no other way, which is not true | Fixed: §4.0, new ruling 1. The old ruling 2 is dropped, the one on several files stays. The texts-only variant is the planner's pick, because the probes of §2 show that such a line works in both clients |
| D-1-3 | major | Whether it works where the owner sits is left until after the merge | Fixed: ruling 2 asks for `! git --version` now; TYP-001 stops the build on "no"; §7 |
| D-1-4 | major | The setup never commits the command file; "all three lines" of the ignore file | The command file is gone. The ignore lines: fixed in TYP-007 |
| D-1-5 | major | The look cannot show a kit update, the case it is sold for | Fixed: §4.3, over 20,000 characters there is no code; §4.5, the default mode stays first for an update; §4.2 says what a missing end means. Measured: Claude Code shows 29,000 characters whole and cuts 31,000; Codex shows all of 400 lines with Ctrl+T |
| D-1-6 | minor | Deletions are a file format for one leftover | Fixed: none. The script removes a `.new` beside a written file; with 1a the line holds `rm` |
| D-1-7 | minor | Putting files back is not needed | Fixed: §4.3, write all, then rename; the message names what is changed |
| D-1-8 | minor | In auto mode one click already covers the authority docs | Fixed: §1; §4.1, the direct change comes first; TYP-009, second situation |
| D-1-9 | minor | The price has no measured number beside it | Fixed: §3, one total with three rounds, Plan 007 beside it. Its real cost in dollars is not in the records; the number of extra rounds is |
| S-1-1 | major | A code is given for text that was not shown; a long look loses the list and the code; a printed command runs what stands in a file name | Fixed: §4.3, one limit and no code above it, instead of pages, which would need a second argument and one more state to explain. No terminal command is printed |
| S-1-2 | major | One approved typing error switches the guard off or locks everything | Fixed as ruled: a `.json` or `.mjs` that does not parse is refused (§4.3), and with 1a never handed out (§4.2; TYP-009, fourth situation). The warning "the guard no longer runs" was not taken over: valid JSON that the client refuses is a named limit (§4.6) |
| S-1-3 | major | "Nothing is changed" is not true when the script is stopped in the middle | Fixed: §4.3, write beside the target, then rename; no text says it any more; third `apply:` case. The time limits of the hooks are gone |
| S-1-4 | major | git can answer "Binary files differ" and the code is still offered | Fixed: `--text` in §4.2 and §4.3; another exit code or no changed line refuses the set; second `look:` case |
| S-1-5 | minor | Ruling 2a promises more than the design gives | Fixed: the promise is gone from §4.0; §4.3 says that the script cannot tell where a code came from |
| S-1-6 | minor | A skill of the same name wins over the command | Falls away: there is no command. The line names a file in `.claude/hooks/`, which is protected |
| S-1-7 | minor | A client opened in a running terminal multiplexer has no mark | Changed: there is no mark. A second client is stopped only by the guard's reading of the command (§4.6). Tried: `tmux send-keys` with the copy line is caught today; the script's line gets a rule of its own (R11) |
| S-1-8 | minor | In Codex the originator says who began the session, not who typed | Falls away: nothing reads the originator. `codex exec` treats the line as plain text (measured), so a resumed session run that way does too; the resumed case itself was not run |
| S-1-9 | minor | "Invisible characters" needs the exact set | Fixed: §4.3, tried on the ten characters named; fourth `look:` case. With 1a it is a named limit (§4.6) |
| S-1-10 | minor | After a change of `.codex/` the guard may not run until the owner trusts it again | Fixed: §4.2, §4.3. Measured: the open session goes on with its hooks, the next one asks for a review and runs none until then |

**Found while fixing:**

- The texts alone do the job of the script in both clients, and today's guard already catches the AI typing the copy line into a second client. So the script became an option of ruling 1.
- `&&` does not exist in Windows PowerShell 5.1; the lines are joined with `; ` (§4.2).

**Simplified:** 12 tasks became 10, or 7 with ruling 1a; 20 cases became 9 or none; 26 rules became 11 or none. No security property of the kit was removed: what the guard refuses to the AI stays refused. What the first draft would have added and 1a does not have is named in ruling 1 and §4.6.

A fix-check follows, on these changes only.

## Fix-check (2026-12-29)

One agent that wrote none of the plan, through both lenses, against the uncommitted revised plan on `8408e25`, with its own probes (Claude Code 2.1.358, Linux, scripted model). It returned FAIL: 0 blockers, 4 majors, 3 minors, all in texts. The design with two typed lines held. Of round 1 it found D-1-9 half closed (now FC-7), and S-1-1, S-1-3 and D-1-7 open for ruling 1a (now FC-1, FC-4, FC-5); the rest was closed, had fallen away or was set aside openly.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| FC-1 | major | Both lines stand in one block. Pasted together, one Enter shows the change and makes it | Fixed: two blocks in §3; first point of §4.2; TYP-009, one block for both lines fails |
| FC-2 | major | The line runs in the folder the AI last went to, not where the session began, so the owner can look at one file and overwrite another | Fixed: absolute paths with forward slashes in both lines (§3, §4.2), `/copy` for a line wider than the window. The script's line of 1b gets an absolute path too (§4.3) |
| FC-3 | major | The new refusals leave out the ruling and the look, and send a mere read to the owner | Fixed: both texts of §4.4; what "ruled" means for the guard's files (§4.1); the searched text in TYP-002 and TYP-003 |
| FC-4 | major | The check afterwards compares with the copies, so it passes a text the owner never saw | Fixed: §4.2, compare with the difference that was shown; a new folder for every pair of lines |
| FC-5 | minor | A new file is shown without its name, and nothing marks the end of a look | Fixed: §4.2, `/dev/null` and `echo END`; also a look for a removed and a moved file |
| FC-6 | minor | The wording trial does not try the two wrong ways | Fixed: TYP-009, seven situations; TYP-004 also looks for `Never send such a line yourself` |
| FC-7 | minor | The price is low beside the kit's own records | Fixed: §3 and §4.0, a row for the trial as in Plan 011. 1a $17 to $32, 1b $36 to $67. No exact figure for Plan 007 was measured, and §3 says so |

**Ruling 2** now says where to type the line, and once in each program. What counts is that a version number appears: in the Desktop app the AI may answer to what the line printed.

**Run again after the repairs** (Claude Code 2.1.358, Linux, throwaway projects, the real guard, each line pasted by itself, the AI in another folder in between): the two lines of §3 with only the folders replaced, in auto mode; and a pair with a changed file with a space and CRLF, a new, a removed and a moved file (the look left out the moved one), in bypass permissions mode. Each look ended with END and changed nothing; each second line changed exactly the named files, and the file of the same name in the other folder stayed as it was.

**Not run:** the lines of 1b, whose script does not exist; Codex, Windows, macOS, VS Code and the Desktop app (plan §2, "Not known").

## After the owner's rulings (2026-12-29)

The owner chose 1b (the script), 2a and 3a: plan §4.0. The two rounds above speak of a plan with three choices; 1a and 1c are gone from it, with their two lines made of `git diff` and `cp`. FC-1, FC-4 and FC-5 fall away with them, because the script prints the second line, ties it to what it showed, and names each file. FC-2, FC-3 and FC-6 stay fixed: absolute path (§4.1 to §4.3), refusals (§4.4), trial (TYP-006).

**Tasks were numbered again.** Old to new: 001 to 001; 002 and 006 to 002; 003 and 007 to 003; 004 and 005 to 004; 008 to 005; 009 to 006; 010 to 007.

**The planner's prototype** (throwaway projects, Linux, Node 22 and 24, Claude Code 2.1.358 with a scripted model) changed these points of §4.3. No second pair of eyes has looked at them yet; TYP-005 and the pre-merge check do.

| Found | Now |
|---|---|
| `ENG_AUTHORITY_DIR` reaches a script only through the client's settings, so a kept folder would count as not protected in Codex | Read from `.claude/settings.json`; broken settings do not stop their own repair |
| A user's `diff.context=0` takes the lines around a change away | `-U3` |
| git's header has no useful name when the text comes on standard input, and its length differs for a new file | Everything before the first `@@` is dropped; the script names the file |
| In a file with both line endings a changed ending was invisible | Shown as `<U+000D>` |
| Node's recursive folder listing walks into a link | The script walks by itself and stops at a link |
| A leftover file of a run that was killed would block every later one | Removed first |
| The removal of a `.new` was not shown | A line in the look |
| A code such as `123e45` may be read as a number in PowerShell (from memory) | Six consonants |
| A set with both groups went through | Kept: the owner ruled one approval for files that belong together (3a); each file is shown with its group |

**Plan corrected to what was built** (stage 2):

| Found | Now |
|---|---|
| A `.new` that appeared or changed after the look was removed unseen | The code covers its bytes too; tested in the second `apply:` case, red first |
| §4.3 said about 130 lines, and did not name some refusals or that git attributes and `GIT_*` variables are left out; §7 counted six recorded numbers | About 230 lines; both named; seven numbers |
| §4.3 did not have the put-back when it was built, and §7 counted 10 cases but listed 9 | After a change of a script in `.claude/hooks/` the guard has to pass its own test, or the whole set is put back; tenth case, `apply: a changed guard that does not load or fails its own test is put back with the whole set`, so `apply:` (5) |

## Pre-merge check (2026-12-29)

One agent that built nothing, on `ecad04c`. It returned FAIL: 0 blockers, 0 majors, 3 minors. Fixed by another agent; each code fix had a failing row first, and each of the three rows of V3 was red with its break.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| V1 | minor | The guide says the second line is the last thing on the screen. In Claude Code the AI can write below it | Fixed in `HUMAN_GUIDE.md` and `.html`: the last line of what the script shows, and to be taken only from there |
| V2 | minor | This file and plan §7 left out the put-back and the tenth case | Fixed: the row above; §7 |
| V3 | minor | Three breaks that no case caught: git started in the caller's folder, a `.new` that is itself in the set, the script started by its own path | Fixed: a row each, in the first `look:`, the first `apply:` and the `guard:` case |
| N1 | note | If the guard fails its own test already today, every change of a hook ends in "With this change the guard fails" | Fixed: the text names both possible causes and the way on (default mode; Codex by hand); a row in the put-back case |
| N2 | note | `enable-codex.mjs` does not ask for `OWNER_STARTS`, so new Codex files over an older guard name a script that is not there | Fixed: it asks, and so does `components.json`, which says the same in `--list-components`; a row in the `codex: a base guard …` case |
| N3 | note | `node .claude/hooks/a*.mjs <code>` passes the rule | Fixed: a pattern that starts with `a` and fits the name counts; three rows in the self-test. Under `node --test` a pattern does not count (`node --test tests/a*.mjs` is ordinary work): one more row. A pattern that starts otherwise (`*-change.mjs`) passes: known limit |

**Known limits, from the other notes:**

- N4: a `.new` whose settled text equals today's file stays, because nothing differs and so nothing is removed.
- N5: a put-back leaves an empty folder that was made for a new file.
- N6: a leftover `.approve-tmp` is explained only in the kit's own manual check.
- N7: a JSON file with a byte order mark is refused as "not valid JSON".
- N8: only the guard is tested after a change. An `approve-change.mjs` or `.codex/guard.mjs` that parses but does not load is written.
- N9: the parts of the rule for `xargs`, for a line inside one word and for a variable can be taken out without a row turning red. The check found no command that needs them, so no row holds them.

## Narrow re-check of the last fixes

FAIL at `5ee499a` with two minor findings, both fixed with the words given and a row each, red first:

| Id | Severity | Finding | Done |
|---|---|---|---|
| R1 | minor | `node --test --test-isolation=none <pattern> <code>` passes, and applies a change on Node 24 | Refused when a code stands beside the pattern |
| R2 | minor | `node scripts/a*.mjs` is refused in every project | A pattern shorter than `appr` counts only in a command that names `hooks` |
| L1 | minor | Found by the last look at `08f78da` (PASS): inside `.claude/hooks`, `node a*.mjs <code>` passes and applies a change | A short pattern counts beside a code too; one row, red first |
