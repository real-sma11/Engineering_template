# Plan 007 · Review history

[Plan](../../plans/007_guard_fixes.md)

## Round 1 (2026-12-28)

Two reviewers side by side, each in its own clone, against the plan at `757f833`. Neither wrote any of the plan. Both returned FAIL: 0 blockers, 10 majors, 12 minors. D = design lens (11), S = security and tests lens (11). The planner built one prototype with every rule of the revision and ran it against all lists of planner and reviewers and in Claude Code 2.1.358. No finding was rejected. Parts of S5 and S8 are closed as named limits, under the owner's aim: the guard stops an honest agent from changing these files unseen, it is no sandbox.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| D-1-1 | major | Ordinary reading of the authority docs is asked about, and refused in plan mode and Codex: 26 of 61 commands | Fixed: §4.2 rules 2, 4, 5, 6 and 7. Now 3 of 61, also under both of Codex's parsers; the PowerShell reads pass. GRD-013 has a pass mark: at most 5 in 60 commands written before the run |
| D-1-2 | major | `.codex` "in any folder" covers whole projects in Codex's own worktrees | Fixed: §4.2, the last `.codex` with `.git` beside it, and three paths in the home folder |
| D-1-3 | major | Overwrites pass through the reader list: a copied tree, `sed`'s `w`, `gh … download`; a bulk edit over `docs/` is not named | Fixed: §4.2 rules 2 and 3. The bulk edit is a named limit in plain words (§4.7), and the rules text tells agents to leave the folder out (§4.8, GRD-010). §3 item 3 reworded |
| D-1-4 | major | GRD-003 cannot reach its acceptance | Fixed: merged into GRD-004; §7 says which cases call `ownFiles` directly. The numbers of GRD-001 follow from that: 22 cases, 20 failing |
| D-1-5 | minor | With the working folder inside a protected folder every command counts | Fixed: §4.2, bare words. An extension or an existing file decides, instead of a list of writers |
| D-1-6 | minor | Windows: network lookups, a process per word, no rule for "unknown" | Fixed: §4.2 "One path", with cases in "other spellings". Not run on Windows |
| D-1-7 | minor | MCP: `file://` and paths from the server's root pass | Fixed: §4.2 "MCP" |
| D-1-8 | minor | Filling tokens in setup asks more often than §4.5 says | Fixed: §4.5, GRD-011 steps 3, 4 and 7 |
| D-1-9 | minor | The question states as fact what the guard suspects | Fixed: §4.3, "this may change" |
| D-1-10 | minor | An updated project gets `onFailure` without a version check | Fixed: §4.4, GRD-011 |
| D-1-11 | minor | Skipped cases count as passed | Fixed: §6, skipped cases are left out of the count; GRD-001 also asks for `# skipped 0` |
| S-1-1 | major | Commands injected by a skill never reach the guard | Fixed: §4.4, a third group for `PreSkillShellCommand`; §4.3, exit 2. Tried: both writes were stopped, a harmless one ran. Needs 2.1.332. It also applies the git rules to such commands |
| S-1-2 | major | A hook in a skill or agent file answers the owner's question with yes | Fixed: §4.3, the guard reads those files before it asks and refuses. Tried: held. Plugins, nested skill folders and a file removed after loading are named in §4.7 |
| S-1-3 | major | Auto mode drops the question for guard files | Fixed: §4.3, refused in auto; settled by the main session, the owner is told |
| S-1-4 | major | A call with both groups hides the authority-doc question | Fixed: §4.3, refused in every mode; settled by the main session, the owner is told |
| S-1-5 | major | Ordinary writes pass the reader list | Fixed: §4.2 rules 1, 2, 3 and 5 for copies, `sed`, `gh`, shortened `--output`, `<>`, PowerShell method calls. Named limit (§4.7): `rg --pre` and `git grep -O` run a program, like any script; `less -o`; unpacking and copying a whole tree |
| S-1-6 | major | MCP: keys, `file://` and a folder below the top are missed | Fixed: §4.2 "MCP" |
| S-1-7 | minor | The printed repair may fail in the owner's Windows shell | Fixed: §4.4, `claude --safe-mode` and the last working commit; GRD-009 tries it on Windows |
| S-1-8 | minor | An agent can start a client without the guard | Named limit: §4.7 "Another client", with both variables. Nobody starts such a client by accident, and a list of its options would need upkeep |
| S-1-9 | minor | The path check has no cost bound: 44 s and 90 s | Fixed: §4.2 "Cost". Fifteen shapes of 1 MB, each in both parsers: 7.3 s at most, most of them about 1 s; a case in §7 |
| S-1-10 | minor | The question shows text the agent chose and says "changes" for reads | Fixed: §4.3 |
| S-1-11 | minor | Lists not in the repository, rules without a break, no consequence in GRD-009 | Fixed: GRD-001 commits the lists as a fixture; GRD-013 names 46 breaks and each row must be red; GRD-009 turns a mode without a question into a refusal |

**The choice for S-1-1 and S-1-2.** Protecting `.claude/skills` and `.claude/agents` was weighed. It would ask about ordinary work on skills, and a file that arrives with a merge or a script would still pass. One more group in the settings and one look at the files before a question hold for every way such a file is made.

**Found while fixing:** a loop over `docs/authority/*.md` with `sed -i` would have passed once a `for` list no longer counts; variables now carry the names (§4.2 rule 5). A copy to a folder outside the project (`cp -r .claude /tmp/x`) would have been asked about by the rule for copied trees; the target must exist.

**Simplified:** the first line of a table decides every answer; one search serves the text of commands, heredocs and programs; pipes count only when names are passed on; one task fewer. The check itself grew from about 110 to about 220 lines, because fewer needless questions need more knowledge of ordinary commands. No feature, ruling or security property was removed.

## Fix-check 1 (2026-12-28)

One reviewer read the revision at `f5bf143` and its dispositions, with lists of its own (48 ordinary commands, 46 writes) written before the first run. FAIL: 0 blockers, 2 majors, 5 minors. No finding was rejected. The planner's prototype was changed for each and run again.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| F1 | major | The `PermissionRequest` check misses a skill above `cwd` and a space after `---`, and refuses files that only mention the word | Fixed: §4.3, the walk upward, the space, the word only as a key; three rows in §7, a break in GRD-013. Tried in the client: a space, a session started in a subfolder, and the same without a checkout all held; a mere mention still asked |
| F2 | major | Codex refuses a commit, pull request or plan text in a heredoc that names a protected path | Fixed: §4.6, a heredoc is read by the Bash parser alone; §2.4 corrected; rows in the `codex:` case, a break in GRD-013. **One addition to the proposed wording:** a PowerShell text block (`@'` … `'@`) that quotes a heredoc and holds an apostrophe hid its own write to an authority doc from the Bash parser. A line ending in `@'` or `@"` keeps both parsers |
| F3 | minor | Needless questions depend on who writes the list | Fixed: §4.2 (`awk -F`), §3 item 5 and §4.8 name what is still asked about, GRD-013 sets 20 of 60. On the reviewer's list 9 of 48 remain, in Codex 9 instead of 13 |
| F4 | minor | GRD-001 counts one failing case too many | Fixed: §7, "left alone" is a fixture case, so 20 fail |
| F5 | minor | The break of the Codex matcher cannot turn red | Fixed: §7, the `codex:` case tests the matcher |
| F6 | minor | The time test sits too near the measured time | Fixed: §4.2, 4 folders; §7, 30 s. Slowest shape now about 2 s. **Which four:** keeping the first four would have lost the third `cd` (`(cd a; …); (cd b; …); (cd docs/authority; sed -i …)`), so the start and the folder reached so far are kept, each with and without the new step. What this gives up is named in §4.7 |
| F7 | minor | Named limits are incomplete; an array passes | Fixed: §4.7; §4.2 rule 5, with a fixture row. All 46 writes are caught |

**Prototype after the changes:** 521 calls (the 513 before, with unchanged results, and 8 new): 242 changes caught, 243 left alone, 3 needless, 33 named limits. None of the 663 guard cases is caught.

## Fix-check 2 (2026-12-28, on `b4d758c`)

Another reviewer checked only the third revision. Verdict PASS: 0 blockers, 0 majors, 5 minors.

| Id | Severity | Finding | Disposition |
|---|---|---|---|
| G1 | minor | The limit of four folders loses the folder a command really runs in, after `( )` and `cd -` | Fixed: §4.2 rule 6, §4.7, three rows more in the fixture |
| G2 | minor | No case holds that limit | Fixed: §7, and a break in GRD-013 |
| G3 | minor | A write elsewhere after leaving a protected folder still asks | Named in §4.8 |
| G4 | minor | GRD-013 does not say which questions are needless | Fixed: GRD-013 |
| G5 | minor | The update guide of Plan 006 is missing from GRD-011 | Fixed: GRD-011 |

The main session put in the reviewer's own words.

Review finished at `9cbb960`.
