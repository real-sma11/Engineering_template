# Global skills

For local Codex, with separate operator consent and a working approved provider, inspect the entire codebase-memory skill and copy its directory to `~/.agents/skills/codebase-memory/` only if absent. Confirm discovery and provider access in a fresh session. Resolve an existing skill manually. Neither project installer changes global skills.

Skills in this folder are installed **per user**, in `~/.claude/skills/<name>/SKILL.md`, not per project. They
apply to every project on the machine.

| Skill | What it is | Needs |
|---|---|---|
| `codebase-memory` | A third-party helper skill: teaches the AI to answer structural code questions (who calls this, what does it call, what does a change affect, dead code) from a code knowledge graph instead of long text searches. | Its MCP server (a code knowledge-graph server providing the tools the skill names: `index_repository`, `search_graph`, `trace_path`, `detect_changes`, …), installed and registered with Claude Code. |

**Optional.** Without the MCP server the skill is useless and should not be installed: the AI falls back to normal
search, which works, only more slowly. The owner approves the server install (see `global/GLOBAL_SETUP.md`).

`install.mjs` does not touch `~/.claude`: the setup AI installs a global skill itself, following
`AI_SETUP_GUIDE.md`, and only after the owner agrees.

To install: copy `global/skills/codebase-memory/` to `~/.claude/skills/codebase-memory/` (create the folders if they
do not exist), then start a new Claude Code session and check that the skill is listed.
