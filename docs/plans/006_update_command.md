# Plan 006: Record which kit version a project has, check its kit files, and bring it to a newer kit with one command that never overwrites the project's own changes

**Status:** DONE
**Created:** 2026-12-28
**Risk class:** Class A — changes the installer and the drift check that every installed project runs, and adds a command that rewrites installed files. No product code; the kit has no registry or invariant of its own.
**Branch:** plan/006_update_command, new off `main` c41d3d1
**Task ID prefix:** UPD-NNN
**Total tasks:** 14 (UPD-001 … UPD-014)
**Origin:** Draft roadmap of 2026-12-17 (`docs/gate-reports/plan-002/memory.md`, "After this plan": "A version record in each project, a check that its files match, and one update command that never overwrites the owner's changes"). Owner, 2026-12-28: "proceed with plans 6,7,9".
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

A project keeps the kit text it was set up with. Nothing in it says which text that was, and nothing brings later changes in:

- **No version.** The installer's record line holds the parts and three counts (`install.mjs:959`), no kit version.
- **Later changes stay out.** Between `51f1b22` and `c41d3d1` the kit changed 22 installed files and added the `feature` skill. `--list-components` looks only for five marker texts (`install.mjs:208`, `components.json` `currentMarkers`) and says nothing about the rest. The guide says so itself: "It does not notice other changes, such as a sharper rule or a new skill" (`AI_SETUP_GUIDE.md`, "Updating an older install").
- **The only way is by hand.** `--show <file>` prints the new text, and someone merges it into a filled file without seeing the text it was filled from. A second installer run is refused, and `--force` overwrites the project's changes (`install.mjs:228-236`).

The owner's own projects were set up before today. Bringing them onto the current kit follows this plan and needs it.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1)

| What | Today | Evidence |
|---|---|---|
| Parts and kept rules folder of a project | Read from the setup log, including lines from before parts existed | `readRecord`, `install.mjs:177` |
| Kit text with a kept rules folder | Rewritten by the rules of that kit's own `components.json`, in the installer | `makeRewriter`, `install.mjs:673` |
| Safety helpers to reuse | `git` without environment overrides (it also drops `GIT_INDEX_FILE`, which unpacking needs: UPD-003), `uncommitted` (sees text that `git status` hides: files marked skip-worktree or assume-unchanged, and ignored files), `follow`, `checkWay`, `safeRel`, `digest` (CRLF read as LF), `writeOne` (temporary file, then rename) | `install.mjs:312-319`, `337`, `380`, `423`, `455`, `472`, `738` |
| Who changes installed files after the installation | The setup fills tokens and `SETUP` blocks in `.md`, `.json` and `.yml` files; it must not change text in the `.mjs` programs | `AI_SETUP_GUIDE.md`, phase 5 steps 4 to 7 |
| Projects may add a drift check | "add your own entries to the array" | `root/scripts/eng/drift-check.mjs:4` |
| Codex copies | Held by their own inventory and digests; `--upgrade` refreshes them from a clean tree | `enable-codex.mjs:109`, `codex/.codex/files.mjs` |
| `.new` files | The installer writes them; only `enable-codex.mjs` refuses to go on while one waits. The drift check does not look for them | search for `.new` in both |
| The kit folder in a project | Ignored by git, so it is absent in a worktree and in CI. The owner may delete it after setup | `root/gitignore.append.txt`, `HUMAN_GUIDE.md` section 14 |
| Kit files filled **before** the installation, in the kit folder itself | `docs/authority/`, `docs/INDEX.md` and the record files such as `docs/follow_ups.md`. So a kit folder after a normal setup is never clean, and what it installs there is the owner's text | `AI_SETUP_GUIDE.md:33-38`, `141`, `277`, `338`; `FILLING_PROTOCOL.md`, "Paths during setup" |

`main` will have moved when the build starts (Plan 010 changes eight role files and one sentence of the setup guide): UPD-001 checks every line number and count of this plan again.

Searches: nothing else in the kit names a version of installed text. `codex/version.txt` is the Codex layer's own.

**Probes (2026-12-28, Linux, git 2.43, in throwaway folders):**

- **Kit versions.** `main` holds five versions of the installed text: `1606e6d`, `5dc1280`, `51f1b22`, `857ee4b`, `c41d3d1`. An earlier commit is unpacked with `git read-tree` and `git checkout-index` under a separate index file, without touching the kit folder. **Its own installer, run in an empty repository, gives its exact text** in about 0.1 s.
- **Three-way merge.** For each of the first four versions: a project with every token filled, `SETUP` blocks removed and files edited, merged with `git merge-file` to today's kit. 17 to 22 of the kit's files had changed; 4 to 6 were untouched and replaced, 10 to 13 merged cleanly, 3 had conflicts, nearly always where a filled token stands on a line the kit changed. Filling the old and new text with the project's values first leaves 0 or 1 conflict. It is not worth the extra code (§5).
- **Finding the version of a project without a record**, by the rule of §4.3, on 34 projects: all four older versions, each filled and edited, with a quarter, half or all of the changed files brought up to date by hand but for their smallest hunk, with 5, 20 or 40% of all lines deleted, and with everything deleted that its own version had brought. 25 were found exactly. The other 9 were 4 projects updated by hand (a newer version found) and 5 whose owner had removed every change of their version (an older one found). In none was an added line of the owner lost or a left-out kit hunk missing from the list of §4.3. With the right version nothing deleted came back. With an older one it did: a single line in two projects, and in the one that had also deleted every new file, 19 lines and the dashboard's files (the command itself would not create those: a dashboard that is gone does not count as installed). All of it stands in files the output names as created, replaced or merged. Listed lines: about 30 in 4 files for an ordinary project.
- **From the setup to an update.** For each of the five versions: the kit folder filled as the guide says (and with a stray `.DS_Store`), installed, filled and edited, then a later kit that also changed a rules shell, the index and a record file. With the kit folder left filled, deleted, or first got as a zip, each with and without a record: 30 updates, all with the right version, the same result in every state, no line lost, no rules or record file changed, and nothing to do on a second run. An update run from the filled folder itself gave the same as one from a fresh clone. Recording as first planned gave no commit in any of them. `git pull` in the filled folder was refused every time, because it would overwrite the filled files.
- **Choosing a version per file**, as the first draft did, brings a deleted section back when the file then equals the older kit text, and calls a file partly updated by hand current. One version for all of them does neither.
- **What git would check out.** `git cat-file --batch --filters` in the project, with a text stored in the object folder of a temporary repository (`GIT_ALTERNATE_OBJECT_DIRECTORIES`), gives the bytes that text has at that path in this checkout, also for a path that does not exist yet, and writes nothing in the project. Tried with `core.autocrlf` true, false and input and with `eol=` attributes: `git add` accepted the result under `core.safecrlf=true` every time. A plain LF file was refused in the three set-ups that check out CRLF (exit 128).
- **Merges that lose a rule.** Two sides that each add the same key in different places of a `.json` or `.yml` file merge with exit 0, and only the last key counts.

- **Kept rules folder.** An empty repository with a copy of the folder and the setup-log line `installer-components: authority authority=kept:<folder> installer-run: …` lets `--only claude,dashboard` write the exact text of the first installation, also after the owner filled an added list by a ruling. It works with the installers of `857ee4b` and `c41d3d1`.
- **Codex.** After a changed and a new skill were committed, `enable-codex.mjs --upgrade --apply` brought both copies in with an unchanged `version.txt`, and the strict drift check passed.
- `git merge-file` exits 255 on a file with a NUL byte. A shallow clone answers `git cat-file -e <old commit>` with an error. This repository merges by squash: the last commit of a merged branch is unknown in a new clone, while its text equals the squash commit's.

## 3. What This Plan Delivers

1. **A record.** Every installation writes `docs/gate-reports/authority-setup/kit_record.json`: the kit commit of each part and a digest of each kit file as installed. It is committed with the project.
2. **A check.** The drift check gains `kit-files`: it fails on a damaged record, a `.new` file nobody merged, and conflict marks left in a kit file. It fails too when the record is gone, and names each kit program that differs from the kit's text.
3. **One command.** `install.mjs --update` replaces what the project never touched, merges kit changes into what it did, and leaves a file it cannot merge exactly as it is, with a marked `.new` beside it. `--dry-run` prints the same list and writes nothing. It never commits.
4. **It works for projects set up before this plan**, without any option.
5. The guides say how the AI runs it and what it does afterwards.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write.

| Step | Agents | Output tokens | Cached input | Dollars |
|---|---|---|---|---|
| Design review, two revisions, two fix-checks | 6 | 110,000 | 12 million | $7 to $11 |
| Build UPD-001 to UPD-010 | 2 | 175,000 | 27 million | $11 to $18 |
| Guides, UPD-011 and UPD-012 | 1 | 30,000 | 3 million | $1 to $3 |
| Breaks, independent check, fixes, CI runs, close-out | 3 | 90,000 | 14 million | $7 to $13 |
| Orchestrator | — | 30,000 | 6 million | $3 to $5 |
| **Total** | | | | **$29 to $50** |

These are guesses from the size of the work; Plan 002, larger, was put at about $40.

## 4. Design Detail

### 4.1 The record

```json
{ "schema": 1,
  "parts": { "claude": "<40-character kit commit, or null>", "dashboard": null },
  "files": { "CLAUDE.md": "<sha-256>", "docs/INDEX.md": null } }
```

- **`parts`**: one commit per part, because a part added later can come from another version. Parts and the kept folder themselves are still read from the setup log.
- **Filled in the kit folder** are the files the setup fills there before it installs (§2): every path of the part `authority`, the `records` (§4.4) and `docs/INDEX.md`. `components.json` names the last one under `"filledInKit"`.
- **The commit** is the kit folder's `HEAD`, when the kit folder is the top of its own repository (compared by real path, so the project's repository is never taken for it) and `git status` shows no changed or deleted file of the kit under `root/`, `keep_authority/`, `install.mjs` and `components.json`, those filled in the kit folder left out. Otherwise (a zip download, another uncommitted kit change, no git) it is `null`, and an update finds the version by the digests (§4.3).
- **`files`**: every kit file the recorded parts install, also when its text went to a `.new`, with the digest (`install.mjs:472`) of the text as installed, before the project's copy is filled. A file filled in the kit folder always has `null`, because its text there is the owner's. So a filled kit folder and a fresh one give the same record. A file git calls untracked or ignored in the kit folder (`.DS_Store`, an editor's swap file) is installed as today but is no kit file: it is not recorded, and an update never looks at it. Nothing inside a kept rules folder is recorded, and `parts` then has no `authority`. No date.
- **Written by `install.mjs` last**, through `writeOne` with `atomic`, after the checks. An installation of another part adds to the existing record. A record that cannot be read is refused (exit 2) before the first write. It has the line endings of the kit folder's own `components.json`, like the files copied beside it. It is not counted in `files-created`; a real run prints one more line before "record this exact line": `install: wrote the kit record docs/gate-reports/authority-setup/kit_record.json`. A dry run prints `install: would write the kit record …` instead.

### 4.2 The command

```
node <kit folder>/install.mjs --update [--from <kit commit>] [--dry-run]
```

`--update` takes no other option, and `--from` works only with it. The code is a new file `update.mjs` in the kit. `install.mjs` imports it only for `--update` and passes the helpers it needs, so the rules for links, git and writing stay in one place. It always runs from the kit folder: no copy of it is ever installed. The guide runs it from a fresh clone of the kit outside the project (§4.9), so it does not matter whether the folder from the setup is still filled, deleted or a zip.

**The kit's text of a version** always comes from that version's own installer, run in a temporary empty repository (removed at the end). There is no second renderer. The `kit_record.json` and setup log in that repository, and a kept folder's files, are not part of the text.

- *New text:* the commit at the kit folder's `HEAD`. Files changed in the kit folder are never used; the first output line names them, those filled in the kit folder left out.
- *Old text:* the version's commit (§4.3).
- *Both* are unpacked under a temporary folder as in the probe, with `core.autocrlf=false`. The separate index file is set after the helper has cleared the environment, so the kit folder's own index stays as it is. The installer runs without options, because `1606e6d` to `51f1b22` do not know `--only`; the files of the recorded parts are then picked by the `components.json` of `HEAD`.
- *With a kept rules folder:* the temporary repository first gets the files git lists in that folder, and the setup-log line of the probe; then `--only` with the recorded parts (every version that can keep a folder knows it). Both texts use the project's present map, so only the kit's changes differ. If the installer of the version the project has, or of the kit's `HEAD`, refuses the map, the update stops with its message.

Text is compared and merged with CRLF read as LF.

### 4.3 Which old text

Parts with the same recorded commit share one version. Parts without a recorded commit are grouped by the setup-log line that records them, because one line came from one kit (the rules part has no digests of its own). The first rule that gives a version decides. A **candidate** is a first-parent commit of the kit that touches `root/`, `keep_authority/`, `install.mjs` or `components.json` (with a kept folder, only one that has `components.json`). A candidate whose installer refuses the kept map is left out of the search, and the output names it: "not compared, because it cannot be installed here".

1. **The recorded commit**, when it is an ancestor of the kit's `HEAD`. When a recorded digest is not that of this commit's text, the record is refused as damaged (§4.6). With a kept rules folder that text also follows the owner's present map, so there it is refused only when the digests are those of another candidate.
2. **The recorded digests:** the candidate whose text has the recorded digest at every path of these parts that has one and that any candidate knows (at least one). This covers a kit installed from a zip download, from a branch that was squash-merged later, or before the kit's history was rewritten. The output names both commits.
3. **`--from <commit>`**, an ancestor of `HEAD`. It never replaces a version that rule 1 or 2 found.
4. **A recorded commit that none of these explains is refused** (§4.6): the kit folder is probably older than the project. The message names the nearest candidate of rule 5 for `--from`.
5. **Comparison**, where no commit is recorded: the candidate with the smallest sum of differing lines (trimmed, non-empty, counted on each side and not on the other) over every file of class kit (§4.4) that any candidate has in these parts; a file missing on one side counts in full. The file count in the setup log is not used: a stray file or a deleted dashboard makes it wrong. **On a tie, the older one**, in rule 2 as well.

**A version from rule 3 or 5 is a guess, and the output treats it as one**, because the version given with `--from` is usually the one rule 4 found by comparison. It says "worked out by comparison: <commit>", with its sum and the next candidate's, or "given with --from: <commit>". No file is called untouched; a replaced one reads "replaced (equal to kit <commit>)". For every file of class kit that the project still has, also where nothing is done, it lists what still differs from the new kit text once the run is finished (for a conflict, in the `.new`): lines of the new text that are missing, and lines only an earlier kit had. Each `{{TOKEN}}` in a kit line stands for any text, so a filled line counts as present; lines are compared trimmed; lines only an earlier kit had are listed when the project still has them; `SETUP` and `FILL` blocks do not count, because the setup takes them out. Up to 20 lines per file are printed, then a count. Every replaced or merged file also shows how many lines came in.

So neither error is silent. Version too new: the kit changes left out are in the list. Version too old: what the owner had taken out comes back in a file listed as merged, replaced or created, and the guide has the AI look for exactly that in its `git diff` (§4.9). The command does not stop to ask, because nothing is committed and a line the owner added is never lost: a merge keeps it or the file stays.

A setup log without a record line is refused: then nothing shows that this kit set the project up.

### 4.4 Classes and what happens to each file

`components.json` gains `"records": [...]`, the four paths below. Every installed path is in exactly one class:

| Class | Paths | Update |
|---|---|---|
| **law** | Every path of the part `authority` (10 files today), so a rules file added later is law too; a kept folder is never even planned | Never written. Named when the kit's text changed, or when the kit has a new one: "ask the owner" |
| **records** | `docs/follow_ups.md`, `docs/manual_smoke_check.md`, `docs/plan_sequence.md`, `docs/operations/things_to_do_at_launch.md` | Never changed. Named when the kit's text changed. A new one that neither the old kit text nor the project has is created |
| **kit** | Everything else, 70 files today: `CLAUDE.md`, `.claude/`, `.github/`, `docs/INDEX.md`, folder READMEs, `docs/templates/`, `scripts/` | The table below |

Plans, handoffs, gate reports, the setup log and any other file of the project are not kit files and are never looked at. Only parts the setup log records are updated; a part the project does not have is not added. A part that stands in the kit record but not in the setup log is not updated and leaves the record, and the output says so.

For a **kit** file: P is the project's text, O the old kit text, N the new one. First match wins:

| Case | Action |
|---|---|
| N is gone, O was there | Listed: "no longer in the kit". Never deleted; the AI decides. A rename shows as one of these and one new file. If P is not there either, it is listed under "deleted by the project", with the hint that a created file may be its new name |
| O is not there, P is not there | Created |
| O is not there, P exists | Equal to N: nothing. Otherwise N goes to `.new` |
| P is not there, O was there | Left out and listed: the project deleted it. Not in the new record |
| N equals O, or P equals N | Nothing |
| P equals O | Replaced by N |
| Otherwise | `git merge-file --diff3` of P, O, N. Clean and valid: written. Else `.new` |

- **Valid** means: a merged `.json` parses and names no key twice in one object (as many keys in the text as in the parsed value), and a merged `.mjs` passes `node --check`. A `.yml` file that both sides changed always goes to `.new`: there is one, `ci.yml`, and the kit has no YAML reader to see a job named twice. A settings file whose hooks the owner removed keeps them removed, because that is the owner's side of the merge.
- **The `.new` of a conflict** holds the merged text with marks (`<<<<<<< this project`, `||||||| kit before`, `=======`, `>>>>>>> kit now`) only where the two disagree. The AI settles those places and moves the file over the original. The project's file stays byte for byte.
- **Not mergeable:** a NUL byte, text that is not UTF-8, mixed line endings, or git reporting an error. P stays, and `.new` holds plain N.
- **Line endings and mode.** The text comes from the project's last commit. Every file the command writes gets the bytes git would check out for that text at that path (§2), a `.new` those of the path it will replace, so the project's `core.autocrlf` and attributes decide, for a new file as for an old one. A committed text with CRLF keeps CRLF. The temporary repository that holds the text is made with the project's object format. The file mode is the working file's, for a `.new` that of the file it will replace; a new file is an ordinary one.
- **`.gitignore`:** a line in N's list but not in O's, and not in the project, is appended. A line the project removed stays removed.
- **Tokens.** Every `{{TOKEN}}` in a written file outside `docs/templates/` and the `.mjs` files that P did not have is listed with its file, for the AI to fill. So is a new `<!-- SETUP:` block in `CLAUDE.md`.

The new record holds N's digests (`null` as in §4.1) and the kit's `HEAD` for each part, so each change of a law or record text is named once. It is written last. The setup log gets no new line.

**Output:** the versions, then one list per action (replaced, merged, written as `.new`, created, deleted by the project, no longer in the kit, yours and changed in the kit, `.gitignore` lines, tokens to fill), then what to do next; after every replace or merge that includes taking out again what the project had removed on purpose and the kit moved. Each `.new` stands with its reason: a conflict; a key named twice, and which; does not parse; `ci.yml` changed on both sides; cannot be merged; the project has its own file there. When Codex is active it also names `enable-codex.mjs --upgrade` (§4.8). A clean file marked skip-worktree or assume-unchanged is updated like any other, but `git status` would hide the change: each such file the run writes, or whose `.new` it writes, stands in a `next:` line with the command that shows it, `git update-index --no-skip-worktree -- <paths>` or `--no-assume-unchanged` (one command for each mark: given both options, git leaves skip-worktree on). When every file and the record already hold what they should, it says so and writes nothing. When only the record differs, it writes and names the record alone. Exit 0, also when `.new` files were written.

### 4.5 A stopped run, and the clean tree

The plan of a run is computed from the **committed** text of the project (`HEAD`), never from what an earlier run left: the kit files, the record, the setup log, the kept folder and `.gitignore` alike. So the same command always plans the same bytes.

Before the first write, the working tree must equal `HEAD`, apart from planned paths that already hold their planned bytes and temporary files `writeOne` left there. Two looks establish that:

- `git status --untracked-files=all` over the project, the kit folder and `engineering_template/` left out;
- `uncommitted()` over every path the plan reads that exists on disk or in `HEAD`, because `git status` does not show an edit to a file marked skip-worktree or assume-unchanged, nor an ignored file. A path that is on disk but not in `HEAD` is refused here; it is never read as "the project deleted it", unless `HEAD` has a folder there.

Anything else is refused as uncommitted. Every write is a temporary file and a rename.

A write that fails (a full disk, a file held by another program) ends the run with exit 2 and `the update stopped at <path>: <reason>. Put that right, then run the same command again: it finishes the rest.` So a run stopped anywhere is finished by the same command, and a run repeated after it finished writes nothing. Once the AI has settled a `.new`, a repeat is refused until the work is committed.

### 4.6 Refusals

All before the first write, exit 2, a dry run included; the project is compared before and after in the tests.

| When | Message (after `install: `) |
|---|---|
| `--update` with another option | the usage line |
| Not the top of a git repository, no commit yet, or inside the kit | `--update runs from the top folder of a project that has at least one commit.` |
| No record line in the setup log | `docs/gate-reports/authority-setup/setup_log.md records no installation, so there is nothing to update.` |
| The kit folder has no git history of its own | `--update needs the kit's history. Run it from a fresh git clone of the kit.` |
| The kit is a shallow clone | `--update needs the kit's whole history. Run it from a fresh git clone of the kit without --depth.` |
| Rule 4 of §4.3 | `the project has kit <commit>, which this kit folder does not contain, and no version here has the same text. Run --update from a fresh git clone of the kit. If this is one, name the version to compare with; the nearest is --from <commit>.` |
| `--from` is not such a commit | `--from <value> is not a commit this kit version was built from.` |
| The old version's installer refuses the project's map | its message, after `the kit at <commit> cannot be installed here: ` |
| Uncommitted changes | `commit or remove these changes first: <up to ten paths>.` For a path `git status` does not show, the message says why: marked skip-worktree or assume-unchanged, in the last commit but not on disk (a sparse checkout, with the command that ends it), or ignored by git |
| Git ignores a path to be written, a `.new` included | `git ignores <path>, so the update could not be reviewed or committed. Change that ignore rule, then run again.` |
| A planned path is a link or behind one | `<path> is a link or lies behind one; --update writes only real files of the project.` |
| `<path>.new` exists with other text | today's `.new` message (`install.mjs`, "already exists with other content") |
| The record is damaged | `docs/gate-reports/authority-setup/kit_record.json is damaged: <reason>. Restore it from git, then run again.` |
| A recorded digest is not that of the recorded commit (§4.3) | the same, with the reason `the digest of <path> is not that of kit <commit>` |
| A kit file lies in a submodule | `<path> belongs to a submodule; --update writes only files of the project's own repository.` |
| The temporary folder cannot be used | `the temporary folder <path> cannot be used: <reason>` |

Something else on a planned path is refused by `checkWay`, as today. A commit value reaches git only as 40 hexadecimal characters: the record must hold that or `null`, under known part names, or it is damaged; `--from` is resolved once with `git rev-parse --verify --end-of-options <value>^{commit}` and only the result is used. Values are quoted in messages with `JSON.stringify`.

### 4.7 The check: `kit-files` in the drift check

It runs in CI too and needs only the record and the setup log. The setup log records an installation when it has a line that ends in `installer-run: <time> files-created=<n> written-as-new=<n> overwritten=<n>`, with or without `installer-components:` before it. Without a record and without a record line in the setup log it prints nothing. A project set up before this plan gets the check with its first update, together with the record, or by merging `drift-check.mjs` by hand as today's guide says; then it has no record yet. The entry stands before `authority-map` in `CHECKS`, its function above the array: a project's own check, added at the end as the `drift-check` skill says, then merges cleanly (tried).

- **FAIL:** the setup log records an installation and the record is missing ("this project has no kit record. Run install.mjs --update; if the record was deleted, restore it from git"); the record is not valid (schema, a part or commit value §4.6 refuses, a path with an unsafe name, a digest that is neither 64 hexadecimal characters nor `null`, or `null` for an `.mjs` file; a recorded path that is a link or lies behind one is no damage, because a project may link `CLAUDE.md` or `.claude`); `<path>.new` stands beside a recorded path; a recorded text file has a line that starts with seven `<`, `|` or `>` and a space.
- **Programs.** A recorded `.mjs` file that is missing or whose digest differs is named: `scripts/eng/drift-check.mjs differs from the kit's text. Allowed: the plan that changed it says why, and an update merges it`. The setup never changes these files, so a difference is a decision or an accident. This is a WARN, with `--strict` too: it is seen in every run and blocks nothing. The kit invites projects to add their own checks, and making each such change wait for an acceptance would add a step to every wanted one. Plan 007 is where the guard's own files get protected.
- **Filled texts** (`.md`, `.json`, `.yml`) that differ are normal and are not findings. `--update --dry-run` shows what a newer kit would do with them.

### 4.8 The Codex layer

`--update` never touches `.codex/` or `.agents/`; they have their own inventory. The order is: update, settle, commit, then `enable-codex.mjs --upgrade --dry-run` and `--upgrade --apply`, then commit. Between the two commits `codex-integrity` fails on purpose, so both belong in one pull request. No change to `enable-codex.mjs`.

### 4.9 What the AI does (the guide's steps)

An update is a numbered plan in the project, on its own branch, like adding a part:

1. `git clone <the kit's address>` into the scratch folder, outside the project: this is `<kit>` below. The address stands in the setup log's Decisions, or is the `origin` of the folder from the setup in the main checkout when that folder has a `.git` of its own; else ask the owner. That folder is not used and not pulled: its filled files make git refuse. The clone is deleted at the end.
2. `--update --dry-run`, read the list; then the same without `--dry-run`.
3. Settle each `.new`, `scripts/eng/drift-check.mjs.new` first: resolve the marks and settle the reason printed for it (a `.new` can have no marks: take out the doubled key, keep both sides' rules), then move it over the original. Read `git diff` of each replaced or merged file. Look there for text the project had taken out on purpose and take it out again. Where the version is a guess, go through the list of lines that still differ: take each over, or note why not. Fill the listed tokens and blocks.
4. A changed **law** text: ask the owner with a decision brief. A changed **record** text: take over a changed heading or rule, keep every entry.
5. The kit's own copy of the check, `node <kit>/root/scripts/eng/drift-check.mjs --root . --strict`, because the project's may still be the old one that knows no `.new`; then the project's `drift-check.mjs --strict`, `plan-lint.mjs`, the guard's self-test; commit; Codex (§4.8); start a new session, because `CLAUDE.md`, skills and hooks load at its start.

### 4.10 Changed text elsewhere

- The usage line gains `[--update [--from <commit>]]`.
- The refusal of a recorded part (`install.mjs:234`): "To bring one file up to date: --show <path>, then merge it by hand." becomes "To bring the project up to this kit: --update."

## 5. Non-Goals

- **Leaked-secrets check:** not in this plan. It is an optional extra the owner has not chosen; as a drift check with a small pattern list it would cost about $4 to $8.
- Memory seed and global skills: they live outside the project and are copied by the setup AI.
- Filling values automatically before a merge: the probe shows it saves about three small conflicts per update.
- Deleting files, committing, fetching the kit, or running by itself.
- Installing parts the project does not have; updating a rules document.
- Updating the owner's projects: one plan in each project, after this merges.

## 6. Tasks

"**n cases `P`**" means that `node --test --test-reporter=tap --test-name-pattern='^P' tests/update.test.mjs | grep -cE '^ok [0-9]+ - P'` prints exactly n. It counts the cases by name, because Node prints `# pass 1` for a pattern that matches nothing. On c41d3d1 the file does not exist and each prints 0.

- [x] **UPD-001** — Write `tests/update.test.mjs` (27 cases, §7) and add their names to `tests/cases.json`. Check the line numbers and counts of this plan against the new `main` first. Kits with later versions are throwaway repositories made from a copy of this kit. *Acceptance:* `node --test --test-reporter=tap tests/update.test.mjs` prints `# tests 27` and `# fail 27`, each failing because the option, the record or the check does not exist, not because of an error in the test. ✅ Done — 27 cases, 27 failed on the unchanged code: the option, the record or the check did not exist. Line numbers and counts of this plan checked on the new `main`: unchanged.
- [x] **UPD-002** — `install.mjs` writes the record (§4.1); `components.json` gets `records` and `filledInKit` (§4.1, §4.4), and the parts test in `components.test.mjs` holds that each installed path is in one class and that every path of the part `authority` is law. In the same commit change the existing tests that count written files (§7), let the base-install comparison leave out the record file, and write the four install goldens again. *Acceptance:* 5 cases `record:`; `node --test tests/install.test.mjs tests/components.test.mjs tests/goldens.test.mjs` exits 0. ✅ Done — 5 cases `record:` pass; components 68, install 14 and goldens 1 pass, 0 failed. The four install goldens changed only as §7 lists.
- [x] **UPD-003** — `update.mjs`: unpack a version, get its text from its own installer, in a temporary folder that is always removed; `runGit` takes extra variables from its caller, set after it has cleared the environment; `install.mjs` gets `--update`, `--from` and the changed texts of §4.10. *depends: UPD-002.* *Acceptance:* 1 case `refuse: history`. ✅ Done — 1 case `refuse: history` passes.
- [x] **UPD-004** — The table of §4.4 for class kit: replace, merge, `.new`, create, leave out, list; validity, line endings, mode, `.gitignore`, tokens. *depends: UPD-003.* *Acceptance:* 7 cases `update: (an untouched|new, deleted|a merge that|line endings|tokens|the dry run|nothing is left)`. The last gives the command its own TMPDIR, TEMP and TMP and finds that folder empty after a success and after a refusal, and the kit clone's `git status` and index bytes as before. ✅ Done — 7 cases pass.
- [x] **UPD-005** — Law is never written, a record never changed; both are named as §4.4 says. *depends: UPD-004.* *Acceptance:* 1 case `update: rules documents`. ✅ Done — 1 case `update: rules documents` passes, with a filled and an unfilled project.
- [x] **UPD-006** — Kept rules folder (§4.2). *depends: UPD-004.* *Acceptance:* 1 case `update: a kept`; the case compares the kept folder's raw bytes before and after. ✅ Done — 1 case `update: a kept` passes.
- [x] **UPD-007** — The other refusals and the clean tree (§4.5, §4.6), and finishing a stopped run. *depends: UPD-004.* *Acceptance:* 3 cases `(refuse: (uncommitted|links)|update: a stopped)`; the stopped-run case stops after every single write in turn. ✅ Done — 3 cases pass; the stopped run stops after each of its 6 writes, and inside the first and the last.
- [x] **UPD-008** — Rules 2 to 5 of §4.3, the list of what still differs, and the walk from the setup to an update. *depends: UPD-006.* *Acceptance:* 6 cases `(older:|refuse: versions)`, with real installations of all four older versions, filled and edited. ✅ Done — 6 cases pass, with installations of all four older versions, filled and edited; the walk makes 8 first updates with one result and 2 second ones.
- [x] **UPD-009** — `kit-files` in `root/scripts/eng/drift-check.mjs`, placed as §4.7 says, with its header text, and its row in `root/dot-claude/skills/drift-check/SKILL.md`. Same commit: the base-install record and the 11 drift goldens. *depends: UPD-002.* *Acceptance:* 2 cases `drift:`; `node tests/goldens/create-goldens.mjs --check` exits 0; `git diff --stat` of the task shows exactly two changed digests in `tests/fixtures/base-install/paths.json`. ✅ Done — 2 cases pass; 19 goldens match; exactly two digests changed in `paths.json` (the check and its skill) and eleven drift goldens gained the line `PASS kit-files`. The regenerated files are the commit after the code, because the record names the commit it was made from.
- [x] **UPD-010** — Codex after an update (§4.8), from an active layer at the old text to a passing strict drift check. *depends: UPD-004, UPD-009.* *Acceptance:* 1 case `update: Codex`. ✅ Done — 1 case passes: `codex-integrity` fails after the commit of the update, and the strict drift check passes after `--upgrade`.
- [x] **UPD-011** [P] — Rewrite "Updating an older install" in `AI_SETUP_GUIDE.md` (§4.9), "Adding a part later" (from a fresh clone too), phase 5 step 2 (commit the record with the setup) and phase 9 step 7 (an update does not need the old folder), and route 2 of `CODEX_SETUP.md`. *Disjoint writes:* `AI_SETUP_GUIDE.md`, `CODEX_SETUP.md` only. *Acceptance:* `grep -q -- '--update --dry-run' AI_SETUP_GUIDE.md && grep -q -- '--update' CODEX_SETUP.md && grep -q kit_record.json AI_SETUP_GUIDE.md && grep -q 'git clone' AI_SETUP_GUIDE.md` exits 0. ✅ Done — the searches exit 0; every command of the guide was run on throwaway projects set up from `5dc1280` and `857ee4b`.
- [x] **UPD-012** [P] — `README.md` (folder table, how to update), `MANIFEST.md` (`update.mjs`, the record under "Files the setup creates", the number of checks), `HUMAN_GUIDE.md` (a section 15 example "Get a newer version of the kit") and the same text in `HUMAN_GUIDE.html`; `tests/README.md` (which cases need the kit's history). *Disjoint writes:* those five files only. *Acceptance:* `for f in README.md MANIFEST.md HUMAN_GUIDE.md HUMAN_GUIDE.html; do grep -q -- '--update' $f || exit 1; done; grep -q update.test.mjs tests/README.md` exits 0. ✅ Done — the searches exit 0; `HUMAN_GUIDE.html` carries the text of the `.md`; the example is the first `###` example of section 15, and `components.test.mjs` holds its commands (UPD-013, finding 10).
- [x] **UPD-013** — Break each rule by hand in a clone and record the red case: conflict written over P; tie to the newer; a version chosen per file; the list of differing lines off; a guessed version not marked as one; `--from` not treated as a guess; digest match off; new text taken from the kit folder's files; a file filled in the kit folder makes the commit `null`; such a file gets a digest; a `.new` in the form of its own path; the reason of a `.new` left out; record written first; `HEAD` replaced by the working text; `uncommitted()` off; checkout form off; JSON check off; duplicate-key check off; `.yml` merged directly; a law file written; deleted file created again; link check off; `.new` check off; missing-record check off; a stray file in the kit folder recorded; temporary folder left; digest without CRLF folding. An agent that built nothing does this, and tries with inputs of its own to lose an owner's line or to get a kit change left out without a word. *depends: UPD-008, UPD-010.* *Acceptance:* `grep -cE '^\| B[0-9]+ .*(record|update|refuse|older|drift): ' docs/gate-reports/plan-006/breaks.md` prints at least 27, and no row says that every case stayed green. ✅ Done — the command prints 62 (48 at first, 14 after the pre-merge check); every break of `breaks.md` turns a case red. The attack gave 1 major and 9 minor findings, all fixed, each with a case that is red without its fix (`gates.md`).
- [x] **UPD-014** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-006/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 006_update_command .github/workflows/ci.yml && test -s docs/gate-reports/plan-006/gates.md` exits 0; a dispatched run at the final commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open. ✅ Done — 2026-12-28, at `e3c62d4`: workflow run 52394188583 passed on `quick`, `linux`, `windows` and `CI gate`; pull request #7 is open.

Checked on c41d3d1 on 2026-12-28: the command of "5 cases `record:`" prints 0 (no such file); `install.mjs --update --dry-run` exits 2 (`unknown argument "--update"`); every `grep` above finds nothing; `docs/gate-reports/plan-006/` holds only the review history.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/006_update_command.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; the full CI on Linux and Windows. No database, type check or lint lane exists. Dispatch the Windows job after UPD-004 and after UPD-008, not only at the end.

**The 27 cases** (names start with the word before the colon):

- `record:` (5) an installation writes commit, parts and digests, last · a kit folder filled as the setup guide says, with a new and an ignored stray file, gives the same record as a fresh clone · a kit without its own history, or with another kit file changed, is recorded as `null`, also inside a project's repository · a part added later joins the record · a damaged record is refused before the first write, a commit value that is a name or an option included.
- `update:` (11) an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked `.new` · new, deleted, colliding and removed files, and a run that only writes the record · a merge that breaks JSON or a program, names a key twice (two `permissions` blocks), or changes `ci.yml` on both sides, and text that cannot be merged, go to `.new`, each listed with its reason · line endings and mode: the result can be added under `core.autocrlf=true` with `core.safecrlf=true`, created files, the record and a `.new` moved over an `eol=lf` file included · tokens and `.gitignore` · rules documents and records are never changed, and are named, new ones too · the dry run prints the same list and writes nothing · a stopped run is finished by the same command, and a repeat writes nothing · a kept rules folder stays byte for byte and merged text names it · Codex is upgraded after the commit · nothing is left in the temporary folder or changed in the kit folder.
- `refuse:` (4) history: no history, a shallow clone, `--from` with a wrong or option-like value · versions: a kit older than the project, with the nearest version named, and an old installer that refuses the map · uncommitted changes and a waiting `.new`: changed, new, skip-worktree, assume-unchanged, an ignored `.claude/`, an ignored `*.new` · links, a wrong folder, inside the kit, no commit yet, `--update` with another option, no record line, a damaged record, a record that names one kit and holds the digests of another, a submodule.
- `older:` (5) one version for the parts of one line, the older on a tie, and `--from`, marked as a guess with its list · a deleted section that makes a file equal to an older kit stays out, and a hunk left out of a hand merge comes in or is listed, for each of the four older versions, with a stray file and with the dashboard deleted · real installations of all four versions, with an own check at the end of `CHECKS`, reach this kit, keep every line the owner added, and pass the strict drift check once settled · a kit from a zip download and a squash-merged branch are found by their digests · **the walk:** a kit folder filled as the guide says, installed, the project filled and committed, then a later kit that changes a rules shell, the index, a record file and an agent; updated from the filled folder itself and from a fresh clone, with that folder left, deleted, or a zip, each with and without the record: always the right version, the same files, rules and record files untouched, the index merged, and a repeat after the commit writes nothing; then a second later kit, updated from the record the first update wrote, once as it is and once with its commit unknown: the right version by rule 1 and rule 2, and a file the project deleted stays out; and the kit folder committed by accident as a clone does not stop an update.
- `drift:` (2) what fails: a missing or damaged record, a waiting `.new`, each of the three marks · what is named and what is no finding.

**Windows cases inside these:** the line-endings case (its git settings are set in the project, so it runs on Linux too), a project path with a space and an accent (as in `tests/helpers.mjs`), a junction on a planned path, the kit folder given in another letter case or by its 8.3 name.

**Existing results that change.** Found by running the suite on a copy of the kit with a trial record and a check that only fails on a missing record; nothing else failed.

| Test or golden | Old | New |
|---|---|---|
| `components.test.mjs` "a part that lacks what it needs…", "each selection writes exactly its own files…" | The kit's files and `.gitignore` | Also `kit_record.json` |
| `components.test.mjs` "each selection…", "a kept folder on record is reused…": every earlier file is unchanged when the dashboard is added | All files | All but the record |
| `components.test.mjs` constants `usage` and `recordedMessage` | Today's text | §4.10 |
| `install.test.mjs` "default installation preserves the recorded file set…" | 85 files | The same 85, the record checked apart (its commit varies); two new digests |
| Golden `install-2-dry-run` | — | The line "would write the kit record" |
| Goldens `install-1-empty`, `install-3-existing-files`, `install-5-force-after-commit` | — | One output line and one file more |
| 11 goldens `drift-*` and `drift-failures/*` | — | The line `PASS kit-files`, and PASS one higher |

Goldens for the hook and "no repository" stay as they are.

## 8. Follow-ups / Out of Scope

- No owner decision is open. The owner is told that a changed kit program only warns (§4.7).
- Bringing each of the owner's projects onto the kit: a plan in that project, started by the owner. The kit folder from its setup can be in any state.

## 9. Authority Note

None — no authority surface touched. In a project, the update never writes a rules document (§4.4).

## 10. Review history

See `docs/gate-reports/plan-006/review-history.md`.
