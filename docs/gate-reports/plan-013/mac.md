# Plan 013 · One try on a Mac (CLD-007, ruling 2a)

Run once on GitHub's `macos-latest`, on the branch `trial/mac` made from `main` at `02337b4`, before this plan's own changes. The branch is never merged. Nothing was repaired.

| Run | Machine | Result |
|---|---|---|
| Mac run 53030582315 | macOS 26.7.3, arm64, Node 24.24.0, git 2.56.1, bash 3.2.57 | 13 of 14 test files passed: 123 cases. `components.test.mjs` failed in one of its 69 cases. Guard self-test 715/715. 8 minutes 45 seconds |

## The failed case

`the kept folder is stored as it is spelled on disk`: the test expects that `--keep-authority DOCS/Rules` is refused when the folder is called `docs/rules`. The usual Mac disk does not tell letter case apart, so there the two are the same folder, and the installer accepted it.

**The cause, by reading:** the test, not the installer. It treats every system but Windows as one that tells letter case apart; another case in the same file already counts the Mac with Windows. The code that finds the folder's real spelling is the same for both. The rest of this case, five more spellings, did not run on the Mac.

## What this does not show

- Claude Code, Codex or Claude Desktop on a Mac: no client was started, only the kit's scripts and tests. The step with the pinned Codex CLI was left out.
- A disk set up to tell letter case apart, an Intel Mac, and Node 22.

**If Mac is to be supported:** correct that one case, then add a Mac job. Both are for the owner to decide.
