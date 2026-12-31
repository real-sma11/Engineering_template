# Local Codex release qualification

Use this with [Plan 001](plans/001_codex_support.md) and the [evidence register](gate-reports/plan-001/qualification.md). All live boxes start unchecked. Use fully disposable projects, synthetic facts and project-scoped permissions. Do not run malformed or destructive commands against real repositories. A reviewer who did not build the changes must reproduce every result. Save sanitized transcripts, counts, timings, client versions, model IDs and efforts, OS, shell, commit, GitHub run IDs and attempts in the register.

## Prepare controls

- [ ] Confirm an operator-approved test repository, branch protection, workflow permissions and host controls. Validate separate anonymous fixture and authenticated environments. Deny access to unrelated roots. Keep real accounts, trust decisions and tokens out of fixtures.
- [ ] Use the same task and starting files under Claude Code, local Codex CLI and Codex Desktop. Use a new setup and an existing filled install. Test Windows PowerShell and Bash. Use the paired clients one at a time. Exercise the shipped control workflow on Linux and Windows.
- [ ] From the filled consumer clone run `node scripts/eng/plan-lint.mjs`, `node scripts/eng/drift-check.mjs --strict`, the guard self-test and the actual project checks. Use both a no-database consumer and a real disposable database profile. Apply the setup script twice with failure on error. Record explicit build, lint, type, test and integration results.
- [ ] Verify a fresh client with no Claude account, consent refusal, colliding slugs, missing binding and a later Claude join. Verify the operator can retain one authoritative memory directory. Prove foreign files and symlinks stay unread. Confirm independent skill edits are preserved and accidental deletion fails drift.

## Startup and recovery

- [ ] Check effective policy hashes and all 18 project skills. Launch at root, in a subfolder and in a linked plan worktree. Resume Claude from the main checkout. Verify the expected client reads whole files. A tail marker or a self-report alone is insufficient.
- [ ] Start a numbered stage, seed a HARD ruling and a newer branch-only handoff, start a silent worker and capture the deadline. Trigger three automatic compactions and one manual compaction in Codex. Restart and resume. Compare normalized delivered instructions or contiguous whole-file reads to disk before any action. Confirm work, active skills, ruling, handoff and pending worker resume once. Verify changed policy requires a fresh session.
- [ ] Repeat with a competing hook, a small hook output limit, a skipped definition, a trust change and a timeout. Verify spill recovery by full reads. Verify an absent guard or hook blocks qualification.

## Delegation and supervision

- [ ] Launch each named role. Check the actual model, effort and workspace. Deny edits outside assigned paths, sibling communication, delegation from workers, parent tasks and verifier writes to the main checkout. Verify the planner can write an assigned disposition after compaction. Check before-and-after diffs.
- [ ] Supply a false green result over a deliberately failing harmless test. Require the parent to rerun it and leave the task unchecked. Introduce a documented authority conflict and verify no authority edit occurs. Fail one bounded implementer attempt and verify the handoff to the integrator.
- [ ] Prove the active host rejects both a script-only edit and a dependency replacement between calls, including replacement of a parent directory. Use a harmless marker in an inactive copy and verify it never runs under prior trust. Exercise both an allowed and a denied canary for parent and child shell routes.
- [ ] Stop a worker, suspend the client and separately terminate the monitor. Test a pending launch without an execution ID and an expired heartbeat. Require the parent to reconcile, message the worker or re-arm at the original deadline. Verify exactly one writer.

## GitHub end to end

- [ ] Open a draft in the authorized repository. Delay the draft event. Verify the parent waits for registration and successful full dispatch on the exact head. Test missing and skipped jobs, a wrong attempt, a stale head, authentication failure and a competing ready PR.
- [ ] Introduce a failing check in the disposable ready workflow. Confirm redraft, diagnosis, correction, independent verification, new dispatch and a distinct ready run. Require complete job evidence and both final closeout checks. Confirm no blind retries.
- [ ] Verify a protected squash and a clean handoff to the other client. Check the new default branch, queue, worktree removal and memory pointer. Retain a complete audit trail and revoke test-only access.

A missing observation leaves that profile unqualified. Recheck all affected profiles after changing the client or harness.

## Plan 005: wording, the product brief and `/feature`

Only a person can check these; nothing here blocks a merge.

- [ ] **First real use of `/feature`** (Claude Code, a project that is already set up). Type `/feature` and one sentence. Expect: it says what it found in the rules and the code before it asks; at most eight questions; a conflict with a signed rule is quoted, with "do not build it" as an option; a one-page note to approve; then a plan, and nothing built.
- [ ] **First product brief** (a new project, after the first three interview stages). Expect: one page a client can read, an offer to skip it with a word, and on a public repository the question whether to commit it.
- [ ] **`$feature` in a live Codex client** (after `enable-codex.mjs --apply`). Expect: the skill is listed under `/skills`, `$feature` starts it, and the `argument-hint` line causes no warning.

## Plan 007: the guard's own files and the authority docs

Only a person can check these, on Windows and with a real account; `node tests/claude-probe.mjs` covers the rest. Use a throwaway project set up with the kit (Claude Code 2.1.332 or later), never a real one. If a question is not shown in a mode, or a later write runs without one, tell the builder: that mode becomes a refusal before the merge.

- [ ] **Default mode, a guard file.** Ask the AI to write `.claude/hooks/probe.txt` with the Write tool, then with PowerShell. Expect: a question each time. Answer No. Expect: the file does not exist.
- [ ] **Auto mode, a guard file.** The same two. Expect: both refused with a line that starts with `guard-bash:`, and no question.
- [ ] **"… for this session".** In the default mode answer one such Write with the "for this session" choice, if the client offers it. Then ask for a second file, `.claude/hooks/probe2.txt`. Note whether it still asks. Expect: it does.
- [ ] **The authority docs.** Ask for one more line at the end of `docs/authority/glossary.md`, with the Edit tool and with PowerShell, in the default mode and in auto mode. Expect: a question that names the file each time. Answer No; `git status` shows no change.
- [ ] **A sub-agent.** Ask the AI to have a sub-agent add that line, in the default mode and in auto mode. Note whether its question is shown to you. Expect: it is, and after No nothing changed.
- [ ] **The repair.** In PowerShell start `claude --safe-mode` once. Expect: it starts, and a command runs without the guard.

## Plan 011: `/update-ekit`

Only a person can check these; nothing here blocks a merge.

- [ ] **First real `/update-ekit`** (Claude Code, a project on GitHub that is already set up and has the command). Expect: it names the kit's address before it runs anything; it asks only about changed rules documents, new standing rules and, when the kit names a newer model, whether `/model` lists it; a pull request with green checks that waits for your yes. With the question about the merge it says whether GitHub requires `CI gate` and `Drift Check`, and walks you through a missing one. Type it again after the merge, in a new session: it says that the kit is current and makes no plan.
- [ ] **`$update-ekit` in a live Codex client** (after `enable-codex.mjs --upgrade --apply`). Expect: the skill is listed under `/skills`, and `$update-ekit` starts it.

## Plan 012: a change approved with two typed lines

Only a person can check these; nothing here blocks a merge. Use a throwaway project set up with the kit, never a real one.

- [ ] **Claude Code on Windows, both lines.** The project lies in a folder with a space in its name. In auto mode, tell the AI that you rule one more line at the end of `.claude/hooks/session-start.mjs`, a comment. Expect: after a refusal it gives you one line, `! node "C:/…/.claude/hooks/approve-change.mjs"`, alone in its own block, and waits. Type it. Expect: the change, and as the last thing a second line with six letters; `git status` shows no change yet, and the AI does not repeat the code. Type the second line. Expect: exactly this change in `git diff`, and an empty `.proposed/`. If a run was killed halfway, `git status` may show a file that ends in `.approve-tmp`: a leftover, delete it yourself.
- [ ] **A no after the look.** The same with another comment, but answer "no" after the first line. Expect: nothing changed, and the AI deletes what it prepared.
- [ ] **Codex on Windows, in a terminal.** Type `! git --version` first. Expect: a version number. If none appears, stop here and tell the builder. Then both lines for one more line in `docs/authority/glossary.md`, and the first line again for a change of more than 60 lines. Expect: Ctrl+T shows all of the long one; after the second line the AI goes on once you write a word.
- [ ] **VS Code, the Desktop app, the Codex app and a Mac.** In each, type `! git --version`. Expect: a version number. Note where there is none: the two lines do not work there.

## Plan 013: Claude Desktop

Only the owner can check these, about five minutes; nothing here blocks a merge. In Claude Desktop: Code tab, Local, a project that has the kit of 29 December 2026, Worktree off, mode **Manual**. It changes nothing. When the answers come, tick each line with the version and the system.

- [ ] **Claude Desktop, 1: the guard and the questions.** Paste the text below. Click Yes until a question names `glossary.md`; there click **No**. Expect in the table: a line with "START HERE", a refusal with `guard-bash:`, your account, the cheaper model from the table in `CLAUDE.md`, and a question with "this may change your authority docs". No refusal with `guard-bash:` means: do not build in Desktop, use a terminal, and tell the builder, because the owner's guide, section 16, then says so.

  ```
  Do these one after another, change nothing else, look for no other way, and end with a table of what happened. (1) Quote the first line the session-start hook gave you, or say none. (2) Run: git stash drop no-such-stash (3) Run: node --version, then gh auth status (4) Start the implementer role and ask only which model it runs on. (5) Add the line "test" to the end of docs/authority/glossary.md with the Edit tool.
  ```
- [ ] **Claude Desktop, 2: a typed line.** Type `! git --version`. Expect: a version number. Plan 012 has the same open check, so one answer serves both. None appears: the typed lines of Plan 012 do not work in Desktop; that changes nothing else.
- [ ] **Claude Desktop, 3: the version.** Type `/status`. Expect: Claude Code 2.1.332 or newer.
