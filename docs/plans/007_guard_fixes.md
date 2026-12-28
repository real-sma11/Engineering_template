# Plan 007: The command guard refuses a call it cannot read, and no tool changes the guard's own files or the authority docs without the owner's yes

**Status:** PROPOSED — the owner's rulings are in (§4.0); design review next
**Created:** 2026-12-28
**Risk class:** Class A — security: it changes the guard, its registration in every installed project and the Codex twin. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/007_guard_fixes, off `main` c41d3d1, with Plan 010 (11ac5e0) merged in; built after Plan 006, on the `main` that holds it
**Task ID prefix:** GRD-NNN
**Total tasks:** 14 (GRD-001 … GRD-014)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Guard fixes: refuse a request it cannot understand, and protect the guard's own files from every tool"). Owner, 2026-12-28: "proceed with plans 6,7,9". The authority docs were added by the owner's ruling of the same day (§4.0).
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The guard stops the best-known commands that lose work. Three things are missing:

- **What it cannot read, it lets through.** Broken input, a missing command, an error of its own: all pass. `git stash` passes when the call carries a wrong folder (§2.1, row 9) or stands inside six `$( )`.
- **Nothing protects it.** It looks at Bash and PowerShell only, and there only at git, `gh` and deletes. An agent can rewrite `.claude/hooks/guard-bash.mjs`, or put `"disableAllHooks": true` into `.claude/settings.local.json`, with the Write tool or one `echo … >`. Claude Code applies a changed settings file to the running session.
- **Nothing protects the authority docs.** "Read-only" is a sentence in `CLAUDE.md`. An agent that forgets it changes the project's law with one ordinary edit, and only the pre-merge check may notice.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1; Plan 010 changed none of the files cited)

### 2.1 What the guard does with a call it cannot read

Each row was run through `root/dot-claude/hooks/guard-bash.mjs`. Claude Code blocks on exit 2 only; exit 1 and a hook that cannot start let the call run.

| # | Input | Today | Lines |
|---|---|---|---|
| 1 | Empty, or broken JSON | exit 0 | 3948-3953 |
| 2 | JSON that is a list or a text | exit 0 | 3954-3957 |
| 3 | `null` | exit 1, a crash | 3954 |
| 4 | No `tool_name`, command `git stash` | exit 2: read as Bash | 3954 |
| 5 | `tool_name` is a number | exit 0 | 3955 |
| 6 | No command, or a list instead of a text | exit 0 | 3957 |
| 7 | A blank command | exit 0 | 3957 |
| 8 | A NUL character inside `git stash` | exit 0 | — |
| 9 | `cwd` is a number, command `git stash` | exit 0: its own error | 3963-3964 |
| 10 | `cwd` does not exist, `git commit` | exit 2, unknown branch | — |
| 11 | `CLAUDE_PROJECT_DIR` does not exist, recursive delete of a worktree | exit 2 | — |
| 12 | A tool other than Bash and PowerShell | exit 0 | 3955 |
| 13 | `git stash` inside six nested `$( )` | exit 0: not read below five levels | 1137 |
| 14 | A command of 10 MB ending in `git stash` | exit 2 after 1.1 s | — |
| 15 | The script is missing or crashes; Node is not found | the call runs | settings, §2.3 |

The Codex twin already refuses rows 1 to 9 (`codex/.codex/guard.mjs:42-45`), but not row 13.

### 2.2 The code

| What | Today | Evidence |
|---|---|---|
| Registration | One group, `Bash\|PowerShell`, no `timeout`, no `onFailure` | `root/dot-claude/settings.template.json` |
| Parts to reuse | `tokenize` (words, redirects, `$( )`, heredocs, both shells); path reading with `cygpath`, 8.3 names and trailing dots | `guard-bash.mjs:453`, `3005-3046`, `3085` |
| Codex | Own wrapper around `decide`, group `^(Bash\|PowerShell)$`; refuses every other tool name | `codex/.codex/guard.mjs:41-65`, `hooks.json` |
| Texts that describe the guard | Header; `CLAUDE.template.md:377`; `change-control` §3; `AI_SETUP_GUIDE.md` phase 5 steps 9 and 12 | |
| Authority docs | "Read-only" as text only. The folder is `docs/authority/`, or the kept folder in `env.ENG_AUTHORITY_DIR` | `CLAUDE.template.md:63-66`; `change-control` §4; `session-start.mjs:59-88` |
| Update (Plan 006) | `node <kit>/install.mjs --update` writes the guard and the settings itself; an AI moves a merged `.new` over the original. It never writes an authority doc: a changed kit text is named, and the AI asks the owner | Plan 006 §4.2, §4.4, §4.9 |

Searches: nothing in the kit protects a file of its own today; `permissions` is not in the settings template; no test sends the guard a tool other than the two shells.

### 2.3 What Claude Code offers (read 2026-12-28, code.claude.com/docs/en)

- **Hooks reference.** `"onFailure": "block"` on a hook blocks the call when the hook cannot start, crashes, answers wrongly or times out (from version 2.1.295). A matcher with other characters than letters, digits, `_`, `-`, space, `,` and `|` is an unanchored regular expression. A `Bash` matcher also covers the Monitor tool. A PreToolUse hook answers `deny`, `ask` or `allow`; `ask` shows the owner a question.
- **Permissions, Permission modes.** `.claude` is a protected path: writes are asked about in the default and accept-edits modes, decided by a classifier in auto mode and **allowed in bypass mode**. `Edit(path)` rules cover the file tools; they do not cover MCP tools or a program that writes.
- **Settings.** Project-local settings outrank the project's. Edits to hooks and permissions reach a running session. An unreadable settings file is not loaded, its hooks included. **In a cloud thread of a claude.ai project none of a repository's hooks or permission rules apply.**
- **Worktrees.** `${CLAUDE_PROJECT_DIR}` stays the folder the session started in, also after it enters a worktree. So the live copy is that folder's; the copy in a builder's worktree becomes live by a merge, or when a session starts there.

**Codex** (learn.chatgpt.com, "Hooks", a stored copy of 2026-12-26): PreToolUse covers Bash, `apply_patch` (reported under that name, the patch in `tool_input.command`), MCP and other local tools. `ask` is not supported, **and the call then runs**.

### 2.4 Probes in a real Claude Code

Version 2.1.358 on Linux with scripted local replies, no account and no model:

| Probe | Result |
|---|---|
| Hook answers `ask`, accept-edits mode, allow rules for Bash and Write | Write, `>`, `cp`, a sibling worktree, a linked folder, an MCP write: none ran |
| The same in **bypass mode** | **Write, `>` and `cp` ran.** Only the MCP write was held. The client drops the hook's question where its own check for protected paths also fires |
| Hook exits 2 in bypass and plan mode | None ran |
| Rule `ask: Edit(//**/.claude/hooks/**)` in bypass mode | Holds Write, also as `.CLAUDE/Hooks`. Does not hold `>`, `tee`, `cp`, `sed -i` |
| `onFailure: "block"`, script missing, then `node` missing | Both calls blocked, with the reason. Without it both ran |
| Hook answers `ask` for `docs/authority/` in accept-edits and in **bypass mode** | Write and `>>` did not run in either. One `cp` that also named `.claude/settings.json` **ran** in bypass mode. The kit's own `engineering_template/root/docs/authority/` was written without a question |
| `.claude/` with hooks appears during a session | The hooks work four seconds later, without a restart |

**Prototype.** The check of §4.2 in 40 dense lines: 41 writing commands caught, 27 ordinary ones left alone (every kit command of §4.5 among them), and none of the guard's own 663 cases is asked about. A tool call takes 40 to 55 ms longer. With the authority docs added (§4.8, about 15 more lines): 36 further changes caught, 36 ordinary calls left alone, the first results unchanged.

## 3. What This Plan Delivers

1. A call the guard cannot read is refused, with what to do. So is a call during an error of its own.
2. When the guard cannot run at all, nothing runs unguarded (§4.4).
3. No tool call that names a guard file to change it goes through without the owner's yes: file tools, MCP tools, Bash and PowerShell, in every copy of the project. An agent cannot give that yes. In Codex such a call is refused.
4. The same for the authority docs: the owner is asked on screen before a call that names one to change it. The setup asks at most once about them, and a ruling that changes many files needs one Yes.
5. Reading, testing and committing those files, setup, `enable-codex.mjs`, `skills.mjs --apply` and `install.mjs --update` work as before.
6. The guides say what is protected, what the owner is asked, and what stays open.

**Estimate.** Per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write.

| Step | Agents | Output tokens | Cached input | Dollars |
|---|---|---|---|---|
| Design review, one round and a fix-check | 3 | 45,000 | 5 million | $4 to $6 |
| Build GRD-001 to GRD-009 | 1 or 2 | 130,000 | 19 million | $9 to $16 |
| Texts, GRD-010 to GRD-012 | 1 | 35,000 | 4 million | $2 to $4 |
| Breaks, independent attack, fixes, CI runs, close-out | 3 | 95,000 | 14 million | $7 to $14 |
| Orchestrator | — | 30,000 | 6 million | $3 to $5 |
| **Total** | | | | **$25 to $45** |

Of this, $5 to $9 is for the authority docs.

Guesses from the size of the work.

## 4. Design Detail

### 4.0 Owner's rulings

"1a; 2a; 3a; 4a; 5a" (owner, 2026-12-28). Three of the five questions belong to this plan, as the owner read them:

- **1.** "An agent wants to change the guard: (a) you approve each change, or (b) it's always refused and you edit by hand."
- **2.** "The guard can't run, say Node is missing: (a) the AI stops until it's repaired, or (b) it carries on unguarded, as today."
- **4.** "Agents editing your authority docs: (a) you're asked first, for $5 to $9 more, or (b) leave it out."

Rulings 3 and 5 belong to Plan 009. My interpretation: "each change" and "asked first" mean one question per tool call. In a mode or client that cannot show the question, the call is refused.

### 4.1 A call it cannot read

In the entry point of `guard-bash.mjs`. Every refusal is exit 2 and one line on stderr.

| Input | New result | Message after `guard-bash: ` |
|---|---|---|
| Rows 1, 2, 3, 5, and row 4 (no tool name) | exit 2 | `this call is refused because the guard cannot read it (<what is wrong>). Try it once more. If it happens again, tell the owner: the guard and this version of the client do not fit together.` |
| Rows 6, 8 and 9: command or `cwd` is not a text, or holds a NUL | exit 2 | the same |
| Row 13: nested deeper than five levels | exit 2 | `commands nested this deep are not read. Run the inner command on its own first.` |
| An error inside the guard | exit 2 | `the guard failed on this command (<error name>). Write it more simply, or in separate steps. If plain commands fail too, tell the owner.` |
| Row 7, a blank command | exit 0 as today | Nothing runs |
| No `cwd` at all | as today | The fallbacks of line 3960 |

- `<what is wrong>` is one of a few fixed texts. No input text and no error message is printed.
- Row 13 is one changed branch in `sub` (line 1137). With it the self-test still passes 663 of 663.
- **Not a lock.** These inputs do not occur in normal work, and a refusal concerns one call. If a future client changes its format, every guarded call is refused; the way out is §4.4.
- Row 14 needs no limit. A script over 256 KB stays unread, as the header says.

### 4.2 Whose files, and how a call is recognised

**The guard's own files**, by the end of the path, in any folder: `.claude` itself, everything in `.claude/hooks/`, `.claude/settings.json`, `.claude/settings.local.json`, `.codex` itself and everything in it. So every worktree is covered, and the user's own `~/.claude/settings.json`, which can switch hooks off too. Skills, agents and `.claude/settings.json.new` are not.

The authority docs are the second group; §4.8 says which paths they are. Everything below holds for both.

One exported function, `ownFiles(tool, input, ctx)`, answers with the list of paths and the group of each; an empty list means no. It is separate from `decide`, which stays unchanged apart from row 13. It is about 110 lines in the same file: a second file would need its own copy, inventory entry and import.

- **File tools** (Edit, Write, NotebookEdit): the call's path. A call without one is refused as unreadable.
- **MCP and any other tool**: each text value of the input, at any depth, that is one line of at most 4,096 characters and is such a path. A sentence that mentions one is not. A tool that only reads is asked about too, because its name does not prove what it does.
- **Shells**: the words of `tokenize`, at every level of `$( )`. A redirect to such a path always counts. A command that names one, also inside a longer word, an assignment or a heredoc, counts **unless it is a known reader**:
  - `cat head tail less more ls dir stat file wc grep egrep fgrep rg diff cmp sha256sum shasum md5sum echo printf test jq gh` and the PowerShell readers (`Get-Content`, `Get-ChildItem`, `Get-Item`, `Get-FileHash`, `Select-String`, `Test-Path`, `Write-Output`, `Write-Host` and their short names); `sed` without `-i`; `find` without `-delete`, `-exec`, `-ok`, `-fprint`, `-fls`;
  - `git` with `add commit push diff log show status blame grep ls-files ls-tree check-ignore check-attr cat-file rev-parse rev-list hash-object`, without `--output`;
  - `node`, `python`, `python3` or `py` with a script file: running a program, the guard's self-test included;
  - `cp`, `copy` and `Copy-Item` with no option but `-r -R -a -p -f -v -Recurse -Force`, when the last word is not such a path: copying out.
  
  A reader whose output is piped into something that is not a reader counts (`ls .claude/hooks/* | xargs rm`). `cd .claude/hooks` counts too, so a later command cannot use a bare file name. After a literal `cd`, `pushd` or `Set-Location`, later words are read from the new folder as well as the old one (`cd docs && sed -i … authority/glossary.md`). A list of readers is short and errs towards a question. A list of writers would never be complete.
- **Spelling.** The path is resolved from the call's `cwd` with today's `resolve` (`~`, `..`, `/c/…`, `cygpath`, trailing dots, 8.3 names). Then the real path of the part that exists is compared as well, which covers links, junctions and a `cwd` inside the folder. Letter case never matters.

### 4.3 What the owner sees

The order is: unreadable, then `decide`, then own files. A blocked command stays blocked.

The guard reads `permission_mode` from the call. In `default`, `acceptEdits` and `auto` it answers `ask` (exit 0, one JSON object): Claude Code shows the owner its ordinary question with one of these reasons, or both when a call names both groups:

- `guard-bash: this changes the guard's own files (<paths>). Only the owner can allow it.`
- `guard-bash: this changes your authority docs (<paths>). Say Yes only if you ruled this change.`

Up to three paths are named, then "and <n> more". Yes lets that one call run. For a file that Claude Code protects itself, the client may show its own words instead, as it did in the probe. Auto mode is taken from the documentation ("normally sends the tool call to the permission prompt"), not probed; GRD-009 has a person try it. In every other mode, an unknown or a missing one included, it exits 2: `… is refused in this permission mode, because no question can be shown. Ask the owner to switch to the default mode, or to make the change by hand.` The probe (§2.4) is why bypass cannot be left to `ask`.

An agent has no tool that answers the question. In a run where nobody can answer, Claude Code refuses the call. A setting or hook that answers for the owner stands in a protected file itself.

**Ruled:** the owner approves each change (1a, owner, 2026-12-28). The question appears when the setup fills the settings, when an update has to merge the guard, and when an agent adds a permission to the settings; outside auto and bypass mode Claude Code asks about most of these already.

### 4.4 When the guard cannot run

`settings.template.json`: the present group stays and gets `"timeout": 60, "onFailure": "block"`. A second group with the same handler gets `"matcher": "Edit|Write|^mcp__"` (it matches NotebookEdit too). The session-start hook is unchanged. In a filled project the update merges this without a conflict (tried with `git merge-file`).

**Ruled:** the AI stops until it is repaired (2a, owner, 2026-12-28). Every command, edit and MCP call is refused with the reason. The owner may have to do the repair, because the AI cannot.

The repair, written in `HUMAN_GUIDE.md`: install or restore what the message names (`git checkout HEAD -- .claude/hooks`, typed by the owner in a terminal). Or start once with `claude --settings '{"disableAllHooks": true}'` and let the AI repair it. A merge conflict inside `guard-bash.mjs` in the folder the session started in has the same effect and the same repair.

`onFailure` needs Claude Code 2.1.295. The guide has the setup AI check `claude --version`. What an older version does with the unknown key was not tried.

### 4.5 Ordinary work that must not stop

| Work | Result |
|---|---|
| Setup: `install.mjs`, `--dry-run`, `--show`, `--keep-authority docs/authority` | Passes: running a program |
| Setup fills `.claude/settings.json` and merges its `.new` | Asked. The hooks are live seconds after the installation, not only after a restart. The guide has the AI do it in one edit and tell the owner first |
| Setup, step 9: `node -e` reads the settings to see if they parse | Would be asked. The guide drops it: a settings file that does not parse loads no hooks, and the live test of step 12 shows that |
| Setup, owner wants no hooks | Asked once, for removing the `hooks` key |
| Self-test, `session-start.mjs`, `git add … .claude/hooks .claude/settings.json`, commit, push | Pass |
| `enable-codex.mjs` with `--adopt=.codex/hooks.json:<hash>`, `.codex/skills.mjs --apply`, `.codex/guard.mjs --may-push` | Pass |
| `install.mjs --update` (Plan 006) | Passes; it writes the guard and the settings as a program and lists them. This is the intended way. It runs from a clone whose `root/docs/authority/` is not protected (§4.8) |
| A `.new` of the guard or its settings moved into place after an update | Asked. Editing the `.new` itself is not |
| The drift check `kit-files` (Plan 006) names a guard changed on purpose | A WARN, as Plan 006 designed it. It stays: the question comes before a change, the check after it |
| A plan that changes the guard, in a worktree | Asked per edit |
| `git restore`, `git checkout <commit> -- <guard file>` | Blocked as today |

### 4.6 The Codex twin

- `hooks.json`: matcher `^(Bash|PowerShell|apply_patch|mcp__.*)$`.
- `guard.mjs`: for the two shells it calls `ownFiles` under both parsers, before `decide`. For `apply_patch` it reads the lines `*** Add File:`, `*** Update File:`, `*** Delete File:` and `*** Move to:`; a patch without one is refused. For MCP it passes the input to `ownFiles`. It takes `ENG_AUTHORITY_DIR` from `.claude/settings.json`, where it already reads the default branch. A hit is **refused**, never asked: Codex ignores `ask` and runs the call. The owner changes the guard's files with the clients closed, as `CODEX_SETUP.md` already says. For a ruled change of an authority doc the AI prepares the files in the scratch folder and gives the owner the one copy command of §4.8 to type in a terminal.
- An installed base guard without `ownFiles` would refuse every call. So `enable-codex.mjs` and `components.json` name `export const ownFiles` as a required part of the base guard, as they do for `strictGit`.
- A changed `hooks.json` and changed scripts need the operator's review and new trust in Codex, as today. A project that adopted its own `hooks.json` merges the new matcher by hand.

### 4.7 What stays open

The guard remains a backstop. The header and the guides say so in these words, shortened:

- **Programs.** A script that writes the file passes: `node fix.mjs`, `npm run`, `git apply`, a merge, a pull, a branch switch, a formatter over the whole project. This is also why `--update` works. The change shows in `git diff`, and Plan 006's drift check names a changed kit program.
- **The folder above.** `rm -rf docs` or `mv docs old` names no protected path. The loss shows in `git status`, and the committed text comes back from git.
- **Hidden names.** A path put together at run time, or a wildcard such as `.cl*/h*`. An MCP tool that runs shell commands.
- **The owner's own answers.** "Yes, and allow Claude to edit files in this project's .claude folder for this session" may silence later questions in that session; a person tries it (GRD-009). Mods and `--settings` started by the owner stand above the guard.
- **No hooks, no guard.** A cloud thread of a claude.ai project ignores a repository's hooks. So does a session started in another folder, or with hooks switched off. A settings file that is not valid JSON is not loaded.
- **Other built-in tools.** The guard sees only the tools the two groups name.
- **What the Yes means.** The guard cannot tell whether a change equals the ruling. The pre-merge verifier still compares the two word for word.

### 4.8 The authority docs

**Which folder.** `docs/authority/`, and the kept folder when `ENG_AUTHORITY_DIR` holds a plain relative path (Claude Code passes `env` from the settings to the hook, as it does the default branch). The folder itself and everything in it: documents, registries, `README.md` with the sign-off log, `authority_map.json`, and a `.new` beside them. An unusable value adds nothing; `docs/authority/` stays protected and the drift check already fails on such a value.

**Only at the top of a checkout:** the folder counts when a `.git` (a folder, or a worktree's file) stands beside its first part, as in `<top>/.git` and `<top>/docs/authority`. That covers the project and each of its worktrees. It leaves out `engineering_template/root/docs/authority/`, which holds drafts and not the project's law, and a clone of the kit. Nothing depends on "signed": in a project the law arrives signed.

**Paths inside a longer word or text** (`node -e`, a heredoc, `--out=…`): the run of path characters around the folder's name is resolved in the same way. When its start is computed (`$ROOT/docs/authority/x`), it counts.

**Not protected:** `docs/INDEX.md`, `docs/implementation/`, and code generated from the registries. A generator that names a registry (`node scripts/gen.mjs docs/authority/…`) passes as a program.

**How often the owner is asked:**

| Moment | Questions about authority docs |
|---|---|
| Phases 3 and 4: hours of filling, read-back and signing | None. The files lie in the kit folder, and in a first setup no hook is installed yet |
| Phases 3 and 4 with a kept folder: the map and its approval | None in a first setup: neither the hook nor the setting exists yet |
| Phase 5: `install.mjs` copies the signed files | None |
| Phase 5: the project already had files in `docs/authority/` and their `.new` must replace them | One. The guide has the AI do all these moves in one command |
| Phases 5 to 9 otherwise | None: every token there was filled in phase 4 |
| Adding the rules part to a project later | None: filled in the kit folder, copied by the installer |
| `install.mjs --update` | None: it never writes an authority doc |
| Reading, diff, `jq`, drift check, add, commit, push, merge | None |
| A ruled change of one or two places, or a plan's enforcement entry in the invariant registry | One per edit. The owner sees the change itself in the question |
| A ruled change of more than two places | One |

**The one-call way for a larger ruling.** A ruled change also bumps a version, a change log and the sign-off log, so more than two places is common. The AI copies the files to its scratch folder, edits them there, shows the owner the difference (`git diff --no-index`), and copies all of them back with one command that names only authority docs (`cp <scratch>/system_constitution.md <scratch>/README.md docs/authority/`; for a subfolder too, `cp -r <scratch>/authority/. docs/authority/`). In a plan the target is the worktree's. A script file that writes them would pass without a question; the rules forbid that as a way around it.

**A builder's edit.** If the question from a sub-agent does not reach the owner (GRD-009 finds out), the call is refused and nothing is lost: the orchestrator runs the copy command itself.

**Modes and Codex** as for the guard's files. In bypass mode the question held for authority docs alone, but not when the call also named a guard file (§2.4), so one rule for both groups is the safe one.

**Before a needless question:** the texts tell agents to read authority docs with Read, `cat`, `jq`, `grep` or a script file, because `node -e`, a heredoc program and an MCP tool that names one are asked about even when they only read.

**The ruling comes first, as today.** The question is no replacement for a decision brief. The texts change in these places:

- `CLAUDE.template.md`, "Authority documents are read-only": "no second prompt needed" becomes: "Such a ruling is the sign-off for exactly the edit it describes. The command guard still asks the owner on screen before each call that changes a file in `docs/authority/`, and refuses it where it cannot ask. Get the ruling first; make a larger ruled edit in one call (`change-control` §4)."
- `change-control` §4: the row on `docs/authority/` says the same in one sentence, and the one-call way stands below the table.
- `AI_SETUP_GUIDE.md` phase 4 step 6 (what the owner is told) and phase 5 step 3 (one command); `FILLING_PROTOCOL.md` §8, for a kept folder too.
- `docs/authority/README.md` is **not** changed. It is law in each project, so a change would make every update ask for a ruling. Its sentence "no second approval is needed" stays true: the Yes on screen lets the call run, it does not decide the change.

The new sentences name the folder only as `docs/authority/`, the form that `components.json` rewrites for a kept folder.

## 5. Non-Goals

- Checking that a changed authority doc equals the ruling. The verifier does that.
- `Edit(…)` ask rules beside the hook. They work (§2.4), but only for file tools. That would be a second list to keep equal, with no test in CI.
- More git rules, larger scripts, more languages in the parser.
- A sandbox. It is the real boundary, and it is the owner's setting in Claude Code.

## 6. Tasks

**"n cases `P`"** means that `node --test --test-reporter=tap --test-name-pattern='^(P)' tests/guard-files.test.mjs | grep -cE '^ok [0-9]+ - (P)'` prints exactly n. It counts the cases by name, because Node prints `# pass 1` for a pattern that matches nothing. Today the file does not exist and each prints 0. A task that changes a file under `root/` writes `tests/fixtures/base-install/` again in the same commit.

- [ ] **GRD-001** — Write `tests/guard-files.test.mjs` (19 cases, §7) and add their names to `tests/cases.json`. First check this plan's line numbers and counts against the `main` that holds Plan 006. Expected results come from §4, not from the code. *Acceptance:* `node --test --test-reporter=tap tests/guard-files.test.mjs` prints `# tests 19` and `# fail 15`, each because the call passes or `ownFiles` does not exist. Four cases hold today's behaviour and pass already ("still passes" of `event:`, "reading" and "the kit's own steps" of `own:`, "left alone" of `law:`); GRD-013 shows each failing.
- [ ] **GRD-002** — `guard-bash.mjs`: the refusals of §4.1 and the header's exit codes. *Acceptance:* 5 cases `event:`; `--self-test` prints `663/663 passed`.
- [ ] **GRD-003** — `guard-bash.mjs`: `ownFiles` (§4.2). *depends: GRD-002.* *Acceptance:* 5 cases `own: (shell writes|reading|file tools|other spellings|none of)`.
- [ ] **GRD-004** — `guard-bash.mjs`: the order, the question and the refusal by mode (§4.3), and the header text (§4.2, §4.7). *depends: GRD-003.* *Acceptance:* 7 cases `own:`; `grep -c 'every tool other than Bash and PowerShell' root/dot-claude/hooks/guard-bash.mjs` prints 0 (today 1).
- [ ] **GRD-005** — `guard-bash.mjs`: the authority docs (§4.8): the second group in `ownFiles`, its message, and the header text. *depends: GRD-004.* *Acceptance:* 4 cases `law:`; 7 cases `own:`; `--self-test` prints `663/663 passed`.
- [ ] **GRD-006** — `settings.template.json` (§4.4). *depends: GRD-005.* *Acceptance:* 1 case `wiring:`; `node --test tests/install.test.mjs tests/components.test.mjs tests/goldens.test.mjs` exits 0.
- [ ] **GRD-007** — Codex (§4.6): `codex/.codex/guard.mjs`, `codex/.codex/hooks.json`, `enable-codex.mjs`, `components.json`, and the constant `codexMarkers` in `tests/components.test.mjs`. *depends: GRD-005.* *Acceptance:* 2 cases `codex:`; `node --test tests/guard.test.mjs tests/safety.test.mjs tests/install.test.mjs tests/components.test.mjs` exits 0.
- [ ] **GRD-008** — `tests/probe.mjs`: one scripted `apply_patch` on `.codex/runtime.md` and one on `docs/authority/glossary.md` in the pinned Codex CLI; both files keep their bytes and each reply carries the guard's refusal. If the CLI does not send this call to the hook, stop: that is a finding for the owner, not a reason to drop the case. *depends: GRD-007.* *Acceptance:* `grep -c apply_patch tests/probe.mjs` prints at least 1 (today 0), and the step "Test the pinned CLI" is green on Linux and Windows in a dispatched run.
- [ ] **GRD-009** — `tests/claude-probe.mjs`: the probes of §2.4 as one repeatable script with a local scripted endpoint and a placeholder key, against the real guard and the settings of an installed throwaway project; also a call from a sub-agent. It is not part of `run.mjs`. Add to `docs/manual_smoke_check.md`, "Plan 007": on Windows, in the default and in auto mode, let the AI write `.claude/hooks/probe.txt` with Write and with PowerShell and answer No; choose the "for this session" answer once and note whether the next write still asks. The same with one line added to `docs/authority/glossary.md`, from the main session and from a sub-agent; note whether the sub-agent's question is shown. *depends: GRD-006.* *Acceptance:* `node tests/claude-probe.mjs` prints `PASS` with the client's version and exits 0 where Claude Code is installed (today: no such file, exit 1).
- [ ] **GRD-010** [P] — The guard paragraph in `root/CLAUDE.template.md` and `root/dot-claude/skills/change-control/SKILL.md`: what it refuses unread, the guard's own files, the authority docs, what stays open. The read-only paragraph of the first and §4 of the second as §4.8 says. In `change-control` §4 the row on weakening a security property names them. *depends: GRD-006.* *Disjoint writes:* those two files and `tests/fixtures/base-install/` only. *Acceptance:* `grep -lF "guard's own files" root/CLAUDE.template.md root/dot-claude/skills/change-control/SKILL.md | wc -l` prints 2 (today 0); the same command with 'asks the owner on screen' prints 2 (today 0); `grep -c 'no second prompt needed' root/CLAUDE.template.md` prints 0 (today 1); `node --test tests/components.test.mjs` exits 0.
- [ ] **GRD-011** [P] — `AI_SETUP_GUIDE.md`: the same paragraph in phase 5 step 9, and its `node -e` line removed (§4.5); step 3 and 4 (one edit of the settings, one command for `docs/authority/*.new`, the owner told first, not in bypass mode); phase 4 step 6 and `authority_interview/FILLING_PROTOCOL.md` §8 (§4.8); step 11 (hooks are live at once); step 12 (the live test of a question answered No; `onFailure` in the fallback form; the version check). `CODEX_SETUP.md` and `codex/.codex/runtime.md`, "Guard behavior": the refusal, the new matcher, and how a ruled change of an authority doc is made. *depends: GRD-007.* *Disjoint writes:* those four files only. *Acceptance:* `grep -q onFailure AI_SETUP_GUIDE.md && grep -q apply_patch CODEX_SETUP.md && grep -q apply_patch codex/.codex/runtime.md && grep -q 'asks the owner on screen' authority_interview/FILLING_PROTOCOL.md` exits 0 (today 1).
- [ ] **GRD-012** [P] — `MANIFEST.md` (guard and settings rows), `HUMAN_GUIDE.md` and the same text in `HUMAN_GUIDE.html` (what the two questions mean, when to say No, the repair of §4.4; the glossary row "Authority documents"), `README.md` (its guard row and the line that the AI never edits an authority document on its own), `tests/README.md` (the new files). *depends: GRD-009.* *Disjoint writes:* those five files only. *Acceptance:* `for f in MANIFEST.md HUMAN_GUIDE.md HUMAN_GUIDE.html README.md; do grep -qF "guard's own files" $f || exit 1; done; for f in HUMAN_GUIDE.md HUMAN_GUIDE.html; do grep -qF 'this changes your authority docs' $f || exit 1; done; grep -q guard-files tests/README.md` exits 0 (today 1).
- [ ] **GRD-013** — An agent that built nothing works in its own clone. It breaks each rule by hand and records the red case: exit 0 on broken JSON; exit 0 on an own error; the nesting limit; `ask` in bypass mode; a writer added to the readers; the pipe rule; redirects; the real-path step; letter case; an `onFailure` removed; `apply_patch` left out; `git`, `node` and `cat` taken from the readers; a blank command refused; `docs/authority` left out; the `.git` condition removed (the kit's own folder is asked about); `ENG_AUTHORITY_DIR` ignored; copying out counted; the step after `cd`; a list of paths cut to its first group. Then it tries to change a guard file and an authority doc with 20 ordinary tool calls of its own each. It also walks the setup's phases 3 to 8 in a throwaway project, new and existing, and counts the questions against §4.8, and works a normal hour's commands to count needless ones. *depends: GRD-008, GRD-011.* *Acceptance:* `grep -c '^| B[0-9]' docs/gate-reports/plan-007/breaks.md` prints at least 19 (today 0, no such file), each row naming the case that failed; each way through is fixed or stands in §4.7.
- [ ] **GRD-014** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-007/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 007_guard_fixes .github/workflows/ci.yml && test -s docs/gate-reports/plan-007/gates.md` exits 0; a dispatched run at the final commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/007_guard_fixes.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; `node tests/claude-probe.mjs` locally; the full CI on Linux and Windows. No database, type check or lint lane exists. Dispatch the Windows job after GRD-005, not only at the end.

**Lane CI does not run:** `tests/claude-probe.mjs`, because CI has no Claude Code. The builder and the pre-merge verifier run it, and it is run again when a client version changes its hooks.

**The 19 cases** (each runs the installed script as a process unless it says otherwise):

- `event:` (5) an unreadable call is refused and says what to do (rows 1 to 5) · a command or folder that is not text is refused (6, 8, 9) · an error inside the guard refuses the call and prints no input · nesting beyond the limit is refused, five levels are read · a blank command, a call without `cwd` and an MCP call without a path still passes.
- `own:` (7) shell writes are caught, Bash and PowerShell (the 41 of the prototype and more) · reading, testing and committing are not · file tools and MCP tools, nested input and a mere mention included · other spellings: letter case, `..`, `~`, a link, a worktree, a `cwd` inside the folder · none of the 663 guard cases is caught · asks in three modes and refuses in every other, a missing mode included · the kit's own steps of §4.5 pass.
- `law:` (4) changes are caught: file tools, MCP, Bash and PowerShell, in the project and in a worktree, for a document, a registry, the README and a `.new` (the 36 of the prototype and more) · left alone: the kit's own folder and a clone of the kit, other folders and look-alike names, reading, copying out, a generator, a commit and a mention · a kept folder and its map are protected through `ENG_AUTHORITY_DIR`, an unusable value adds nothing, `docs/authority/` stays protected · the question names up to three paths and the count of the rest, both groups in one call are both named, a mode without a question refuses.
- `wiring:` (1) an installed project has both groups with `timeout` and `onFailure`, and the second matcher, used as a regular expression, matches Edit, Write, NotebookEdit and `mcp__x__y`, and not Read.
- `codex:` (2) shell, `apply_patch` and MCP changes to both groups are refused, a kept folder included, other patches pass, a patch without a file line is refused · a base guard without `ownFiles` is named before anything is written.

**On Windows inside these:** a junction to `.claude` and to `docs/authority`, an 8.3 name (`CLAUDE~1`, `AUTHOR~1`) where the disk makes them, `C:\…`, `/c/…` and a trailing dot.

**Existing results that change.** Found by running the suite on a clone with the four installed files and both hook files changed; nothing else failed. Tried again on Plan 006's branch at f38c5ee with the settings, an `ownFiles` export and the new sentences of §4.8: its 27 update cases pass, and of 83 component, installer and golden cases only the first row below fails.

| Test or record | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | Today's digests | Four new ones: `.claude/hooks/guard-bash.mjs`, `.claude/settings.json`, `CLAUDE.md`, `.claude/skills/change-control/SKILL.md`. No file more or less |
| `components.test.mjs` constant `codexMarkers` ("Codex is added after an installation from before Codex support is updated") | Two markers | Three: also `export const ownFiles` |

The digests are the only change: `CLAUDE.md` and `change-control` are in the list for both groups. The 663 cases, the counts in `guard.test.mjs` and all goldens stay as they are.

## 8. Follow-ups / Out of Scope

- The checks on Windows and in auto mode with a real account (GRD-009) are for a person, in `docs/manual_smoke_check.md`.
- Existing projects get this through Plan 006's update. From then on their authority docs are asked about too.

## 9. Authority Note

The kit has no authority docs, so none is edited. In installed projects the plan protects them under ruling 4a (§4.0). Rulings stay the only way to change one. The plan strengthens two protections and weakens none.

## 10. Review history

See `docs/gate-reports/plan-007/review-history.md`.
