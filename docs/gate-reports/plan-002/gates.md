# Plan 002 · Gate record

[Plan](../../plans/002_install_components.md) · one row per task: the command that proves it and what it printed. A
failed or skipped check is written down as exactly that.

Local runs use Node 24 on Linux in a clean shell with no Git configuration overrides. Windows is proven only by the
`windows` job of the "Engineering kit" workflow.

| Task | Command | Result |
|---|---|---|
| Baseline | Workflow run 52128226684, dispatched on `5374aa3` before any change | `quick`, `linux`, `windows` and `CI gate` passed |
| CMP-001 | `node tests/goldens/create-goldens.mjs --kit <worktree at 51f1b22>`, then `--check` | 19 goldens written, `19 goldens match` |
| CMP-001 | `node tests/run.mjs` (Linux) | `All 41 passed, 0 skipped, 0 temporary folders left` |
| CMP-001 | One installer message changed in a throwaway copy | The golden case failed and named `install-3-existing-files.json` |
| CMP-001 | `grep -rE 'engineering-kit-test-\|[0-9]{4}-[0-9]{2}-[0-9]{2}T' tests/goldens/default` | Prints nothing |
