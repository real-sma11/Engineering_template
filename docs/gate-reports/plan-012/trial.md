# Plan 012: trial record

What was tried of the typed line that starts with `!`, before the script was built (2026-12-29). The plan's §2 is the
short form. Nothing here was run with a real model's account: the model was scripted.

## Where a typed line runs

| Who, program and system | Tried | Result |
|---|---|---|
| Owner, Claude Code on Windows | `! git --version`, typed | shows a version (`git version 2.51.0.windows.1`), and the AI commented on it |
| Codex on Windows | `! git --version`, typed | not tried |
| Trial, Claude Code 2.1.358 on Linux | `! cp …` over a guard file and an authority doc, with a hook that refuses every tool call | written in all six modes; no hook fired; the AI's own `cp` was refused each time |
| Trial, Codex CLI 0.177.4 on Linux (CI, in tmux) | a line that writes a file in `.codex/` and `docs/authority/x.md`, in read-only and in workspace-write | both written in both; the AI's own write to `.codex/`: "Read-only file system" |

## Claude Code 2.1.358, Linux, throwaway projects

| Tried | Result |
|---|---|
| A prototype of the script with the real guard, in auto, plan, don't-ask and bypass mode, once after the AI's `cd` | the change is on screen; the arrow-up key brings the line back; with the code behind it the file is written |
| The same kind of line by `claude -p`, by an SDK program, by a schedule or by `codex exec` | plain text; nothing runs |
| Output of 29,000 and of 31,000 characters | the first is shown to its last line; of the second only the start |

## Codex CLI 0.177.4, Linux in CI

Workflow runs 52489835989, 52490384399 and 52491075416 of the branch `trial/typed_approval`. The last one is the one to
read.

| Tried | Result |
|---|---|
| Does a hook fire for a typed line? | none of the five registered ones, and no model request; the AI hears of the line with the owner's next message |
| 20, 60 and 400 lines of output | 20 whole; of 60 and 400 the first and last lines, with "… +352 lines (^t to view transcript)"; Ctrl+T and Page Up show all 400 |
| A typed line changes `.codex/hooks.json` | the hooks go on running in the open session; the next session says "Hooks need review" and does not run them until the owner trusts them |

## Not known

`!` on macOS, in VS Code, in the Desktop app's Code tab and in the Codex app; Codex on Windows; in Codex the folder a
line runs in after the AI's `cd` (the script does not depend on it) and the arrow-up key.
