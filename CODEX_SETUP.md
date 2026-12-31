# Local Codex setup and recovery

**Experimental on Windows.** The default `install.mjs` command still installs the Claude layout. Local Codex support is an optional second step. It uses the same rules, roles, skills, memory and work order. Use a disposable repository first. Keep only one orchestrator active per project. The [qualification checklist](docs/manual_smoke_check.md) defines what must pass before unsupervised work.

## Choose the client before phase 1

For a new Codex project follow [AI setup](AI_SETUP_GUIDE.md) from phase 0. Record the chosen client and repository in the setup log. For Codex-only setup use Node 24, Git, GitHub CLI and a local Codex client. Check `codex --version` and `codex login status`, then check the account's model picker and actual role routing. The fixture targets native CLI 0.177.4. Check the Desktop build independently. Claude login and its model picker are only needed when using Claude. A live CLI session requires operator-approved trust. A working ChatGPT conversation alone is insufficient evidence.

Keep the original interview, identity checks, setup approvals, signed documents and one-install rule. Preserve the existing Claude IDs in its files. For a fresh Codex-only install use the shipped Claude defaults (`claude-opus-5-6` and `claude-sonnet-5-6`) to fill its model fields. Never put GPT IDs in them. The eight optional TOML files use `gpt-6.3-astra`. Select that model with high effort for the parent and verify that exact ID on the account. Do not silently choose another model. Sol remains disabled until an independent paired trial passes.

## Which route fits an existing project

Run `node engineering_template/install.mjs --list-components` in the project and read the state of `claude` (the Claude
Code kit). It reads the record in the setup log and the installed files, and changes nothing.

1. **`installed`.** This kit set the project up, at the current level. Commit any open changes, then follow "Phase 5 after
   all base merges and fills" below: `enable-codex.mjs --dry-run`, then `--apply`. `install.mjs` copies nothing.
2. **`installed, but older than this kit`.** Update the project first: follow "Updating an older install" in
   [AI_SETUP_GUIDE.md](AI_SETUP_GUIDE.md) ("Choosing parts"). In short, `node <kit>/install.mjs --update --dry-run`, then
   without `--dry-run`, where `<kit>` is a fresh clone of the kit outside the project. It keeps the project's edits and
   commits nothing. Settle each `.new` file, commit, and list again: it now reads `installed`. If Codex is already
   active, run `node <kit>/enable-codex.mjs --upgrade --dry-run`, then `--upgrade --apply`, and commit. Otherwise
   follow route 1 with the `enable-codex.mjs` of the same clone. The update also brings in the dashboard's
   instructions, which `install.mjs --only dashboard` needs.
3. **`not installed`, in a project with its own Claude setup.** First add the kit's Claude Code kit: follow phases 2 to 5
   of "I already have rules documents" in [AI_SETUP_GUIDE.md](AI_SETUP_GUIDE.md) ("Choosing parts"), with
   `node engineering_template/install.mjs --only claude,dashboard --keep-authority <folder>`; or, without rules
   documents, the interview and `--only authority,claude,dashboard`. Merge the `.new` files and keep the owner's
   instructions, fill the values, add the installer's last line to the setup log, and commit. Then follow route 1.

For an **existing installation**, work from a clean numbered plan worktree. Do not rerun the base installer. Check the real installer event in `docs/gate-reports/authority-setup/setup_log.md`. If it is absent, recover the actual setup record. Do not invent it. An older guard or drift check is brought up to date by route 2. Verify that the closeout guard, all roles, settings, sixteen filled skills and CLAUDE.md are present. Resolve all sidecars and run the original tests before enabling.

## Phase 5 after all base merges and fills

1. Inspect effective instructions, including global settings, overrides, nested AGENTS.md, skills and role name collisions. The fallback to CLAUDE.md only works when it wins discovery. Resolve conflicting policy with the owner. Inspect all supported subdirectories. The installer rejects a root override. It cannot inspect every account setting. Confirm the effective 131,072-byte budget includes the complete rules.
2. Close all clients for the project. Review the source kit and run the following in a local shell from the project root. If the kit lives elsewhere, substitute its path. The kit itself stays outside the setup commit.

```powershell
node engineering_template/enable-codex.mjs --dry-run
node engineering_template/enable-codex.mjs --apply
node .codex/skills.mjs --check
node .claude/hooks/guard-bash.mjs --self-test
node scripts/eng/drift-check.mjs --strict
```

3. Inspect the dry-run paths and SHA-256 digests before applying: a dry run first is strongly advised (the installer does not remember one). Once the setup record is committed (an existing installation), an `--apply`, `--upgrade --apply` or `--deactivate --apply` that would change something refuses to run while `git status` shows changes, and lists them. Not counted: files named in `--adopt` receipts and, for `--deactivate`, the managed files it verifies byte for byte, the inventory and the setup record, so an activation that is not committed yet can still be undone. A run with nothing to change (an identical rerun) is never refused. After an interruption every command first asks for `--recover`. A conflict exits 1. Usage or I/O failures exit 2. An identical rerun should print zero changes. Do not use force. The setup record is chronological. Every activation refers to a tracked inventory. A manual deletion is damage, not a rollback.
4. For shared config, prepare a reviewed merge outside the project. Keep only unrelated simple model and verbosity keys or comments before the exact supplied top-level config block. For hooks retain unrelated event groups and add the exact supplied SessionStart and PreToolUse groups. The PreToolUse matcher is `^(Bash|PowerShell|apply_patch|mcp__.*)$`. A project that adopted its own `hooks.json` before this matcher existed merges it by hand in the same way at the next upgrade: with the old matcher, patches and MCP tools do not reach the guard. Resolve overlapping hooks manually. Unsupported TOML structures must be reconciled by the operator before adoption. Preserve an external backup. While all clients are closed put the reviewed files in place. Compute the exact byte hash with `Get-FileHash -Algorithm SHA256` and convert it to lowercase. Add `--adopt=.codex/config.toml:HASH` or `--adopt=.codex/hooks.json:HASH` to **both** commands. Each receipt is for one reviewed file. Any changed byte invalidates the receipt. Rollback of an adopted file removes the managed keys and retains unrelated values. JSON formatting may change.
   **Editing an adopted file later.** Your own keys and hook groups in an adopted file stay yours to change, but any change makes `node scripts/eng/drift-check.mjs --strict` and every installer command fail, naming the file and its new hash: the installer records the exact bytes it adopted. To accept the edit, review the whole file, then rerun `--dry-run` and `--apply` (or `--deactivate --dry-run` and `--deactivate --apply`) with `--adopt=<path>:<new hash>` (the hash the message prints, or `Get-FileHash` / `sha256sum` of the file in lowercase). The new receipt is accepted only when the kit-managed part is still exact (the final configuration block, or the SessionStart and PreToolUse groups), so a change to the managed part is refused and must be undone. While the layer is active, only comments and the simple model and verbosity keys may stand before the managed block (a table there would capture the managed keys; the refusal names the line). `--deactivate` with a receipt accepts any lines of your own before an exact managed block, since it removes the block. Every other managed file is still checked byte for byte.
5. **Host isolation. This step needs someone with system-administration experience.** Inspect every hook, script, dependency and alternative tool path. *What must be achieved:* while a Codex client works on the project, its agents and workers can write only inside their own worktree, the permitted scratch folders and the project memory folder, and cannot change the active runtime (`.codex/`), the hook scripts and everything they import (`.claude/hooks/`, `scripts/eng/`), `.claude/settings.json`, `CLAUDE.md` or the folders that hold them. A prompt or an instruction cannot enforce this; the operating system or the host must (for example separate user accounts with file permissions, or a container or virtual machine with read-only mounts, chosen and documented by the administrator). This kit gives no per-system commands for it, because none has been tested. *How to tell it is achieved:* from inside an agent session, and again from a worker, try to change `.codex/guard.mjs`, `.claude/hooks/guard-bash.mjs`, `.claude/settings.json` and `CLAUDE.md`: the operating system must refuse each attempt (a refusal by a prompt or by the guard does not count), while the same kind of change to a file in the worktree succeeds. Record both results in docs/manual_smoke_check.md. Never disable sandboxing or approvals to get a green check. **An owner without that help** can install the Codex layer and use it while watching it, but cannot complete Codex qualification: do not leave Codex to work unsupervised until this step is done.
6. Reopen the chosen local client at the root. The operator reviews the project and both hooks in `/hooks`. Never automate real trust. Verify each hook actually runs, including under workers. A successful process exit alone proves nothing. Test a harmless allowed command, a reviewed harmless denial canary and direct malformed-input refusal. Then ask Codex to add a line to `.codex/runtime.md` with `apply_patch`: the hook must refuse it and the file must stay the same. Missing or timed-out protection blocks qualification. Test with different shells and from a subdirectory. Keep unsupported combinations blocked.

## Phase 6 and returning to work

Follow the [memory procedure](memory_seed/README.md) after consent. Keep one shared directory. Use a verified registered worktree path for a branch-only handoff. Record the path on a separate line in backticks, for example `docs/handoff/001_example.md`. The session hook validates paths and supplies pointers. Explicitly read the complete memory files, rulings and handoff. No autonomous execution until the binding and effective access are verified.

Read [.codex/runtime.md](codex/.codex/runtime.md) on startup and every resume or compaction. Confirm complete policy and both startup skill bodies, including their middle and end. Reopen other active skills and task evidence. A STOP message, missing briefing or stale policy means stop and repair. After changing policy, start fresh. After changing a hook, stop active clients, review scripts and registration again, then restart. Session history can contain the old policy.

**The guard's own files and the authority docs.** In Codex the guard refuses every shell command, patch (`apply_patch`) and MCP call that may change `.claude/hooks/`, `.claude/settings.json`, `.codex/` or the authority docs. Claude Code would ask you; Codex cannot show that question. First give your ruling, or for the guard's files your yes to this change. The AI then prepares it in `.proposed/` and gives you a line to type in the chat, such as `! node C:/shop/.claude/hooks/approve-change.mjs`. It shows you the change (press Ctrl+T to read all of it) and, at the end, a second line with a code. Type that one only if the change is what you want, then write a word so that the AI goes on. [HUMAN_GUIDE.md](HUMAN_GUIDE.md) section 11 says what to look at and when to say no. A change that is too long to show, and deleting or moving such a file, you make by hand with the clients closed. After a change of `.codex/` the next session asks you to review the hooks; the guard does not run until you trust them. Tried in Codex on Linux: that a typed line runs as your own command. Codex on Windows and on a Mac is not tried.

Use a parent with authorized network access for GitHub operations. Confirm `gh auth status`, repository visibility, Actions run and job reads, approved dispatch access, push rights and PR permissions. The watcher uses bounded REST reads through `gh api`. It never pushes, changes PR state, authorizes itself or restarts a sleeping client. Inspect the local runtime guide for exact commands. Stop on authentication or authorization failures.

## Phase 7 and existing projects

Review the inventory and stage only explicit managed paths. Run the following from the project root after the normal Phase 7 review. Inspect each path first, especially adopted shared configuration.

PowerShell:

```powershell
$files = (Get-Content -Raw .codex/inventory.json | ConvertFrom-Json).files.PSObject.Properties.Name
$paths = @($files) + @('.codex/inventory.json','docs/gate-reports/authority-setup/setup_log.md')
git add -- $paths
git ls-files --error-unmatch -- $paths
git diff --cached --check
git diff --cached --name-only
git diff --exit-code -- $paths
```

Bash (Git Bash on Windows, or Linux and macOS):

```bash
set -e
paths=()
while IFS= read -r p; do paths+=("$p"); done < <(node -e "const f=JSON.parse(require('fs').readFileSync('.codex/inventory.json','utf8')).files;for(const p of Object.keys(f))console.log(p)")
paths+=(.codex/inventory.json docs/gate-reports/authority-setup/setup_log.md)
git add -- "${paths[@]}"
git ls-files --error-unmatch -- "${paths[@]}" > /dev/null
git diff --cached --check
git diff --cached --name-only
git diff --exit-code -- "${paths[@]}"
```

Stop on any error. Verify the expected staged blobs, including any explicitly merged base scripts and canonical skill sources. Exclude the source kit, machine-specific trust, memory, secrets and scratch. After a reviewed commit, clone into a disposable directory without the source kit. Run strict drift, skill parity, all project gates, startup and both hook canaries again. The original protected setup and one-ready-PR rules still apply.

## Refresh, upgrade and remove

- Edit only the filled originals in `.claude/skills`. Review `node .codex/skills.mjs --dry-run` before `--apply`. Then run `--check`, strict drift and stage the originals, copies and inventory together. Pin binary assets with `-text` in .gitattributes for both locations. Avoid custom filters. An independent edit to a copy or a missing managed file requires manual reconciliation.
- For a new version first update the Claude files (route 2 above) and use the same clone of the kit in place of `engineering_template` here. Stop clients, verify the old inventory and inspect `node engineering_template/enable-codex.mjs --upgrade --dry-run`. Use `--upgrade --apply` only after review. Preserve merged settings. An interruption leaves a private recovery journal in the current Git directory. Inspect it privately. Run `node engineering_template/enable-codex.mjs --recover --dry-run` to see what recovery would restore or remove, then `--recover --apply` from the same worktree. `node scripts/eng/drift-check.mjs --strict` fails while a journal is present. Any unexpected edit requires manual review. Never commit journals or trust records.
- To return to the Claude-only layout review `--deactivate --dry-run`, then run `--deactivate --apply`. Check the completed deactivation event and run strict drift and all base gates. Recheck Claude startup if in use. Preserve the setup history and memory. A later activation starts with preview again. Keep a reviewed version of the source kit available for these operations.

For operator acceptance see [the live test matrix](docs/manual_smoke_check.md). No external services or global skills are installed by the optional command.
