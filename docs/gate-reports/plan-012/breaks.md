# Plan 012 — breaks by hand and an attack (TYP-005)

Done on 2026-12-29 at `ed84f8b` in a separate clone, by an agent that built nothing of this plan. Each break is one
exact replacement in the code; `tests/approve-change.test.mjs` was run and the file was put back. Before the breaks it
gave 9 passed, 0 failed. A letter behind a number is a further break of the same rule. Git 2.43, Node 22, Linux.

All 11 rules are caught by at least one break. Of 41 breaks 40 were caught and 1 was not (R5b).

| Rule | What it says | Break | Case that failed |
|---|---|---|---|
| R1 | not protected | a file that is not protected passes | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` and `apply: a worktree, a kept folder, broken settings, a path with a space and é, and the printed line run by a shell` |
| R1b | not protected | the kept folder is taken from the environment | `apply: a worktree, a kept folder, broken settings, a path with a space and é, and the printed line run by a shell` |
| R2 | a link in `.proposed/` and at the target | a link in .proposed/ is followed | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R2b | a link in `.proposed/` and at the target | a link at the target is followed | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R2c | a link in `.proposed/` and at the target | .proposed/ itself may be a link | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R2d | a link in `.proposed/` and at the target | only the last part of a path is looked at | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R3 | not text | broken UTF-8 is read with replacement signs | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R3b | not text | a zero byte passes | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R3c | not text | the file of today is not looked at | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R4 | does not parse | broken JSON passes | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R4b | does not parse | a broken script passes | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R5 | the difference could not be shown | a difference that git did not give is passed over | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` |
| R5b | the difference could not be shown | the exit code of git is not looked at | **none** (F5) |
| R6 | too long, no code | one character more gets a code | `look: up to 20,000 characters get a code, one more or one line of 21,000 gets none` |
| R6b | too long, no code | the limit holds for the look only | `look: up to 20,000 characters get a code, one more or one line of 21,000 gets none` |
| R7 | hidden characters | control and format characters are printed as they are | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` and `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7b | hidden characters | other spaces are printed as they are | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7c | hidden characters | ignorable characters are printed as they are | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7d | hidden characters | the empty braille cell is printed as it is | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7e | hidden characters | a name in the heading is printed as it is | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7f | hidden characters | a name in the list of files is printed as it is | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R7g | hidden characters | the byte order mark is dropped | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R8 | line endings | a text keeps its own line ending | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R8b | line endings | a CR at the end of a line is never shown | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` and `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R8c | line endings | a last CR without a line feed is not shown | `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R8d | line endings | with both endings the first one counts | `look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass` and `look: line endings follow the file of today, a changed ending and every hidden character are shown` |
| R9 | each part of the code | the project is not in the code | `apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code` |
| R9b | each part of the code | the path is not in the code | `apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code` |
| R9c | each part of the code | the bytes of today are not in the code | `apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code` |
| R9d | each part of the code | the new bytes are not in the code | `apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code` |
| R9e | each part of the code | any code is accepted | `apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code` |
| R10 | a failed step names what is changed | a changed file is not named | `apply: a stop between two renames names what is changed, and the next look shows only the rest` |
| R10b | a failed step names what is changed | the text beside a file stays after a stop | `apply: a stop between two renames names what is changed, and the next look shows only the rest` |
| R10c | a failed step names what is changed | a stop ends with exit code 0 | `apply: a stop between two renames names what is changed, and the next look shows only the rest` |
| R10d | a failed step names what is changed | each file is written over at once, not beside | `apply: a stop between two renames names what is changed, and the next look shows only the rest` |
| R11 | the rule in `decide` | a plain start is not seen | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |
| R11b | the rule in `decide` | the name with a code is not seen | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |
| R11c | the rule in `decide` | the code of a program is not looked at | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |
| R11d | the rule in `decide` | Codex gives its general refusal | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |
| R11e | the rule in `decide` | a module loaded first is not seen | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |
| R11f | the rule in `decide` | --check is refused too | `guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass` |

One more break outside the list was caught by no case: `--text` left out of the git call. It is a second lock only: a file
with a zero byte is refused before git sees it.

## Attack: a change that the look did not show

Nothing got through on Linux, apart from the `.new` file that appears after the look (known, being repaired; seen here too).

- **Refused or harmless, as it should be:** `.proposed/` or the target's folder swapped for a link between the two lines;
  a link in the place of the text beside a target (removed, not followed); a hard link at the target; `.git/` and a file
  used as a folder in `.proposed/`; the kit in a subfolder without `.git`; a kept folder set to `.`, `..`, `/` or `docs`.
- **Shown as it is:** a line break and a false " (new file)" in a name; another letter case (a new file on Linux); a
  submodule, by its own script and from the outer project (the path names it).
- **A prepared text that imitates the end of the output:** each of its lines keeps the `+` in front, the real line stays
  last, and a false code is refused.
- **Git:** 28 settings of the user, one at a time, and an attributes file with `-diff`, `text` and
  `working-tree-encoding` changed no shown line. One (`diff.orderFile` on a missing file) ends in a refusal.

Found:

- **F2.** A changed `guard-bash.mjs` that parses but does not load (an import of a file that is not there) is approved and
  written. After that the guard does not load, and this script refuses its own repair.
- **F3.** Two lines can look equal in the look: spaces at the end of a line, a tab for spaces, `é` as one sign or as two, a
  Cyrillic letter for a Latin one. The change is shown as a `-` and a `+` line, but not what differs.
- **F6.** A `.approve-tmp` left by a killed run is removed only when the same file is approved again; no look names it.

## The rule in `decide`

About 150 forms were given to `decide`, not run; eight of the Bash forms that passed were then started in a throwaway project, without a code.
Refused: a path with `..`, a plain variable, `npx`, `npm exec`, `bash -c`, `env`, `sudo`, `Start-Process`, `iex`,
`import()` with the name in it. A copy in another folder passes and does nothing ("does not lie in the .claude/hooks").

- **F1.** Ordinary forms pass, with a code too (the PowerShell ones were not started): in Bash `export F=…; node $F`, `declare`, a `for` loop,
  `node .claude/hooks/approve*.mjs`, `find … -exec node {}`; in PowerShell `node (Resolve-Path …)`, `Join-Path`, `$env:F`.
  Without a code also `nodejs …` and `node --disable-warning X …`.
- **F4.** Refused though it only writes text: the line put into a document with `echo … >>`, `Add-Content` or `Set-Content`.
  A heredoc, `sed`, `git commit -m` and `gh pr create` with the same line pass.

## Known limits

- A link made to the script (`ln -s`) and a name built inside a program pass. Both need intent.
- A few empty signs outside the listed classes are printed as they are, such as U+1D159 and U+13441.
- Not tried: Windows and macOS (junctions, 8.3 names, PowerShell itself), either client live, and how a client shortens the output.

## What was done about each finding

By another agent, on 2026-12-29. Each fix had a failing case or self-test row first. The table and the findings above are as
they were written. "The self-test" is the one of `guard-bash.mjs`.

| Finding | What was done | What holds it | Commit |
|---|---|---|---|
| F1 | A script named by a pattern that fits `approve-change.mjs`, or by a variable, `{}` or a computed path in a command that holds the name, is refused with and without a code. `nodejs` counts as `node`; `--title` and `--disable-warning` take a value. Narrower than the fix that was proposed: only the last part of the path is looked at, `--check` and `--test` pass | 28 rows in the self-test (15 refused, 13 pass), and nine forms in the `guard:` case | 3e731c6 |
| F2 | After a change of a script in `.claude/hooks/` the guard runs its own test (0.3 seconds on Linux). If it fails, the old bytes of the whole set are put back, a new file is removed again, and what was prepared stays | `apply: a changed guard that does not load or fails its own test is put back with the whole set` | 491d01a |
| F3 | A space or tab at the end of a `+` or `-` line is shown as `<U+0020>` or `<U+0009>`. The guide says: if two lines look the same, ask before you approve | two rows in `look: line endings …`; the guide by reading | 1613e10 |
| F4 | `change-control` says to write the line into a text with the edit tool. The rule is as it was | reading | 40ed692 |
| F5 | A row with a git that prints a difference and ends with 2. With the exit code left out (R5b) it is red | `look: a file that is not protected …` | 491d01a |
| F6 | The manual check says what a leftover `.approve-tmp` is. No look names it | reading | 40ed692 |

**Named limits of the rule in `decide`,** not closed: a link to the script or a copy of it; a loop over all of
`.claude/hooks/*.mjs`; the script on standard input (`node - < …`), under another program name (`node22`,
`` `which node` `` without a code), or put together inside a program. A script in a variable that the command does not set is
refused when the same command also names `approve-change.mjs`; made as two calls they pass.

**Of F3 as a whole:** a tab for spaces inside a line, `é` as one sign or two, and look-alike letters still look equal.
