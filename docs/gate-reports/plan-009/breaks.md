# Plan 009 — breaks by hand and an attack (PRF-011)

Done on 2026-12-29 at `1c69b95` in a separate clone, by an agent that built nothing of this plan. Each break is one
exact replacement in the code; one case was run, the file was put back, and `git diff` was empty. Before the breaks the
two test files gave 23 passed, 0 failed. A letter behind a number is a second break of the same rule.
Git 2.43, Node 22, Linux.

All 53 rules are caught by at least one break. Of 65 breaks 64 were caught and one was not (R23b).

| Rule | What it says | Break | Case that failed |
|---|---|---|---|
| R1 | Status | any Status is accepted | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R2 | open box | open boxes are only noted | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R3 | open box behind `*` | the reader takes `-` and numbers only | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4 | result | a tick without a result passes | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4b | result | any `✅` is enough | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R5 | no readable task | a box in any form counts as readable | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R6 | linter FAIL | only a WARN is passed on | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R7 | one line "Last check" | of two lines the first counts | `plan: the record needs one readable line "Last check" with a PASS at a commit of the branch` |
| R7b | one line "Last check" | text may follow the hash | `plan: the record needs one readable line "Last check" with a PASS at a commit of the branch` |
| R8 | FAIL | a FAIL is read as a PASS | `plan: the record needs one readable line "Last check" with a PASS at a commit of the branch` |
| R9 | foreign commit | any commit in the repository counts | `plan: the record needs one readable line "Last check" with a PASS at a commit of the branch` |
| R10 | code after the PASS | compared with the end result only, not commit by commit | `plan: code after the PASS, an authority document and code moved into a records folder are refused, records are not` |
| R10b | code after the PASS | never refused | `plan: code after the PASS, an authority document and code moved into a records folder are refused, records are not` |
| R11 | code moved into records | renames are followed | `plan: code after the PASS, an authority document and code moved into a records folder are refused, records are not` |
| R12 | `docs/authority/` | counts as a record | `plan: code after the PASS, an authority document and code moved into a records folder are refused, records are not` |
| R13 | merge conflict | merges are left out | `plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts` |
| R14 | task removed | not looked for | `plan: a task the checker saw and that is gone is refused` |
| R15 | `origin` first | the local branch first | `plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts` |
| R16 | branch number | the number of the branch is not read | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R17 | plan changed on another branch | other branches are never judged | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R18 | new PROPOSED plan | left alone like an old one | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R19 | plan removed | passed over | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R20 | missing commit | a default branch that is not here is passed over | `plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts` |
| R20b | missing commit | a head that is not here is passed over | `plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts` |
| R21 | §4.5 without a date | any date is accepted | `plan: the line "Merge with open tasks" is accepted only with words and a date the checker saw, and text from outside cannot start a log line` |
| R22 | §4.5 added after the PASS | not compared with the checked commit | `plan: the line "Merge with open tasks" is accepted only with words and a date the checker saw, and text from outside cannot start a log line` |
| R23 | `CI gate` job, not green or not there | a green run is enough | `ci: the newest run that says something decides, on recorded and made-up answers` |
| R23b | `CI gate` job, not green or not there | a gate that is not green passes when it exists | **none** at `1c69b95` (F4); caught since the fix, see the end |
| R24 | cancelled, a manual run in its place before the merge | runs of every event count | `ci: the newest run that says something decides, on recorded and made-up answers` |
| R25 | newer failed | a failed run says nothing | `ci: the newest run that says something decides, on recorded and made-up answers` |
| R26 | still going | a run that is not finished is passed over | `ci: the newest run that says something decides, on recorded and made-up answers` |
| R27 | no jobs | a run without jobs says nothing | `ci: the newest run that says something decides, on recorded and made-up answers` |
| R28 | earlier commit before the merge | walks back when ready too | `ci: an earlier commit counts only before ready and only when nothing but records follow it` |
| R29 | code merged in after the run | an earlier run counts whatever follows it | `ci: an earlier commit counts only before ready and only when nothing but records follow it` |
| R30 | `gh` failing | an error is an empty answer | `ci: another ready pull request, a branch behind, a commit that is not here, and a gh that is missing or refused` |
| R31 | the step on a ready pull request | an unreadable draft flag is skipped (project workflow) | `wiring: both workflows run the plan check on every ready pull request, with values from the environment` |
| R31b | the step on a ready pull request | the same in the kit's workflow | `wiring: both workflows run the plan check on every ready pull request, with values from the environment` |
| R32 | pattern `github` | the plain form is gone | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R33 | pattern `aws` | temporary keys (`ASIA`) are not seen | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R34 | pattern `stripe` | restricted keys are not seen | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R35 | pattern `slack` | rotating tokens are not seen | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R36 | pattern `google` | one character more is needed | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R37 | pattern `npm` | one character more is needed | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R38 | pattern `openai` | the old form is not seen | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R39 | pattern `anthropic` | one character less is enough | `keys: near misses and placeholders of each kind pass` |
| R40 | pattern `private-key` | PGP blocks are not seen | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R40b | pattern `private-key` | a header in program text is a key | `keys: near misses and placeholders of each kind pass` |
| R41 | text before a key | an escape does not end a word | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R41b | text before a key | a key may stand inside a word | `keys: near misses and placeholders of each kind pass` |
| R41c | text before a key | after a rejected match the search goes on behind it | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R42 | placeholders | words are looked for in one letter case only | `keys: near misses and placeholders of each kind pass` |
| R42b | placeholders | a capital and a small letter are not needed | `keys: near misses and placeholders of each kind pass` |
| R43 | their exception for private keys | eight in a row is a placeholder there too | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R44 | Slack's last part | any length | `keys: near misses and placeholders of each kind pass` |
| R45 | UTF-16 | read as it is | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R46 | white space in the fingerprint | only line feeds are left out | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R47 | earlier commits | only the newest commit is read | `keys: a key in an earlier commit of the branch fails, one the default branch had does not` |
| R48 | exact match of an entry | the file is not compared | `keys: an entry of the list allows one text in one file, and warns until the default branch has it` |
| R48b | exact match of an entry | the fingerprint is not compared | `keys: an entry of the list allows one text in one file, and warns until the default branch has it` |
| R49 | its WARN | a changed entry with the same fingerprint is quiet | `keys: an entry of the list allows one text in one file, and warns until the default branch has it` |
| R50 | git failing | is an empty list | `keys: no default branch is a warning, no commit yet is none, and no repository fails` |
| R51 | four characters printed | five | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R52 | files not there | are passed over in silence | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R53 | control characters | only a line feed is escaped | `keys: twenty hits of a file are printed, and text from outside cannot start a log line` |
| R53b | control characters | the same in the guard | `plan: the line "Merge with open tasks" is accepted only with words and a date the checker saw, and text from outside cannot start a log line` |

Three more breaks outside the list were caught by none of the 23 cases: a git failure while the earlier commits are read
taken as "nothing there", the `./` in front of the allow list's path on the default branch, and a head without a common
commit with the default branch only noted (F4).

## Attack

**The guard**, with real repositories and ordinary git commands: 45 ways to bring in an unchecked change or an open
task (one, a revert, could not be made as written), and 13 made-up answers of GitHub for `--may-ready-or-merge`. Refused, as they should be: code moved into or out of
a records folder, a changed file mode, code in the close-out commit or added to it by an amend, a rebase, an amended code
commit, another plan's branch merged in, a conflict resolved by hand or with `-X ours`, a merge with `-s ours`, extra code
in a merge commit, an old hash from `main`, a second open plan, `plan/009-x` and `Plan/009_x` as branch names, CRLF, a
record in UTF-16, an unclosed code fence, late code with a green run, a green run without its PASS, a run going again.
`gh pr` was not used; the answers came from the stand-in of the tests.

Found:

- **F2.** A task written `- [~] **ABC-002**` (also `[-]`, `[]`, `[/]`) is not seen as a task at all. When it was already
  written like that at the checked commit, a plan with it closes as DONE, and the linter says nothing.

**The leaked-keys check**, with 49 files that each hold one key made at run time (settings files, web addresses, logs,
program text, JSON inside JSON, notebooks, private keys of three kinds in eleven wrappings): 38 found. The 11 others are
under "Known limits".

- **F1.** The check crashes on an empty example of a private key when 40 letters or digits in a row follow within 200
  characters of its header, for example an `.env.example` with `...` as the key and a certificate below it. It then
  prints only `the check crashed: Cannot read properties of null`, names no file, hides every other hit, and no
  entry in the allow list can help.

**This repository's whole history** (218 commits of all branches, 936 file versions, 23 MB): `PASS leaked-keys` in 0.6
seconds; the branch alone (35 commits) in 0.4 seconds.

## Ordinary work

**Close-outs:** 28 tried, 21 accepted. Of the 7 refused, one is right as the plan has it (a BLOCKED plan beside its code).

- **F3.** A revert of a merged plan is refused, in both forms (the plan was PROPOSED before, or came with the pull
  request): `git revert` also brings back the plan's old text. The way out exists (keep the two records folders as they are
  on the default branch; tried, accepted), but no message names it.
- **F5.** A ticked sub-step without its own `✅ Done` is refused; so are `✅ **Done**` and `✅` with a no-break space or an
  emoji mark behind it. The message names the line and the form to write.

**Files:** 22 made-up files with long random texts (six kinds of lock file, 3 MB of base64 picture, a font, a source map,
20 MB of random bytes, 20,000 UUIDs and hashes, tokens of other kinds, certificates, documentation, class names) gave two false
alarms: `.sk-` + `admin-dashboardHeaderContainer` in a style sheet and a Slovak text name of the same start (F6). Before
F1 was put right in a trial copy, the crash hid this result.

Real files on the machine, about 93,000 in six trees (npm packages, Python packages, a cloud provider's tools, Ruby, the
system's shared files; 2.1 GB, at most 1.7 seconds a tree): 28 hits in one tree, all real key texts (test certificates and
Google's public web keys), 0 false alarms.

**Invented keys in tests:** 22 of the kind people type into a fixture; 16 fail the check, for example
`AK` + `IA1234567890ABCDEF` and `sk-` + `ant-api03-FakeKeyForUnitTests` (F6). One of them is a public example of Stripe.
With a trial fix, 8 of the 22 and none of the class names remain, and the same 38 keys are found.

## Known limits

- A plan on a branch with another name that is touched but left PROPOSED with no box ticked is named and not judged, as §4.1
  says, although its code is there. The same holds for more code on a plan that was DONE before.
- On `plan/009_…` the open Plan 010 in the same pull request is named and not judged.
- `DONE except ABC-002`, two Status lines (the last counts) and `✅ Done — NOT RUN` pass: the script does not read sense.
- A run that was cancelled after one of its jobs had failed says nothing, so an older green run of the same commit counts.
- A key is not seen: glued to a word or digit in front (`TOKENgh…`), after `\v`, an octal escape or `=3D` (e-mail
  source), in base64, cut in two in program text, in UTF-16 without its mark, or a private key built line by line with
  semicolons. A Slack key directly followed by `-prod`, and any key directly followed by `_example`, is taken for a
  placeholder.
- In a project that is a subfolder of its repository, earlier commits are named by the path from the top, so an allowed
  text needs a second entry with that path, and keys of the neighbouring folders are reported too.

## After the fixes (2026-12-29, at `d4a0b76`, by the fixer)

The text above is the reviewer's, at `1c69b95`; only the row R23b points here. Each new rule was broken by hand in the same way: 28 breaks, 28 caught (a row can hold three).
The fixes and what was not taken over are in [gates.md](gates.md).

| Rule | What it says | Break | Case that failed |
|---|---|---|---|
| R2b | a mark other than x in a box (F2) | such a line is no task | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R2c | the same | it counts as ticked | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R2d | the same | a link in a list is a task | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R2e | the same | a no-break space is no mark | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R2f | open box | an open box before a link is no task | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4c | form of a result (F5) | bold is refused | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4d | the same | an emoji mark is refused | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4e | the same | "Done" may stand on the next line | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R4f | the same | a no-break space is refused | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| R19b | way out of a revert (F3) | not named for a removed plan | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R19c | the same | not named for an unfinished plan | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R19d | the same | named for each removed plan | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R19e | the same | named for each unfinished plan | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R23b | `CI gate` job, not green (F4) | a gate that is not green passes when it exists | `ci: the newest run that says something decides, on recorded and made-up answers` |
| X1 | earlier commits (F4) | a git failure is an empty answer | `keys: a key in an earlier commit of the branch fails, one the default branch had does not` |
| X2 | the default branch's allow list (F4) | looked for from the top of the repository | `keys: an entry of the list allows one text in one file, and warns until the default branch has it` |
| X3 | no common commit (F4) | only noted | `plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts` |
| R43b | an empty private-key example (F1) | the crash is back | `keys: near misses and placeholders of each kind pass` |
| R43c | the same | it is a key | `keys: near misses and placeholders of each kind pass` |
| R42c | `replace`, `dummy`, `fake` (F6) | each word left out, three breaks | `keys: near misses and placeholders of each kind pass` |
| R42d | `aws` placeholders (F6) | each of the two runs and the repeated group left out, three breaks | `keys: near misses and placeholders of each kind pass` |
| R42e | `openai` without a digit (F6) | is a key | `keys: near misses and placeholders of each kind pass` |
| R42f | the same | a long key without a digit is a name | `keys: each kind is found and named without the key, whatever stands before or behind it` |
| R4b | result | any `✅` is enough, on the new form | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |

**The price of F6.** Of 300,000 random keys of each kind, the check drops by chance (before the fix, after it): `github` 14, 25; `stripe` (99 characters) 23, 64; `anthropic` (95) 22, 52; `openai` (150) 40, 103; `aws` 3, 6. At worst that is about one real key in 2,900.

## After the pre-merge check (2026-12-29, at `fbfb106`, by the fixer)

The rules that V1, V2, V3 and V5 add or that had no case, broken in the same way: 14 breaks, 14 caught. The findings are in [gates.md](gates.md#pre-merge-check).

| Rule | What it says | Break | Case that failed |
|---|---|---|---|
| R54 | the way out of a revert (V1) | the old `git checkout` is named again | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R54b | the same | `git restore --source` as the second command | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R54c | the same | the patch is made the wrong way round | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R54d | the same | `milestone-gate` names another command | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R54e | commands in messages (V1) | another message names `git reset --hard` | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R55 | no change at all (V2) | passes as "only records changed" | `plan: which plan is judged on a plan branch, on another branch, with records only and without a plan` |
| R55b | the same | refused in `--plan-closed` only | `ci: another ready pull request, a branch behind, a commit that is not here, and a gh that is missing or refused` |
| R52b | files not there (V3) | a file in the place of a folder is not counted | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R56 | a file that cannot be read (V3) | the crash is back | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R56b | the same | passed over in silence | `keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted` |
| R21b | "Merge with open tasks" (V5) | any Status is accepted with it | `plan: the line "Merge with open tasks" is accepted only with words and a date the checker saw, and text from outside cannot start a log line` |
| R4g | result (V5) | a heading does not end a task | `plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name` |
| X4 | allow list (V5) | a byte order mark is not removed | `keys: an entry of the list allows one text in one file, and warns until the default branch has it` |
| X5 | earlier commits (V5) | only the first 50 MB are read | `keys: a key in an earlier commit of the branch fails, one the default branch had does not` |
