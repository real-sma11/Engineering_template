# Grok implementation comparison

**Scope.** This proposal is for Grok. See [local Codex setup](CODEX_SETUP.md) for Codex.

**Status:** comparison only. Grok support remains a proposal.
**Written:** 2026-12-09.
**Scope:** the engineering template in this directory, after `install.mjs` has copied `root/` into a project. This file is about that installed harness. It is not about running Grok inside the template folder itself.
**Sources:** the template files, Grok Build's user guide (`~/.grok/docs/user-guide/`, especially project rules, skills, hooks, memory, subagents, configuration, and permissions), and one live observation of this Grok build against the larger production repository this kit was extracted from, called the parent repository below (called out where it is used).

## 1. Conclusion

This directory is a portable Claude Code operating system for a software project. After setup, the folder can be deleted. The harness that remains is `CLAUDE.md`, `docs/`, `.claude/` (agents, skills, hooks, settings), `.github/`, `scripts/eng/`, and a Claude Code memory directory under `~/.claude/projects/`.

Grok already loads most of those paths when its Claude-compatibility switches are on, which is the default:

- A top-level `CLAUDE.md` loads as project rules, in full, with no character cap.
- `.claude/skills/*/SKILL.md` is discovered, can auto-invoke from its description, and can run as a slash command.
- `.claude/settings.json` is scanned for hooks. The matcher `Bash|PowerShell` matches Grok's shell tool `run_terminal_command`. Exit code 2 on `PreToolUse` is a deny, and that deny still applies in always-approve mode.
- `CLAUDE_PROJECT_DIR` is set for project hooks. Stdin carries both `tool_name` and `tool_input` (snake_case) and `toolName` and `toolInput` (camelCase).

Four behaviors mean an install-as-is copy does not enforce the engineering model on Grok:

1. **The command guard allows every Grok shell command.** `guard-bash.mjs` exits 0 unless `tool_name` is `Bash` or `PowerShell`. Grok sends `run_terminal_command`. The hook runs, then allows the command. On this Windows host the shell is Windows PowerShell 5.1, and the script never selects its PowerShell tokenizer for that tool name.
2. **The session-start briefing is dropped.** `session-start.mjs` writes `{ hookSpecificOutput: { hookEventName, additionalContext } }`. For `SessionStart`, Grok reads only a top-level `systemMessage`.
3. **Roles and memory target Claude-only locations.** Agent files live in `.claude/agents/` with Claude model ids and Claude tool names. The documented Grok homes are `.grok/agents/` and `~/.grok/agents/`. The memory seed is written for `~/.claude/projects/<slug>/memory/`. Grok memory is `~/.grok/memory-v2/`, can be turned off, and does not load that Claude directory.
4. **The prose names Claude's tools.** `CLAUDE.md` and the skills tell the model to use the Skill tool, the Agent tool, Bash, PowerShell, `/hooks`, and `claude --version`. Grok has `read_file`, `spawn_subagent`, and `run_terminal_command`. There is no Skill tool. A child subagent does not see the parent conversation, so a spawn prompt has to name the skill files to read.

The product law can stay: the authority stack, plan files, risk classes, CI skeleton, `scripts/eng/*`, records, and the owner interview are Node, git, and GitHub. They do not depend on Claude's tool names.

The smallest port keeps the install target as `.claude/` (compat on), patches the two hooks and the prose, copies the eight roles into `.grok/agents/` with Grok tool names and real model ids, and seeds Grok workspace topics instead of `~/.claude`. A full move into `.grok/` is needed only when Claude compatibility is turned off. Do not copy the same law into a second file named `AGENTS.md`. Grok loads every matching instruction file, and both would sit in context.

## 2. How a Claude Code session uses this kit

Setup is phases 0–9 in `AI_SETUP_GUIDE.md`, matching the owner's nine steps in `HUMAN_GUIDE.md`. `install.mjs` copies only `root/` into the project root. It renames `dot-claude/` to `.claude/`, `dot-github/` to `.github/`, `CLAUDE.template.md` to `CLAUDE.md`, and `*.template.json` to `*.json`. It never overwrites (it writes `*.new`). It appends missing lines from `root/gitignore.append.txt`. It does not touch `~/.claude`. A second run is refused once the setup log contains `installer-run:`, unless `--force`, which refuses to overwrite a file with uncommitted changes. It can install only some parts (`--only`, `--skip`), keep the owner's own rules documents (`--keep-authority`) and add a part later.

After that, a Claude Code session works like this:

1. Claude Code auto-loads `CLAUDE.md`. That file is the law: authority stack, write path, plan format, risk classes, the orchestrator protocol, git rules, records, and what the model must never do.
2. The `SessionStart` hook runs `session-start.mjs`. Claude Code inserts its `additionalContext`: where `project_state.md` and `MEMORY.md` are, the newest handoff, handoffs that exist only on local `plan/*` branches, and `docs/plan_sequence.md`.
3. The model loads skills by the Skill tool, by name, or because a skill's description matches the task. Nothing in `.claude/settings.json` auto-loads a skill at session start. `CLAUDE.md` tells the session to load `orchestrator` and `change-control` first.
4. The orchestrator (the main session) spawns the roles in `.claude/agents/*.md` with the Agent tool. Each file sets `model`, `effort`, and sometimes `tools` and `disallowedTools`. The builder works in a git worktree on `plan/NNN_*`. Tests come first. A different agent verifies the builder. Reviewers and Class A builders stay on the strong model. `implementer` is the cheap tier, one attempt, then `integrator`.
5. Before a shell command, `PreToolUse` with matcher `Bash|PowerShell` runs `guard-bash.mjs`. Exit 2 blocks stash (except list/show), `reset --hard`, `clean -f`, discarding checkout/restore, deleting an unmerged branch, moving the default branch, commit/merge/cherry-pick/revert/am on the default branch or when the branch is unknown, push to the default branch, `gh pr merge --admin` or `--auto`, and a recursive delete of a worktree or a worktree's `node_modules`.
6. Close-out is draft PR, one ready PR at a time, required checks `Drift Check` and `CI gate`, then squash merge. `scripts/eng/closeout-guard.mjs`, `plan-lint.mjs`, `drift-check.mjs`, and `next-plan-number.mjs` are plain Node.
7. Standing owner rules live in Claude's per-project memory, seeded from `memory_seed/`. The same standing rules are also written into `CLAUDE.md`, because a memory file can fail to load.

`{{TOKEN}}` values are filled at setup in documents and settings. They stay unfilled inside `docs/templates/` (filled per use). The installer and the setup guide say not to replace `{{` inside `scripts/eng/*.mjs` or `.claude/hooks/*.mjs`. The guard already ignores an `ENG_DEFAULT_BRANCH` value that still contains `{{` and falls back to `origin/HEAD`, then `main`.

## 3. Surface comparison

| Surface | Claude Code | Grok | Change for Grok |
|---|---|---|---|
| Project law | Auto-loaded `CLAUDE.md` | Same filename loads as a project rule, full file. `Agents.md`, `Claude.md`, `CLAUDE.local.md`, `AGENT.md`, and `AGENTS.md` also load. Deeper directories win. | Keep one instruction file, `CLAUDE.md`. Rewrite tool names, memory path, and session-start wording inside it. |
| Skills | Skill tool, or description match. Files in `.claude/skills/<name>/SKILL.md`. | Discovered from `.grok/`, `.agents/`, `.claude/`, and `.cursor/` `skills/` when `[compat.claude] skills` is true (default) and the folder is trusted. Inlined, cap 100,000 bytes. No Skill tool. `` !`cmd` `` in a body does not run. | Leave the files in `.claude/skills/`. Rewrite "load with the Skill tool" to "read this `SKILL.md`". Spawn prompts must name the files. |
| Agents | `.claude/agents/*.md`. Agent tool. `model`, `effort`, `tools`, `disallowedTools`. | Documented homes: `.grok/agents/` and `~/.grok/agents/`. `[compat.claude] agents` scans `~/.claude/` named instruction files and `<dir>/.claude/CLAUDE*.md`. It does not document `.claude/agents/*.md`. Spawn with `spawn_subagent`. | Copy the eight roles into `.grok/agents/` with Grok tool names and xAI model ids, or omit `model` and pin `[subagents.models]`. Confirm with `grok inspect`. |
| Hooks | `.claude/settings.json`. Exec form `command` + `args` with `${CLAUDE_PROJECT_DIR}`. | Same file is scanned when `[compat.claude] hooks` is true (default) and the folder is trusted. `${VAR}` expansion is documented for `command` and `url`. Handler fields read: `type`, `command`, `args`, `url`, `timeout`, `failClosed`, `onFailure`, `env`. | Verify `args` expansion. If it is literal, use one `command` string. Put `ENG_DEFAULT_BRANCH` on the handler `env`. Trust the folder (`/hooks-trust` or `--trust`). |
| Command guard | Matcher `Bash\|PowerShell`. Script requires `tool_name` `Bash` or `PowerShell`. | Matcher alias fires. `tool_name` is `run_terminal_command`. Script exits 0. | Accept `run_terminal_command` and `Shell`. Choose bash vs PowerShell from the real shell. Read `tool_input.command` and `toolInput.command`. |
| Session start | `additionalContext` is injected. | Only top-level `systemMessage` is read. Subagent sessions do not fire `SessionStart`. | Emit `systemMessage` with the same briefing. Point at repo files and Grok memory, not only `~/.claude/projects/...`. |
| Memory | `~/.claude/projects/<slug>/memory/`. Index `MEMORY.md` loaded each session. Worktree slug is unverified in the template, so the orchestrator runs from the main checkout. | `~/.grok/memory-v2/{global,workspaces/<project>-<hash>}/`. Topics plus a generated index. Worktrees of one repo share one workspace scope. Memory can be off. | Seed `topics/` (do not hand-edit `MEMORY.md`). Keep standing rules in `CLAUDE.md`. |
| Plans | `docs/plans/NNN_*.md`. | Grok plan mode (`enter_plan_mode`) writes a different file, `~/.grok/sessions/<cwd>/<session-id>/plan.md`. | Keep engineering plans as repo files. Tell the orchestrator that `/plan` is a different object. |
| Worktrees | `git worktree add` on `plan/NNN_*`. The builder's cwd is that worktree. | `spawn_subagent` `isolation: "worktree"` makes a throwaway copy. `cwd` and `isolation: "worktree"` cannot be combined. | Keep `git worktree add`. Spawn with `isolation: "none"` and `cwd` set to that worktree. |
| Subagent nesting | `implementer` and `fixer` set `disallowedTools: Agent`. | Shell-route depth defaults to 1. Daemon-route depth defaults to 5. Children do not see the parent transcript. | Set `[subagents] max_depth = 1`, or give builders a tools list that omits `spawn_subagent`. Put the full brief in the prompt. |
| Watchdog | Background loop on a progress file, then resume the agent. | `monitor`, or a background `run_terminal_command`, then `get_command_or_subagent_output`. `resume_from` continues a finished subagent. | Rewrite the orchestrator skill's watchdog section. |
| Owner questions | Decision briefs, plain-text ruling. `AskUserQuestion` on `project-map`. | `ask_user_question` is multiple choice plus Other. | Briefs stay the record. `ask_user_question` can present the options. |
| CI and eng scripts | GitHub Actions, Node, `gh`. | Same. The runner does not care which agent opened the PR. | No harness rewrite. Setup prose that says `claude` changes. |
| Folder trust | Claude Code loads project config after the project is opened. | Until the folder is trusted, project hooks, project skills, and project instructions can be held back. | New setup gate: `/hooks-trust` or `grok --trust`, then a new session. |

## 4. Project law (`CLAUDE.md`)

**Claude.** `root/CLAUDE.template.md` becomes `CLAUDE.md`. Claude Code loads it automatically. The sections are Identity, Starting a Session, Authority Stack, Registry Artifacts, Write-Path Law, Provider Abstraction, Plan Execution, Epic and Task Tracking, Orchestrator and Sub-Agent Protocol, Full-File Ingestion, Testing, Git Workflow, Saving State, Forbidden Patterns, File Routing, Database Migration Workflow, Skill File Reference, Records, Project Map, Working with the Owner, What the AI Must Never Do, and When Uncertain.

**Grok.** `12-project-rules.md` loads `CLAUDE.md` even when `[compat.claude] agents` is off. With compat on, Grok also scans `.claude/rules/` and `.claude/CLAUDE*.md`. The parent repository already has a live `CLAUDE.md` and `Agents.md`. Grok loads both. A port of this template into that repo would add a second copy of the law unless the installer is told the destination already has instructions. This comparison assumes the template's own install into a project, which writes one `CLAUDE.md`.

**Changes inside the installed `CLAUDE.md`:**

- Starting a Session. Say the file is loaded as project rules. Replace "load skills with the Skill tool" with "read `.claude/skills/orchestrator/SKILL.md` and `.claude/skills/change-control/SKILL.md`". Replace the Claude memory paths with the Grok workspace `topics/` path and with the repo files the hook names (`docs/plan_sequence.md`, `docs/handoff/`).
- Skill File Reference. The sixteen skills stay. The sentence that they load by the Skill tool becomes: Grok inlines a skill when its description matches or when the user runs it as a slash command, and the model reads the `SKILL.md` with `read_file` when the brief names it.
- File routing row for agents, skills, and hooks. Keep `.claude/skills/` and `.claude/hooks/` on the minimum port. Add `.grok/agents/` as the role home.
- Orchestrator protocol and the worktree paragraph. Name `spawn_subagent`, `run_terminal_command`, and `git -C <literal path>`. On this host the shell is Windows PowerShell 5.1 and does not accept `&&`. The guard splits on newline, `;`, `&&`, `||`, `|`, `&`, and parentheses, and it blocks a commit or push when a path cannot be resolved. The safe commit form remains `git -C <literal path>`.
- Saving State. The Claude-account usage-limit wording is specific to Claude. Grok has its own limits and `/flush`. The rule that survives is the template's own: write state to files the same day, because a session can end. The "index line under 200 characters" cap is Claude's. Grok regenerates `MEMORY.md` and tells you not to edit it.
- Delegation example. The eight fields in the brief stay (role, skills, spec sections, task ids, write paths, generated imports, tests, the law reminder). The transport becomes the `spawn_subagent` prompt text, written to the builder-brief template first so the parent keeps a copy.

Authority stack, write-path law, plan format (at most 20,000 words and 30 tasks, one pull request), risk classes, forbidden patterns, migration steps, records, and "What the AI Must Never Do" need no harness rewrite. "Never skip loading a relevant skill" stays. The mechanism becomes reading the file.

## 5. Skills

Sixteen project skills install to `.claude/skills/`: orchestrator, change-control, plan-authoring, spec-extraction, design-review, build-stage, pre-merge-verifier, milestone-gate, drift-check, decision-briefs, handoff, debugging-playbook, validation-and-qa, invariants, migration-authoring, and pr-diagram. One optional global skill, `codebase-memory`, is copied to `~/.claude/skills/` only with the owner's yes, and only when its MCP server is installed.

**Grok.** With `[compat.claude] skills = true`, those project skills are discovered. Discovery ignores `.gitignore`, so a gitignore line for `.claude/` does not hide them. An untrusted folder skips project skills. Dedup is by name, and a higher location wins, so a `.grok/skills/` copy would shadow `.claude/skills/`. One copy is enough. Inline shell in a skill body does not execute. `$ARGUMENTS`, `${SKILL_DIR}`, and `${CLAUDE_SKILL_DIR}` are filled when the user invokes the slash command. They are not filled when the model reads the file itself.

**Prose to rewrite:**

- Every agent body and skill that says "Load `<skill>`" meaning the Skill tool. The Grok sentence is "Read `<path>/SKILL.md` before this task."
- `orchestrator/SKILL.md` startup, which assumes the Claude memory directory, the Agent tool, and a usage meter the agent cannot see. The watchdog becomes `monitor` or a background command plus `get_command_or_subagent_output`. Close-out commands (`gh`, `scripts/eng/closeout-guard.mjs`) stay.
- `change-control/SKILL.md` guard paragraph, which names the Bash and PowerShell tools and says Bash may join with `&&` while PowerShell uses `git -C`. On Grok Windows, use `git -C` and chain other commands with `;`.
- `pr-diagram/SKILL.md` can stay. It is Mermaid, inline SVG, or an owner-approved local CLI, and it forbids uploading architecture or the diff.

**codebase-memory.** This machine already has a user-level codebase-memory skill and a connected `codebase-memory-mcp` server (`trace_path`, `search_graph`, `query_graph`, and the rest). Prefer that. Copying the template's global skill into `~/.claude/skills/` works only while compat skills stay on and the MCP server is connected. The skill body is harness-agnostic enough: it names the MCP tools and falls back to search.

## 6. Agents

The template defines eight roles. The orchestrator is the main session and has no agent file.

| File | Template `model` | Template `effort` | Tool control in the template |
|---|---|---|---|
| `design-reviewer.md` | `claude-opus-5-6` | high | `tools`: Read, Grep, Glob, Bash, Skill, Write, Edit. `disallowedTools`: NotebookEdit |
| `reviewer.md` | `claude-opus-5-6` | medium | same tools as design-reviewer |
| `planner.md` | `claude-opus-5-6` | medium | those tools plus WebFetch |
| `implementer.md` | `claude-sonnet-5-6` | high | `disallowedTools`: Agent |
| `integrator.md` | `claude-opus-5-6` | medium | `disallowedTools`: Agent |
| `fixer.md` | `claude-opus-5-6` | medium | `disallowedTools`: Agent |
| `mechanic.md` | `claude-opus-5-6` | medium | Read, Grep, Glob, Bash, Edit, Write, Skill |
| `project-map.md` | `claude-opus-5-6` | medium | Read, Grep, Glob, Bash, Write, Edit, AskUserQuestion |

**Grok tool names for a `tools:` allowlist:**

| Claude name in the template | Grok tool |
|---|---|
| Read | `read_file` |
| Grep | `grep` |
| Glob | `list_dir` |
| Bash, PowerShell | `run_terminal_command` |
| Write, Edit | `search_replace` or `write` |
| WebFetch | `web_fetch` |
| AskUserQuestion | `ask_user_question` |
| Skill | no tool; the prompt lists `SKILL.md` paths |
| Agent, Task | `spawn_subagent` |
| NotebookEdit | no equivalent required; leave it off the allowlist |

`disallowedTools: Agent` means the builder must not spawn another agent. On Grok that is an allowlist that omits `spawn_subagent`, plus `[subagents] max_depth = 1` so a daemon-route child cannot nest. Whether Grok honors `effort:` and `disallowedTools:` on a Claude agent file is unverified. The Grok example in the user guide uses a `tools:` allowlist. Write the allowlist. Do not rely on `disallowedTools`.

`model: claude-opus-5-6` and `model: claude-sonnet-5-6` are Claude catalog ids. Grok needs xAI model ids, or no `model` line so the child inherits the parent. Pin the strong tier and the cheap tier under `[subagents.models]` with ids that exist in this Grok (this session is Grok 4.7). The template's `{{MODEL_STRONG}}` and `{{MODEL_CHEAP}}` are filled at setup from `/model`. The setup guide's `/model` step has to list Grok's ids.

**Documented discovery versus this build.** The user guide's agent directories are `~/.grok/agents/` and `.grok/agents/`. The compat `agents` cell scans `~/.claude/` named files and `<dir>/.claude/CLAUDE*.md`. It does not document `.claude/agents/*.md`. In this session, `spawn_subagent`'s type list contained `design-reviewer`, `fixer`, `integrator`, `mechanic`, `planner`, `project-map`, and `reviewer`, matching live files under the parent repo's `.claude/agents/`. `implementer` was absent from that list, and so were the parent repo's `parity-reviewer` and `parity-triage` (two agents of that repository's own, not part of this template). The parent repo has no `.grok/` directory. Do not treat that enum as a contract, and do not invent why `implementer` was omitted. The port copies all eight template roles into `.grok/agents/` and checks `grok inspect` until `implementer` is registered.

Spawn prompts must carry the brief. Children do not see the parent conversation and do not auto-load skills unless the brief says to read them. Subagents still do not talk to each other. `send_subagent_message` is off by default. That matches the template.

`project-map` can stay a `spawn_subagent` type. Its AskUserQuestion calls become `ask_user_question`. Any `mcp__github__*` tools in the parent repository's live project-map file are its own additions. The template's project-map tool list above is the one to port.

## 7. Hooks

Installed settings (`root/dot-claude/settings.template.json`):

```json
{
  "env": { "ENG_DEFAULT_BRANCH": "{{DEFAULT_BRANCH}}" },
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/session-start.mjs"] }] }],
    "PreToolUse": [{ "matcher": "Bash|PowerShell", "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard-bash.mjs"] }] }]
  }
}
```

### 7.1 Command guard

The matcher is fine. Grok keeps `Bash` as an alias of `run_terminal_command`, so `Bash|PowerShell` selects the shell tool.

The script then does this (`guard-bash.mjs`, main entry):

```js
const tool = input.tool_name || 'Bash';
if (tool !== 'Bash' && tool !== 'PowerShell') process.exit(0);
const command = input.tool_input?.command;
// ...
result = decide(command, realCtx(cwd, projectRoot), { mode: tool === 'PowerShell' ? 'powershell' : 'bash' });
```

Grok's stdin sets `tool_name` to `run_terminal_command` (and also sends `toolName` with the same value). The script exits 0. Every command is allowed, including `git stash` and `git push`. PowerShell mode is never selected, so even after the name check is fixed, a Windows command would be tokenized with bash rules unless the mode is chosen separately.

The script is fail-open on a parse error and on an internal exception. That is intentional for Claude, where a hook bug must not freeze the session. On Grok, hooks also fail open unless the handler sets `failClosed: true`. The tool-name early-exit is a hole in both designs: it is a successful allow.

**Required change:**

- Treat `run_terminal_command` and `Shell` as the shell tool, and still accept `Bash` and `PowerShell`.
- Read the command from `tool_input.command` or `toolInput.command`.
- Select `powershell` when `tool_name` is `PowerShell`, or when the tool is `run_terminal_command` or `Shell` and `process.platform === 'win32'`. Select `bash` otherwise. This host's Grok shell is Windows PowerShell 5.1, so the PowerShell tokenizer is the one that matches the bytes the model sends here.
- Prove it with a live throwaway `git stash`. The message must start with `guard-bash: "git stash" is blocked`. `node .claude/hooks/guard-bash.mjs --self-test` does not send Grok's tool name, so it does not prove the live path.
- Grok's own dangerous-command list already prompts for `git push` and `rm`. That layer is skipped by always-approve. A fixed hook still denies under always-approve, which is why the hook stays.
- `!` history-style commands in the Grok TUI raise no `PreToolUse` at all. The engineering rule remains: commit and push go through `run_terminal_command` as `git -C <literal path>`.

### 7.2 Session start

`session-start.mjs` always exits 0 and writes exactly:

```js
{ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } }
```

The user guide says observe-only events, `SessionStart` included, read only a top-level `systemMessage`. `hookSpecificOutput.additionalContext` is delivered for an allowing `PreToolUse`, which is a different event. Subagent sessions do not fire `SessionStart`, so a builder does not get this briefing unless the spawn prompt repeats the pointers.

The script looks up memory at:

```js
path.join(os.homedir(), '.claude', 'projects', path.resolve(dir).replace(/[^A-Za-z0-9]/g, '-'), 'memory')
```

It also tries the git common directory's parent, lists `docs/handoff/NNN_*.md`, and lists handoffs that exist only on local `plan/*` branches. The 9,000-character cap can stay.

**Required change:** emit a top-level `systemMessage` with the same text. When `GROK_HOOK_EVENT` is set, that field is the one Grok reads. Keeping `hookSpecificOutput` in the same object lets one script still serve Claude Code. Confirm Grok ignores the extra key on `SessionStart`. If it rejects the object, emit `systemMessage` only under `GROK_HOOK_EVENT`.

Point START HERE at files that exist for Grok: `docs/plan_sequence.md`, the newest `docs/handoff/NNN_*.md`, and the workspace topics that hold project state. A path under `~/.claude/projects/.../memory` will be missing after a Grok-only seed.

### 7.3 Branch env and `${CLAUDE_PROJECT_DIR}` in `args`

`ENG_DEFAULT_BRANCH` sits in the top-level `env` object of settings. Grok documents `env` on the handler, and it passes those values through. It does not document copying `.claude/settings.json`'s top-level `env` into the hook process. Treat injection of that top-level block as unverified. The guard already falls back to `origin/HEAD`, then `main`, and it ignores a value that still contains `{{`.

Put the branch on the handler:

```json
"env": { "ENG_DEFAULT_BRANCH": "main" }
```

Use the real branch name from setup, not a leftover `{{DEFAULT_BRANCH}}`.

`${CLAUDE_PROJECT_DIR}` expansion is documented for `command` and `url`, not for `args`. If a live hook logs the literal string `${CLAUDE_PROJECT_DIR}`, rewrite each handler as one command:

```json
"command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/guard-bash.mjs\""
```

`AI_SETUP_GUIDE.md` already contains that fallback for Claude. Make the check part of the Grok proof, not an assumption.

Hooks do not load until the folder is trusted and a session starts that reads settings. "Restart Claude Code" in the setup guide becomes "trust the folder, then start a new Grok session."

## 8. Memory

**Claude seed** (`memory_seed/`): `MEMORY.md` plus `user_profile.md`, `project_state.md`, and twelve `feedback_*.md` files (autonomous operation, decision briefs, fix every finding, no bandaids, one ready PR, plan size, review budget, parallel subagents, always checkpoint, full gates, usage as a constraint, worktree hygiene). Frontmatter is Claude auto-memory: `name`, `description`, `metadata.type` of `feedback`, `user`, `project`, or `reference`. Index lines are kept under about 200 characters. `install.mjs` does not copy this. Phase 6 of the setup guide copies it after the owner agrees, and only into the slug directory Claude Code created. The template says to verify the slug rather than assume it, and to seed the main checkout because a worktree's slug is unverified.

**Grok.** Memory lives at `~/.grok/memory-v2/global/` and `~/.grok/memory-v2/workspaces/<project>-<hash>/`, with `topics/`, `observations/_inbox/`, and a generated `MEMORY.md`. Do not edit the generated index. Write one topic file per rule. The manifest is injected, and the model reads topics whose titles match the work. Memory is off when no setting turns it on (`[memory] enabled` / `[memory_v2] enabled`). Old `~/.grok/memory/MEMORY.md` sections import once into topics. Worktrees of the same repo share one workspace scope, so the Claude worry about a second slug per worktree does not apply. Standing rules that must apply on every turn belong in `CLAUDE.md`, which loads whether or not memory is on. The template already duplicates those rules into `CLAUDE.md`. Keep that.

**Change:** stop copying the seed into `~/.claude/projects/<slug>/memory/` for a Grok project. Write each feedback file into the workspace `topics/` directory as one topic, with a title the manifest will show. Fill `user_profile` and `project_state` from the owner interview the same way. Leave Claude frontmatter behind or ignore it. Grok does not use `metadata.type` or the 200-character index cap.

## 9. Plans, worktrees, and the orchestrator loop

The engineering plan is `docs/plans/NNN_*.md`, numbered by `node scripts/eng/next-plan-number.mjs`, linted by `plan-lint.mjs`, with checkable acceptance in §6. Design review is two lenses and at most two rounds. The build is in a worktree:

```text
git worktree add --no-track ../{{REPO_NAME}}-wtNNN -b plan/NNN_short_name origin/{{DEFAULT_BRANCH}}
```

Grok plan mode is a different object. `enter_plan_mode` / `exit_plan_mode` use `~/.grok/sessions/<cwd>/<session-id>/plan.md` and an approval step. Do not route `docs/plans/` through it.

Grok's `isolation: "worktree"` is a throwaway copy for a subagent, and it cannot be combined with `cwd`. The plan branch has to be the worktree the template already creates. Spawn the builder with `isolation: "none"` and `cwd` set to that worktree path.

The loop itself is the orchestrator skill, with decision briefs when the owner must rule. A Grok workflow (Rhai under `.grok/workflows/`, or the daemon route's generated JavaScript) can encode the same stages. The user guide notes that a Rhai worktree isolation has no daemon counterpart and blocks conversion, and that `--effort` is not available on that route yet. Keep the skill-driven orchestrator so the owner still gets mid-loop briefs. A workflow is optional, and it has to pause for those briefs.

Encoding the whole loop as a workflow is a later choice. It is not required for the kit to run.

## 10. Setup and the machine

`global/GLOBAL_SETUP.md` requires git, a `gh` fine-grained token with no Administration permission, Node (the hooks and `scripts/eng` are Node even when the product is not), a CI runner, and branch protection set by the owner. It also requires Claude Code: `claude --version`, and optionally `claude mcp list`.

**Grok replacements:**

- `grok --version` instead of `claude --version`.
- `/hooks-trust` or `grok --trust` before any hook proof.
- `/model` lists Grok model ids. Fill `{{MODEL_STRONG}}` and `{{MODEL_CHEAP}}` from those ids.
- The hook proof is a new trusted session and a throwaway `git stash`, not `--self-test` alone.
- Optional codebase-memory: confirm the MCP server with Grok's MCP tools. Skip the copy into `~/.claude/skills/` when that server is already connected.
- The owner still sets branch protection. The setup AI still does not install tools without an explicit yes. At most four questions at a time, as mini decision briefs. That owner protocol is in the skills and does not depend on Claude.

`AI_SETUP_GUIDE.md` phases 0–9 stay the sequence. Phase 1's Claude check, phase 5's "restart Claude Code", phase 6's memory directory, and the `claude mcp list` line are the edits. `START_PROMPT.md` can stay a paste prompt. Change the sentence that assumes Claude Code is the process being started.

## 11. What stays as it is

These pieces are the engineering model. They run from a shell the agent already has. No Claude API is involved.

- `docs/authority/**` after install: invariant registry, constitution, architecture, build sequence, glossary, and the small registries. They stay read-only. An owner ruling is the sign-off for exactly the edit the ruling names.
- Plan format, epic format, and the templates in `docs/templates/` (`plan.md`, `builder_brief.md`, `verifier_brief.md`, `decision_brief.md`, `handoff.md`, `gate_report.md`, `review_findings.md`, `epic.md`). Tokens in templates stay tokens until a document is filled for one use.
- `scripts/eng/plan-lint.mjs`, `next-plan-number.mjs`, `drift-check.mjs`, `closeout-guard.mjs`.
- `.github/workflows/ci.yml`: Drift Check always, Build and Test skipped on drafts, `CI gate` with `if: always()` red on a draft, a skip, a cancel, or a failure. Required checks are Drift Check and CI gate. `workflow_dispatch` is the full proof run. Placeholders `{{INSTALL_CMD}}` and `{{BUILD_CMD}}` are product commands, filled at setup. Drift-check stays non-strict until the setup PR merges, then switches to `--strict`.
- `.github/pull_request_template.md`.
- Records: `docs/follow_ups.md`, `docs/manual_smoke_check.md`, `docs/operations/things_to_do_at_launch.md`, `docs/handoff/`, `docs/gate-reports/`, `docs/plan_sequence.md`.
- The authority interview (`QUESTION_BANK.md`, `FILLING_PROTOCOL.md`, `EXISTING_PROJECT_SURVEY.md`). It fills the authority shells and the `<!-- SETUP -->` blocks. The questions are product questions.
- Markers: `[NEEDS CLARIFICATION]`, `[PROVISIONAL]`, `[PROPOSED]`, `<!-- FILL -->`, `<!-- SETUP -->`, `{{TOKEN}}`.
- The "never drop" list: the authority stack, plans with checkable acceptance, a different agent verifying the builder, the record files, and owner decisions on product, price, and authority.

`install.mjs` can keep writing `.claude/` for the minimum port. It does not need a second copy of skills. It should gain a step, or the setup guide should, that writes `.grok/agents/` from the eight role files after they have been rewritten. That step is a port change. This document does not make it.

## 12. File-level change list

Do these when someone implements the port. This document does not edit them.

| Path | Change |
|---|---|
| `root/dot-claude/hooks/guard-bash.mjs` | Accept `run_terminal_command` and `Shell`. Choose PowerShell vs bash from the tool name and `process.platform`. Read both command spellings. Add a self-test case whose `tool_name` is `run_terminal_command`. |
| `root/dot-claude/hooks/session-start.mjs` | Write top-level `systemMessage`. Keep the Claude `hookSpecificOutput` shape when that still loads. Resolve START HERE from repo handoffs, `docs/plan_sequence.md`, and the Grok topics directory. |
| `root/dot-claude/settings.template.json` | Add handler `env.ENG_DEFAULT_BRANCH`. After a live check, collapse `command`+`args` if `${CLAUDE_PROJECT_DIR}` is not expanded in `args`. |
| `root/dot-claude/agents/*.md` | Rewrite into `.grok/agents/` (and keep or drop the `.claude/agents` copies based on the compat decision). Grok tool names, real model ids or inherited model, `tools` allowlists, no `disallowedTools` dependency. Prompts say which `SKILL.md` to read. |
| `root/CLAUDE.template.md` | Session start, skill loading, file-routing row, delegation, worktree shell wording, saving state. Leave product law. |
| `root/dot-claude/skills/orchestrator/SKILL.md` | Memory path, spawn, watchdog, usage-limit wording. |
| `root/dot-claude/skills/change-control/SKILL.md` | Shell is `run_terminal_command`. Windows chains with `;`. Commit with `git -C`. |
| Other skills and agent bodies | Replace "Load the skill" / Skill tool / Agent tool / Bash tool where those words are instructions to the model. |
| `memory_seed/README.md` and phase 6 of `AI_SETUP_GUIDE.md` | Destination is the workspace `topics/` directory. Do not edit generated `MEMORY.md`. |
| `AI_SETUP_GUIDE.md`, `START_PROMPT.md`, `global/GLOBAL_SETUP.md`, `README.md` | `grok --version`, folder trust, Grok model ids, live hook proof, new session. |
| `MANIFEST.md` | Update when the install paths change. Not before. |

Leave `root/docs/**`, `root/scripts/eng/**`, `root/dot-github/**`, and `authority_interview/**` on the product path above.

## 13. Recommended order

1. Trust a scratch repo and install the kit as it is, into `.claude/`. Confirm `CLAUDE.md` appears in `grok inspect` and that the sixteen skills list.
2. Fix `guard-bash.mjs` and prove `git stash` is denied in a new trusted session. Then prove a normal `git status` is allowed.
3. Fix `session-start.mjs` and confirm the briefing shows up as a system message. Confirm a second key in the JSON is ignored.
4. Move `ENG_DEFAULT_BRANCH` onto the handler `env`. Confirm the guard sees it (a commit on the default branch is denied; a commit on a plan branch is allowed).
5. Rewrite the eight roles into `.grok/agents/`. Confirm `grok inspect` lists all eight, including `implementer`. Spawn one read-only reviewer with a prompt that tells it which skill file to read.
6. Set `[subagents] max_depth = 1` for this project so builders cannot nest on the daemon route.
7. Seed workspace topics from `memory_seed/`. Ask a new session what the standing rules are, with memory on. Also confirm `CLAUDE.md` still carries those rules with memory off.
8. Rewrite `CLAUDE.md` and the two skills that name Bash, the Skill tool, and the Agent tool. Run one plan's dry lifecycle: number, lint, worktree, spawn with `cwd` and `isolation: "none"`, draft PR. Stop before ready and merge.
9. Move files to a native `.grok/` layout only if compat will be turned off. Turning compat off without that move drops skills and hooks together.

## 14. Proof checklist

Run this against an installed scratch project, in a trusted folder, in a new session.

- `grok inspect` shows `CLAUDE.md`, the sixteen skills, both hooks, and the eight roles.
- Throwaway `git stash` is denied. The first stderr line starts with `guard-bash: "git stash" is blocked`.
- `git status` is allowed.
- A commit on the default branch is denied. A commit on a throwaway `plan/` branch, via `git -C <literal path>`, is allowed.
- The session-start system message names `docs/plan_sequence.md` and the handoff or the project-state topic.
- `/orchestrator` or an automatic invoke opens the orchestrator skill.
- `spawn_subagent` with `subagent_type: "implementer"` starts, and its prompt includes the skill paths. A builder prompt does not include `spawn_subagent` when max depth is 1.
- A workspace topic from the seed is readable. The generated `MEMORY.md` was not hand-edited.
- `node scripts/eng/plan-lint.mjs` and `node scripts/eng/next-plan-number.mjs` run.
- Untrusted folder: state the negative result on purpose. Project hooks and project skills do not load until trust. That is a setup gate, not a script bug.

## 15. Open verification items

These are not settled by the files read for this comparison. Check them on the first port and write the result into the setup log.

- Whether `${CLAUDE_PROJECT_DIR}` expands inside hook `args`, or only inside `command` and `url`.
- Whether Grok injects the top-level `env` object of `.claude/settings.json`. The port should not depend on it.
- Whether a `SessionStart` JSON object that also contains `hookSpecificOutput` is accepted.
- Whether `effort:` and `disallowedTools:` on a markdown agent file are honored. The port uses `tools:` and `[subagents.models]` so the answer does not matter.
- Whether a future Grok build still surfaces `.claude/agents/*.md` as spawn types. The documented home is `.grok/agents/`. The port writes that home.
- Why this build's spawn list omitted `implementer` while including other parent-repo agents that also set `model: claude-opus-5-5`. No cause is claimed here.
- Windows PowerShell 5.1 versus pwsh on a given machine. The mode switch keys off `win32`. If a host's Grok shell is Git Bash on Windows, the platform check would tokenize with the wrong grammar. Confirm `grok`'s shell on that host before locking the rule.

## 16. What this file does not do

It does not edit `CLAUDE.template.md`, the hooks, the skills, `MANIFEST.md`, or the installer. It does not create `.grok/` in the parent repo. It does not change branch protection, CI, or authority documents. Implementing the port is a separate request.
