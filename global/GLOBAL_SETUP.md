# Global setup — the machine and the accounts

For the [local Codex option](../CODEX_SETUP.md) substitute the chosen Codex client and Node 24 for the Claude-only client checks. Run `codex --version` and `codex login status`. Test Desktop independently. Keep scoped workspace permissions and require explicit operator review for trust, GitHub access and any optional global installation.

What must exist outside the project before the engineering model can run: tools on the owner's machine, and settings
in the owner's accounts. The setup AI checks each item with the command shown and reports the result. When something
is missing, it tells the owner what to install or set and waits; **the AI never downloads or installs a third-party
tool on its own**, and never handles the owner's passwords or tokens beyond checking that a sign-in works.

Run the checks in a terminal in the project root. On Windows, use Git Bash for the commands below unless noted.

## Required

### 1. git

- **Check:** `git --version` (any recent 2.x).
- **Missing:** the owner installs git from the official site or the system's package manager.
- **Also:** on Windows, long paths: `git config --global core.longpaths true` (deep `node_modules` trees in worktrees
  otherwise fail with "Filename too long" or "Could not reset index file").
- **Identity:** set per repository, not globally, in setup phase 2 (`git config user.name` / `git config
  user.email` in this repository; the email must be one GitHub links to the owner's account), and recorded in
  `CLAUDE.md` in phase 5. Check after the first commit with `git log -1 --format='%an <%ae> | %cn <%ce>'`.

### 2. GitHub CLI, signed in with a fine-grained token

- **Check (phase 1):** `gh --version`, then `gh auth status` (must show the owner's account on github.com). The
  repository check, `gh repo view <owner>/<name> --json name` (must print the name), runs in phase 2, once the
  repository is known.
- **The repository comes first.** A fine-grained token can only be made for a repository that exists, and it cannot
  create one. If the project is not on GitHub yet, the **owner** creates the repository on github.com, empty (no
  README, no `.gitignore`, no licence), choosing public or private first (`HUMAN_GUIDE.md` section 3: branch
  protection is not available for private repositories on GitHub Free). The AI never creates the repository itself.
- **Missing sign-in:** the owner installs `gh`, creates a **fine-grained personal access token** limited to this one
  repository, with an expiry date they choose, and signs in interactively: `gh auth login` → GitHub.com → HTTPS →
  "Authenticate Git with your GitHub credentials?" Yes → "Paste an authentication token" → the owner pastes it.
  Done when `gh auth status` shows the account.
- **Token permissions** (repository-scoped), all required: Contents, Pull requests and Workflows: read and write
  (without Workflows, every push that adds or changes `.github/workflows/` is refused); Actions: read and write (to
  start and re-run CI runs); Checks, Commit statuses and Metadata: read. Not: Administration (branch protection
  stays the owner's), Secrets, Environments.
- **Git over HTTPS uses the same sign-in:** after the owner's yes, `gh auth setup-git`. Check:
  `git config --get-regexp 'credential.*github'` prints a helper line naming `gh`.
- **Expiry:** the renewal date goes in the setup log now, then in `docs/follow_ups.md` and the AI's memory.
- **Rule:** on a 401 or 403 the AI stops and asks; it never switches accounts or looks for another credential.

### 3. Node.js and the package manager

- **Check:** `node --version` (the version the project pins, or the current LTS), and `{{PKG_MANAGER}} --version`.
- **Missing:** the owner installs Node.js LTS. For pnpm or yarn, `corepack enable` (ships with Node) activates the
  version pinned in `package.json`'s `packageManager` field without a separate download.
- **Why it matters even for a non-Node product:** the engineering scripts (`scripts/eng/*.mjs`), the hooks
  (`.claude/hooks/*.mjs`) and `install.mjs` are plain Node.js.

### 4. Claude Code

- **Check:** `claude --version` prints 2.1.332 or newer. Older versions do not know two of the kit's guard settings. In
  Claude Desktop the owner types `/status` instead: the app brings its own Claude Code.
- **Missing:** the owner installs Claude Code per Anthropic's instructions and signs in with their own account.
- **Models:** the owner types `/model` in a session and reads out the models listed. The setup AI picks a strong
  one and a cheaper capable one, records them in the setup log, and writes them into the agent files' `model:` lines
  and the roles table of `CLAUDE.md` in phase 5 (those files do not exist before then).
- **Project settings:** `.claude/settings.json` (installed from the template) wires the hooks; the owner's personal
  overrides go in `.claude/settings.local.json`, which is never committed.

### 5. A CI runner

The required checks run on GitHub Actions. Choose one:

- **GitHub-hosted runners (default).** Nothing to install. Free minutes are limited per month on private
  repositories; the model keeps usage low (heavy jobs only on a ready pull request, one ready pull request at a
  time). Check: the first pull request's checks start within a minute.
- **Self-hosted runner.** For long or heavy suites, or to avoid minute limits. The owner sets up the machine or
  container and registers it in the repository settings (Settings → Actions → Runners). It must stay patched, have
  enough disk, and run only this repository's workflows. Check: the runner shows "Idle" in that settings page.
  The workflow's `runs-on:` must then name its label.

Record the choice in `docs/authority/architecture.md` (deployment section).

### 6. Branch protection on `{{DEFAULT_BRANCH}}` (the owner sets it; the AI cannot)

The fine-grained token has no Administration permission on purpose, so only the owner can set this, in the repository
settings (Settings → Branches, or Rules → Rulesets), during setup phase 7, once the checks have run once. It is not
available for private repositories on GitHub Free: then the repository is made public, the plan is upgraded, or the
owner chooses to stay unprotected, with a launch-list entry and the command guard as the only backstop.

- Require a pull request before merging.
- Require status checks to pass: {{REQUIRED_CI_CHECKS}} (they appear in the list after CI has run once).
- Require branches to be up to date before merging.
- Block force pushes; block deletion.
- No bypassing: "Do not allow bypassing the above settings" is ticked, or the ruleset's bypass list is empty.
- Allow squash merging (Settings → General → Pull Requests); optionally disable merge commits and rebase merging.
- "Automatically delete head branches" (same page) is ticked: a cloud session cannot delete a branch.

**Check (the AI can read, not write).** One of the two kinds of rule must pass whole. An error, an empty answer or a missing
item counts as not protected.

- **Ruleset:** `gh api repos/{{REPO_OWNER}}/{{REPO_NAME}}/rules/branches/{{DEFAULT_BRANCH}} --jq '.[] | [.type, .ruleset_id, ([.parameters.required_status_checks[]?.context] | join(","))] | @tsv'`
  lists `pull_request`, `non_fast_forward`, and `required_status_checks` with `CI gate`; and for every number it shows,
  `gh api repos/{{REPO_OWNER}}/{{REPO_NAME}}/rulesets/<number> --jq .current_user_can_bypass` prints `never`.
- **Older kind:** `gh api repos/{{REPO_OWNER}}/{{REPO_NAME}}/branches/{{DEFAULT_BRANCH}}/protection --jq '[(.required_status_checks.contexts | index("CI gate")) != null, (.required_pull_request_reviews | . != null and ([.bypass_pull_request_allowances[]?[]?] == [])), .enforce_admins.enabled, .allow_force_pushes.enabled == false]'`
  prints `[true,true,true,true]`. A 404 means that there is no rule of this kind. A 403 means that the token cannot read
  it: then ask the owner to confirm by screenshot or description.

If `Drift Check` is not named, tell the owner and go on: `CI gate` is red when Drift Check is.

## Optional helpers

Each is useful but not needed. The AI explains what it buys; **the owner approves and performs every install**.

| Helper | What it buys | Check | Without it |
|---|---|---|---|
| Code knowledge-graph MCP server (used by the `codebase-memory` global skill) | Answers "who calls this / what does a change affect / what is dead" in a few hundred tokens instead of long searches; cheaper reviews of large codebases | `claude mcp list` shows it; in a session, its `list_projects` tool answers | The AI uses normal text search: slower, more tokens, same results |
| PR-diagram CLI (the tool the `pr-diagram` skill names) | Animated or rendered architecture / data-flow images in each pull request | its `--version` | Mermaid diagrams written into the pull request body, which GitHub renders with nothing installed |
| Database CLI (`psql`, or the hosting provider's CLI for {{DATABASE}}) | The AI can apply migrations to the development database and verify them (CLAUDE.md "Database Migration Workflow") | `psql --version` or the provider CLI's `--version`, then a read-only query against the development database | The owner applies each migration by hand from the AI's instructions |

Rules for every helper: pin a version; never give it production credentials; a helper that sends code or diffs to a
third-party service needs the owner's explicit approval of exactly that, and is otherwise used in local-only mode.

## Global skills

Most skills are per project (`.claude/skills/`, installed by `install.mjs`). A few are per user, because they are
tied to a tool on the machine rather than to the project. They live in `~/.claude/skills/<name>/SKILL.md`.

The template ships them in `global/skills/`:

- `codebase-memory` — only if the knowledge-graph MCP server above is installed.

`install.mjs` copies only `root/` into the project and never touches `~/.claude`. The setup AI installs a global
skill (and the memory seed in `memory_seed/`) itself, following `AI_SETUP_GUIDE.md`, after the owner agrees.

To install one: copy `global/skills/<name>/` to `~/.claude/skills/<name>/` (on Windows,
`C:\Users\<user>\.claude\skills\<name>\`). If a skill of that name already exists there, compare the two and keep
the newer one; do not overwrite silently. Start a new session and check the skill appears in the skills list. See
`global/skills/README.md`.

## Checklist the setup AI reports to the owner

```
Phase 1:
[ ] git                    version: …          long paths: on/off
[ ] gh signed in           account: …          git credential helper: yes/no   token expires: <date>
[ ] Node.js                version: …
[ ] Claude Code            version: …          models available: …
[ ] CI runner              hosted / self-hosted (label: …)
Phase 2:
[ ] Repository reachable   <owner>/<name>      visibility: public / private   protection choice: a / b / c
[ ] Package manager        {{PKG_MANAGER}} version: …
Phase 7:
[ ] Branch protection      set by owner: yes/no   checks: …
[ ] Optional: knowledge-graph MCP / PR-diagram CLI / database CLI — installed / declined
```
