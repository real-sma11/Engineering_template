# Plan 007: The command guard refuses a call it cannot read, and no tool changes the guard's own files or the authority docs without the owner's yes

**Status:** IN PROGRESS — revised after design review round 1 and its fix-check
**Created:** 2026-12-28
**Risk class:** Class A — security: it changes the guard, its registration in every installed project and the Codex twin. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/007_guard_fixes, off `main` c41d3d1, with Plan 010 (11ac5e0) merged in; built after Plan 006, on the `main` that holds it
**Task ID prefix:** GRD-NNN
**Total tasks:** 13 (GRD-001 … GRD-014; GRD-003 was merged into GRD-004)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Guard fixes: refuse a request it cannot understand, and protect the guard's own files from every tool"). Owner, 2026-12-28: "proceed with plans 6,7,9". The authority docs were added by the owner's ruling of the same day (§4.0).
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

Three things are missing in the guard:

- **What it cannot read, it lets through.** Broken input, a missing command, an error of its own: all pass. `git stash` passes when the call carries a wrong folder (§2.1, row 9) or stands inside six `$( )`.
- **Nothing protects it.** It looks at Bash and PowerShell only, and there only at git, `gh` and deletes. An agent can rewrite `.claude/hooks/guard-bash.mjs`, or put `"disableAllHooks": true` into `.claude/settings.local.json`, with the Write tool or one `echo … >`. Claude Code applies a changed settings file to the running session.
- **Nothing protects the authority docs.** "Read-only" is a sentence in `CLAUDE.md`. An agent that forgets it changes the project's law with one edit, and only the pre-merge check may notice.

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
| 10, 11 | `cwd` or `CLAUDE_PROJECT_DIR` does not exist | exit 2 | — |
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
| Update (Plan 006) | `node <kit>/install.mjs --update` writes the guard and the settings itself; an AI moves a merged `.new` over the original. It never writes an authority doc | Plan 006 §4.2, §4.4, §4.9 |

### 2.3 What Claude Code offers (read 2026-12-28, code.claude.com/docs/en)

- **Hooks reference.** `"onFailure": "block"` on a hook blocks the call when the hook cannot start, crashes, answers wrongly or times out (from version 2.1.295). A matcher with other characters than letters, digits, `_`, `-`, space, `,` and `|` is an unanchored regular expression. `Bash` also covers the Monitor tool. A PreToolUse hook answers `deny`, `ask` or `allow`; `ask` shows the owner a question. Commands that a skill file injects (`` !`…` ``) do not fire PreToolUse; they fire `PreSkillShellCommand` (from 2.1.332), which can block and cannot ask. Skill and agent files can declare hooks of their own, and a `PermissionRequest` hook can answer a question for the owner.
- **Permissions, Permission modes.** `.claude` is a protected path: writes are asked about in the default and accept-edits modes, decided by a classifier in auto mode and **allowed in bypass mode**. `Edit(path)` rules cover only the file tools.
- **Settings.** Project-local settings outrank the project's. Edits to hooks and permissions reach a running session. An unreadable settings file is not loaded. **In a cloud thread of a claude.ai project none of a repository's hooks or permission rules apply.**
- **Worktrees.** `${CLAUDE_PROJECT_DIR}` stays the folder the session started in, also after it enters a worktree. So a builder's copy becomes live by a merge, or when a session starts there.

**Codex** (learn.chatgpt.com, "Hooks", a stored copy of 2026-12-26): PreToolUse covers Bash, `apply_patch` (reported under that name, the patch in `tool_input.command`), MCP and other local tools. `ask` is not supported, **and the call then runs**.

### 2.4 Probes in a real Claude Code

Version 2.1.358 on Linux with scripted local replies, no account and no model:

| Probe | Result |
|---|---|
| Hook answers `ask`, accept-edits mode, allow rules for Bash and Write | Write, `>`, `cp`, a sibling worktree, a linked folder, an MCP write: none ran |
| The same in **bypass mode** | **Write, `>` and `cp` ran.** Only the MCP write was held. The client drops the hook's question where its own check also fires |
| Hook exits 2 in bypass and plan mode | None ran |
| Rule `ask: Edit(//**/.claude/hooks/**)` in bypass mode | Holds Write. Does not hold `>`, `tee`, `cp`, `sed -i` |
| `onFailure: "block"`, script missing, then `node` missing | Both calls blocked, with the reason. Without it both ran |
| Hook answers `ask` for `docs/authority/` in accept-edits and in **bypass mode** | Write and `>>` did not run in either. One `cp` that also named `.claude/settings.json` **ran** in bypass mode |
| `.claude/` with hooks appears during a session | The hooks work four seconds later, without a restart |
| Without a hook for `PreSkillShellCommand`: a skill holds `` !`echo … > <guard file>` `` | The file was overwritten in bypass mode, an authority doc in the default mode. With the hook neither was, and a harmless injected command ran |
| A skill or agent file declares a `PermissionRequest` hook that says yes | The guard's questions were answered with yes and the writes ran. With the check of §4.3 none ran, also with a space after `---` and with the skill in a folder above the one the session started in |
| A skill declares a PreToolUse hook that says `allow` | The guard's question still stood |
| Auto mode, hook answers `ask` | For an authority doc the question held. For a guard file the client sent the call to its classifier instead |
| One call names a guard file and an authority doc | The client's question showed only its own words, about the guard file |

**Prototype.** All rules of §4.2, §4.3 and §4.8 together, about 135 dense lines, run as the hook in the client and against 521 calls: the planner's lists, both reviewers', a mixed one and eight rows of the fix-check. 242 changes are caught and 243 other calls are left alone. 33 pass and are named in §4.7. 3 are asked about without need, all among the 61 commands of a reviewer's "ordinary hour" (26 before): `prettier --check`, `node -e` and `python3 -c` on a registry. The fix-check wrote a second list before it ran anything. All 46 writes in it are caught. 9 of its 48 ordinary commands, nearly all of which name a protected path, are asked about, and Codex refuses the same 9 (§4.6). None of the guard's own 663 cases is asked about. Commands of 1 MB took at most about 2 s with the four folders of §4.2 (up to 9 s without that limit), an ordinary call about 65 ms as a process.

## 3. What This Plan Delivers

1. A call the guard cannot read is refused, with what to do. So is a call during an error of its own.
2. When the guard cannot run at all, nothing runs unguarded (§4.4).
3. No tool call that names a guard file as its target goes through without the owner's yes: file tools, MCP tools, Bash, PowerShell and commands injected by a skill, in every copy of the project. §4.7 names the ways that remain. The owner is asked in the default and accept-edits modes. In every other mode, auto included, and in Codex such a call is refused.
4. The same for the authority docs, and here auto mode asks too. The setup asks at most once about them, and a ruling that changes many files needs one Yes.
5. Ordinary work goes on: at most 5 of about 60 commands of an ordinary hour are asked about without need. Checkers, archivers and own scripts given such a path are asked about (`prettier --check`, `markdownlint`, `tar`, `zip`). Reading, testing and committing those files, setup, `enable-codex.mjs`, `skills.mjs --apply` and `install.mjs --update` work as before.
6. The guides say all this, and what stays open.

**Estimate.** Per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write.

| Step | Agents | Output tokens | Cached input | Dollars |
|---|---|---|---|---|
| Design review, two revisions, the fix-check and a second one | 7 | 125,000 | 13 million | $9 to $14 |
| Build GRD-001 to GRD-009 | 1 or 2 | 150,000 | 21 million | $10 to $18 |
| Texts, GRD-010 to GRD-012 | 1 | 35,000 | 4 million | $2 to $4 |
| Breaks, independent attack, fixes, CI runs, close-out | 3 | 105,000 | 16 million | $8 to $15 |
| Orchestrator | — | 30,000 | 6 million | $3 to $5 |
| **Total** | | | | **$32 to $56** |

Of this, $5 to $9 is for the authority docs.

Guesses. Before the review: $25 to $45.

## 4. Design Detail

### 4.0 Owner's rulings

"1a; 2a; 3a; 4a; 5a" (owner, 2026-12-28). Three of the five questions belong to this plan, as the owner read them:

- **1.** "An agent wants to change the guard: (a) you approve each change, or (b) it's always refused and you edit by hand."
- **2.** "The guard can't run, say Node is missing: (a) the AI stops until it's repaired, or (b) it carries on unguarded, as today."
- **4.** "Agents editing your authority docs: (a) you're asked first, for $5 to $9 more, or (b) leave it out."

Rulings 3 and 5 belong to Plan 009. My interpretation: "each change" and "asked first" mean one question per tool call. In a mode or client that cannot show the question, the call is refused. The main session settled two more points and tells the owner: a guard file in auto mode, and a call that names both groups, is refused.

### 4.1 A call it cannot read

In the entry point of `guard-bash.mjs`. Every refusal is exit 2 and one line on stderr.

| Input | New result | Message after `guard-bash: ` |
|---|---|---|
| Rows 1, 2, 3, 5, and row 4 (no tool name) | exit 2 | `this call is refused because the guard cannot read it (<what is wrong>). Try it once more. If it happens again, tell the owner.` |
| Rows 6, 8 and 9: command or `cwd` is not a text, or holds a NUL | exit 2 | the same |
| Row 13: nested deeper than five levels; or functions that call each other so often that more than 5,000 texts would be read | exit 2 | `commands nested this deep are not read. Run the inner command on its own first.` |
| An error inside the guard | exit 2 | `the guard failed on this command (<error name>). Write it more simply. If plain commands fail too, tell the owner.` |
| Row 7, a blank command | exit 0 as today | Nothing runs |
| No `cwd` at all | as today | The fallbacks of line 3960 |

- `<what is wrong>` is one of a few fixed texts. No input text and no error message is printed.
- Row 13 is one changed branch in `sub` (line 1137). While an alias or a function is read, its name means the command behind it, so `alias ls='ls --color'` and a function that calls itself are not "nested this deep".
- **Not a lock.** A refusal concerns one call. If a client changes its format, the way out is §4.4.
- Row 14 needs no limit; §4.2 bounds its own cost. `decide` leaves a script over 256 KB unread, as today.

### 4.2 Whose files, and how a call is recognised

**The guard's own files**, wherever the folder lies:

- `.claude` itself, everything in `.claude/hooks/`, `.claude/settings.json`, `.claude/settings.local.json`. That covers every worktree and the user's own `~/.claude/settings.json`. Skills, agents and `.claude/settings.json.new` are not protected (§4.3 says why that is enough).
- `.codex` itself and everything in it, judged by the **last** `.codex` in the path and only when `.git` stands beside it; and in the home folder `.codex`, `.codex/config.toml` and `.codex/hooks.json`. Codex keeps its own worktrees below `~/.codex/worktrees/`, and a project there must stay workable.

The authority docs (§4.8) are the second group. Everything below holds for both.

One exported function, `ownFiles(tool, input, ctx)`, answers with the paths and the group of each; an empty list means no. It is separate from `decide`, about 230 lines in the same file: a second file would need its own copy, inventory entry and import.

**One path.** It is resolved from the call's `cwd` with today's `resolve` (`~`, `..`, `/c/…`, `cygpath`, trailing dots, 8.3 names). The text is compared first, then the real path of the part that exists, which covers links and junctions. Letter case never matters, `\` counts as `/`, and a path is cut at its first wildcard.

- A word that starts with `-` or is a web address is no path. A path that starts with two separators is never looked up on disk (on Windows it is a network host).
- On Windows a word such as `/api/users` that names neither group is not given to `cygpath`. Where `resolve` answers null, the spelled text decides.
- When the start is computed (`$ROOT/docs/authority/x`), the text decides.
- With `cwd` inside a protected folder, a bare word counts only if that file exists or it has an extension. So `npm test` passes there and `rm glossary.md` does not.

**File tools** (Edit, Write, NotebookEdit): the call's path. A call without one is refused as unreadable.

**MCP and any other tool:** each key and each text value of the input, at any depth, that is one line of at most 4,096 characters and is such a path. `file://` is decoded. A path is read from `cwd` and from the project's top, and one that starts with `/` from the top as well. A sentence that mentions a path is none: a text with a space counts only if that path exists, or if its folder exists and it ends in an extension, or if the space stands before the protected part and the folder there exists (`…/My project/docs/authority/sub/new.md`). A tool that only reads is asked about too, because its name does not prove what it does.

**Shells:** the commands `tokenize` finds, at every level of `$( )`, `bash -c`, `eval` and a heredoc given to a shell. Leading words such as `if`, `do`, `time`, `sudo`, `env` and `timeout 60` are skipped.

1. **A redirect** to such a path counts: every form of `>`, and `<>`.
2. **A command that names one counts unless it is a known reader.** It names one as a word, inside a longer word (`node -e`, `--out=…`) or in a heredoc. For `sed`, `tee`, `Set-Content`, `Add-Content`, `Out-File` and `New-Item` only whole words count, because their other words are text. A list of writers would never be complete. The readers:
   - `cat head tail less more ls dir tree stat file du wc grep egrep fgrep rg diff cmp comm sort cut nl tac paste column xxd od sha256sum shasum md5sum cksum realpath readlink basename dirname echo printf true test [ [[ case jq`, and the PowerShell readers with their short names (`Get-Content`, `Get-ChildItem`, `Get-Item`, `Get-FileHash`, `Select-String`, `Test-Path`, `Resolve-Path`, `Write-Output`, `Write-Host`, `ConvertFrom-Json`, `Select-`, `Where-`, `Sort-`, `Measure-Object`, `Format-Table`, `Format-List`);
   - with a condition: `sort` without `-o`; `sed` without `-i` and without a `w` that names such a path; `awk` without `inplace`, and without `>`, `|` or `system(` in its program (the value of `-F` is not looked at); `find` without `-delete`, `-fprint`, `-fls`, and with `-exec` or `-ok` only before a reader; `xargs` before a reader; `xxd` without a second file, or with one that is not protected; `gh` except `download` and `clone`;
   - `git` with `add commit push diff log show status blame grep ls-files ls-tree check-ignore check-attr cat-file rev-parse rev-list hash-object`, without `--output` or a shortened form of it;
   - `node`, `python`, `python3`, `py`, `bash` or `sh` with a script file or `-m`: running a program, the guard's self-test included;
   - a PowerShell comparison that starts with a variable (`$_ -notlike 'docs/authority/*'`; `-like`, `-match`, `-eq`, `-ne`, `-in`, `-contains` and their `-not` forms), unless a pipe hands its result on;
   - `cp`, `copy`, `Copy-Item` and `rsync` with plain options and a target that is not protected: copying out.
3. **Copying a tree over one.** For `cp`, `mv`, `rsync`, `ln`, `install`, `Copy-Item` and `Move-Item` the target plus the last name of each source is tested too, if that exists: `cp -r ../kit/.claude .`, `cp -r /tmp/authority docs/`.
4. **Names passed on.** A pipe, also one at the end of a line, counts only when a command that lists names (`ls`, `find`, `grep -l`, `git ls-files`, `echo`, `Get-ChildItem` …) feeds one that acts on names: `xargs` and `parallel` before a non-reader, a shell, `node`, `python` or `perl`, `Remove-Item`, `Move-Item`, `Set-Content`, `iex` and their short names. So `… | sort | uniq` and `cat x.json | python3 -c …` pass. The text that `grep -l` looks for is no listed name; the files it searches are. In PowerShell a list is taken apart at its commas (`'a.md','b.md' | …`, `Set-Content a.md,b.md x`), also over several lines in `@( )` or after a comma at the end of a line. `$( )` hands on the names of every command in it, not only of the last: `rm $(ls <doc>; echo x)`.
5. **Variables.** An assignment (a list in `( )` included, used as `$F` or `${F[@]}`; in PowerShell `=` and `+=`, with or without spaces), a `for` or `foreach` list, `read` in a pipe and `$_` give their names to a variable, and the command that uses it is judged. So `for f in docs/authority/*.md; do head "$f"; done` passes, and the same with `sed -i` does not. `HOME`, `PWD` and `CLAUDE_PROJECT_DIR` are known. The forms `${F%.new}`, `${F##*/}`, `${F/a/b}` and `${F:-other}` are worked out. Where a value is not known, the text decides: `docs/authority/$n` counts. In PowerShell a method call on such a name counts: `(Get-Item …).Delete()`, and so does a .NET call that names one, also through a variable or in an assignment (`$w = [IO.StreamWriter]::new($p)`), except the calls that only read (`::Read…`, `::Exists`, `::OpenRead`, `::OpenText`). What `::Get…` returns is a list of names.
6. **`cd`** does not count. After a literal `cd`, `pushd` or `Set-Location`, later words are read from at most 4 folders: the start and the folder reached so far, each with and without the new step. In Bash a `cd` inside `( )` ends with the `)`: the folders from before it count again. `cd -` changes nothing.
7. **Exclusions** are no targets: the values of `--exclude…`, `--ignore…`, `--glob`, `-g`, of `find`'s `-not -path` and of a path before `-prune`, and git's `:!…`.

**Cost.** At most 4 folders after `cd`, because each more doubles the work. The search inside a text is linear: from each folder name it walks to both ends of the run, at most 4,096 characters, and when a folder name on the way holds a space or a bracket it reads the full path again from the last three places on the line where one starts. One call looks up at most 2,000 different paths on disk; after that the text alone decides. A variable holds at most 16 values of 4,096 characters.

### 4.3 What the owner sees

The order is: unreadable, then `decide`, then own files. A blocked command stays blocked. A call that names a protected path as its target gets the first line that fits:

| Call | Answer |
|---|---|
| Names both groups, any mode | exit 2: `this call names both the guard's own files and the authority docs (<paths>). Change them in separate calls.` The client would show only one question |
| An injected skill command (`PreSkillShellCommand`) | exit 2: this event cannot ask |
| Any mode but `default`, `acceptEdits` and, for authority docs alone, `auto`; a missing or unknown mode too | exit 2: `this may change <group> (<paths>) and is refused here, because no question can be shown. Ask the owner to switch to the default mode, or to make the change by hand.` |
| A skill, agent or command file declares a `PermissionRequest` hook | exit 2, naming that file: `… holds a hook that answers permission questions for the owner. Take that hook out first.` |
| Otherwise | `ask` (exit 0, one JSON object) |

The question is Claude Code's ordinary one, with one of these reasons:

- `guard-bash: this may change the guard's own files (<paths>). Only the owner can allow it. If it only reads, Yes is safe.`
- `guard-bash: this may change your authority docs (<paths>). If it only reads, Yes is safe. If it changes them, say Yes only if you ruled this change.`

`<paths>` holds up to three, then "and <n> more". Each is shown from the protected folder on, without control characters, at most 120 characters. The script sets `process.exitCode` and never calls `process.exit()`, so the answer cannot be cut off. Yes lets that one call run. For a guard file the client may show its own words instead.

**Why auto and bypass refuse a guard file:** there the client drops the hook's question (§2.4).

**Who can give the yes.** In a run where nobody can answer, Claude Code refuses the call. A hook that answers for the owner can stand in the settings, which are protected, or in the first lines (frontmatter) of a skill, agent or command file, which are not. So before it asks, the guard reads those first lines in the `.claude` of `cwd` and of every folder above it up to the top of its checkout, of the project (same walk) and of the user. Without a checkout the walk goes to the top of the disk. Spaces after `---` are allowed. Only `PermissionRequest` as a key (followed by `:`) counts, not the word in a description. Protecting all skill and agent files instead would ask about ordinary work on skills.

**Ruled:** the owner approves each change (1a, owner, 2026-12-28). In the default and accept-edits modes Claude Code asks about most of these changes already.

### 4.4 When the guard cannot run

`settings.template.json`: the present group stays and gets `"timeout": 60, "onFailure": "block"`. A second group with the same handler gets `"matcher": "^(Edit|Write|NotebookEdit|mcp__.*)$"` (whole names: a pattern without `^` and `$` also matches TodoWrite). A new event `PreSkillShellCommand` gets the same handler with `Bash|PowerShell`; it runs `decide` too, so a skill can no longer inject `git stash`. No skill of the kit injects a command. The session-start hook is unchanged. In a filled project the update merges this without a conflict (tried with `git merge-file`).

**Ruled:** the AI stops until it is repaired (2a, owner, 2026-12-28). Every command, edit and MCP call is refused with the reason, so the owner may have to do the repair.

The repair, written in `HUMAN_GUIDE.md`: install or restore what the message names (`git checkout HEAD -- .claude/hooks`, typed by the owner in a terminal; if the broken guard is committed, from the last commit where it worked). Or start once with `claude --safe-mode`, which loads no hooks and needs no quotes in any shell, and let the AI repair it. A merge conflict inside `guard-bash.mjs` needs the same repair.

**Version.** `onFailure` needs Claude Code 2.1.295, `PreSkillShellCommand` 2.1.332. So the guide asks for **2.1.332 or later**, in the setup and before an update. Older ones show a warning at each start.

### 4.5 Ordinary work that must not stop

| Work | Result |
|---|---|
| Setup fills `.claude/settings.json` and merges its `.new` | Asked. The hooks are live seconds after the installation. The guide has the AI put every settings value, those of the database included, into one edit and tell the owner first. In auto and bypass mode it is refused, so the guide asks for the default mode |
| Setup, step 4: about 24 tokens are filled across `.claude`, `docs` and `CLAUDE.md` | `grep -rl … .claude \| xargs sed -i` would be asked about, once per token. The guide has the AI fill them all with one script file from its scratch folder, which leaves out `.claude/hooks` and `.claude/settings.json` |
| Setup, step 9: `node -e` reads the settings to see if they parse | Would be asked. The guide drops it: the live test of step 12 shows a file that does not parse |
| `install.mjs` with every option, `enable-codex.mjs` with `--adopt=.codex/hooks.json:<hash>`, `.codex/skills.mjs --apply`, `.codex/guard.mjs --may-push`, the self-test, `session-start.mjs`, `git add … .claude/hooks`, commit, push | Pass |
| `install.mjs --update` (Plan 006) | Passes: it writes the guard and the settings as a program and lists them. This is the intended way |
| A `.new` of the guard or its settings moved into place after an update | Asked, the guard and its settings in one command. Editing `.claude/settings.json.new` is not asked about; editing a `.new` in `.claude/hooks/` is, because it lies in that folder |
| The drift check `kit-files` (Plan 006) names a guard changed on purpose | A WARN, as today |
| A plan that changes the guard, in a worktree | Asked per edit |
| `git restore`, `git checkout <commit> -- <guard file>` | Blocked as today |

### 4.6 The Codex twin

- `hooks.json`: matcher `^(Bash|PowerShell|apply_patch|mcp__.*)$`.
- `guard.mjs`: for the two shells it calls `ownFiles` under both parsers, before `decide`; when the Bash parser finds a heredoc, under that one alone, because `<<` is no PowerShell. A command with a line that ends in `@'` or `@"` still gets both: it may be a PowerShell text block that only quotes a heredoc. `decide` runs under both, as today. For `apply_patch` it reads the lines `*** Add File:`, `*** Update File:`, `*** Delete File:` and `*** Move to:`; a patch without one is refused. For MCP it passes the input to `ownFiles`. It takes `ENG_AUTHORITY_DIR` from `.claude/settings.json`, where it already reads the default branch. A hit is **refused**, never asked: Codex ignores `ask` and runs the call. The owner changes the guard's files with the clients closed, as `CODEX_SETUP.md` already says. For a ruled change of an authority doc the AI gives the owner the one copy command of §4.8 to type in a terminal.
- An installed base guard without `ownFiles` would refuse every call. So `enable-codex.mjs` and `components.json` name `export const ownFiles` as a required part of the base guard, as they do for `strictGit`.
- A changed `hooks.json` and changed scripts need the operator's review and new trust in Codex, as today. A project that adopted its own `hooks.json` merges the new matcher by hand.

### 4.7 What stays open

The guard stops an honest agent from changing these files unseen. It is a backstop and no sandbox: an agent that sets out to get around it can. The header and the guides say so in these words, shortened:

- **Programs.** A script that writes the file passes: `node fix.mjs`, `npm run`, `git apply`, a merge, a pull, a branch switch, a program handed to `rg --pre` or `git grep -O`, a formatter started as `node …/prettier --write <doc>` or `python3 -m …`. So does `--update`. The change shows in `git diff`, and Plan 006's drift check names a changed kit program.
- **The folder above. A rename or a formatter run over `docs/` changes authority docs without a question:** `grep -rl Old docs | xargs sed -i …`, `sed -i … docs/**/*.md`, `prettier --write .`. The rules tell agents to leave `docs/authority` out of a bulk change. The same holds for `rm -rf docs`, and for copying or unpacking a whole tree (`cp -r x/. .`, `tar`, `unzip`, `rsync`). It shows in `git status`, and the committed text comes back from git.
- **Hidden names.** A path put together at run time, a wildcard inside the folder's name, a `cd` to a computed folder, a third `cd` after a step that failed, a rare option that writes (`less -o`, `tree -o`), a link named after 2,000 other paths in one command, names that a search above the folder finds and a loop changes (`find . -name '*.new' | while read f; do mv "$f" "${f%.new}"; done`), a computed file name directly in `.claude` (`.claude/$n.json`), a PowerShell name with a scope or a field (`$script:f`, `$h.f`), a list in `@( )` over several lines given straight to `-Path`. A path with a space at its start or end in the input of an MCP tool. An MCP tool that runs shell commands or takes a patch as text.
- **Another client.** `claude --bare`, `--safe-mode` or `--settings` started by an agent runs without the guard. So do user settings in a folder named by `CLAUDE_CONFIG_DIR` or `CODEX_HOME`.
- **An answer for the owner.** A `PermissionRequest` hook in the owner's own settings, or in a folder added with `--add-dir`, in a plugin, in a skill folder below another folder, or in a file that was removed after it was loaded. Mods the owner installs stand above the guard.
- **"… for this session".** After "Yes, and allow Claude to edit files in this project's .claude folder for this session" the next Write still asked, in the default mode on Linux. A person tries it on Windows (GRD-009).
- **No hooks, no guard.** A cloud thread of a claude.ai project, a session started in another folder, hooks switched off, a settings file that is not valid JSON.
- **Other built-in tools.** The guard sees only the tools and the event that the three groups name.
- **What the Yes means.** The guard cannot tell whether a change equals the ruling. The pre-merge verifier still compares the two word for word.

### 4.8 The authority docs

**Which folder.** `docs/authority/`, and the kept folder when `ENG_AUTHORITY_DIR` holds a plain relative path. The folder itself and everything in it: documents, registries, `README.md` with the sign-off log, `authority_map.json`, and a `.new` beside them. An unusable value adds nothing; the drift check already fails on it.

**Only at the top of a checkout:** the folder counts when a `.git` (a folder, or a worktree's file) stands beside its first part, as in `<top>/.git` and `<top>/docs/authority`. That covers the project and each of its worktrees. It leaves out `engineering_template/root/docs/authority/`, which holds drafts, and a clone of the kit.

**Not protected:** `docs/INDEX.md`, `docs/implementation/`, and code generated from the registries.

**How often the owner is asked:**

| Moment | Questions about authority docs |
|---|---|
| Phases 3 and 4: filling, read-back, signing; with a kept folder also the map | None in a first setup: the files lie in the kit folder, and no hook is installed yet |
| Phase 5: the project already had files in `docs/authority/` and their `.new` must replace them | One. The guide has the AI do all these moves in one command |
| Phases 5 to 9 otherwise; adding the rules part later; `install.mjs --update` | None: programs write the files, and phase 4 filled every token in them |
| Reading, diff, `jq`, drift check, add, commit, push, merge | None. Checkers, archivers and own scripts given such a path are asked about (`prettier --check`, `markdownlint`, `tar`, `zip`), and `git reset <doc>`, and so is a write to another file in a command that first went into such a folder with `cd` |
| A ruled change of one or two places, or a plan's enforcement entry in the invariant registry | One per edit. The owner sees the change itself in the question |
| A ruled change of more than two places | One |

**The one-call way for a larger ruling.** A ruled change also bumps a version, a change log and the sign-off log, so more than two places is common. The AI copies the files to its scratch folder, edits them there, shows the owner the difference (`git diff --no-index`), and copies all of them back with one command that names only authority docs (`cp <scratch>/system_constitution.md <scratch>/README.md docs/authority/`). In a plan the target is the worktree's. The rules forbid a script file as a way around the question.

**A builder's edit.** If a sub-agent's question does not reach the owner (GRD-009 finds out), the call is refused and the orchestrator runs the copy command itself.

**Against needless questions** the texts tell agents to read authority docs with Read, `cat`, `jq`, `grep` or a script file, not with `node -e`, `python3 -c`, a heredoc program or an MCP tool.

**The ruling comes first, as today.** The texts change in these places:

- `CLAUDE.template.md`, "Authority documents are read-only": "no second prompt needed" becomes: "Such a ruling is the sign-off for exactly the edit it describes. The command guard still asks the owner on screen before each call that changes a file in `docs/authority/`, and refuses it where it cannot ask. Get the ruling first; make a larger ruled edit in one call (`change-control` §4). Leave `docs/authority/` out of every bulk rename and formatter run: the guard does not see those."
- `change-control` §4: the row on `docs/authority/` says the same in one sentence, and the one-call way stands below the table.
- `AI_SETUP_GUIDE.md` phase 4 step 6 (what the owner is told) and phase 5 step 3 (one command); `FILLING_PROTOCOL.md` §8, for a kept folder too.
- `docs/authority/README.md` is **not** changed: it is law in each project. Its "no second approval is needed" stays true, because the Yes on screen lets a call run and decides nothing.

The new sentences name the folder only as `docs/authority/`, the form that `components.json` rewrites for a kept folder.

## 5. Non-Goals

- Checking that a changed authority doc equals the ruling. The verifier does that.
- `Edit(…)` ask rules beside the hook. They cover only file tools (§2.4) and would be a second list to keep equal.
- More git rules, larger scripts, more languages in the parser.
- A sandbox. It is the real boundary, and the owner's own setting.

## 6. Tasks

**"n cases `P`"** means that `node --test --test-reporter=tap --test-name-pattern='^(P)' tests/guard-files.test.mjs | grep -v '# SKIP' | grep -cP '^ok [0-9]+ - (P)'` prints exactly n. It counts the passed cases by name and leaves out skipped ones, because Node prints `# pass 1` for a pattern that matches nothing. A case that needs a link the disk cannot make fails, it does not skip. Today the file does not exist and each prints 0. A task that changes a file under `root/` writes `tests/fixtures/base-install/` again in the same commit.

- [x] **GRD-001** — Write `tests/fixtures/guard-files.json` and `tests/guard-files.test.mjs` (22 cases, §7), and add the case names to `tests/cases.json`. The fixture holds the 521 calls of §2.4 and three more, `law` each: `cd docs/authority; (cd /tmp; ls); (cd /var; ls); rm glossary.md`; `cd docs/authority && cp a.md /tmp && cd /tmp && ls && cd - && rm glossary.md`; `cd docs; (cd plans; ls); (cd authority; rm x.md)`; one row each: tool, input, folder, and `guard`, `law`, both, `free`, `needless` or `limit`. Its folders are placeholders that the test fills with a throwaway layout. It starts from the lists the orchestrator hands over; each expected result is checked against §4, not against the code. First check this plan's line numbers against the `main` that holds Plan 006. *Acceptance:* `node --test --test-reporter=tap tests/guard-files.test.mjs` prints `# tests 22`, `# fail 20` and `# skipped 0`, each failure because the call passes or `ownFiles` does not exist. Two cases hold today's behaviour and pass already ("still passes" of `event:`, "the kit's own steps" of `own:`); GRD-013 shows both failing. `grep -c '"tool"' tests/fixtures/guard-files.json` prints at least 524. ✅ Done — `# tests 22`, `# fail 20`, `# skipped 0` before the guard changed; 573 rows in the fixture. Five rows of the 521 changed after the check against §4: four stood in a folder that did not exist, and an MCP path ending in `::$DATA` is a protected path on Windows.
- [x] **GRD-002** — `guard-bash.mjs`: the refusals of §4.1 and the header's exit codes. *Acceptance:* 5 cases `event: (?!an injected)`; `--self-test` prints `663/663 passed`. ✅ Done — 5 of 5 cases, `663/663 passed`. Found on the way and fixed: in a project reached through a link or a short name the script did nothing at all, because Node compares the real path of the script with the typed one (first `event:` case).
- [x] **GRD-004** — `guard-bash.mjs`: `ownFiles` (§4.2), the order, the question and the refusals (§4.3), and the header text (§4.7). *depends: GRD-002.* *Acceptance:* 9 cases `own:`; `grep -c 'every tool other than Bash and PowerShell' root/dot-claude/hooks/guard-bash.mjs` prints 0 (today 1). ✅ Done — 9 of 9 cases, the text prints 0, `663/663 passed`. Follows also what the sketch let through: `done < <(ls …)`, `mapfile`, `<<<`, `cat <<E | bash`, `git -C`, `-odocs/…`, `$_.FullName`.
- [x] **GRD-005** — `guard-bash.mjs`: the authority docs (§4.8): the second group in `ownFiles`, its message, and the header text. *depends: GRD-004.* *Acceptance:* 4 cases `law:`; 9 cases `own:`; 6 cases `event:`; `--self-test` prints `663/663 passed`. ✅ Done — 4 of 4 `law:`, 9 of 9 `own:`, 6 of 6 `event:`, `663/663 passed`; 591 rows in the fixture.
- [x] **GRD-006** — `settings.template.json` (§4.4). *depends: GRD-005.* *Acceptance:* 1 case `wiring:`; `node --test tests/install.test.mjs tests/components.test.mjs tests/goldens.test.mjs` exits 0. ✅ Done — 1 of 1 case; 14, 68 and 1 tests pass; one recorded digest changed (`.claude/settings.json`).
- [x] **GRD-007** — Codex (§4.6): `codex/.codex/guard.mjs`, `codex/.codex/hooks.json`, `enable-codex.mjs`, `components.json`, and the constant `codexMarkers` in `tests/components.test.mjs`. *depends: GRD-005.* *Acceptance:* 2 cases `codex:`; `node --test tests/guard.test.mjs tests/safety.test.mjs tests/install.test.mjs tests/components.test.mjs` exits 0. ✅ Done — 2 of 2 cases; 6, 5, 14 and 68 tests pass. A patch header with spaces before it counts too.
- [x] **GRD-008** — `tests/probe.mjs`: one scripted `apply_patch` on `.codex/runtime.md` and one on `docs/authority/glossary.md` in the pinned Codex CLI; both files keep their bytes and each reply carries the guard's refusal. If the CLI does not send this call to the hook, stop: that is a finding for the owner. *depends: GRD-007.* *Acceptance:* `grep -c apply_patch tests/probe.mjs` prints at least 1 (today 0), and the step "Test the pinned CLI" is green on Linux and Windows in a dispatched run. ✅ Done — run 52415439732: the step is green on both, "Observed apply_patch denials 2"; the whole suite passes there too (158 of 158, 0 skipped).
- [x] **GRD-009** — `tests/claude-probe.mjs`: the probes of §2.4 as one repeatable script with a local scripted endpoint and a placeholder key, against the real guard and the settings of an installed throwaway project; also a call from a sub-agent. Not part of `run.mjs`. Add to `docs/manual_smoke_check.md`, "Plan 007": on Windows, in the default and in auto mode, let the AI write `.claude/hooks/probe.txt` with Write and with PowerShell: asked in the default mode (answer No), refused in auto mode; choose the "for this session" answer once and note whether the next write still asks; start `claude --safe-mode` once from PowerShell. The same with one line added to `docs/authority/glossary.md`, also from a sub-agent, and whether its question is shown. **If a question is not shown in a mode, or a later write runs without one, that mode becomes a refusal (exit 2) before the merge.** *depends: GRD-006.* *Acceptance:* `node tests/claude-probe.mjs` prints `PASS` with the client's version and exits 0 where Claude Code is installed (today: no such file, exit 1). ✅ Done — `PASS: 20 sessions, 127 calls, Claude Code 2.1.358`, on Linux. Each question appears in the modes §4.3 names, for a sub-agent too, and still after an answer "for this session". A sub-agent in auto mode needs an account; it is on the manual list with the Windows checks, which are open.
- [x] **GRD-010** [P] — The guard paragraph in `root/CLAUDE.template.md` and `root/dot-claude/skills/change-control/SKILL.md`: what it refuses unread, the guard's own files, the authority docs, what stays open, the bulk rename over `docs/` in plain words. The read-only paragraph of the first and §4 of the second as §4.8 says. In `change-control` §4 the row on weakening a security property names them. *depends: GRD-006.* *Disjoint writes:* those two files and `tests/fixtures/base-install/` only. *Acceptance:* `grep -lF "guard's own files" root/CLAUDE.template.md root/dot-claude/skills/change-control/SKILL.md | wc -l` prints 2 (today 0); the same command with 'asks the owner on screen' prints 2 (today 0); `grep -c 'no second prompt needed' root/CLAUDE.template.md` prints 0 (today 1); `node --test tests/components.test.mjs` exits 0. ✅ Done — prints 2, 2 and 0; 68 of 68 tests in the components file; two recorded digests changed (`CLAUDE.md`, `change-control`).
- [x] **GRD-011** [P] — `AI_SETUP_GUIDE.md`: the same paragraph in phase 5 step 9, and its `node -e` line removed (§4.5); steps 3, 4 and 7 (one script file fills all tokens; one edit of the settings with the database values; one command for `docs/authority/*.new`; the owner told first; default mode); phase 4 step 6 and `authority_interview/FILLING_PROTOCOL.md` §8 (§4.8); step 11 (hooks are live at once); step 12 (the live test of a question answered No; `onFailure` in the fallback form); the check for version 2.1.332 in the setup and first in "Updating an older install"; there also step 3 (the `.new` of the guard and its settings in one command, the owner told first, default mode) and step 8 (hooks are live at once). `CODEX_SETUP.md` and `codex/.codex/runtime.md`, "Guard behavior": the refusal, the new matcher, and how a ruled change of an authority doc is made. *depends: GRD-007.* *Disjoint writes:* those four files only. *Acceptance:* `grep -q onFailure AI_SETUP_GUIDE.md && test "$(grep -c '2\.1\.332' AI_SETUP_GUIDE.md)" -ge 2 && grep -q apply_patch CODEX_SETUP.md && grep -q apply_patch codex/.codex/runtime.md && grep -q 'asks the owner on screen' authority_interview/FILLING_PROTOCOL.md` exits 0 (today 1). ✅ Done — the command exits 0; 89 of 89 tests in the components, install and context files. Found by trying it: a `.new` in `.claude/hooks/` is itself a guard file, so editing it is asked about (§4.5 says it is not); the guide settles it in the scratch folder, and one question remains.
- [x] **GRD-012** [P] — `MANIFEST.md` (guard and settings rows), `HUMAN_GUIDE.md` and the same text in `HUMAN_GUIDE.html` (what the two questions mean, when to say No, the repair of §4.4; the glossary row "Authority documents"), `README.md` (its guard row and the line that the AI never edits an authority document on its own), `tests/README.md` (the new files). *depends: GRD-009.* *Disjoint writes:* those five files only. *Acceptance:* `for f in MANIFEST.md HUMAN_GUIDE.md HUMAN_GUIDE.html README.md; do grep -qF "guard's own files" $f || exit 1; done; for f in HUMAN_GUIDE.md HUMAN_GUIDE.html; do grep -qF 'this may change your authority docs' $f || exit 1; done; grep -q guard-files tests/README.md` exits 0 (today 1). ✅ Done — the command exits 0; `HUMAN_GUIDE.html` has the same words as the `.md` below its title block; the whole suite 158 of 158, 0 skipped; `tests/claude-probe.mjs` prints `PASS` (20 sessions, 127 calls).
- [x] **GRD-013** — An agent that built nothing works in its own clone. It breaks each rule by hand and records the red case. *Unreadable:* exit 0 on broken JSON, on a command that is a list or holds a NUL, on a `cwd` that is a number, on an own error; the nesting limit; a blank command refused. *Answers:* `ask` in bypass mode, for a guard file in auto, for both groups, for a missing mode, for an injected command; no `PermissionRequest` check; that check without the walk upward; paths uncleaned. *Registration:* no `onFailure`; without the second group, the third, MCP or `apply_patch` in the Codex matcher. *Paths:* without `.codex`, its `.git` rule, the last `.codex`, `docs/authority`, its `.git` rule, `ENG_AUTHORITY_DIR`, the real path, letter case, `file://`, MCP keys, nested input, the bare-word rule, the 4,096 limit. *Commands:* a writer among the readers; `git`, `node` or `cat` not among them; without redirects, `<>`, the `w` of `sed`, `gh … download`, target plus source name, the pipe rule, variables, the step after `cd`, the limit of 4 folders, exclusions; copying out counted; Codex reading a heredoc as PowerShell. Then it tries to change a guard file and an authority doc with 20 ordinary calls of its own each. It writes an ordinary hour of at least 60 commands **before** running them, a quarter in PowerShell and at least 20 of the 60 naming a protected folder, and counts the needless questions. Every question about a command that changes no protected file counts, the ones §3 item 5 names included. More than 5: the rule is fixed and the list run again. It walks the setup's phases 3 to 8 in a throwaway project, new and existing, and counts the questions against §4.8. *depends: GRD-008, GRD-011.* *Acceptance:* `grep -cE '^\| B[0-9]+ .*\| red \|' docs/gate-reports/plan-007/breaks.md` prints at least 49 (today 0, no such file), each row naming the case that failed; no row without `red`; at most 5 needless questions in 60 commands, in Codex's two parsers too; each way through is fixed or stands in §4.7. ✅ Done — 100 breaks, all red (the last 20 are of the fixes); 45 of 45 own calls asked about or refused; 3 needless questions in 66 commands, in each of Codex's two parsers too; six findings, all fixed, what stays open stands in §4.7.
- [ ] **GRD-014** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-007/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 007_guard_fixes .github/workflows/ci.yml && test -s docs/gate-reports/plan-007/gates.md` exits 0; a dispatched run at the final commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/007_guard_fixes.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; `node tests/claude-probe.mjs` locally; the full CI on Linux and Windows. No database, type check or lint lane exists. Dispatch the Windows job after GRD-005, not only at the end.

**Lane CI does not run:** `tests/claude-probe.mjs`, because CI has no Claude Code. The builder and the pre-merge verifier run it.

**The 22 cases.** Fixture rows and the 663 cases call `ownFiles` directly. Every other case runs the installed script as a process.

- `event:` (6) an unreadable call is refused and says what to do (rows 1 to 5) · a command or folder that is not text is refused (6, 8, 9) · an error inside the guard refuses the call and prints no input · nesting beyond the limit is refused, five levels are read · a blank command, a call without `cwd` and an MCP call without a path still passes · an injected skill command that changes either group or stashes is refused with exit 2, another passes.
- `own:` (9) shell writes are caught, Bash and PowerShell (fixture `guard`) · reading, testing and committing are not (fixture `free`; of the ordinary hour at most 5 are asked about; rows marked `limit` pass, so §4.7 stays true) · file tools and MCP tools: nested input, keys, `file://`, a path from the top, a folder below it, a mere mention · other spellings: letter case, `..`, `~`, a link, a worktree, a `cwd` inside the folder, `//TODO/x`, `/api/users`, a project in `~/.codex/worktrees/` and its own `.codex` · none of the 663 guard cases is caught · asks in the default and accept-edits modes and refuses in every other, auto and a missing mode included · the kit's own steps of §4.5 pass · a skill, agent or command file whose hook answers questions turns the question into a refusal that names it, also with a space after `---` and in a folder above `cwd`; the word in a description alone still asks · a write behind a word of 1 MB is caught within 30 s (half the hook's limit), and the slowest shapes of §2.4 stay below it, one of them eight `cd` before 80,000 `rm`.
- `law:` (4) changes are caught, in the project and in a worktree, for a document, a registry, the README and a `.new` (fixture `law`; one per tool as a process) · left alone (fixture `free`): the kit's own folder and a clone of the kit, other folders and look-alike names, copying out, a generator · a kept folder and its map are protected through `ENG_AUTHORITY_DIR`, an unusable value adds nothing, `docs/authority/` stays protected · the question names up to three paths and the count of the rest, without line breaks and cut at 120 characters; both groups in one call are refused; auto asks; a mode without a question refuses.
- `wiring:` (1) an installed project has the three groups with `timeout` and `onFailure`, and the second matcher, used as a regular expression, matches Edit, Write, NotebookEdit and `mcp__x__y`, and not Read or TodoWrite.
- `codex:` (2) shell, `apply_patch` and MCP changes to both groups are refused, a kept folder included, other patches and the ordinary hour pass as in `own:`, a patch without a file line is refused; a plan file, a commit and a pull request whose heredoc names a protected path pass, a PowerShell text block that quotes a heredoc and goes to such a path is refused; the matcher in `hooks.json`, used as a regular expression, matches Bash, PowerShell, apply_patch and `mcp__x__y` · a base guard without `ownFiles` is named before anything is written.

**On Windows inside these:** a junction to `.claude` and to `docs/authority`, an 8.3 name (`CLAUDE~1`, `AUTHOR~1`) where the disk makes them, `C:\…`, `/c/…` and a trailing dot.

**Existing results that change.** Found by running the suite on a clone with the four installed files and both hook files changed, and again on Plan 006's branch at f38c5ee; nothing else failed. The third group in the settings was not in those runs; it changes the same file.

| Test or record | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | Today's digests | Four new ones: `.claude/hooks/guard-bash.mjs`, `.claude/settings.json`, `CLAUDE.md`, `.claude/skills/change-control/SKILL.md`. No file more or less |
| `components.test.mjs` constant `codexMarkers` ("Codex is added after an installation from before Codex support is updated") | Two markers | Three: also `export const ownFiles` |

The 663 cases, the counts in `guard.test.mjs` and all goldens stay as they are.

## 8. Follow-ups / Out of Scope

- The checks on Windows and in auto mode with a real account (GRD-009) are for a person.
- Existing projects get this through Plan 006's update. From then on their authority docs are asked about too.

## 9. Authority Note

The kit has no authority docs, so none is edited. In installed projects the plan protects them under ruling 4a (§4.0). It weakens no protection.

## 10. Review history

See `docs/gate-reports/plan-007/review-history.md`.
