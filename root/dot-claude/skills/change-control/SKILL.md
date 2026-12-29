---
name: change-control
description: >-
  Load BEFORE starting any change to {{PROJECT_NAME}} — how work is classified (risk classes A / B / C), how a plan
  file is numbered and named, the branch → draft PR → squash-merge path, which CI checks are required, what always
  needs the owner's explicit ruling (pricing, authority edits, new invariants, raising a bound, product forks,
  deleting or rewriting live data, deprecations), and how follow-ups and manual checks are recorded. Triggers: "start
  a plan", "next plan number", "risk class", "open a PR", "can I merge", "do I need sign-off", "add a follow-up".
  Do NOT load for writing the plan's body (plan-authoring), migration mechanics (migration-authoring), which tests a
  change needs (validation-and-qa), the close-out checklist (milestone-gate), or how to word a question to the owner
  (decision-briefs).
---

# Change control

How a change legally enters {{PROJECT_NAME}}, and which decisions are not yours to make.

## 0. The path every change takes

1. `git fetch --prune` (the script sees remote branches only as of the last fetch), then take the next plan number
   with the script: `node scripts/eng/next-plan-number.mjs [--explain]` (the highest `NNN` across
   `docs/plans/` in this checkout, every local and remote-tracking branch and every worktree, and in the names of
   `plan/NNN_*` branches, plus one). Never pick a number by listing one folder: plans drafted in parallel would
   collide.
2. Straight after, create the worktree and its branch `plan/NNN_short_name` off an up-to-date `{{DEFAULT_BRANCH}}`
   (§3): the branch name reserves the number, so a parallel session sees it at once.
3. In that worktree, write `docs/plans/NNN_descriptive_name.md` from `docs/templates/plan.md` before any code
   (`plan-authoring`). Set the risk class (§1).
4. Rulings: if the plan touches a sign-off surface (§4) or carries a `[NEEDS CLARIFICATION: …]` marker, get the
   owner's ruling (`decision-briefs`).
5. Design review (`design-review`), at most two rounds.
6. Build in stages in the same worktree; gates green after every stage (`build-stage`).
7. Draft PR with a diagram (`pr-diagram`); the pre-merge verifier passes (`pre-merge-verifier`).
8. Close-out (`milestone-gate`): the verifier's PASS and a green full CI run at the final code commit, then the records,
   then ready, squash merge, tell the owner.

One plan, one branch, one pull request. Never split a plan across PRs; never bundle unrelated plans into one.

## 1. Risk classes

| Class | Means | Requires |
|---|---|---|
| **A** | Touches the product contract ({{PRODUCT_CONTRACT}}) or a high-risk area: {{CLASS_A_AREAS}} | All gates, plus the stronger lanes (replay / determinism if the product has it, security, integration on a real database); built by the strongest-tier builder; never by the cheaper tier |
| **B** | Production code, schema or config that touches no Class A area | Build, test, type check, drift check; integration lane when it touches data access |
| **C** | Tooling, docs or tests only. No production code, schema, migration, registry or invariant | Build, test, drift check |

- The risk-class line names what the plan touches **and what it does not** ("no schema, no migration, no
  registry").
- "Leaning A": if the change could alter what the Class A areas compute or allow, treat it as A.
- When unsure, ask. Never downgrade a class to save effort. A plan whose class is unknown builds as Class A.
- Class C is not a pass to edit an authority document: that still needs a ruling (§4).

## 2. Plan files

- Location `docs/plans/`, name `NNN_descriptive_name.md`: three digits, underscore, snake_case. Numbers start at 001,
  are monotonic and never reused, even after a plan is abandoned. Never use "count the files": gaps break it.
- Format, markers, size limit and revisions: `plan-authoring`. The linter: `node scripts/eng/plan-lint.mjs`.
- Status values: `PROPOSED`, `IN PROGRESS`, `DONE (YYYY-MM-DD)`, `SUPERSEDED`, `BLOCKED`.
- Task IDs use the plan's own prefix of 2–4 capital letters (`ABC-001`); `{{TASK_ID_PREFIX}}` is only a
  project-wide fallback stem.

## 3. Git and pull requests

```bash
git fetch --prune
node scripts/eng/next-plan-number.mjs            # the number; then the worktree straight away
git worktree add --no-track ../{{REPO_NAME}}-wtNNN -b plan/NNN_short_name origin/{{DEFAULT_BRANCH}}
# work, then commit by file name (never `git add -A`), always naming the worktree:
git -C ../{{REPO_NAME}}-wtNNN add <files>
git -C ../{{REPO_NAME}}-wtNNN commit -m "ABC-001: <what>"
git -C ../{{REPO_NAME}}-wtNNN push -u origin plan/NNN_short_name
gh pr create --draft --base {{DEFAULT_BRANCH}} --title "ABC-NNN: <what changes, for whom>" \
  --body-file <scratch>/pr_body.md
```

- Commits are authored as `{{GIT_USER_NAME}} <{{GIT_USER_EMAIL}}>`. Check with `git log -1 --format='%an <%ae>'`.
- The PR stays a **draft** until the verifier has passed at the final code commit and it is its turn in the queue.
- **Required checks:** {{REQUIRED_CI_CHECKS}}. They include a gate job that runs even when other jobs skip and is red
  when a required job was skipped or cancelled, because GitHub counts a skipped required check as passed.
- **One ready PR at a time.** The next draft is brought up to date with `{{DEFAULT_BRANCH}}` while still a draft,
  then marked ready, so each PR gets one full CI run against the branch it merges into.
- **Squash merge.** The PR title becomes the one commit on `{{DEFAULT_BRANCH}}`.
- The command guard (`.claude/hooks/guard-bash.mjs`) is a **backstop, not a guarantee**. For Bash and PowerShell
  commands, it reads options the way git does (`--har` is `--hard`) and applies Bash brace expansion. It blocks: `git
  stash` (except `list` / `show`); `git reset --hard`; `git clean -f` or `-i` (a dry run `-n` passes), and `git clean`
  when `clean.requireForce` is off; commands that throw away uncommitted changes — `git checkout -f`, `git checkout .`,
  `git checkout -p`, `git checkout -- <file>` and `git restore <file>` even on a clean file (ask the owner, or use the
  Edit tool), `git switch -f` / `--discard-changes`, `git checkout-index -f`, `git read-tree -u --reset` (`--ours` /
  `--theirs` on named conflict files is allowed); deleting or replacing an unmerged branch (`git branch -D`, `git branch
  -f` / `-M`, `git worktree add -B`, `git update-ref`, `git symbolic-ref`, a forced `git fetch` into it, a push into a
  repository on this machine such as `git push . :branch`), and moving, resetting or overwriting the default branch,
  spelled in any letter case (`git branch -f`, `git checkout -B`, `git update-ref`, a `git fetch` refspec into it);
  commit (`--amend` included), merge, cherry-pick, revert, am, rebase and a `git reset <commit>` on the default branch,
  a `git pull` of another branch or of a local repository into it, and a `filter-branch` / `filter-repo` that rewrites
  it; any push to the default branch, forced pushes included (a `--dry-run` push passes), a bare `git push` from a
  branch whose upstream is the default branch or while git config decides what it pushes (`-c remote.*`, a saved
  `remote.<r>.push` or `push.default matching`), `git send-pack`, and the git config that would send a later push there;
  `gh pr merge --admin` / `--auto`, and `gh api` calls that merge, move a branch, commit to the default branch or change
  protection; recursive deletes (`rm -rf`, `rimraf`, `Remove-Item -Recurse`, `rd /s`, `del /s`,
  `[IO.Directory]::Delete`, `find -delete`, a pipeline from a lister into `xargs rm` or `Remove-Item`) of a worktree, of
  a folder holding one (the main checkout included), of a worktree's `.git`, or of a worktree's `node_modules`, Windows
  8.3 short names such as `NODE_M~1` included (a `find` or `Get-ChildItem` narrowed to names such as `*.orig` passes,
  and so does a `$(mktemp -d)` folder). It checks the commands inside `bash -c`, a shell fed by a pipe or `<<<`,
  `source`, `trap`, `eval`, `Invoke-Expression`, `[scriptblock]::Create('…')`, `cmd /c`, `powershell` with or without
  `-Command`, a script run by its path (with the text the same command writes into it), `node -e` / `python -c` / `deno
  eval` text, launchers such as `sudo`, `env`, `npx`, `xargs`, `find -exec`, `watch`, `Start-Process`, `forfiles`, `pnpm
  -r exec`, the commands git itself runs (`rebase --exec`, an editor or pager set by `GIT_EDITOR` or `-c core.editor`,
  `-c diff.external`, a `difftool -x`), git run by a computed name (`"$(which git)"`, `& (Get-Command git)`), and
  aliases or functions defined in the same command. **Fail closed:** when it cannot know the branch, the directory or
  the command — a `cd` or branch switch joined by `;`, `||`, `|` or a newline, PowerShell's `Set-Location X; git
  commit`, a variable or computed path, `GIT_DIR` / `GIT_WORK_TREE`, a Git Bash mount path it cannot resolve with
  `cygpath`, a shell or `source` fed by a program it cannot see, a heredoc whose unquoted text holds `$` or a backtick,
  a git subcommand made at run time, git config it cannot read (`GIT_CONFIG_*`), a script the same command changes in a
  way it cannot follow or names by a wildcard (write a script in one command and run it in the next) — it blocks commits
  and the other branch-changing commands above, a push with no refspec, and recursive deletes. Use `git -C <literal
  path> …` and literal delete targets (in Bash, joining the steps with `&&` also works; in PowerShell use only `git -C
  <literal path>`). **Not covered** (the rules still apply): `git worktree remove --force`, `git rm -f`, history
  rewrites on a plan branch, other git plumbing, programs started from files the guard does not read (`npm run`, `make`,
  `node script.js`, git hooks), aliases, functions, git settings and environment variables from an earlier command or a
  shell profile, git config or hooks written straight into their files, code that assembles a git command from pieces,
  other `gh` commands, deletes of any other folder, deletes by other programs. The script's header is the full
  description of what it blocks and what it does not.
- **The guard refuses a call it cannot read:** broken input, a command that is not a text, commands nested more than
  five levels deep, and any call during an error of its own. Write the command more simply. If plain commands fail too,
  tell the owner. If the guard cannot run at all, Claude Code blocks every command, edit and MCP call until it is
  repaired.
- **The guard protects two groups of files,** in every copy of the project: the guard's own files (`.claude/hooks/`,
  `.claude/settings.json`, `.claude/settings.local.json`, `.codex/`) and the authority docs (everything in
  `docs/authority/`). It checks commands, the edit tools, MCP tools, and commands that a skill runs while it loads.
  - In the default and accept-edits modes it asks the owner on screen before each call that may change such a file.
  - In auto mode it asks about the authority docs and refuses a change of its own files.
  - In plan, don't-ask and bypass permissions mode, and in Codex, it refuses both.
  - It always refuses a call that names both groups (make two calls), a command that a skill runs while it loads, and
    every such call while a skill, agent or command file holds a `PermissionRequest` hook.
  - After a refusal of a ruled change because no question can be shown, prepare it in `.proposed/` and give the owner
    the line that starts `approve-change.mjs` (§4 below), or ask them to switch to the default mode or to
    make the change by hand. Only the owner types that line: never run or send it, and never repeat or work out its
    code; to write the line into a text, use the edit tool, not `echo`. Never look for another way, and never use a
    script file to get around the question.
  - Read these files with Read, `cat`, `grep`, `jq` or a script file. `node -e`, `python3 -c`, a checker such as
    `prettier --check` and an MCP tool count as a change, even when they only read.
  - **Not noticed:** a script or program that writes the file; a rename or a formatter run over all of `docs/`; a whole
    folder deleted, copied or unpacked over them. Leave `docs/authority/` out of every such run.
- A red required check blocks the merge. Fix the cause. Never bypass, weaken or remove branch protection, never
  `--admin`, never force-push `{{DEFAULT_BRANCH}}`.
- The orchestrator merges once the verifier passed and the checks are green, then tells the owner. No PR waits for
  an owner's "go" unless the plan says so.

## 4. What always needs the owner's explicit ruling

A plan existing, or a task being written in §6, is **not** approval. A ruling authorises exactly what it names and
nothing next to it. Before touching any of these, stop and send a decision brief (`decision-briefs`):

| Surface | Why |
|---|---|
| Prices, plan limits, quotas, anything a customer pays for or is limited by | Commercial decisions, not engineering ones |
| Any edit under `docs/authority/` (constitution, architecture, build sequence, registries) | Read-only law that outranks code; a ruling covers only the scoped edit it names. After the ruling the command guard still asks the owner on screen before each call that may change such a file |
| Creating, removing or rewording an invariant | Only the registry defines invariants (`invariants`) |
| Raising a bound or limit, or relaxing a check | Bounds are safety guarantees; flag a tight one, never raise it |
| Product forks: which feature next, which of several behaviours users get | Product direction is the owner's |
| Deleting or rewriting live data (drops, backfills, corrections) | Irreversible; the owner runs or approves it |
| Deprecations | A deprecation means full removal; scope and timing are the owner's |
| Reversing an earlier plan's decision to make a fix fit | Escalate the conflict instead |
| Weakening a security property (a permission check, secret handling, fail-closed behaviour, an audit record, the guard's own files: its script, its entries in `.claude/settings.json`, `.codex/`; a new entry in `scripts/eng/allowed_keys.json`, which lets a text pass that the check for well-known key formats takes for a leaked key: `drift-check` §6) | Never traded for convenience |

**A ruled change of the authority docs or the guard's own files,** in this order:

1. **The ruling.** For an authority doc it is the decision above. For the guard's own files, tell the owner what changes
   and why, and wait for their yes to this change.
2. **Make the change directly.** Where the client can ask, the owner answers with one click; in auto mode that covers
   the authority docs. The guard asks once per call. For one or two places edit the file: the owner sees the change in
   the question. For more, make one call:
   - Copy the files to your scratch folder and edit them there, for an authority doc the version, change log and
     sign-off log included.
   - Show the owner the difference: `git diff --no-index docs/authority/<file> <scratch>/<file>`.
   - Copy all of them back with one command that names only authority docs, or only the guard's own files:
     `cp <scratch>/<file> <scratch>/<file> docs/authority/` (in PowerShell with a comma between the files). In a plan
     the target is the folder in the plan's worktree. If a sub-agent's call is refused, the orchestrator runs it.
3. **Only after a refusal because no question can be shown,** prepare the change and hand out a line. A sub-agent leaves
   this to the main session.
   - Copy the files to `.proposed/` at the top of the project, or of the worktree the change is for, and edit them there.
     Each keeps its own path, with `dot-claude/` for `.claude/` and `dot-codex/` for `.codex/`, such as
     `.proposed/dot-claude/settings.json`. Files that belong together go in one set, both groups too. In a mode in which
     you may not write (plan, don't-ask, Codex read-only) ask for another mode.
   - Give the owner the first line, alone in a code block of its own, to type in the chat with the `!`. The path is that
     of the same project or worktree, absolute and with forward slashes, on Windows too, and in double quotes if it
     holds a space:

     ```
     ! node C:/shop/.claude/hooks/approve-change.mjs
     ```
4. **Then wait.** The script shows the owner the change and a second line with a code. You may be given a turn in between:
   do not repeat the code or work it out, and do not change `.proposed/`. Never run or send either line yourself, by
   keys or through a second client. If the owner says no, delete the prepared files.
5. **After the second line,** check the files with `git diff` and say what you found. In Codex the owner writes a word
   first, because the line alone starts no turn.

The script gives no code for a change that is too long to show, and it never deletes or moves a protected file. That
stays a question in the default mode, or the owner's own hand (Codex: with the clients closed). No other refusal of the
guard leads to these lines.

Escalate (never guess) when a task fails twice, a spec is ambiguous, new feature work appears, or a step would
touch the table above. Everything else: proceed without asking.

## 5. Records that outlive the pull request

- `docs/follow_ups.md` — decisions the owner still owes, and work truly impossible in the same PR because it needs
  the owner; nothing else. Engineering work you can do is done in the same PR, not ledgered. Entries: stable ID, source PR, date, what is owed, status. Never delete an entry;
  close it with `Resolved by: PR #N, date, note`.
- `docs/manual_smoke_check.md` — checks only a human can run (real devices, production sign-ins, dashboards). Each
  entry: ID, date, plan / PR, why it is deferred, the exact procedure copied in full, the acceptance criterion.
  Move to `## Completed` with a `Result:` line when done.
- `docs/operations/things_to_do_at_launch.md` — every decision made only because there are no users yet, and every
  step that must happen before launch. Same PR as the decision.
- `docs/gate-reports/plan-NNN/` — gate results and review history.

## Common mistakes

- **Executing a pre-written task that changes a price or limit.** A known failure: the change has to be reverted.
  Pre-written is not approved.
- **Next number by file count, or from one folder.** A skipped number makes the count wrong, and a parallel draft in
  another worktree is invisible; use the script.
- **Using the follow-up ledger as a to-do list.** A known failure: fixable work gets ledgered instead of done, and
  the owner ends up re-ordering every item by hand. Fix it in the PR.
- **"Small" authority edits.** Adding one error code to a registry is still an authority edit: get the ruling and
  quote it in the plan's §9.
- **Soft deprecation behind a flag.** A deprecation removes the old path completely.
