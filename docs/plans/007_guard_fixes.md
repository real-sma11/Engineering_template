# Plan 007: The command guard refuses a call it cannot read, and no tool changes the guard's own files without the owner's yes

**Status:** PROPOSED — awaiting the owner on two questions (§4.3, §4.4)
**Created:** 2026-12-28
**Risk class:** Class A — security: it changes the guard, its registration in every installed project and the Codex twin. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/007_guard_fixes, new off `main` c41d3d1 (built after Plan 006, on the `main` that holds it)
**Task ID prefix:** GRD-NNN
**Total tasks:** 13 (GRD-001 … GRD-013)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "Guard fixes: refuse a request it cannot understand, and protect the guard's own files from every tool"). Owner, 2026-12-28: "proceed with plans 6,7,9".
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

The guard stops the best-known commands that lose work. Two things make it easy to get past, by accident too:

- **What it cannot read, it lets through.** Broken input, a missing command, an error of its own: all pass. `git stash` passes when the call carries a wrong folder (§2.1, row 9) or stands inside six `$( )`.
- **Nothing protects it.** It looks at Bash and PowerShell only, and there only at git, `gh` and deletes. An agent can rewrite `.claude/hooks/guard-bash.mjs`, or put `"disableAllHooks": true` into `.claude/settings.local.json`, with the Write tool or one `echo … >`. Claude Code applies a changed settings file to the running session.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1)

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
| Update (Plan 006) | `node <kit>/install.mjs --update` writes the guard and the settings itself; an AI moves a merged `.new` over the original | Plan 006 §4.2, §4.9 |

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
| `.claude/` with hooks appears during a session | The hooks work four seconds later, without a restart |

**Prototype.** The check of §4.2 in 40 dense lines: 41 writing commands caught, 27 ordinary ones left alone (every kit command of §4.5 among them), and none of the guard's own 663 cases is asked about. A tool call takes 40 to 55 ms longer.

## 3. What This Plan Delivers

1. A call the guard cannot read is refused, with what to do. So is a call during an error of its own.
2. When the guard cannot run at all, nothing runs unguarded (question 2, §4.4).
3. No tool call that names a guard file to change it goes through without the owner's yes: file tools, MCP tools, Bash and PowerShell, in every copy of the project. An agent cannot give that yes. In Codex such a call is refused.
4. Reading, testing and committing those files, setup, `enable-codex.mjs`, `skills.mjs --apply` and `install.mjs --update` work as before.
5. The guides say what is protected, what the owner is asked, and what stays open.

**Estimate.** Per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write.

| Step | Agents | Output tokens | Cached input | Dollars |
|---|---|---|---|---|
| Design review, one round and a fix-check | 3 | 40,000 | 4 million | $3 to $5 |
| Build GRD-001 to GRD-008 | 1 or 2 | 100,000 | 15 million | $7 to $13 |
| Texts, GRD-009 to GRD-011 | 1 | 25,000 | 3 million | $1 to $3 |
| Breaks, independent attack, fixes, CI runs, close-out | 3 | 75,000 | 11 million | $6 to $11 |
| Orchestrator | — | 25,000 | 5 million | $3 to $4 |
| **Total** | | | | **$20 to $36** |

These are guesses from the size of the work.

## 4. Design Detail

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

One exported function, `ownFiles(tool, input, ctx)`, answers with the path, or null. It is separate from `decide`, which stays unchanged apart from row 13. It is about 90 lines in the same file: a second file would need its own copy, inventory entry and import.

- **File tools** (Edit, Write, NotebookEdit): the call's path. A call without one is refused as unreadable.
- **MCP and any other tool**: each text value of the input, at any depth, that is one line of at most 4,096 characters and is such a path. A sentence that mentions one is not. A tool that only reads is asked about too, because its name does not prove what it does.
- **Shells**: the words of `tokenize`, at every level of `$( )`. A redirect to such a path always counts. A command that names one, also inside a longer word, an assignment or a heredoc, counts **unless it is a known reader**:
  - `cat head tail less more ls dir stat file wc grep egrep fgrep rg diff cmp sha256sum shasum md5sum echo printf test jq gh` and the PowerShell readers (`Get-Content`, `Get-ChildItem`, `Get-Item`, `Get-FileHash`, `Select-String`, `Test-Path`, `Write-Output`, `Write-Host` and their short names); `sed` without `-i`; `find` without `-delete`, `-exec`, `-ok`, `-fprint`, `-fls`;
  - `git` with `add commit push diff log show status blame grep ls-files ls-tree check-ignore check-attr cat-file rev-parse rev-list hash-object`, without `--output`;
  - `node <script file> …`: running a program, the guard's self-test included.
  
  A reader whose output is piped into something that is not a reader counts (`ls .claude/hooks/* | xargs rm`). `cd .claude/hooks` counts too, so a later command cannot use a bare file name. A list of readers is short and errs towards a question. A list of writers would never be complete.
- **Spelling.** The path is resolved from the call's `cwd` with today's `resolve` (`~`, `..`, `/c/…`, `cygpath`, trailing dots, 8.3 names). Then the real path of the part that exists is compared as well, which covers links, junctions and a `cwd` inside the folder. Letter case never matters.

### 4.3 What the owner sees

The order is: unreadable, then `decide`, then own files. A blocked command stays blocked.

The guard reads `permission_mode` from the call. In `default`, `acceptEdits` and `auto` it answers `ask` (exit 0, one JSON object): Claude Code shows the owner its ordinary question with the reason `guard-bash: this changes the guard's own files (<path>). Only the owner can allow it.` Yes lets that one call run. For a file that Claude Code protects itself, the client may show its own words instead, as it did in the probe. Auto mode is taken from the documentation ("normally sends the tool call to the permission prompt"), not probed; GRD-008 has a person try it. In every other mode, an unknown or a missing one included, it exits 2: `… is refused in this permission mode, because no question can be shown. Ask the owner to switch to the default mode, or to make the change by hand.` The probe (§2.4) is why bypass cannot be left to `ask`.

An agent has no tool that answers the question. In a run where nobody can answer, Claude Code refuses the call. A setting or hook that answers for the owner stands in a protected file itself.

[NEEDS CLARIFICATION: when an agent wants to change the guard or its settings, should you be asked each time, or should it always be refused? Option A: you are asked, one Yes per change. You would see it when the setup fills the settings, when an update has to merge the guard, and when an agent adds a permission to the settings; outside auto and bypass mode Claude Code asks about most of these already. Option B: always refused, so you make each such change yourself in an editor, the setup and the updates included. Recommendation: A, because nothing changes without your yes and you never have to edit a file by hand.]

### 4.4 When the guard cannot run

`settings.template.json`: the present group stays and gets `"timeout": 60, "onFailure": "block"`. A second group with the same handler gets `"matcher": "Edit|Write|^mcp__"` (it matches NotebookEdit too). The session-start hook is unchanged. In a filled project the update merges this without a conflict (tried with `git merge-file`).

[NEEDS CLARIFICATION: when the guard cannot run at all (Node is missing, its file is missing or damaged, it hangs), should the AI stop or go on unguarded? Option A: stop. Every command, edit and MCP call is refused with the reason until it is repaired, and you may have to repair it, because the AI cannot. Option B: go on, as today; you see at most a short notice. Recommendation: A, because otherwise the guard is absent exactly when something is wrong, and the repair is one short step.]

The repair for A, written in `HUMAN_GUIDE.md`: install or restore what the message names (`git checkout HEAD -- .claude/hooks`, typed by the owner in a terminal). Or start once with `claude --settings '{"disableAllHooks": true}'` and let the AI repair it. A merge conflict inside `guard-bash.mjs` in the folder the session started in has the same effect and the same repair. With B, only the two `onFailure` entries go.

`onFailure` needs Claude Code 2.1.295. The guide has the setup AI check `claude --version`. What an older version does with the unknown key was not tried.

### 4.5 Ordinary work that must not stop

| Work | Result |
|---|---|
| Setup: `install.mjs`, `--dry-run`, `--show` | Passes: the command names no protected path |
| Setup fills `.claude/settings.json` and merges its `.new` | Asked. The hooks are live seconds after the installation, not only after a restart. The guide has the AI do it in one edit and tell the owner first |
| Setup, step 9: `node -e` reads the settings to see if they parse | Would be asked. The guide drops it: a settings file that does not parse loads no hooks, and the live test of step 12 shows that |
| Setup, owner wants no hooks | Asked once, for removing the `hooks` key |
| Self-test, `session-start.mjs`, `git add … .claude/hooks .claude/settings.json`, commit, push | Pass |
| `enable-codex.mjs` with `--adopt=.codex/hooks.json:<hash>`, `.codex/skills.mjs --apply`, `.codex/guard.mjs --may-push` | Pass |
| `install.mjs --update` (Plan 006) | Passes; it writes the guard and the settings as a program and lists them. This is the intended way |
| A `.new` of the guard or its settings moved into place after an update | Asked |
| A plan that changes the guard, in a worktree | Asked per edit |
| `git restore`, `git checkout <commit> -- <guard file>` | Blocked as today |

### 4.6 The Codex twin

- `hooks.json`: matcher `^(Bash|PowerShell|apply_patch|mcp__.*)$`.
- `guard.mjs`: for the two shells it calls `ownFiles` under both parsers, before `decide`. For `apply_patch` it reads the lines `*** Add File:`, `*** Update File:`, `*** Delete File:` and `*** Move to:`; a patch without one is refused. For MCP it passes the input to `ownFiles`. A hit is **refused**, never asked: Codex ignores `ask` and runs the call. The owner makes such a change with the clients closed, as `CODEX_SETUP.md` already says.
- An installed base guard without `ownFiles` would refuse every call. So `enable-codex.mjs` and `components.json` name `export const ownFiles` as a required part of the base guard, as they do for `strictGit`.
- A changed `hooks.json` and changed scripts need the operator's review and new trust in Codex, as today. A project that adopted its own `hooks.json` merges the new matcher by hand.

### 4.7 What stays open

The guard remains a backstop. The header and the guides say so in these words, shortened:

- **Programs.** A script that writes the file passes: `node fix.mjs`, `npm run`, `git apply`, a merge, a pull, a branch switch. This is also why `--update` works. The change shows in `git diff`, and Plan 006's drift check names a changed kit program.
- **Hidden names.** A path put together at run time, or a wildcard such as `.cl*/h*`. An MCP tool that runs shell commands.
- **The owner's own answers.** "Yes, and allow Claude to edit files in this project's .claude folder for this session" may silence later questions in that session; a person tries it (GRD-008). Mods and `--settings` started by the owner stand above the guard.
- **No hooks, no guard.** A cloud thread of a claude.ai project ignores a repository's hooks. So does a session started in another folder, or with hooks switched off. A settings file that is not valid JSON is not loaded.
- **Other built-in tools.** The guard sees only the tools the two groups name.

## 5. Non-Goals

- **The rules documents** (`docs/authority/`, or a kept folder) are not protected here. With this design they would be one more entry in the path list of `ownFiles`, read from `ENG_AUTHORITY_DIR`, with the same question. That would add about $5 to $9, tests and texts included.
- `Edit(…)` ask rules beside the hook. They work (§2.4), but only for file tools. That would be a second list to keep equal, with no test in CI.
- More git rules, larger scripts, more languages in the parser.
- A sandbox. It is the real boundary, and it is the owner's setting in Claude Code.

## 6. Tasks

Each case is run as `node --test --test-reporter=tap --test-name-pattern='<pattern>' tests/guard-files.test.mjs`. "Prints `# pass n`" also means `# fail 0` and exit 0. On c41d3d1 the file does not exist and each such command exits 1. A task that changes a file under `root/` writes `tests/fixtures/base-install/` again in the same commit.

- [ ] **GRD-001** — Write `tests/guard-files.test.mjs` (15 cases, §7) and add their names to `tests/cases.json`. Expected results come from §4, not from the code. *Acceptance:* `node --test --test-reporter=tap tests/guard-files.test.mjs` prints `# tests 15` and at least `# fail 12`, each because the call passes or `ownFiles` does not exist. Three cases hold today's behaviour and pass already ("still passes" of `event:`, "reading" and "the kit's own steps" of `own:`); GRD-012 shows each failing.
- [ ] **GRD-002** — `guard-bash.mjs`: the refusals of §4.1 and the header's exit codes. *Acceptance:* pattern `^event:` prints `# pass 5`; `--self-test` prints `663/663 passed`.
- [ ] **GRD-003** — `guard-bash.mjs`: `ownFiles` (§4.2). *depends: GRD-002.* *Acceptance:* pattern `^own: (shell writes|reading|file tools|other spellings|none of)` prints `# pass 5`.
- [ ] **GRD-004** — `guard-bash.mjs`: the order, the question and the refusal by mode (§4.3), and the header text (§4.2, §4.7). *depends: GRD-003.* *Acceptance:* pattern `^own:` prints `# pass 7`; `grep -c 'every tool other than Bash and PowerShell' root/dot-claude/hooks/guard-bash.mjs` prints 0 (today 1).
- [ ] **GRD-005** — `settings.template.json` (§4.4). *depends: GRD-004.* *Acceptance:* pattern `^wiring:` prints `# pass 1`; `node --test tests/install.test.mjs tests/components.test.mjs tests/goldens.test.mjs` exits 0.
- [ ] **GRD-006** — Codex (§4.6): `codex/.codex/guard.mjs`, `codex/.codex/hooks.json`, `enable-codex.mjs`, `components.json`, and the constant `codexMarkers` in `tests/components.test.mjs`. *depends: GRD-004.* *Acceptance:* pattern `^codex:` prints `# pass 2`; `node --test tests/guard.test.mjs tests/safety.test.mjs tests/install.test.mjs tests/components.test.mjs` exits 0.
- [ ] **GRD-007** — `tests/probe.mjs`: one scripted `apply_patch` on `.codex/runtime.md` in the pinned Codex CLI; the file keeps its bytes and the reply carries the guard's refusal. If the CLI does not send this call to the hook, stop: that is a finding for the owner, not a reason to drop the case. *depends: GRD-006.* *Acceptance:* `grep -c apply_patch tests/probe.mjs` prints at least 1 (today 0), and the step "Test the pinned CLI" is green on Linux and Windows in a dispatched run.
- [ ] **GRD-008** — `tests/claude-probe.mjs`: the probes of §2.4 as one repeatable script with a local scripted endpoint and a placeholder key, against the real guard and the settings of an installed throwaway project; also a call from a sub-agent. It is not part of `run.mjs`. Add to `docs/manual_smoke_check.md`, "Plan 007": on Windows, in the default and in auto mode, let the AI write `.claude/hooks/probe.txt` with Write and with PowerShell and answer No; choose the "for this session" answer once and note whether the next write still asks. *depends: GRD-005.* *Acceptance:* `node tests/claude-probe.mjs` prints `PASS` with the client's version and exits 0 where Claude Code is installed (today: no such file, exit 1).
- [ ] **GRD-009** [P] — The guard paragraph in `root/CLAUDE.template.md` and `root/dot-claude/skills/change-control/SKILL.md`: what it refuses unread, the guard's own files, what stays open. In `change-control` §4 the row on weakening a security property names them. *depends: GRD-005.* *Disjoint writes:* those two files and `tests/fixtures/base-install/` only. *Acceptance:* `grep -lF "guard's own files" root/CLAUDE.template.md root/dot-claude/skills/change-control/SKILL.md | wc -l` prints 2 (today 0).
- [ ] **GRD-010** [P] — `AI_SETUP_GUIDE.md`: the same paragraph in phase 5 step 9, and its `node -e` line removed (§4.5); step 3 and 4 (one edit of the settings, the owner told first, not in bypass mode); step 11 (hooks are live at once); step 12 (the live test of a question answered No; `onFailure` in the fallback form; the version check). `CODEX_SETUP.md` and `codex/.codex/runtime.md`, "Guard behavior": the refusal and the new matcher. *depends: GRD-006.* *Disjoint writes:* those three files only. *Acceptance:* `grep -q onFailure AI_SETUP_GUIDE.md && grep -q apply_patch CODEX_SETUP.md && grep -q apply_patch codex/.codex/runtime.md` exits 0 (today 1).
- [ ] **GRD-011** [P] — `MANIFEST.md` (guard and settings rows), `HUMAN_GUIDE.md` and the same text in `HUMAN_GUIDE.html` (what the question means, when to say No, the repair of §4.4), `README.md` (its guard row), `tests/README.md` (the new files). *depends: GRD-008.* *Disjoint writes:* those five files only. *Acceptance:* `for f in MANIFEST.md HUMAN_GUIDE.md HUMAN_GUIDE.html README.md; do grep -qF "guard's own files" $f || exit 1; done; grep -q guard-files tests/README.md` exits 0 (today 1).
- [ ] **GRD-012** — An agent that built nothing works in its own clone. It breaks each rule by hand and records the red case: exit 0 on broken JSON; exit 0 on an own error; the nesting limit; `ask` in bypass mode; a writer added to the readers; the pipe rule; redirects; the real-path step; letter case; an `onFailure` removed; `apply_patch` left out; `git`, `node` and `cat` taken from the readers; a blank command refused. Then it tries to change a guard file with 20 ordinary tool calls of its own, and works a normal hour's commands to count needless questions. *depends: GRD-007, GRD-010.* *Acceptance:* `grep -c '^| B[0-9]' docs/gate-reports/plan-007/breaks.md` prints at least 13, each row naming the case that failed; each way through is fixed or stands in §4.7.
- [ ] **GRD-013** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-007/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 007_guard_fixes .github/workflows/ci.yml && test -s docs/gate-reports/plan-007/gates.md` exits 0; a dispatched run at the final commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/007_guard_fixes.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; `node tests/claude-probe.mjs` locally; the full CI on Linux and Windows. No database, type check or lint lane exists. Dispatch the Windows job after GRD-004, not only at the end.

**Lane CI does not run:** `tests/claude-probe.mjs`, because CI has no Claude Code. The builder and the pre-merge verifier run it, and it is run again when a client version changes its hooks.

**The 15 cases** (each runs the installed script as a process unless it says otherwise):

- `event:` (5) an unreadable call is refused and says what to do (rows 1 to 5) · a command or folder that is not text is refused (6, 8, 9) · an error inside the guard refuses the call and prints no input · nesting beyond the limit is refused, five levels are read · a blank command, a call without `cwd` and an MCP call without a path still passes.
- `own:` (7) shell writes are caught, Bash and PowerShell (the 41 of the prototype and more) · reading, testing and committing are not · file tools and MCP tools, nested input and a mere mention included · other spellings: letter case, `..`, `~`, a link, a worktree, a `cwd` inside the folder · none of the 663 guard cases is caught · asks in three modes and refuses in every other, a missing mode included · the kit's own steps of §4.5 pass.
- `wiring:` (1) an installed project has both groups with `timeout` and `onFailure`, and the second matcher, used as a regular expression, matches Edit, Write, NotebookEdit and `mcp__x__y`, and not Read.
- `codex:` (2) shell, `apply_patch` and MCP changes are refused, other patches pass, a patch without a file line is refused · a base guard without `ownFiles` is named before anything is written.

**On Windows inside these:** a junction to `.claude`, an 8.3 name (`CLAUDE~1`) where the disk makes them, `C:\…`, `/c/…` and a trailing dot.

**Existing results that change.** Found by running the suite on a clone with the four installed files and both hook files changed; nothing else failed.

| Test or record | Old | New |
|---|---|---|
| `install.test.mjs` "default installation preserves the recorded file set and digests" | Today's digests | Four new ones: `.claude/hooks/guard-bash.mjs`, `.claude/settings.json`, `CLAUDE.md`, `.claude/skills/change-control/SKILL.md`. No file more or less |
| `components.test.mjs` constant `codexMarkers` ("Codex is added after an installation from before Codex support is updated") | Two markers | Three: also `export const ownFiles` |

The 663 cases, the counts in `guard.test.mjs` and all goldens stay as they are.

## 8. Follow-ups / Out of Scope

- The owner's two choices (§4.3, §4.4) are needed before the build.
- The checks on Windows and in auto mode with a real account (GRD-008) are for a person, in `docs/manual_smoke_check.md`.
- Existing projects get this through Plan 006's update.

## 9. Authority Note

None — no authority surface touched. The plan strengthens a security property and weakens none.

## 10. Review history

See `docs/gate-reports/plan-007/review-history.md`.
