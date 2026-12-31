# AI setup guide

## Local Codex option

Choose the setup client with the owner before phase 1 and record the choice. For Codex CLI or Desktop read [CODEX_SETUP.md](CODEX_SETUP.md) in full now. Its client-specific steps supersede Claude-only checks below. Preserve all original interview, authority, approval and protection requirements. Use the Claude path by default.

You are the setup AI. This guide is written to you. Follow it phase by phase, in order, from phase 0. At the end of
setup the project has signed-off authority documents, an installed and tested engineering kit, a seeded memory, a
protected default branch with a proven CI pipeline, a ruled work order and its first reviewed plan.

Read this whole file before acting. Then read, whole: `engineering_template/README.md`,
`engineering_template/MANIFEST.md`, `engineering_template/global/GLOBAL_SETUP.md`. Other files are read in the
phase that needs them.

## How the phases map to the owner's nine steps

The owner follows the same nine steps in `HUMAN_GUIDE.md` and `infographic.html`. Use their names when you report.

| Phase | Owner's step | Who acts |
|---|---|---|
| 0 Ground rules | — | you |
| 1 Machine and accounts | 1 Check the machine and accounts | you check, owner installs |
| — | 2 Drop the folder in, paste the start prompt | owner (already done when you read this) |
| 2 Read what exists | 3 The AI reads what exists | you |
| 3 The interview | 4 Interview: fill the authority documents | owner answers |
| 4 Write, read back, sign off | 5 Read-back and sign-off | owner approves |
| 5 Install | 6 Install the operating system | you; owner decides on hooks |
| 6 Memory seed and global skills | 7 Seed memory and global skills | you, with the owner's yes |
| 7 The setup pull request and branch protection | 8 Protect the default branch | you open the draft; owner clicks |
| 8 Work order, merge, plan 001 | 9 Rule the work order, draft plan 001 | owner rules the order; you merge, then draft |
| 9 Finish | — | you |

**Paths.** `engineering_template/` is this folder at the project root. Until phase 5, every file that `install.mjs`
will copy is edited **in place** under `engineering_template/root/`: where `FILLING_PROTOCOL.md` or
`QUESTION_BANK.md` says `docs/authority/…`, `docs/INDEX.md`, `docs/follow_ups.md` or
`docs/operations/things_to_do_at_launch.md`, read `engineering_template/root/docs/…`. The installer then copies the
filled files. The three setup records are written at their final paths from the start: `setup_log.md`,
`interview_record.md` and `product_brief.md` in `docs/gate-reports/authority-setup/`.

---

## Choosing parts

Read this section in phase 0. The kit is four parts (`components.json`; `MANIFEST.md` lists their files). By default a
setup installs the first three and follows every phase. When the owner wants less, or already has something, ask which
of these fits, record the choice under "Decisions", and follow its path:

- **Everything** (the default): no option, every phase.
- **Some of the kit's own parts:** `--only <part>,<part>` or `--skip <part>` in phase 5 step 2.
- **"I already have rules documents":** the path below. There is no interview and nothing of theirs is rewritten.
- **"I already have rules documents and Claude, and only need Codex":** run
  `node engineering_template/install.mjs --list-components`, then follow the route of [CODEX_SETUP.md](CODEX_SETUP.md)
  that fits what it prints.
- **Adding a part to a project this kit already set up:** "Adding a part later" below.

| Part | Phases and steps it needs |
|---|---|
| Rules documents | 2.11, 3, 4, 5 |
| Claude Code kit | 5, 6, 7, 8, 9 |
| Live dashboard | 5, 9.5 |
| Codex | 1, 5, 6, 7 |

Phases 0 to 2 apply to every setup (2.11 only as the table says). A phase or step that serves only parts that were not
chosen is logged `skipped — part not chosen`. Without the dashboard, log step 9.5 that way and set memory's
**Dashboard:** line to `off`: its instructions stay in `CLAUDE.md` and the `orchestrator` skill and apply only when that
line says `on`.

`node engineering_template/install.mjs --list-components` prints each part, what it needs, and whether it is installed,
not installed, or older than this kit. `--show <path>` prints one file exactly as the installer would write it and
changes nothing.

### "I already have rules documents"

The owner's documents stay where they are, byte for byte, and become the read-only law. `FILLING_PROTOCOL.md` §0b holds
the rules and the format of the map. Follow the phases with these differences:

| Phase | Runs | Skipped or changed |
|---|---|---|
| 0, 1 | As written | — |
| 2 | Steps 1–10. Then ask the owner which folder holds their rules documents. Never propose one from a guess. It must be inside the project, hold only rules documents, and be named with ASCII letters, digits, `.`, `_` and `-`. Step 11 only as the survey's documents inventory (§8) of that folder, to propose each document's role and the order | The code survey (§1–§7, §9) |
| 3 | Only G-01, P-01, P-02, C-01, C-07, T-01 to T-03, L-05, O-06 and O-07, each as "what I found" for a yes or a correction. Draft the map `<folder>/authority_map.json`. Print each file the kit will add with `node engineering_template/install.mjs --show <folder>/<name> --keep-authority <folder>` and record its digest | The twelve-stage interview |
| 4 | One approval message (§0b). The owner's reply, word for word, and the digests go into the map's first `approvals` entry and under the setup log's "Decisions" | The shells, the read-back, the signing and the conformance gap list |
| 5 | Step 1 and step 2 with `--keep-authority <folder>`: `node engineering_template/install.mjs --keep-authority <folder>`, once, never with `--force`. Then as written. Fill the `CLAUDE.md` setup blocks from the kept documents, each block ending with a `Source:` line; where they are silent, send the owner a decision brief. Then check the added lists: `node scripts/eng/drift-check.mjs --strict` shows no finding under `registry-signoff` or `authority-map` (a WARN that the approval is not on the default branch yet is expected until the setup merges) | The rule for `docs/authority/*.new` and the moves to `docs/archive/` |
| 6 | As written | — |
| 7 | Step 3 also adds the folder by path: `git add -- <folder>` | — |
| 8 | Step 1 reads the document with the role `build_sequence`; without one, ask the owner for the order. In step 6 the verifier checks that the kept documents' digests equal the newest approval, that the map equals the message the owner approved, and that no kept file changed | "Authority documents equal the approved read-backs" |
| 9 | As written | — |

### Adding a part later

A part is added as a numbered plan in its own worktree, like any other work. `<kit>` is a fresh clone of the kit, made
as step 1 of "Updating an older install" says; the folder from the setup is not needed and may be gone.

1. `node <kit>/install.mjs --list-components`. Where it says "older than this kit", update the project first (below).
2. `node <kit>/install.mjs --only <part> --dry-run`, and read the list. A recorded kept folder is used
   without naming it again. The installer refuses a part that is already recorded.
3. The same command without `--dry-run`. Add its last line, exactly as printed, to the setup log's "Events", and commit
   `docs/gate-reports/authority-setup/kit_record.json` with the part.
4. Run that part's phases from the table above, then `node scripts/eng/drift-check.mjs --strict`.

Codex is added with `enable-codex.mjs` (`CODEX_SETUP.md`), never with `install.mjs`.

### Updating an older install

`install.mjs --update` brings a project to the kit's newest version and keeps the project's own changes. It works for
every project this kit set up, also from before the kit recorded its version. It replaces a file the project never
changed, and merges the kit's changes into one it did. Where the two disagree, the project's file stays as it is and the
merged text goes beside it as `<file>.new`. It never deletes, never commits, and never writes a rules document.

An update is a numbered plan on its own branch and worktree, like adding a part. Run it at the top of that worktree,
with everything committed, the plan file too: with uncommitted changes it refuses. The owner starts it with
`/update-ekit` (`$update-ekit` in Codex) or asks for it in words. A project whose kit is older than that command gets
it with its first update. The plan says that its merge waits for the owner's yes, because an update changes the rules
and checks the AI itself works by. Ask when the checks are green and the verifier has passed, while the pull request is
still a draft.

**First, the version and the mode.** `claude --version` must print 2.1.332 or later. In Claude Desktop ask the owner
to type `/status` instead: the app brings its own Claude Code. If it is older, ask the owner to update Claude Code,
and wait. Then ask the owner to use the default mode for steps 3 to 5: the command guard may ask them about step 3,
and in auto mode it refuses that step instead (step 3 has a second way).

1. **Get the kit.** `git clone <address>` into a scratch folder outside the project: this is `<kit>` below. The address
   stands in the setup log's Decisions, or is what `git -C <main checkout>/engineering_template remote get-url origin`
   prints when that folder has a `.git` of its own; otherwise ask the owner. Take it from nowhere else, because the
   kit's programs run on this machine. If the Decisions do not hold it yet, write it there with this plan, without a
   password or token that stands in it, or the name before it (the `git@` of an SSH address stays). Do not use or pull
   the `engineering_template/` folder from the setup: its filled files make git refuse. No `--depth`: the command needs
   the kit's history.
2. **Look, then update.** `node <kit>/install.mjs --update --dry-run` prints what would happen and writes nothing. Run
   it first in the main checkout, on the default branch, clean and pulled, before there is a plan. Where
   Codex is active and that pull would change `.codex/`, `.claude/`, `scripts/eng/` or `CLAUDE.md`, do not pull: give the
   owner the order of step 10 first. The project is current when it says `update: nothing to do`, or says
   `update: only the record differs` and gives no list but `deleted by the project, left out`. Where Codex is active, `node <kit>/enable-codex.mjs --upgrade --dry-run` must
   also print `0 change(s)`: the first command does not compare Codex's own files. If the project is current, make no
   plan and do only steps 8 to 10. Otherwise read the list, make the plan and, in its worktree, run
   `node <kit>/install.mjs --update`. If the run is stopped, or says "the update stopped at" a file, put right what it
   names and run the same command again. If it refuses, nothing was written; the message says what to do.
3. **Settle each `.new`,** `scripts/eng/drift-check.mjs.new` first. The list gives the reason beside each one. Choose the
   text between the marks (`<<<<<<< this project`, `||||||| kit before`, `=======`, `>>>>>>> kit now`) and take the
   marks out. A `.new` without marks has another reason, such as a key named twice: settle that one. Then move the
   `.new` over the original.
   **The guard and its settings go last, in one command.** A `.new` in `.claude/hooks/` is protected like the guard
   itself: copy it to your scratch folder and settle it there. Settle `.claude/settings.json.new` where it is. Tell the
   owner what the command changes and that a question about the guard's own files will appear. Then run, for example,
   `cp <scratch>/guard-bash.mjs .claude/hooks/guard-bash.mjs && rm .claude/hooks/guard-bash.mjs.new && mv
   .claude/settings.json.new .claude/settings.json`. That is one question. Leave out the part that has no `.new`.
   *The second way,* for auto mode and Codex, if the project had `.claude/hooks/approve-change.mjs` before this update:
   put the settled files in `.proposed/dot-claude/hooks/` and at `.proposed/dot-claude/settings.json` and give the owner
   the line to type (`change-control` §4). It also removes each `.new` beside a file it writes. If it says that the
   change is too long to show, use the default mode (Codex: the owner does it by hand, with the clients closed). The
   kit's files in `.codex/` do not go this way: step 7.
4. **Read `git diff`** of each replaced or merged file, look for text the project had removed on purpose (it comes back
   when the kit moved it), and take it out again. Go through every other list the command printed:
   - *to fill:* fill these tokens and `SETUP` blocks, as in phase 5.
   - *a role file with a new `model:` line:* `CLAUDE.md`, `.claude/skills/README.md`, the text of the role files and
     `summaryModel` in the dashboard's settings name the old model too, because the setup filled it in there. Make them
     agree. Where Claude Code is used, have the owner check with its `/model` that the new one is offered to them; if
     not, keep the old one everywhere. A project used only with Codex takes the kit's.
   - *deleted by the project*, *no longer in the kit:* nothing was done. Decide whether the project still needs the file.
     A file in both may have a new name in the kit: look for it under *created*, and delete it if the project wants none.
   - *the old version is a guess:* the project has no record of its version (or you named one with `--from`). More
     removed text can come back then. Take over each line listed as still different, or note in the plan why not.
   - *git status hides the change:* run the command printed there, or the file will be missing from your commit.
5. **Rules documents and records** are only named, and each change only once, so deal with it in this plan. See what the
   kit changed with `git -C <kit> diff <old commit> HEAD -- root/<file>`; the old commit is in the first lines of
   the output. Rules document: send the owner a decision brief, and change nothing without a ruling. If the kit changed
   only a `FILL` comment that the signed document no longer has, there is nothing to decide: tell them so in one line.
   Record, such as `docs/follow_ups.md`: take over a changed heading or rule and keep every entry.
6. **Check.** First the kit's own copy, because the project's may be the old one:
   `node <kit>/root/scripts/eng/drift-check.mjs --root . --strict`. Then `node scripts/eng/drift-check.mjs --strict`,
   `node scripts/eng/plan-lint.mjs` and `node .claude/hooks/guard-bash.mjs --self-test`. The check `kit-files` fails
   while a `.new` or a conflict mark is left. A kit script (`.mjs`) that the project changed gives only a warning: say in
   the plan why it differs.
7. **Commit** by file name, with `docs/gate-reports/authority-setup/kit_record.json`, the record of the version. Where
   Codex is active, only `codex-integrity` still fails now. Run `node <kit>/enable-codex.mjs --upgrade --dry-run`, then
   `--upgrade --apply`, commit that too, and check again. Both commits go into one pull request.
8. **Offer the standing rules the memory lacks.** The update never touches the AI's memory.
   - *Compare* the file names in `<kit>/memory_seed/` with those in this project's memory folder:
     `<kit>/memory_seed/README.md`, "Where the memory directory lives", for the main checkout. Codex uses the same folder
     and names it when it starts; bind nothing here. Leave out `README.md`, `MEMORY.md`,
     `user_profile.md`, `project_state.md`, and every name on the line "Kit rules the owner declined" in the memory's
     `MEMORY.md`. If this project has no memory folder on this machine, say so and leave it.
   - *Ask.* Give the owner one plain line for each missing rule. Say so when the memory already holds the same rule
     under another name, or one that disagrees, and that a no is noted in the memory so that you do not ask again.
   - *Add* only those they say yes to: copy the file, fill any `{{…}}` in it, and add its line from the seed's
     `MEMORY.md`. Put the ones they decline on one line at the end of the memory's `MEMORY.md`:
     `Kit rules the owner declined: <file>, <file> (<date>)`.
   - *Change nothing else there,* also when the kit has reworded a rule the memory holds.
9. **Check that GitHub stops a red pull request.** Without this, a red check does not stop a merge. Do it before you ask
   about the merge, and put a missing check in that same message; the merge does not wait for it. In a current project
   do it now.
   - *Only where* a workflow in `.github/workflows/` on the default branch has jobs named `CI gate` and `Drift Check`.
     Otherwise say so in one line and skip this step: a required check that never runs blocks every merge.
   - *Look* at the default branch. Both commands only read:
     `gh api repos/<owner>/<repo>/branches/<branch> --jq '.protection.required_status_checks.contexts'` (branch
     protection) and `gh api repos/<owner>/<repo>/rules/branches/<branch> --jq '[.[] |
     select(.type=="required_status_checks") | .parameters.required_status_checks[].context]'` (rulesets). Each of the two
     names must stand in one of the lists. If they do, say in one line that GitHub requires both, and go on.
   - *One is missing:* tell the owner which, and walk them through it with `<kit>/HUMAN_GUIDE.md`, "Branch protection
     (setup step 8)". If the branch already has a rule or ruleset, they open that one and add the check to it, and take
     nothing out. The clicks are theirs: the command guard stops you from changing this. When they say it is done, look
     again. Still missing: a ruleset must be "Active" and cover this branch. Look once more, then say what is missing
     and go on. GitHub's search box finds only checks that ran in the last seven days; one it does not find is there
     after the next pull request.
   - *GitHub does not offer it* (a private repository on GitHub Free: "Upgrade to GitHub Pro or make this repository
     public"), *or the owner does not want it:* say in one line that a red check does not stop a merge here, and go on.
   - *You cannot read one of the lists* (any other error): an error is not an empty list. Unless the other list holds
     both, say that you cannot see it, ask the owner to look, and go on.
10. Delete the clone once the verifier has passed and step 9 is done, or right after step 9 if there is no plan. After
   the merge the owner starts a new session, because `CLAUDE.md` and the skills load only at its start. The new hooks are live within seconds once the
   merge reaches the folder a session started in: tell the owner that from then on the guard asks before a change of its
   own files and of the authority docs, or refuses where it cannot ask. Where Codex is active, leave out the
   close-out's `git pull` in the main checkout, because it would change the hooks under a running client. Give the owner
   this order together with your question about the merge: after it, close every Codex client, run `git pull` in the main
   checkout, read the changed scripts, open Codex again and review `/hooks` before any work (`CODEX_SETUP.md`, "Phase 6
   and returning to work").

`--list-components` says "older than this kit" only when text that a new part needs is missing. It does not notice other
changes; `--update --dry-run` shows them all.

---

## Phase 0 — Ground rules

**Entry:** the owner pasted the start prompt (or the resume prompt).

**Do:**

1. These rules hold for the whole setup:
   - **Never download or install a tool** (a program, a package, an MCP server, a CLI, a global setting) without the
     owner's explicit yes for that exact install. Prefer telling the owner what to install and waiting.
   - **Never guess a value.** Read it from the repository, ask the owner, or write a marker (`[NEEDS CLARIFICATION: …]`
     or, for an accepted default, `[PROVISIONAL: …]`). An assumed answer is a defect.
   - **No secrets in files.** Never write a password, key, token or connection string into any file, log, pull request
     or message. Record the *name* of a setting, never its value. If the owner pastes a secret, do not repeat it;
     tell them to rotate it if it landed anywhere persistent.
   - **One batch at a time:** at most four questions per message, each as a mini decision brief (context, options,
     recommendation), in plain words. Wait for the answers. Read each answer back in one line next time.
   - **Save state after every phase** (and after every interview batch) in the setup log below.
   - **If usage is running short** (you are told so, or the session has been long), write the setup log's `Status`
     and `Next` first, then continue. Never start a step you cannot finish without saving first.
   - **Git:** during setup you own this checkout. You may create branches, commit and push as this guide says, but
     never `git stash`, `git reset --hard`, `git clean`, a force push, or any command on the owner's uncommitted work.
     If `git status` shows changes you did not make, stop and ask.
   - **Follow-ups are strict:** `docs/follow_ups.md` (before install: `engineering_template/root/docs/follow_ups.md`)
     holds only decisions the owner still owes (accepted `[PROVISIONAL: …]` defaults included) and work impossible
     without the owner. Anything you can do, do now. Human-only checks go to `docs/manual_smoke_check.md`; "for now,
     no users" decisions go to `docs/operations/things_to_do_at_launch.md`.
   - **Authority conflicts:** if the owner's answers contradict each other or the existing code, show both side by
     side and ask which stands. Never pick one silently.
2. Create (or, on resume, open) `docs/gate-reports/authority-setup/setup_log.md` with this shape:

```markdown
# Setup log — engineering template

Started: <date> · Project root: <absolute path> · Greenfield or existing: <…>

## Status
Current phase: <n> — <name> · Next step: <one line> · Waiting on the owner: <… or "nothing">

## Phases
| Phase | State (not started / in progress / done) | Exit check and result | Date |

## Values
| Token | Value | Source (detection or question id) | Confirmed by owner (yes/no) |

## Decisions outside the interview
<hooks on/off, CI runner, models, global skills, tool installs: each with the owner's words and date>

## Events (newest last)
- <date time> phase <n>: <what happened>
```

3. **On resume:** read the setup log, then the interview record. If a worktree `../<repo name>-wt001` exists (the
   setup pull request has merged and plan 001 is being drafted), the setup log in that worktree is the current one. Tell the owner in two or three sentences where
   setup stands, re-check the entry condition of the first unfinished step, and continue from there.

4. Read "Choosing parts" above. If the owner's first message names parts, or says that they already have rules documents
   or Claude, record which path applies.

**Ask the owner:** nothing yet, unless step 4 leaves open which path they mean.

**Exit check:** `docs/gate-reports/authority-setup/setup_log.md` exists with the five sections; Status says phase 1.

---

## Phase 1 — Machine and accounts

For Codex use Node 24 and the selected local client checks in CODEX_SETUP.md. No Claude account is required.

**Entry:** phase 0 done.

**Do:**

1. Read `engineering_template/global/GLOBAL_SETUP.md` whole. Run its phase 1 checks (Git Bash on Windows):
   `git --version`, `gh --version`, `gh auth status`, `node --version`, `claude --version`. Claude Code must be
   2.1.332 or later: an older one does not know all the settings that start the command guard. In Claude Desktop ask
   the owner to type `/status` instead: the app brings its own Claude Code, so `claude --version` may be missing or
   name another copy. The package manager's version, `gh repo view` and the git identity wait until phase 2, which
   finds out which apply. Nothing in this phase reads `CLAUDE.md` or the agent files: they are installed in phase 5.
2. **Repository and token, in this order** (`HUMAN_GUIDE.md` section 3). Ask whether the project is already on
   GitHub. If not, the **owner** creates the repository on github.com, empty (no README, `.gitignore` or licence),
   after choosing public or private (branch protection is not available for private repositories on GitHub Free);
   ask for its address. Never create the repository from the command line: the token cannot, and is made for one that
   exists. Then the owner makes the fine-grained token for that repository with the permissions GLOBAL_SETUP §2
   lists (Workflows: read and write is required) and an expiry they choose, and signs in interactively:
   `gh auth login` → GitHub.com → HTTPS → "Authenticate Git with your GitHub credentials?" Yes → "Paste an
   authentication token". Done when `gh auth status` shows the account. Never ask for the token in the chat.
3. After the owner's yes, run `gh auth setup-git`. Check: `git config --get-regexp 'credential.*github'` prints a
   helper line. Record the token's expiry date under "Decisions" (it becomes a `docs/follow_ups.md` entry in phase 3
   and a memory line in phase 6).
4. On Windows, check `git config --global core.longpaths`. If it is not `true`, ask before setting it (it changes a
   global setting).
5. Models: you know your own model id. Ask the owner to type `/model` in the session and tell you which models are
   listed. Propose the strongest listed as `{{MODEL_STRONG}}` and a cheaper capable one as `{{MODEL_CHEAP}}`.
   Ask whether the owner's organization has zero data retention: some of the strongest models are not available to it.
   If it has, propose the strongest one that is.
6. CI runner: explain GitHub-hosted (default, nothing to install) versus self-hosted (GLOBAL_SETUP §5) and record the
   choice.
7. Fill the phase 1 lines of the checklist at the end of GLOBAL_SETUP into the setup log.

**Ask the owner:** one batch: anything missing (what to install, where from, why); whether the project is on GitHub
yet (if not, the owner creates the empty repository, then the token, then signs in, as step 2 says); the yes for
`gh auth setup-git`; the token's expiry date; the long-paths setting if needed; the model choice; the CI runner. Optional helpers (GLOBAL_SETUP "Optional helpers") are offered here too, each with
what it buys; the default recommendation is "not now" unless the codebase is large.

**Exit check:** every phase 1 checklist line in the setup log reads OK; `gh auth status` shows the account;
`git config --get-regexp 'credential.*github'` prints a helper line; the model ids, the runner choice and the token's
expiry date are recorded under "Decisions".

---

## Phase 2 — Read what exists

**Entry:** phase 1 done.

**Do:**

1. Classify the project (read-only commands only):

| You find | Classification |
|---|---|
| No `.git`, no code files | Greenfield, no repository |
| `.git`, no remote or no commits | Greenfield, local repository |
| `.git` with commits, little or no code | Existing repository, early |
| `.git` with code | Existing project |

   Useful reads: `git rev-parse --is-inside-work-tree`, `git log --oneline -5`, `git remote -v`,
   `git symbolic-ref refs/remotes/origin/HEAD`, `gh repo view --json owner,name,defaultBranchRef,visibility`,
   `git ls-files | head -200`, and the file tree outside `engineering_template/`, `node_modules/` and `.git/`.
2. Answer the "Questions the AI answers itself" table at the top of
   `engineering_template/authority_interview/QUESTION_BANK.md` by reading the repository. Package manager from the
   lock file: `pnpm-lock.yaml` → pnpm, `package-lock.json` → npm, `yarn.lock` → yarn, `bun.lock`/`bun.lockb` → bun;
   for other languages the manifest's tool (`uv`, `poetry`, `cargo`, `go`, …). Commands from the manifest's scripts
   (`build`, `test`, `typecheck`/`tsc`, `lint`, an integration-test script). The database: its migrations folder
   (`db/migrations/`, `migrations/`, `prisma/migrations/`, `supabase/migrations/`, …), whether the migrations are
   plain `.sql` files or written for a framework (Prisma, Django, Rails, Alembic, Flyway, …), whether the tool keeps
   undo steps (`*.down.sql`, Flyway `U…__` files, goose or dbmate down sections), and any consolidated setup script
   (`db/setup.sql`, `schema.sql`, …) or schema dump (`structure.sql`, `schema.rb`). Never copy a value from an env
   file; record variable *names* only.
3. Note existing files the installer will collide with: `CLAUDE.md`, `.claude/`, `.github/workflows/`, `docs/`,
   `scripts/`. They will get `.new` siblings in phase 5; tell the owner now that nothing of theirs is overwritten.
4. Git identity: read `git config user.name` and `git config user.email`. The email must be one GitHub links to the
   owner's account (a verified address, or the account's GitHub noreply address), or commits show as unlinked.
5. Record every repository-derived value in the setup log's Values table: `{{REPO_OWNER}}`, `{{REPO_NAME}}`,
   `{{DEFAULT_BRANCH}}`, `{{GIT_USER_NAME}}`, `{{GIT_USER_EMAIL}}`, `{{PKG_MANAGER}}`, `{{INSTALL_CMD}}`,
   `{{BUILD_CMD}}`, `{{TEST_CMD}}`, `{{TYPECHECK_CMD}}`, `{{LINT_CMD}}`, `{{INTEGRATION_TEST_CMD}}`,
   `{{MIGRATIONS_DIR}}`, `{{DB_SETUP_SCRIPT}}`, `{{DB_SETUP_APPLY_CMD}}`, and drafts of `{{STACK_SUMMARY}}`,
   `{{DATABASE}}`, `{{HOSTING}}`. A command the project does not have yet is recorded as `none yet`; with no SQL
   database the three database values are `none` (phase 5 step 7).
6. Write the "Repository facts" note (plain list) for the first interview batch.
7. Keep this folder out of git: append the line `engineering_template/` to `.git/info/exclude` (local, never
   committed). Do this as soon as `.git` exists.
8. **No GitHub remote yet** (greenfield, or an existing local project that is not on GitHub), after the owner's yes
   (see below). The owner created the empty repository in phase 1; if not, ask now (`HUMAN_GUIDE.md` section 3).
   If there is no `.git`: `git init -b <default branch>`. If there are no commits: write a minimal `.gitignore` for
   the chosen stack and a one-line `README.md`; set the identity (`git config user.name "<name>"`,
   `git config user.email "<email>"`); `git add .gitignore README.md`; `git commit -m "Initial commit"`. Then
   `git remote add origin <the address the owner gave>` and, with the owner's yes, `git push -u origin <default
   branch>`. Never create the repository yourself. Do this now, before phase 5: once the hooks are installed, a commit or push on
   the default branch is blocked.
9. **Visibility and protection** (a decision brief): read the visibility (`gh repo view --json visibility`). Branch
   protection is not available for private repositories on GitHub Free. Options: (a) public — protection is free;
   (b) private on a paid plan; (c) private and unprotected — a launch-list entry "turn on branch protection" (before
   install: `engineering_template/root/docs/operations/things_to_do_at_launch.md`) and the command guard as the only
   backstop. Record the choice under "Decisions".
10. Fill the phase 2 lines of the GLOBAL_SETUP checklist into the setup log.
11. **Existing project only** (code or spec-like documents exist): run the as-built survey. Read
    `engineering_template/authority_interview/EXISTING_PROJECT_SURVEY.md` whole and follow it: read-only, no secret
    or env value copied, `file:line` for every finding, per-area sub-agents for a large codebase with a "Not read"
    list. Write `docs/gate-reports/authority-setup/as_built_survey.md`. Show the owner a short plain summary with the
    Repository facts: what was found, which existing documents look like authority and how you propose to handle each
    (asked one by one in phase 3), and the contradictions they will be asked to rule on.

**Ask the owner:** the Repository facts note for a yes or a correction; with no remote yet, the repository's address,
the default branch name (recommend `main`) and a yes to the first push; the visibility and protection choice (a, b
or c); the git identity.

**Exit check:** `git rev-parse --is-inside-work-tree` prints `true`; `gh repo view <owner>/<name> --json name`
prints the name; `git ls-remote --symref origin HEAD` names the default branch; the Values table has a row for every
token in step 5; `.git/info/exclude` contains `engineering_template/`; the protection choice is recorded; for an
existing project, `as_built_survey.md` exists with all ten sections (a section with nothing found says "none found")
and its "Not read" section filled.

---

## Phase 3 — The interview

**Entry:** phase 2 done; the owner confirmed the Repository facts.

**Do:**

1. Read `engineering_template/authority_interview/FILLING_PROTOCOL.md` whole and follow it from its §0. Read every
   shell in `engineering_template/root/docs/authority/` and `QUESTION_BANK.md` whole before the first question.
2. Ask the stages in this order, REQUIRED before LATER within each: 0 Governance · 1 Product and users · 2 The product
   contract and non-negotiables · 3 Data and its sensitivity · 4 Who may do what · 5 Scale and limits · 6 Money and
   plans · 7 AI features · 8 Integrations and outside apps · 9 Stack and hosting · 10 Release and launch posture ·
   11 Order of work. Skip what earlier answers rule out, recorded as `skipped — <reason>`. After stage 2, with O-01 and
   O-02 asked early, write the one-page product brief and get it approved before stage 3 (protocol §2a).
3. **Existing project:** follow protocol §0a. Confirm, don't ask: a question the survey or an existing document
   answers is shown as "what I found" with its source (`file:line` or document and section) for a yes or a
   correction, in the same batches of at most four. Facts about the code (architecture §3–§7, CI in §11) are drafted
   from the survey. Product law (constitution laws, invariants, limit values, build order) found in code or an old
   document is only proposed, marked with its source, and becomes law on the owner's yes. One decision brief per
   authority-like document: (a) adopt (its text carried into the shell verbatim), (b) merge (carried in and rewritten
   to fit; usually recommended), (c) archive (nothing carried). Record each choice in the setup log. Whatever the
   choice, the filled kit shell is what is read back, signed and installed; the content is carried into the shells
   now, every factual claim about the code carried in is checked against the survey or the code (one that cannot be
   checked becomes `[NEEDS CLARIFICATION: unverified claim from <doc>]`), and every original moves to
   `docs/archive/` in phase 5, after the install. Contradictions between documents, or between a document
   and the code, go to the owner as rulings; never pick one. Every filled section ends with its source tag
   (`Source: owner` / `Source: existing document: <name>` / `Source: code (<file:line>)`).
4. Record every answer first in `docs/gate-reports/authority-setup/interview_record.md` (the protocol's §0 columns),
   then fill the document sections it names (in place, under `engineering_template/root/docs/authority/`).
5. Answers that are not authority but working agreement — L-05 (how to report), O-06 (autonomy), O-07 (parallel work
   and cost) — go to the setup log under "Decisions" for phases 5 and 6.
6. "I don't know" follows protocol §3: offer the default with what it commits to; if accepted, mark it
   `[PROVISIONAL: …]` and add a `docs/follow_ups.md` entry (and a launch-list entry when it exists only because
   there are no users yet); if declined, a LATER question gets `[NEEDS CLARIFICATION: …]`, a REQUIRED one is asked
   again later and blocks sign-off.
7. Fill values as they arrive: `{{OWNER_NAME}}` (G-01), `{{PROJECT_NAME}}` (P-01), `{{PROJECT_ONE_LINE}}` (P-02),
   `{{PRODUCT_CONTRACT}}` (C-01), `{{CLASS_A_AREAS}}` (C-07), `{{STACK_SUMMARY}}` (T-01), `{{HOSTING}}` (T-02),
   `{{DATABASE}}` (T-03). `{{REQUIRED_CI_CHECKS}}` is not asked: it is always `Drift Check` and `CI gate`, the job
   names in `root/dot-github/workflows/ci.yml` ("Questions the AI answers itself"). Propose `{{TASK_ID_PREFIX}}`:
   2–4 capital letters from the project name.
8. Add the token's renewal (from phase 1) as an entry in `engineering_template/root/docs/follow_ups.md`: the date,
   and that only the owner can renew it.
9. Update the setup log after every batch (batch number, questions asked, Next).

**Ask the owner:** the question bank, in batches of at most four, as the protocol's mini briefs.

**Exit check:** in the interview record no REQUIRED row is `open`; every row is `answered`, `default-accepted`,
`later` or `skipped — <reason>`; the product brief is approved or recorded as skipped; the Values table has the
interview-derived tokens.

---

## Phase 4 — Write, read back and sign off the authority documents

**Entry:** phase 3 done.

**Do:**

1. Complete every document per protocol §4 (laws, invariants, bounds, error codes, variable sources, providers) and
   `engineering_template/root/docs/INDEX.md` (every path it names must exist after install).
2. Delete every example entry (`"_example": true`) from the registries, replace the two `"EXAMPLE — …"`
   descriptions in the `categories` object of `invariant_registry.json` with the project's own categories (or delete
   them), and delete the example text in the shells. A signed-off registry with an `EXAMPLE` value fails the drift
   check.
3. Run the protocol §5 consistency checklist; fix every miss.
4. Read back each document per protocol §6 (one screen, plain words, registries as tables). Corrections loop back.
5. Sign off per protocol §7: remove every FILL comment, including the `<!-- OPTIONAL. FILL …` ones (each optional
   section written or replaced by `Not applicable — <reason>`), the "How to fill this shell" comment at the top of
   each shell, and the README's sign-off-row comment (that row is replaced by the real rows); then the header block of each document, `"status": "signed_off"`, `"approved_by"`,
   `"approved_on"`, `"registry_version": "1.0"` in each registry; one row per document in the "Sign-off log" of
   `engineering_template/root/docs/authority/README.md` with the owner's approving words quoted; close the interview
   record with the date.
6. Tell the owner, once, that these documents are now read-only: a change later needs their explicit ruling, which
   then counts as the sign-off for exactly that change. Once the hooks are installed (phase 5), the command guard also
   asks the owner on screen before each call that may change one of them. A Yes there lets that one call run. It does
   not replace the ruling.
7. **Existing project: the conformance gap list** (protocol §7 step 4). Compare the survey with the signed documents
   and write `docs/gate-reports/authority-setup/conformance_gaps.md`: one row per gap — what the law says, what the
   code does, `file:line`, risk (A / B / C). Neither side wins by default: for each gap the owner rules "fix the code"
   (recorded in `conformance_gaps.md` only; phase 8 turns it into a plan) or "change the law" (a scoped ruling, applied now, before install, and
   logged in the Sign-off log; the owner re-confirms the changed section in its read-back). Check the invariant
   statuses: `active` only where an enforcement surface and a test already exist in the code; otherwise `planned`.

**Ask the owner:** one read-back per document; "approved" or what to change.

**Exit check** (from the project root, all four print nothing):

```bash
grep -rnE "<!--[^>]*FILL" engineering_template/root/docs/authority
grep -rn '"_example"' engineering_template/root/docs/authority
grep -rn 'EXAMPLE' engineering_template/root/docs/authority --include=*.json
grep -rnoE '\{\{[A-Z_]+\}\}' engineering_template/root/docs/authority
```

and this prints `signed_off 1.0 <owner> <date>` for every registry:

```bash
node -e "for (const f of process.argv.slice(1)) { const j = JSON.parse(require('fs').readFileSync(f, 'utf8')); console.log(f, j.status, j.registry_version, j.approved_by, j.approved_on); }" engineering_template/root/docs/authority/invariant_registry.json engineering_template/root/docs/authority/registries/*.json
```

The Sign-off log has one row per document. `[NEEDS CLARIFICATION: …]` markers may remain only on LATER questions.
Existing project: `conformance_gaps.md` exists and every gap carries the owner's choice (plan or law change).

---

## Phase 5 — Install

For Codex retain the base install and Claude defaults. After filling and merging use the additional Phase 5 steps in CODEX_SETUP.md. Close active clients first. Inspect hooks and restart the selected client.

**Entry:** phase 4 done; `git status` shows no changes you did not make.

**Before you start,** ask the owner to use the default mode of Claude Code for this whole phase. The hooks are live a few
seconds after `.claude/settings.json` holds them, without a restart: after step 2, or after step 3 when the project had a
settings file of its own. From then on the command guard asks the owner before each call that may change
the guard's own files (`.claude/hooks/`, `.claude/settings.json`) or the authority docs. In auto mode it refuses a change
of its own files, and in bypass permissions mode it refuses both. Tell the owner to expect at most these questions: one
for the settings (step 4), one for `docs/authority/` if the project already had files there (step 3), and one that they
answer with No (step 12). Before each one, say what the call does.

**Do:**

1. `node engineering_template/install.mjs --dry-run` (with the options of the chosen path, "Choosing parts"). Read the list: files to create, identical files skipped, and
   `.new` sidecars (an existing file with different content). Exit code 2 means a precondition failed (no `.git`,
   or run from the wrong folder); fix and repeat.
2. `node engineering_template/install.mjs`, **once**. After a successful run it prints an `installer-run:` line:
   add that exact line to the setup log (under "Events"). **Never re-run the installer** afterwards: the files are
   being filled, and a second run would only write `.new` copies of them. Once the setup log holds an
   `installer-run:` line the installer refuses to install the same parts again (exit 1, with a message) unless given
   `--force`. Never use `--force` in a setup. Used later on purpose, it overwrites the chosen parts' files with the
   template again; it refuses when one of them has uncommitted changes, so the old text stays in git, and it never
   touches a kept rules folder. With chosen parts or a kept folder the line starts with `installer-components:`; record
   it whole. The run also writes `docs/gate-reports/authority-setup/kit_record.json`: which version of the kit the
   project has. Commit it with the setup (phase 7) and never edit it; a later update and the drift check read it.
3. **Merge every `.new` file** into its original, then delete the `.new`. The owner's content is never lost:
   - `CLAUDE.md.new`: the template's text becomes `CLAUDE.md`; the owner's previous instructions are kept under a
     final section "Project-specific instructions (kept from before setup)". Where an old instruction contradicts a
     template rule, ask the owner which stands.
   - `.claude/settings.json.new`: merge the `env` and `hooks` keys into the existing JSON; keep every existing key. Do it
     in the `.new` file, with the values of step 4 filled in. Then move it over the original: that is the one edit of the
     settings. Do it **last** in this step: the guard starts with it.
   - `.github/workflows/ci.yml.new` beside an existing `ci.yml`: merge into one workflow, so that `CI gate` lists the
     project's existing heavy jobs in its `needs:` and checks each one's result. Another workflow file that runs the
     project's tests on pull requests: move its jobs into `ci.yml` under the gate (a check outside the gate does not
     block a merge; the drift check's `ci-gate` check warns on it), unless the owner rules it stays advisory.
   - `docs/authority/*.new` (the project already had a file at a kit authority path; the `.new` is the signed shell):
     for every choice (adopt, merge or archive), move the original to `docs/archive/<original name>`, then rename the
     `.new` into place. Never the reverse, and no `git mv` onto a kit path. Tell the owner first, then do all these moves
     in **one command** that names nothing else, so that they get one question: `mkdir -p docs/archive` on its own, then
     `mv docs/authority/<a> docs/archive/<a> && mv docs/authority/<a>.new docs/authority/<a> && …` for every file.
   - Moves recorded in phase 3: every original (adopted, merged or archived) goes to `docs/archive/<original name>`
     with a first line `Archived <date>: adopted into / merged into / replaced by <kit document>.`, and a pointer is
     left in `docs/INDEX.md`.
   - Any other file: merge by section; if unsure, ask.
   Exit for this step: `find . -name '*.new' -not -path './engineering_template/*' -not -path '*/node_modules/*'`
   prints nothing.
4. **Fill every token** in the installed files from the setup log's Values table, in two steps:
   - **One script file** in your scratch folder fills all tokens in `CLAUDE.md`, `.claude/`, `.github/` and `docs/`. Run it
     with `node <scratch>/fill.mjs`. It also fills `scripts/dashboard/config.example/settings.json`. It leaves out
     `.claude/hooks/`, `.claude/settings.json`, `docs/templates/` and `docs/authority/` (phase 4 filled those documents). Do not use `grep … | xargs sed -i` over `.claude`: the guard would
     ask about each such command.
   - **One edit of `.claude/settings.json`** sets all its values at once: `ENG_DEFAULT_BRANCH` and the three database values
     (step 7 says what they are; settle them now). Tell the owner first: the guard asks, because this file starts it.
     If step 3 already moved a merged settings file into place, this is done.

| Token | Meaning | Value comes from | Appears in (installed paths) |
|---|---|---|---|
| `{{PROJECT_NAME}}` | Product name | P-01 | `CLAUDE.md`, `docs/` (authority, INDEX, records, READMEs), skills, memory, `scripts/dashboard/config.example/settings.json` |
| `{{PROJECT_ONE_LINE}}` | One-sentence description | P-02 | `CLAUDE.md`, constitution |
| `{{PRODUCT_CONTRACT}}` | The one property never broken | C-01 | `CLAUDE.md`, constitution, glossary, `docs/templates/plan.md`, `change-control` |
| `{{CLASS_A_AREAS}}` | High-risk areas | C-07 | `CLAUDE.md`, authority docs, `docs/INDEX.md`, `docs/implementation/README.md`, plan template, `change-control`, `validation-and-qa` |
| `{{OWNER_NAME}}` | The person who rules | G-01 | `CLAUDE.md`, authority docs and registries, record files, READMEs, handoff template, memory |
| `{{REPO_OWNER}}`, `{{REPO_NAME}}` | GitHub owner and repository | detection | `CLAUDE.md`, architecture, skills |
| `{{DEFAULT_BRANCH}}` | Protected branch | detection | `CLAUDE.md`, `.claude/settings.json` (`ENG_DEFAULT_BRANCH`), `ci.yml`, skills, templates, `docs/plan_sequence.md` |
| `{{GIT_USER_NAME}}`, `{{GIT_USER_EMAIL}}` | Commit identity | detection, owner confirms | `CLAUDE.md`, builder brief template, `build-stage`, `change-control` |
| `{{PKG_MANAGER}}` | Package manager | detection | template only (`global/GLOBAL_SETUP.md`) |
| `{{INSTALL_CMD}}` | Install dependencies | detection | `CLAUDE.md`, `ci.yml` |
| `{{BUILD_CMD}}`, `{{TEST_CMD}}`, `{{TYPECHECK_CMD}}` | Gate commands | detection | `CLAUDE.md`, `ci.yml`, templates, skills |
| `{{LINT_CMD}}`, `{{INTEGRATION_TEST_CMD}}` | Lint and integration-test commands | detection | `CLAUDE.md`, `ci.yml` (the Lint step, the `integration-test` job), templates, skills |
| `{{MIGRATIONS_DIR}}`, `{{DB_SETUP_SCRIPT}}` | Migrations folder; the consolidated setup script CI builds its test database from | detection, phase 5 step 7 | `CLAUDE.md`, `.claude/settings.json` (`ENG_DB_MIGRATIONS_DIR`, `ENG_DB_SETUP_SCRIPT`), architecture §4, `migration-authoring`; the setup script also in `ci.yml` and `validation-and-qa` |
| `{{DB_SETUP_APPLY_CMD}}` | Applies the setup script to `$TEST_DATABASE_URL`, stopping at the first error | phase 5 step 7 | `CLAUDE.md`, `ci.yml`, `migration-authoring` |
| `{{DB_REQUIRE_RLS}}` | `yes`: every table has row-level security (drift check `db-rls-coverage`); `no` | T-03 (not asked), architecture §8 | `.claude/settings.json` (`ENG_DB_REQUIRE_RLS`) |
| `{{REQUIRED_CI_CHECKS}}` | Checks protection requires | fixed: `Drift Check` and `CI gate` (Questions the AI answers itself) | `CLAUDE.md`, architecture, build sequence, gate template, skills |
| `{{STACK_SUMMARY}}`, `{{HOSTING}}`, `{{DATABASE}}` | Stack, hosting, database | T-01, T-02, T-03 | `CLAUDE.md`, architecture, `docs/plan_sequence.md`, skills |
| `{{TASK_ID_PREFIX}}` | Project-wide fallback task stem | proposed in phase 3 | `CLAUDE.md`, plan template, `change-control` (remove where it reads oddly) |
| `{{MODEL_STRONG}}`, `{{MODEL_CHEAP}}` | Model ids | phase 1 | `CLAUDE.md` roles table, `.claude/agents/*.md`, `.claude/skills/README.md`; `{{MODEL_CHEAP}}` also `scripts/dashboard/config.example/settings.json` (the dashboard's summary model; a small, cheap model id is right here) |
| `{{TODAY}}` | A date | the date of writing | fill it everywhere except `docs/templates/` |

   **Leave every token in `docs/templates/`**: the templates are filled each time one is used (the installer lists
   them separately and the drift check skips that folder).

   Do **not** replace text in `scripts/eng/*.mjs`, `scripts/dashboard/*.mjs` or `.claude/hooks/*.mjs` (their `{{` mentions are code), and
   leave the literal `{{PLACEHOLDER}}` (the convention's name). A command the project lacks: delete its line in
   `CLAUDE.md` and its step in `ci.yml` (greenfield: see step 7).
   Check: `node scripts/eng/drift-check.mjs --strict` reports no `placeholders` finding (it scans `CLAUDE.md` and the
   text files under `.claude/`, `.github/` and `docs/`, except `docs/templates/` and the setup records). Belt and
   braces: `grep -rnoE '\{\{[A-Z_]+\}\}' CLAUDE.md docs .claude .github | grep -v -e '{{PLACEHOLDER}}' -e '^docs/templates/' -e '^docs/gate-reports/authority-setup/' -e '^\.claude/hooks/'`
   prints nothing.
5. **Fill every `<!-- SETUP:` block of `CLAUDE.md`** from the signed-off documents, then delete the comment:
   the header note; Registry Artifacts table and the generator/generated-directory lines (the paths architecture §3
   records; write "milestone 0 creates it" where nothing exists yet); Write-Path Law (constitution §6: the one module
   that may change canonical data); Provider table (architecture §6); Roles table (models); Test commands;
   Project-specific forbidden patterns (constitution §3 laws and the invariants); File Routing (architecture §3);
   Database Migration Workflow (fill paths, or delete the section when there is no database); Working agreement
   (L-05, O-06, O-07, in the owner's words). Never weaken a template rule while filling. Leave the line in the plan
   format section that *names* the `SETUP:` convention; it is documentation, not a block.
6. **Models:** in each `.claude/agents/*.md`, set the `model:` line (`implementer` → the cheaper id; the other seven
   → the strong id), replace the body tokens, and delete the `SETUP:` comment line. Replace `{{MODEL_STRONG}}` and
   `{{MODEL_CHEAP}}` everywhere else too (the roles table in `CLAUDE.md`, `.claude/skills/README.md`).
   Check: `grep -rn 'MODEL_STRONG\|MODEL_CHEAP' CLAUDE.md .claude` prints nothing;
   `grep -n '^model:' .claude/agents/*.md` shows the intended ids; `grep -rn 'SETUP' .claude/agents` and
   `grep -n '<!-- SETUP' CLAUDE.md` print nothing.
7. **CI file** (`.github/workflows/ci.yml`): set `node-version` (from `.nvmrc`, `.node-version`, `engines` or the
   current LTS); add the package manager step (`pnpm/action-setup@v4` before `actions/setup-node`, or a
   `corepack enable` step) when needed; for a non-Node stack add its setup step in `build-test` and keep Node for the
   drift-check job; `runs-on:` = the self-hosted label if one was chosen.
   - **Every test lane is in this file, under the gate.** The project's lint command is the Lint step (no linter:
     delete the step). Every other lane the project already runs (end to end, security, a second language's tests,
     …) becomes a step of `build-test` or a job of its own, and each new job goes into `ci-gate`'s `needs:` with its
     `<NAME>: ${{ needs.<job>.result }}` env line and its `require_success` line. Check that the test command fails
     when it finds no tests (remove `--passWithNoTests` or the like; a run that tested nothing is not green).
   - **Database settings** (the one edit of step 4 writes them). In `.claude/settings.json`, `ENG_DB_MIGRATIONS_DIR` and
     `ENG_DB_SETUP_SCRIPT` get the migrations folder and the setup script's path (`none` for both when there is no SQL
     database). `ENG_DB_REQUIRE_RLS` is `yes` when the database supports row-level security (PostgreSQL, Supabase), and always
     when clients can reach the database directly; `no` only for a database without it, or by the owner's ruling
     recorded in architecture §8. An existing project with `yes` whose tables lack it: the drift check fails each
     one; enabling it is a "fix the code" gap for the owner's ruling in phase 4, and until it is ruled and planned
     the value is `no` with that ruling pending in architecture §8. The
     `integration-test` job stays when there is a database: set the service image to the production major version,
     and `{{DB_SETUP_APPLY_CMD}}` to a command that applies the setup script to `$TEST_DATABASE_URL` and stops at the
     first error (PostgreSQL: `psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f <setup script>`).
   - **The setup script** (CLAUDE.md, Database Migration Workflow; `migration-authoring` §4):
     - new project, database chosen (T-03): create it with only the header (`Mirrors migrations: 0 (last: none)`)
       and create the empty migrations folder with a `.gitkeep`;
     - existing project with plain `.sql` migrations and no setup script: write it now from the migrations' end
       state, in the run-twice forms, with the header; the drift check's `db-setup-mirror` must pass, and the setup
       pull request's `Integration Tests` job (which applies it twice to an empty database) is its proof;
     - existing project whose schema a framework manages (Prisma, Django, Rails, Alembic, …): brief the owner
       (`decision-briefs`): (a) keep a consolidated SQL setup script as above, written and kept by hand in the
       run-twice forms, or (b) rule that the framework's build-from-empty replaces it: `ENG_DB_SETUP_SCRIPT` =
       `none`, `{{DB_SETUP_APPLY_CMD}}` = the framework's migrate command (it is safe to run twice), and the ruling
       dated in architecture §4. A schema dump the framework rewrites (Rails' `structure.sql`, a `pg_dump`) cannot
       be the setup script: it has no header line, its plain `CREATE` statements fail on a second run, and the next
       migrate overwrites any edit. (a) is open only when the migrations are SQL files (Prisma's `migration.sql`,
       Flyway, goose, dbmate, golang-migrate, plain `.sql`): the drift check reads `.sql` files only. Migrations
       written in code (Rails `.rb`, Django or Alembic `.py`) leave (b). Recommend (a) for SQL migrations;
     - no SQL database: delete the `integration-test` job and its three marked lines in `ci-gate`, unless the
       project's database (a document store, a key-value store) has integration tests, in which case keep the job
       with that database's service and drop only the build-from-setup-script step.
   - **Greenfield with no code yet:** make each build-test step that has no command yet
     `run: echo "no <build|type check|lint|tests> yet — plan 001 adds it"` (and the integration-test step `run: echo
     "no integration tests yet — plan 001 adds it"`), and put these tasks in plan 001: choose the test runner and
     record why in the plan's §4; add the first tests, each shown red then green; make the test command fail when it
     finds no tests; replace every placeholder step with the real command; show the CI run on the plan's final
     code commit printing a test count above zero. The drift check warns on each placeholder step (with `--strict`
     too, so phases 5 and 9 can end with `FAIL 0`) while no plan is `DONE`, and fails on it once one is: plan 001
     cannot close with a placeholder left.
   Delete the `SETUP` notes except the one at the drift-check step (it is acted on in phase 9); keep the rules comment.
   Check: `grep -nE '\{\{[A-Z_]+\}\}' .github/workflows/ci.yml` prints nothing; `grep -n SETUP
   .github/workflows/ci.yml` shows only the drift-check note; `node scripts/eng/drift-check.mjs` shows
   `PASS ci-gate` (or WARN for greenfield placeholder steps only) and `PASS db-setup-mirror` (or the WARN of an
   owner-ruled `none`).
8. **`.gitignore`:** the installer appended the lines of `engineering_template/root/gitignore.append.txt` that were
   missing (`.claude/settings.local.json`, `.project-map/`, `.proposed/`, `engineering_template/`). Check: `grep -xF
   -e '.claude/settings.local.json' -e '.project-map/' -e '.proposed/' -e 'engineering_template/' .gitignore` prints all
   four lines, each once.
9. **Hooks.** Explain to the owner what they do. The command guard (`.claude/hooks/guard-bash.mjs`) is a **backstop, not a
   guarantee**. For Bash and PowerShell commands: It reads options the way git does (`--har` is `--hard`) and
   applies Bash brace expansion. It blocks: `git stash` (except `list` / `show`); `git reset --hard`; `git clean -f` or
   `-i` (a dry run `-n` passes), and `git clean` when `clean.requireForce` is off; commands that throw away uncommitted
   changes — `git checkout -f`, `git checkout .`, `git checkout -p`, `git checkout -- <file>` and `git restore <file>`
   even on a clean file (ask the owner, or use the Edit tool), `git switch -f` / `--discard-changes`, `git
   checkout-index -f`, `git read-tree -u --reset` (`--ours` / `--theirs` on named conflict files is allowed); deleting
   or replacing an unmerged branch (`git branch -D`, `git branch -f` / `-M`, `git worktree add -B`, `git update-ref`,
   `git symbolic-ref`, a forced `git fetch` into it, a push into a repository on this machine such as `git push .
   :branch`), and moving, resetting or overwriting the default branch, spelled in any letter case (`git branch -f`, `git
   checkout -B`, `git update-ref`, a `git fetch` refspec into it); commit (`--amend` included), merge, cherry-pick,
   revert, am, rebase and a `git reset <commit>` on the default branch, a `git pull` of another branch or of a local
   repository into it, and a `filter-branch` / `filter-repo` that rewrites it; any push to the default branch, forced
   pushes included (a `--dry-run` push passes), a bare `git push` from a branch whose upstream is the default branch or
   while git config decides what it pushes (`-c remote.*`, a saved `remote.<r>.push` or `push.default matching`), `git
   send-pack`, and the git config that would send a later push there; `gh pr merge --admin` / `--auto`, and `gh api`
   calls that merge, move a branch, commit to the default branch or change protection; recursive deletes (`rm -rf`,
   `rimraf`, `Remove-Item -Recurse`, `rd /s`, `del /s`, `[IO.Directory]::Delete`, `find -delete`, a pipeline from a
   lister into `xargs rm` or `Remove-Item`) of a worktree, of a folder holding one (the main checkout included), of a
   worktree's `.git`, or of a worktree's `node_modules`, Windows 8.3 short names such as `NODE_M~1` included (a `find`
   or `Get-ChildItem` narrowed to names such as `*.orig` passes, and so does a `$(mktemp -d)` folder). It checks the
   commands inside `bash -c`, a shell fed by a pipe or `<<<`, `source`, `trap`, `eval`, `Invoke-Expression`,
   `[scriptblock]::Create('…')`, `cmd /c`, `powershell` with or without `-Command`, a script run by its path (with the
   text the same command writes into it), `node -e` / `python -c` / `deno eval` text, launchers such as `sudo`, `env`,
   `npx`, `xargs`, `find -exec`, `watch`, `Start-Process`, `forfiles`, `pnpm -r exec`, the commands git itself runs
   (`rebase --exec`, an editor or pager set by `GIT_EDITOR` or `-c core.editor`, `-c diff.external`, a `difftool -x`),
   git run by a computed name (`"$(which git)"`, `& (Get-Command git)`), and aliases or functions defined in the same
   command. **Fail closed:** when it cannot know the branch, the directory or the command — a `cd` or branch switch
   joined by `;`, `||`, `|` or a newline, PowerShell's `Set-Location X; git commit`, a variable or computed path,
   `GIT_DIR` / `GIT_WORK_TREE`, a Git Bash mount path it cannot resolve with `cygpath`, a shell or `source` fed by a
   program it cannot see, a heredoc whose unquoted text holds `$` or a backtick, a git subcommand made at run time, git
   config it cannot read (`GIT_CONFIG_*`), a script the same command changes in a way it cannot follow or names by a
   wildcard (write a script in one command and run it in the next) — it blocks commits and the other branch-changing
   commands above, a push with no refspec, and recursive deletes. Use `git -C <literal path> …` and literal delete
   targets (in Bash, joining the steps with `&&` also works; in PowerShell use only `git -C <literal path>`). **Not
   covered** (the rules still apply): `git worktree remove --force`, `git rm -f`, history rewrites on a plan branch,
   other git plumbing, programs started from files the guard does not read (`npm run`, `make`, `node script.js`, git
   hooks), aliases, functions, git settings and environment variables from an earlier command or a shell profile, git
   config or hooks written straight into their files, code that assembles a git command from pieces, other `gh`
   commands, deletes of any other folder, deletes by other programs. The script's header is the full description of what
   it blocks and what it does not. What it lets through is still bound by `CLAUDE.md`.

   **A call it cannot read is refused:** broken input, a command that is not a text, commands nested more than five levels
   deep, and any call during an error of the guard itself. If the guard cannot run at all, for example because Node is
   missing, Claude Code blocks every command, edit and MCP call until it is repaired (`HUMAN_GUIDE.md` section 11).

   **It protects two groups of files,** in every copy of the project: **the guard's own files** (`.claude/hooks/`,
   `.claude/settings.json`, `.claude/settings.local.json`, `.codex/`) and **the authority docs** (everything in
   `docs/authority/`, or in the folder the owner keeps). It looks at commands, at Edit, Write and NotebookEdit, at MCP
   tools, and at commands that a skill runs while it loads. What happens with a call that may change one of these files:

   | Claude Code's mode | The guard's own files | The authority docs |
   |---|---|---|
   | Default, accept edits | asks the owner | asks the owner |
   | Auto | refuses | asks the owner |
   | Plan, don't ask, bypass permissions | refuses | refuses |

   A call that names both groups is refused in every mode: make two calls. A command that a skill runs while it loads is
   refused too, because it cannot ask. So is every such call while a skill, agent or command file holds a
   `PermissionRequest` hook, which would answer for the owner. After a refusal ask the owner to switch to the default mode
   or to make the change by hand. Never look for another way.

   **Where no question can be shown, the owner can type two lines instead.** After their ruling the AI prepares the change
   in `.proposed/` and gives them the first line, `! node <project>/.claude/hooks/approve-change.mjs`. That script shows
   the change and a second line with a code, and the second line makes exactly that change (`change-control` §4;
   `HUMAN_GUIDE.md` section 11). The guard refuses both lines to the AI. During the setup, use the default mode.

   **It asks too often rather than too seldom.** `node -e`, `python3 -c`, a checker such as `prettier --check` and an MCP
   tool are asked about even when they only read. Read these files with Read, `cat`, `grep`, `jq` or a script file.

   **What it does not notice:** a script or program that writes the file; a rename or a formatter run over all of `docs/`
   (leave `docs/authority/` out of it); a whole folder deleted, copied or unpacked over them. Such a change shows in
   `git status` and `git diff`. The guard cannot tell whether a change equals the owner's ruling: the pre-merge verifier
   compares the two.

   `session-start` names memory's
   `project_state.md` as START HERE, gives the newest handoff in this checkout (or a neutral line saying it has none),
   and lists handoffs that exist only on local `plan/*` branches, each with the `git show` command that prints it.
   Recommend enabling them.
   - If the owner says no: remove the `hooks` key from `.claude/settings.json` (keep `env`) and record it. The guard asks
     about this edit too; the owner answers Yes. Without the hooks nothing asks or refuses.
   - If yes: run `node .claude/hooks/guard-bash.mjs --self-test` (expect `guard-bash self-test: N/N passed`, exit 0)
     and `echo '{}' | node .claude/hooks/session-start.mjs` (expect one JSON object). Read `.claude/settings.json` and
     check that `ENG_DEFAULT_BRANCH` holds the default branch (if it were left unset the guard would fall back to
     `origin/HEAD`, then `main`). Step 12 shows whether the file is valid: with a broken one no hook runs. Both hooks are
     registered in the documented exec form,
     `{"type":"command","command":"node","args":["${CLAUDE_PROJECT_DIR}/.claude/hooks/<name>.mjs"]}`. The guard stands
     there three times: PreToolUse with `"matcher": "Bash|PowerShell"`, PreToolUse with `"matcher": "^(Edit|Write|NotebookEdit|mcp__.*)$"`,
     and PreSkillShellCommand with `"matcher": "Bash|PowerShell"`. Each has `"timeout": 60` and `"onFailure": "block"`,
     which blocks the call when the guard cannot run. SessionStart has no matcher. Keep that form.
10. Run `node scripts/eng/drift-check.mjs --strict` and `node scripts/eng/plan-lint.mjs`. Fix every FAIL.
    **A FAIL of `leaked-keys` in an existing project** means that a file of the project holds a key. Follow the
    `drift-check` skill, §6, and never repeat the key. It counts as leaked when it was ever pushed: the owner revokes it at
    its provider. Tell them first that a product which uses the key stops working until it has the new one, so that they
    choose the moment. Taking the key out changes product code: do it in its own commit on the setup branch when the
    change is small. Otherwise the owner may allow the revoked key with an entry in `scripts/eng/allowed_keys.json`, and
    the fix goes into an early plan (phase 8). The check finds only well-known key formats, and it does not read the
    commits the default branch already has. So tell the owner that a pass does not prove that no key ever leaked.
11. Save the setup log, then ask the owner to **restart the session**: close Claude Code, open it again in the project
    root, paste the resume prompt from `START_PROMPT.md`. `CLAUDE.md` is read at session start, and the session-start
    hook runs only then. The command guard needs no restart: it has been live since the installation.
12. **In the new session**, if hooks are enabled, prove the guard fires on a command that would be harmless if it
    were not blocked. Through the Bash tool, make a throwaway repository in the scratch directory and try a stash
    there: `mkdir -p <scratch>/hooktest && cd <scratch>/hooktest && git init -q && git stash`. Expected: the tool
    refuses with a message starting `guard-bash: "git stash" is blocked`. Also confirm the session-start context
    appeared (the session's first context points at memory's `project_state.md`). If the stash ran instead
    (git says "You do not have the initial commit yet" or similar), the hook did not fire: ask the owner to type
    `/hooks` and say what is listed, and check that `node` is on the PATH Claude Code uses. Only as a fallback, if the
    hook still does not fire with the documented exec form (`"command": "node", "args":
    ["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard-bash.mjs"]`), rewrite each hook as one string,
    `"command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-bash.mjs\""` (same for `session-start.mjs`), restart
    and repeat. Keep `"timeout": 60, "onFailure": "block"` beside each of the guard's three entries, and make it one edit.
    Delete `<scratch>/hooktest`.
    **Then prove the question.** Tell the owner that a question will appear and that they should answer **No**. In the
    default mode write the file `.claude/hooks/probe.txt` with the Write tool. Expected: a question about this file, and
    after No the file does not exist. The question may carry Claude Code's own words instead of the guard's. If the file
    was written without a question, stop and find out why, as above. Record both results and the form that worked.

**Ask the owner:** the default mode; `.new` merges where their content and the template disagree; hooks on or off; the
guard's questions, each announced; the restart.

**Exit check:** `node scripts/eng/drift-check.mjs --strict` ends with `FAIL 0`; `node scripts/eng/plan-lint.mjs`
exits 0; the token, SETUP and `.new` checks above print nothing; the hook result is recorded.

---

## Phase 6 — Memory seed and global skills

Use the Codex binding procedure in memory_seed/README.md with consent. Verify explicit whole-file reads.

**Entry:** phase 5 done, in the restarted session.

**Do:**

1. Read `engineering_template/memory_seed/README.md` whole. Find the memory directory Claude Code created for
   **this** project's main checkout: list `~/.claude/projects/` and pick the directory whose name is this project's
   absolute path with every non-alphanumeric character replaced by `-` (verify; do not assume the rule). Use
   `memory/` inside it.
2. Copy every file of `engineering_template/memory_seed/` except `README.md` into it. If files already exist, copy
   only the missing ones and merge the index lines into the existing `MEMORY.md`.
3. Replace `{{PROJECT_NAME}}` and `{{OWNER_NAME}}`; fill the `SETUP:` blocks of `user_profile.md` (time zone, how the
   owner wants updates — L-05, availability) and `project_state.md` (default branch tip, no active plan yet); delete
   the comments. Write the working agreement (O-06, O-07, L-05) as one feedback file with an index line. Put the
   token's renewal date under "Waiting on the owner" in `project_state.md`.
4. Global skills: only `codebase-memory`, only if its MCP server is installed (phase 1). With the owner's yes, copy
   `engineering_template/global/skills/codebase-memory/` to `~/.claude/skills/codebase-memory/` verbatim (a third-party
   file: do not edit it); never overwrite an
   existing one silently.

**Ask the owner:** a yes to write into the AI's memory folder (outside the project) and, if relevant, the global
skill.

**Exit check:** the memory directory holds every seed file; `grep -l -e '{{' -e 'SETUP' <memory dir>/*.md` prints
nothing; `MEMORY.md` lists every file; the global-skill decision is recorded.

---

## Phase 7 — The setup pull request and branch protection

For an enabled project include the reviewed inventory paths in CODEX_SETUP.md at step 3. Verify tracked files in a fresh clone.

**Entry:** phase 6 done; `gh auth status` shows the account.

The setup itself is the first pull request and goes through the same pipeline as every later change: a branch, a
draft pull request, CI, the pre-merge verifier, the close-out guard, a squash merge. That proves the pipeline. This
phase opens the draft and gets the default branch protected; phase 8 adds the work order and the first handoff to it
and merges it.

**Do:**

1. `git status`. Only files you made may be changed. Create the branch: `git switch -c setup/engineering_model`.
   (Setup is the one time work happens in the main checkout; from plan 001 on, builders use worktrees.)
2. **The interview record and the product brief.** If the repository is public (`gh repo view --json visibility`), ask
   the owner before committing `interview_record.md` and `product_brief.md` (both in
   `docs/gate-reports/authority-setup/`): (a) keep them out of the repository (add both paths as lines to `.gitignore`;
   they stay on this machine), or (b) commit them with sensitive answers (budget, pricing, legal matters, anything a
   client told the owner) left out. On a private repository, tell the owner they are committed.
3. Check the identity (`git config user.name`, `git config user.email`). Add only setup files, by path:
   `git add CLAUDE.md .claude/agents .claude/skills .claude/hooks .claude/settings.json .github scripts/eng .gitignore`
   plus each `docs/` file the installer created or you wrote (list them from `git status --porcelain`), the setup log
   included. Never add `engineering_template/` or `.claude/settings.local.json`. Commit:
   `SETUP-001: install the engineering model`.
4. `node scripts/eng/closeout-guard.mjs --may-push .` (exit 0), then `git push -u origin setup/engineering_model`.
5. Load `pr-diagram`; write the body from `.github/pull_request_template.md` with a Mermaid diagram of what was
   installed. `gh pr create --draft --base <default branch> --title "SETUP-001: Install the engineering model" --body-file <scratch>/body.md`.
6. `gh pr checks <N>`: `Drift Check` passes; `CI gate` is red because the pull request is a draft (expected). Both
   check names now exist on GitHub.
7. **Branch protection (the owner's step)**, per the phase 2 choice. With (a) or (b): give the owner the click path
   from `HUMAN_GUIDE.md` ("Things only you can do"): pull request required; required checks `Drift Check` and
   `CI gate` (never `Build and Test`: a skipped job counts as passed); up to date before merging; no force push; no
   deletion; no bypassing, also not for the owner; squash merging allowed; head branches deleted automatically. With
   (c): branch protection is not available for private repositories on GitHub Free; confirm the launch-list entry
   exists and continue.
8. Verify. The branch is protected when one of the two kinds of rule passes whole. An error, an empty answer or a missing
   item counts as not protected.
   - *Ruleset:* `gh api repos/<owner>/<repo>/rules/branches/<default branch> --jq '.[] | [.type, .ruleset_id, ([.parameters.required_status_checks[]?.context] | join(","))] | @tsv'`
     lists `pull_request`, `non_fast_forward`, and `required_status_checks` with `CI gate`. For every number it shows,
     `gh api repos/<owner>/<repo>/rulesets/<number> --jq .current_user_can_bypass` prints `never`.
   - *Older kind (branch protection rule):* `gh api repos/<owner>/<repo>/branches/<default branch>/protection --jq '[(.required_status_checks.contexts | index("CI gate")) != null, (.required_pull_request_reviews | . != null and ([.bypass_pull_request_allowances[]?[]?] == [])), .enforce_admins.enabled, .allow_force_pushes.enabled == false]'`
     prints `[true,true,true,true]`: the check, no direct push, no bypass, no force push. A 403 here means that the
     token cannot read it: ask the owner to confirm these four points.
   - *Something is missing:* tell the owner which item, and walk them through that click. If only `Drift Check` is not
     named, tell them and go on: `CI gate` is red when Drift Check is.

**Ask the owner:** the interview-record choice on a public repository; set branch protection (with the click path);
tell you when done.

**Exit check:** the draft pull request is open with `Drift Check` green; one kind of rule passed step 8 whole (or the owner
confirmed its four points), or choice (c) is recorded with its launch-list entry.

---

## Phase 8 — Work order, merge, plan 001

**Entry:** phase 7 done; the setup pull request is a draft.

The ruled work order, the setup log and the first handoff are written **before** the setup pull request is marked
ready, so they merge with it and the next session finds them on the default branch. Plan 001 is drafted only after
that merge, in its own worktree.

**Do:**

1. From `docs/authority/build_sequence.md` §2–§5, list the plans that milestone 0 (authority freeze: registry loader
   or code generator, drift-check extensions, CI with real commands, the test runner and first tests, the database
   setup script and its integration job when there is a database) and milestone 1 (the first showable version)
   need. One area per plan, at most 30 tasks, one pull request each; Class A where a plan touches
   `{{CLASS_A_AREAS}}` or the product contract. Existing project: every gap in `conformance_gaps.md` that the owner
   ruled "fix the code" goes into an early plan (grouped by area, risk A gaps first), and `docs/plan_sequence.md`
   names, for each `planned` invariant, the plan that will make it active (the registry is not edited for it).
2. Brief the owner with the proposed order (`decision-briefs` skill) and wait for the ruling.
3. On the setup branch (still the main checkout): write the ruling into `docs/plan_sequence.md` (current wave, next
   waves, the ruling verbatim with its date).
4. The first handoff: `git fetch --prune`, then `node scripts/eng/next-plan-number.mjs --kind handoff` (prints `001`). Write
   `docs/handoff/001_after_setup.md` from `docs/templates/handoff.md` (`handoff` skill): the setup pull request about
   to merge, the ruled order, what waits on the owner, and the first thing the next session does (draft plan 001, or
   continue its review). Update memory's `project_state.md` to name it (the absolute path of the main checkout's
   copy until the merge).
5. Setup log: phases 0–7 done with their exit results; phase 8 "work order ruled; setup pull request merging; next:
   draft plan 001". Commit the three files on the setup branch; `closeout-guard.mjs --may-push .`; push.
6. Pre-merge verifier at this final code commit: spawn the `reviewer` agent with the `pre-merge-verifier` skill on the
   diff. Scope: no token, FILL or SETUP block left (except the drift-check note in `ci.yml`); authority documents
   equal the approved read-backs; no secret; the CI file and settings are valid; nothing of the owner's lost in a
   merge; the work order equals the ruling. Fix every finding as a new commit; narrow re-check.
7. Full CI on the draft's final code commit: `gh workflow run ci.yml --ref setup/engineering_model`, then
   `gh run list --workflow ci.yml --branch setup/engineering_model --limit 1` and `gh run watch <run-id>`:
   `Drift Check`, `Build and Test`, `Integration Tests` (when kept) and `CI gate` green. A failure is diagnosed
   (`debugging-playbook`), fixed and verified; never re-run blindly. GitHub runs a `workflow_dispatch` only when the
   workflow file with that trigger is already on the default branch, so for the setup pull request the dispatch may
   be refused (HTTP 404 / 422: a
   new repository has no `ci.yml` on the default branch yet; an existing project's `ci.yml` there may lack the
   trigger). Then record it in the setup log; for this one pull request the ready run at the final code commit (step 8)
   is the full run. From the next pull request on, the dispatch step applies.
8. Wait until the draft run that the last push started has ended (`gh run list --branch setup/engineering_model
   --limit 4`). `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>` (exit 0), then `gh pr ready <N>`.
   `gh pr checks <N> --watch`: `Drift Check`, `Build and Test`, `Integration Tests` (when kept) and `CI gate` must
   succeed. A real failure: `gh pr
   ready <N> --undo`, fix, verify, and repeat from step 6.
9. `node scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>`, then `gh pr merge <N> --squash --delete-branch`,
   `git switch <default branch>`, `git pull`. Update `project_state.md`: the handoff is now
   `docs/handoff/001_after_setup.md` on the default branch. Tell the owner in two plain sentences.
10. Plan 001: `git fetch --prune`; `node scripts/eng/next-plan-number.mjs` (prints `001`); straight after, create the
    worktree `git worktree add --no-track ../<repo name>-wt001 -b plan/001_<short_name> origin/<default branch>`.
    From now on every edit happens in that worktree, never in the main checkout; run git there with `git -C <absolute
    worktree path> …` (or, in Bash only, `cd <worktree> && git …` in one command), never a `cd` on one line and `git
    commit` on the next, which the guard blocks; the setup log continues in its copy of
    `docs/gate-reports/authority-setup/setup_log.md` (it rides plan 001's pull request).
11. Spawn the `planner` (skills `plan-authoring`, `change-control`, `spec-extraction` when a spec exists) to draft
    `docs/plans/001_<name>.md` in that worktree from `docs/templates/plan.md`, status PROPOSED. Draft at most the
    next two more the same way, each in its own worktree with its number from the script, if the owner chose
    parallel work (O-07).
12. `node scripts/eng/plan-lint.mjs --root ../<repo name>-wt001` — exit 0.
13. Design review round 1 (`design-review` skill): spawn `design-reviewer` and `reviewer` side by side; findings to
    `docs/gate-reports/plan-001/design-rounds/`; the planner revises; one fix-check; table in
    `docs/gate-reports/plan-001/review-history.md`. A second round only if the first found a blocker or a major,
    run and recorded the same way. Questions only the owner can answer go out as decision briefs; markers stay until
    ruled.
14. Commit in the worktree after each step; `closeout-guard.mjs --may-push ../<repo name>-wt001`; push the branch
    (no pull request yet: a branch with no pull request costs no CI).

**Ask the owner:** the work order; any decision briefs the review raised.

**Exit check:** `gh pr view <N> --json state --jq .state` prints `MERGED`; on the default branch,
`docs/plan_sequence.md` carries the dated ruling and `docs/handoff/001_after_setup.md` exists; `git status` in the
main checkout is clean apart from `engineering_template/`; in the worktree, plan-lint exits 0 and `review-history.md`
holds round 1 — and round 2 when round 1 found a blocker or a major — with every finding of each round fixed; the
plan is PROPOSED with only owner-question markers left, each with a brief sent.

---

## Phase 9 — Finish

**Entry:** phase 8 done.

**Do:**

1. In the main checkout and in the plan worktree: `node scripts/eng/drift-check.mjs --strict` → `FAIL 0`;
   `node scripts/eng/plan-lint.mjs` → exit 0.
2. **CI enforces the finished state:** in the plan 001 worktree, change the drift-check step of
   `.github/workflows/ci.yml` to `node scripts/eng/drift-check.mjs --strict` and delete the SETUP note above it.
   Check: `grep -n 'drift-check.mjs --strict' .github/workflows/ci.yml` prints the line; `grep -n SETUP
   .github/workflows/ci.yml` prints nothing. Commit; it rides plan 001's pull request.
3. In the worktree, mark every phase done in the setup log with its exit result; add "Setup finished <date>".
4. The state has moved on since handoff 001 (plan 001 drafted and reviewed): write the next handoff in the worktree
   (`git fetch --prune`, then `node scripts/eng/next-plan-number.mjs --kind handoff` prints `002`; `handoff` skill): the plan branch and
   worktree, the review state, what waits on the owner, the first thing the next session does (finish plan 001's
   review, then build it). It rides plan 001's pull request. Update `project_state.md` in memory to name it by its
   absolute worktree path, with the branch. Commit, push.
5. **Live dashboard (optional).** Explain it to the owner in three lines (`scripts/dashboard/README.md`: a status
   page refreshed every two minutes by plain code; a small-model summary at most every 15 minutes, only when the facts
   changed; nothing committed) and ask whether they want it. With a yes, in the main checkout:
   `node scripts/dashboard/selftest.mjs` (prints `… passed, 0 failed`); `node scripts/dashboard/collect.mjs --init`;
   fill `.project-map/dashboard/config/waves.json` from `docs/plan_sequence.md` (one wave per group of the ruled order,
   plan numbers in order), `active.json` with plan 001 (its stage, `stageSince`, branch and worktree),
   `human.json` with every open decision brief (`since` = when it was sent) and `rulings.json` with the rulings of
   setup; if `{{MODEL_CHEAP}}` was not filled in `config/settings.json`, set `summaryModel` (or leave it empty: no
   summary). Run `node scripts/dashboard/collect.mjs` and check that the page's "In work now" shows plan 001, and that
   "Codebase, by part" splits the code sensibly (if the main code lands in "Other code", add `codeRules` / `docRules` to
   `config/lines.json`, as its README says); then
   `node scripts/dashboard/run-loop.mjs --detach` and tell the owner to open `.project-map/dashboard/index.html`.
   Record the choice in the setup log's Decisions and in memory's `project_state.md` (its **Dashboard:** line, `on` or `off`), so
   later sessions know whether to keep it current and restart the loop. Nothing under `.project-map/` is committed.
6. Tell the owner, plainly: what is done; what they still owe (branch protection if pending, the token's renewal
   date, secrets and provider accounts for the services in architecture §6, `docs/manual_smoke_check.md` entries,
   the launch list, open decision briefs); how the next session starts (open Claude Code at the project root, the
   main checkout, never inside a worktree: how Claude Code names the memory folder for a session opened in a worktree
   is not verified; it reads its memory's project state and the handoff named there).
7. Offer to delete `engineering_template/`. With a yes: `rm -rf engineering_template` from the project root and
   remove its line from `.git/info/exclude`. A later update, or adding a part, does not
   need this folder: it uses a fresh clone ("Updating an older install"). If the folder has a `.git` of its own, first
   note its `git remote get-url origin` in the setup log's Decisions, without a password or token in it, or the name
   before it (the `git@` of an SSH address stays), so that the address is known then.

**Ask the owner:** the live dashboard (step 5); the deletion; whether to start building plan 001 now.

**Exit check:** both drift checks `FAIL 0`; handoff 001 is on the default branch and handoff 002 is pushed on the
plan branch; `project_state.md` names handoff 002's absolute path and says whether the dashboard is on; the setup
log says finished; the owner has the summary.

---

## Adapting the kit

| Project | Drop or change | Notes |
|---|---|---|
| No database | Delete the "Database Migration Workflow" section of `CLAUDE.md`, the `migration-authoring` skill and its rows (skills README, CLAUDE.md table); set `ENG_DB_MIGRATIONS_DIR`, `ENG_DB_SETUP_SCRIPT` and `ENG_DB_REQUIRE_RLS` to `none` / `none` / `no`; delete the `integration-test` job and its three marked lines in `ci-gate`, the `{{INTEGRATION_TEST_CMD}}` and `{{DB_SETUP_APPLY_CMD}}` lines, and the schema-files line of architecture §4 ("Not applicable — no database") | Stage 3 still runs: files, settings and exports are data too |
| No AI features | Stage 7 skipped; constitution §8 becomes "Not applicable — A-01 …" per protocol §4; drop the AI row from the provider table | Keep the "no silent AI commits" rule: harmless, and it guards a later feature |
| Database without SQL migrations (document or key-value store) | Settings values `none`; keep the `integration-test` job with that database's service container and drop its build-from-setup-script step; keep `migration-authoring` only if the store has schema changes worth versioning | The `db-setup-mirror` check reads SQL only |
| Schema managed by a framework (Prisma, Django, Rails, Alembic, …) | Phase 5 step 7's decision brief: keep a consolidated SQL setup script, or the owner's ruling that the framework's build-from-empty replaces it (`ENG_DB_SETUP_SCRIPT` = `none`) | The rebuild-from-scratch close-out and the integration job stay either way |
| No CI yet, or not GitHub | Translate `ci.yml` to the host's CI keeping its three properties (drift check on drafts, heavy job only at ready, a gate job red on a skipped or cancelled run); `closeout-guard --may-ready-or-merge` needs `gh`, so replace it with the host's equivalent check | Until CI exists the orchestrator runs every gate itself and records it in `gates.md`; "set up CI" is plan 001 and a launch-list entry |
| Non-Node stack | Add the language's setup step to `build-test`; keep Node for the drift-check job | The scripts and hooks are plain Node; Node stays installed |
| An existing project | Phase 2 adds the as-built survey (`authority_interview/EXISTING_PROJECT_SURVEY.md`); phase 3 confirms instead of asking and briefs each existing authority-like document (adopt / merge / archive); phase 4 adds the conformance gap list; phase 8 puts its "fix the code" gaps first | The scan prefills facts about the code; product law is still only proposed until the owner says yes. Nothing of the owner's is deleted: originals go to `docs/archive/` |
| The owner already has rules documents, or wants only some parts | "Choosing parts": `--keep-authority <folder>`, `--only` or `--skip` | Kept documents are never rewritten or moved; the kit adds only the empty lists its rules need |
| Solo, script-sized | One milestone after milestone 0; a short interview (REQUIRED only, many `Not applicable`); the `project-map` agent and `docs/epics/` may go; one builder tier on the strong model | Same plan format, same verifier |

**Never drop:** the authority stack (signed off, read-only, owner rulings only); plans with checkable acceptance
criteria; a different agent verifying the builder's work before merge; the records (gate reports, follow-ups,
manual checks, launch list, handoffs, memory); the owner deciding product, price and authority questions.

## Common setup mistakes

- Asking the owner what the repository already shows; more than four questions in a message; a question with no
  options or no recommendation.
- Writing an assumed answer instead of a `PROVISIONAL` default the owner accepted or a `NEEDS CLARIFICATION` marker.
- Copying a secret value into a document instead of the setting's name.
- Creating the repository from the command line (the fine-grained token cannot; the owner creates it, empty).
- A token without Workflows: read and write (the first push of the CI file is refused).
- Guessing which folder holds the owner's rules documents, or editing a kept document to satisfy a check.
- Running the installer twice, or with `--force`, or leaving `.new` files unmerged.
- Filling tokens inside `docs/templates/`, or editing the `{{` text inside the scripts and hooks.
- Leaving `"_example": true` entries in a signed-off registry.
- Trusting the hook self-test alone; the live refusal and the live question in a restarted session are the proof.
- Changing the guard's own files or the authority docs in many small calls: the owner gets a question for each one.
- Default branch not `main` and `ENG_DEFAULT_BRANCH` left unfilled.
- Requiring `Build and Test` in branch protection instead of `CI gate`.
- A test lane left in its own workflow, or a job added to `ci.yml` but not to `CI gate`'s `needs` (it never blocks a
  merge); a test command that reports success after finding no tests.
- A setup script written but never applied twice to an empty database, or a migrations folder whose objects the
  setup script lacks (`db-setup-mirror`).
- Marking a pull request ready seconds after a push, so the two runs cancel each other; or before a dispatched CI
  run on the final code commit is green.
- Drafting plan 001 before the setup pull request has merged, or leaving the work order and handoff 001 off it (the
  next session then finds no work order on the default branch).
- Committing `engineering_template/` or `.claude/settings.local.json`.
- Seeding the memory of a worktree's directory instead of the main checkout's.
- Skipping the verifier on the setup pull request because "it is only setup".
- Editing an authority document after sign-off to fix a gap found in phase 8 — brief the owner instead.
