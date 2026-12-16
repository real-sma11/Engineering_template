# Memory seed

## Local Codex path

Use the following procedure in place of the Claude discovery step when setting up [local Codex](../CODEX_SETUP.md). This is a shared, explicit file store. The optional installer never writes user memory.

1. Identify the project's actual main checkout and common Git directory. Ask the owner for permission for that project only. A refusal leaves files untouched and prevents autonomous operation without shared state. Do not assume Codex will inject these files.
2. For a fresh project with all clients closed, run `node .codex/session.mjs --bind --consent` from the project root. The command reserves an unused folder based on the main checkout. It records the main and common paths privately in `.engineering-binding.json`. An existing unverified folder, link or collision stops the operation. Never treat a matching slug alone as ownership.
3. If Claude already created the folder, have the operator confirm the exact project from the main checkout and review its files before access. Then, with all clients closed, run `node .codex/session.mjs --bind --consent --existing` from the project root. It writes `memory/.engineering-binding.json` with the canonical main and common paths (exclusive creation), prints the memory path and never replaces an existing binding: a conflicting binding stops it, and the owner resolves it. Do not write the binding file by hand.
4. Seed only missing files using steps 2 to 4 below, preserve existing facts and merge index entries. On restart verify the complete explicit reads of MEMORY.md, every HARD entry, project_state.md and the newest numbered handoff. Name the handoff on its own line in backticks. Use the main checkout for relative paths or an absolute path in a registered linked worktree.
5. When adding Claude later, stop both clients and check where Claude actually writes. If the locations differ, reconcile facts and indexes with the owner first. Do not overwrite or delete existing memory. The current adapter expects the main-path slug. Keep autonomous use blocked until both bindings resolve to one verified location. Never maintain two active histories.

A starter file memory for the AI orchestrator. Claude Code keeps a per-project memory directory that it loads at the
start of each session (the index `MEMORY.md`, plus the files it links). These files seed it with the engineering
model's standing rules so the first session already knows them.

## Where the memory directory lives

```
~/.claude/projects/<project-path-slug>/memory/
```

`~` is the user's home directory (`C:\Users\<user>` on Windows). The slug is the project's absolute path with every
character that is not a letter or a digit replaced by `-`. Examples:

| Project path | Slug |
|---|---|
| `C:\Code\MyApp` (Windows) | `C--Code-MyApp` |
| `/home/sam/code/my-app` (Linux) | `-home-sam-code-my-app` |
| `/Users/sam/code/my_app` (macOS) | `-Users-sam-code-my-app` |

**Verify, do not assume.** The exact slug rule is Claude Code's, and it can change. Start one Claude Code session in
the new project's root first, then list `~/.claude/projects/` and find the directory Claude Code created for this
project (the newest one, whose name matches the project path). Use that directory.

Whether a session started inside a git worktree gets its own slug (the worktree's path), and so its own memory, is
not verified. Seed the memory of the main checkout, and run the orchestrator (and resume from a handoff) from the
main checkout.

## How to install the seed

`install.mjs` does not touch `~/.claude`. The setup AI copies this seed itself, following `AI_SETUP_GUIDE.md`, and
only after the owner agrees.

1. Find the project's directory as above. Create `memory/` inside it if it does not exist.
2. If `memory/` already holds files, do not overwrite them: copy only the seed files that are missing, and merge the
   seed index lines into the existing `MEMORY.md`.
3. Otherwise copy every file in this folder except this `README.md` into `memory/`.
4. Replace the placeholders (`{{PROJECT_NAME}}`, `{{OWNER_NAME}}`) and fill the `SETUP:` blocks in `user_profile.md`
   and `project_state.md` from the owner interview. Delete the `SETUP:` comments.
5. Start a new session and check that the memory index is loaded (ask "what do you remember about how this project
   works?").

## Format of a memory file

```
---
name: feedback-short-name
description: "one line: the rule, specific enough to decide relevance from the index"
metadata:
  type: feedback        # user | feedback | project | reference
---

The rule or fact, stated plainly.

**Why:** what happened or what the owner said that makes it a rule.

**How to apply:** when it applies and what to do.
```

One fact per file. Rulings and standing feedback from the owner are written the same day. Link related files with
`[[name]]`. Keep each index line under about 200 characters; the index is loaded only up to a size limit, so detail
belongs in the files.
