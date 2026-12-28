# Plan 006: Record which kit version a project has, check its kit files, and bring it to a newer kit with one command that never overwrites the project's own changes

**Status:** PROPOSED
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
| Safety helpers to reuse | `git` without environment overrides, `follow`, `checkWay`, `safeRel`, `digest` (CRLF read as LF), `writeOne` (temporary file, then rename) | `install.mjs:312-319`, `380`, `423`, `455`, `472`, `738` |
| Who changes installed files after the installation | The setup fills tokens and `SETUP` blocks in `.md`, `.json` and `.yml` files; it must not change text in the `.mjs` programs | `AI_SETUP_GUIDE.md`, phase 5 steps 4 to 7 |
| Projects may add a drift check | "add your own entries to the array" | `root/scripts/eng/drift-check.mjs:4` |
| Codex copies | Held by their own inventory and digests; `--upgrade` refreshes them from a clean tree | `enable-codex.mjs:109`, `codex/.codex/files.mjs` |
| `.new` files | The installer writes them; only `enable-codex.mjs` refuses to go on while one waits. The drift check does not look for them | search for `.new` in both |
| The kit folder in a project | Ignored by git, so it is absent in a worktree and in CI. The owner may delete it after setup | `root/gitignore.append.txt`, `HUMAN_GUIDE.md` section 14 |

Searches: nothing else in the kit names a version of installed text. `codex/version.txt` is the Codex layer's own.

**Probes (2026-12-28, Linux, git 2.43, in throwaway folders):**

- **Kit versions.** `main` holds five versions of the installed text: `1606e6d`, `5dc1280`, `51f1b22`, `857ee4b`, `c41d3d1`. An earlier commit is unpacked with `git read-tree` and `git checkout-index` under a separate index file, without touching the kit folder. **Its own installer, run in an empty repository, gives its exact text** in about 0.1 s.
- **Three-way merge.** For each of the first four versions: a project with every token filled, `SETUP` blocks removed and seven files edited (own drift check, hooks removed, own CI job, own skill lines), merged with `git merge-file` to today's kit. 17 to 22 of the kit's files had changed; 4 to 6 were untouched and replaced, 10 to 12 merged cleanly, 3 or 4 had one conflict each, always where a filled token stands on a line the kit changed. Filling the old and new text with the project's values first leaves 0 or 1 conflict. It is not worth the extra code (§5).
- **Finding the version of a project without a record.** For each file, the kit version with the fewest differing lines was the right one in all four projects. With random edits (3,840 cases, up to 60% of the lines deleted) it was never too new; at 60% it was too old in 125 of 960. Too old is the safe side: the merge then sees kit changes the project already has, which git takes as the same change on both sides, or shows a conflict. Too new would silently leave a change out.
- **Kept rules folder.** An empty repository with a copy of the folder and the setup-log line `installer-components: authority authority=kept:<folder> installer-run: …` lets `--only claude,dashboard` write the exact text of the first installation, also after the owner filled an added list by a ruling. It works with the installers of `857ee4b` and `c41d3d1`.
- **Codex.** After a changed and a new skill were committed, `enable-codex.mjs --upgrade --apply` brought both copies in with an unchanged `version.txt`, and the strict drift check passed.
- `git merge-file` exits 255 on a file with a NUL byte. A shallow clone answers `git cat-file -e <old commit>` with an error.

## 3. What This Plan Delivers

1. **A record.** Every installation writes `docs/gate-reports/authority-setup/kit_record.json`: the kit commit of each part and a digest of each kit file as installed. It is committed with the project.
2. **A check.** The drift check gains `kit-files`: it fails on a damaged record, a `.new` file nobody merged, and conflict marks left in a kit file. It names each kit program that differs from the kit's text.
3. **One command.** `install.mjs --update` replaces what the project never touched, merges kit changes into what it did, and leaves a file it cannot merge exactly as it is, with a marked `.new` beside it. `--dry-run` prints the same list and writes nothing. It never commits.
4. **It works for projects set up before this plan**, without any option.
5. The guides say how the AI runs it and what it does afterwards.

**Estimate.** Prices per million tokens: $4 in, $20 out, $0.20 cached input, $5 cache write.

| Step | Agents | Output tokens | Cached input | Dollars |
|---|---|---|---|---|
| Design review, one round and a fix-check | 3 | 45,000 | 5 million | $3 to $5 |
| Build UPD-001 to UPD-010 | 2 | 160,000 | 25 million | $10 to $17 |
| Guides, UPD-011 and UPD-012 | 1 | 30,000 | 3 million | $1 to $3 |
| Breaks, independent check, fixes, CI runs, close-out | 3 | 90,000 | 14 million | $7 to $13 |
| Orchestrator | — | 30,000 | 6 million | $3 to $5 |
| **Total** | | | | **$24 to $43** |

These are guesses from the size of the work; Plan 002, larger, was put at about $40.

## 4. Design Detail

### 4.1 The record

```json
{ "schema": 1,
  "parts": { "claude": "<40-character kit commit, or null>", "dashboard": null },
  "files": { "CLAUDE.md": "<sha-256>", ".claude/hooks/guard-bash.mjs": "<sha-256>" } }
```

- **`parts`**: one commit per part, because a part added later can come from another version. Parts and the kept folder themselves are still read from the setup log.
- **The commit** is the kit folder's `HEAD` when the kit folder is the top of its own repository (compared by real path, so the project's repository is never taken for it) and `git status` shows no change under `root/`, `keep_authority/`, `install.mjs` and `components.json`. A shallow clone has a `HEAD` too. Otherwise (a zip download, uncommitted kit changes, no git) it is `null`, and an update works as for a project without a record (§4.3).
- **`files`**: the digest (`install.mjs:472`) of the kit's text at each installed path of class **kit** (§4.4), before anything is filled, also when that text went to a `.new`. No date, so the same installation gives the same file.
- **Written by `install.mjs` last**, through `writeOne` with `atomic`, after the checks. An installation of another part adds to the existing record. A record that cannot be read is refused (exit 2) before the first write. It is not counted in `files-created`; a real run prints one more line before "record this exact line": `install: wrote the kit record docs/gate-reports/authority-setup/kit_record.json`. A dry run prints nothing new.

### 4.2 The command

```
node <kit folder>/install.mjs --update [--from <kit commit>] [--dry-run]
```

`--update` takes no other option, and `--from` works only with it. The code is a new file `update.mjs` in the kit. `install.mjs` imports it only for `--update` and passes the helpers it needs, so the rules for links, git and writing stay in one place. It always runs from the kit folder: no copy of it is ever installed. In a worktree the kit folder is named by its path in the main checkout.

**The kit's text of a version** always comes from that version's own installer, run in a temporary empty repository (removed at the end). There is no second renderer.

- *New text:* this kit folder as it stands. When it has uncommitted changes, the first output line says so.
- *Old text:* the recorded commit, unpacked under a temporary folder as in the probe, with `core.autocrlf=false`.
- *With a kept rules folder:* the temporary repository first gets the files git lists in that folder, and the setup-log line of the probe; then `--only` with the recorded parts. Both texts use the project's present map, so only the kit's changes differ. If that installer refuses the map, the update stops with its message.

Text is compared and merged with CRLF read as LF.

### 4.3 Which old text: with and without a record

1. A part with a recorded commit uses that commit. The commit must be an ancestor of the kit's `HEAD`. If not, exit 2 (§4.6): the kit folder is older than the project, or the project was installed from an unmerged branch, and `--from <commit>` names the version to use.
2. Every other part is **compared**. The candidates are the first-parent commits of the kit that touch `root/`, `keep_authority/`, `install.mjs` or `components.json` (with a kept folder, only those that have `components.json`). For each file, the old text is the candidate with the fewest differing lines: trimmed non-empty lines counted on each side and not on the other. **On a tie, the older one.** The candidate with the smallest sum over all files decides what the project once had, for files that are missing now and for `.gitignore`.
3. `--from <commit>` uses one commit for every part.

How sure must it be? The result is never committed, the owner's lines cannot be lost (a merge keeps them or the file stays), and a wrong guess tends to the older side. So the command does not stop to ask. Each merged file is listed with the version it was compared with, and the guide has the AI read each one's `git diff`. A setup log without a record line is refused: then nothing shows that this kit set the project up.

### 4.4 Classes and what happens to each file

`components.json` gains `"update": { "law": [...], "records": [...] }`. Every installed path is in exactly one class:

| Class | Paths | Update |
|---|---|---|
| **law** | `docs/authority/` (10 files); a kept folder is never even planned | Never written. Named when the kit's text changed |
| **records** | `docs/follow_ups.md`, `docs/manual_smoke_check.md`, `docs/plan_sequence.md`, `docs/operations/things_to_do_at_launch.md` | Never written. Named when the kit's text changed |
| **kit** | Everything else, 70 files today: `CLAUDE.md`, `.claude/`, `.github/`, `docs/INDEX.md`, folder READMEs, `docs/templates/`, `scripts/` | The table below |

Plans, handoffs, gate reports, the setup log and any other file of the project are not kit files and are never looked at. Only recorded parts are updated; a part the project does not have is not added.

For a **kit** file: P is the project's text, O the old kit text, N the new one. First match wins:

| Case | Action |
|---|---|
| N is gone, O was there | Listed: "no longer in the kit". Never deleted; the AI decides. A rename shows as one of these and one new file |
| O is not there, P is not there | Created |
| O is not there, P exists | Equal to N: nothing. Otherwise N goes to `.new` |
| P is not there, O was there | Left out and listed: the project deleted it. Not in the new record |
| N equals O, or P equals N | Nothing |
| P equals O, or P has the recorded digest | Replaced by N |
| Otherwise | `git merge-file --diff3` of P, O, N. Clean and valid: written. Else `.new` |

- **Valid** means: a merged `.json` parses, and a merged `.mjs` passes `node --check`. A settings file whose hooks the owner removed keeps them removed, because that is the owner's side of the merge.
- **The `.new` of a conflict** holds the merged text with marks (`<<<<<<< this project`, `||||||| kit before`, `=======`, `>>>>>>> kit now`) only where the two disagree. The AI settles those places and moves the file over the original. The project's file stays byte for byte.
- **Not mergeable:** a NUL byte, text that is not UTF-8, mixed line endings, or git reporting an error. P stays, and `.new` holds plain N.
- **Line endings and mode.** A replaced or merged file keeps P's line endings and file mode. A created file is as the installer writes it.
- **`.gitignore`:** a line in N's list but not in O's, and not in the project, is appended. A line the project removed stays removed.
- **Tokens.** Every `{{TOKEN}}` in a written file outside `docs/templates/` and the `.mjs` files that P did not have is listed with its file, for the AI to fill. So is a new `<!-- SETUP:` block in `CLAUDE.md`.

The new record holds N's digests, and this kit's commit for each part. It is written last. The setup log gets no new line.

**Output:** the versions, then one list per action (replaced, merged, written as `.new`, created, deleted by the project, no longer in the kit, yours and changed in the kit, `.gitignore` lines, tokens to fill), then what to do next. When Codex is active it also names `enable-codex.mjs --upgrade` (§4.8). With nothing to do it says so and writes nothing.

### 4.5 A stopped run, and the clean tree

The plan of a run is computed from the **committed** text of the project (`HEAD`), never from what an earlier run left. So the same command always plans the same bytes. Before the first write, each line of `git status` (untracked files included, the kit folder left out) must be a planned path that already holds its planned bytes, or a temporary file `writeOne` left there. Anything else is refused as uncommitted. Every write is a temporary file and a rename.

So a run stopped anywhere is finished by the same command, and a run repeated after it finished writes nothing. Once the AI has settled a `.new`, a repeat is refused until the work is committed.

### 4.6 Refusals

All before the first write, exit 2, a dry run included; the project is compared before and after in the tests.

| When | Message (after `install: `) |
|---|---|
| `--update` with another option | the usage line |
| Not the top of a git repository, no commit yet, or inside the kit | `--update runs from the top folder of a project that has at least one commit.` |
| No record line in the setup log | `docs/gate-reports/authority-setup/setup_log.md records no installation, so there is nothing to update.` |
| The kit folder has no git history of its own | `--update needs the kit's history: replace <kit> with a git clone of the kit, then run again.` |
| The kit is a shallow clone | `--update needs the kit's whole history: run git -C <kit> fetch --unshallow, then run again.` |
| Recorded commit unknown or not an ancestor | `the project has kit <commit>, which this kit folder does not contain. Bring the kit up to date (git -C <kit> pull), or name the version to compare with: --from <commit>.` |
| `--from` is not such a commit | `--from <value> is not a commit this kit version was built from.` |
| Uncommitted changes | `commit or remove these changes first: <up to ten paths>.` |
| A planned path is a link or behind one | `<path> is a link or lies behind one; --update writes only real files of the project.` |
| `<path>.new` exists with other text | today's `.new` message (`install.mjs`, "already exists with other content") |
| The record is damaged | `docs/gate-reports/authority-setup/kit_record.json is damaged: <reason>. Restore it from git, then run again.` |

Something else on a planned path is refused by `checkWay`, as today. A planned file that git ignores counts as uncommitted.

### 4.7 The check: `kit-files` in the drift check

It runs when the record exists, in CI too, and needs only the record. A project without a record sees no new line.

- **FAIL:** the record is not valid (schema, a path that breaks the shared path rule, a digest that is not 64 hexadecimal characters); `<path>.new` stands beside a recorded path; a recorded text file has a line that starts with seven `<` or seven `>` and a space.
- **Programs.** A recorded `.mjs` file that is missing or whose digest differs is named: `scripts/eng/drift-check.mjs differs from the kit's text. Allowed: the plan that changed it says why, and an update merges it`. The setup never changes these files, so a difference is a decision or an accident. [NEEDS CLARIFICATION: should a changed kit program (the guard, a check script, the dashboard) only warn, or block the merge? Option A: WARN, visible in every run, blocks nothing. Option B: FAIL until the change is accepted by name in the record, which stops an accidental change but adds a step to every wanted one. Recommendation: A, because the kit invites projects to add their own checks, and Plan 007 is where the guard's own files get protected.]
- **Filled texts** (`.md`, `.json`, `.yml`) that differ are normal and are not findings. `--update --dry-run` shows what a newer kit would do with them.

### 4.8 The Codex layer

`--update` never touches `.codex/` or `.agents/`; they have their own inventory. The order is: update, settle, commit, then `enable-codex.mjs --upgrade --dry-run` and `--upgrade --apply`, then commit. Between the two commits `codex-integrity` fails on purpose, so both belong in one pull request. No change to `enable-codex.mjs`.

### 4.9 What the AI does (the guide's steps)

An update is a numbered plan in the project, on its own branch, like adding a part:

1. Bring the kit folder up to date (`git -C <kit> pull`; if the folder is gone or has no history, clone it).
2. `--update --dry-run`, read the list; then the same without `--dry-run`.
3. Settle each `.new`: resolve the marks, move it over the original. Read `git diff` of each merged file. Fill the listed tokens and blocks.
4. A changed **law** text: ask the owner with a decision brief. A changed **record** text: take over a changed heading or rule, keep every entry.
5. `drift-check.mjs --strict`, `plan-lint.mjs`, the guard's self-test; commit; Codex (§4.8); start a new session, because `CLAUDE.md`, skills and hooks load at its start.

### 4.10 Changed text elsewhere

- The usage line gains `[--update [--from <commit>]]`.
- The refusal of a recorded part (`install.mjs:234`): "To bring one file up to date: --show <path>, then merge it by hand." becomes "To bring the project up to this kit: --update."
- `README.md`: step 2 says to get the kit as a git clone, because an update needs its history.

## 5. Non-Goals

- **Leaked-secrets check:** not in this plan. It is an optional extra the owner has not chosen; as a drift check with a small pattern list it would cost about $4 to $8.
- Memory seed and global skills: they live outside the project and are copied by the setup AI.
- Filling values automatically before a merge: the probe shows it saves about three small conflicts per update.
- Deleting files, committing, fetching the kit, or running by itself.
- Installing parts the project does not have; updating a rules document.
- Updating the owner's projects: one plan in each project, after this merges.

## 6. Tasks

Each case is run as `node --test --test-reporter=tap --test-name-pattern='<pattern>' tests/update.test.mjs`. "Prints `# pass n`" also means `# fail 0` and exit 0. On c41d3d1 the file does not exist and each such command exits 1.

- [ ] **UPD-001** — Write `tests/update.test.mjs` (21 cases, §7) and add their names to `tests/cases.json`. Kits with later versions are throwaway repositories made from a copy of this kit. *Acceptance:* `node --test --test-reporter=tap tests/update.test.mjs` prints `# tests 21` and `# fail 21`, each failing because the option, the record or the check does not exist, not because of an error in the test.
- [ ] **UPD-002** — `install.mjs` writes the record (§4.1); `components.json` gets the classes (§4.4). In the same commit change the existing tests that count written files (§7), let the base-install comparison leave out the record file, and write the three install goldens again. *Acceptance:* pattern `^record:` prints `# pass 4`; `node --test tests/install.test.mjs tests/components.test.mjs tests/goldens.test.mjs` exits 0.
- [ ] **UPD-003** — `update.mjs`: unpack a version, get its text from its own installer, in a temporary folder that is always removed; `install.mjs` gets `--update`, `--from` and the changed texts of §4.10. *depends: UPD-002.* *Acceptance:* pattern `^refuse: history` prints `# pass 1`; no temporary folder is left (`tests/run.mjs` checks it).
- [ ] **UPD-004** — The table of §4.4 for class kit: replace, merge, `.new`, create, leave out, list; validity, line endings, mode, `.gitignore`, tokens. *depends: UPD-003.* *Acceptance:* pattern `^update: (an untouched|new, deleted|a merge that|line endings|the dry run)` prints `# pass 5`.
- [ ] **UPD-005** — Law and records are never written and are named when the kit's text changed. *depends: UPD-004.* *Acceptance:* pattern `^update: rules documents` prints `# pass 1`.
- [ ] **UPD-006** — Kept rules folder (§4.2). *depends: UPD-004.* *Acceptance:* pattern `^update: a kept` prints `# pass 1`, and the case compares the kept folder's raw bytes before and after.
- [ ] **UPD-007** — The other refusals and the clean tree (§4.5, §4.6), and finishing a stopped run. *depends: UPD-004.* *Acceptance:* pattern `^(refuse: (uncommitted|links)|update: a stopped)` prints `# pass 3`; the stopped-run case stops after every single write in turn.
- [ ] **UPD-008** — Projects without a record: comparison, the tie rule, `--from` (§4.3). *depends: UPD-004.* *Acceptance:* pattern `^older:` prints `# pass 3`, with real installations of `5dc1280` and `51f1b22`, filled and edited.
- [ ] **UPD-009** — `kit-files` in `root/scripts/eng/drift-check.mjs` with its header text, and its row in `root/dot-claude/skills/drift-check/SKILL.md`. Same commit: the base-install record and the 11 drift goldens. *depends: UPD-002.* *Acceptance:* pattern `^drift:` prints `# pass 2`; `node tests/goldens/create-goldens.mjs --check` exits 0; `git diff --stat` of the task shows exactly two changed digests in `tests/fixtures/base-install/paths.json`.
- [ ] **UPD-010** — Codex after an update (§4.8), from an active layer at the old text to a passing strict drift check. *depends: UPD-004, UPD-009.* *Acceptance:* pattern `^update: Codex` prints `# pass 1`.
- [ ] **UPD-011** [P] — Rewrite "Updating an older install" in `AI_SETUP_GUIDE.md` (§4.9), its mentions in "Adding a part later" and phase 5 step 2 (commit the record with the setup), and route 2 of `CODEX_SETUP.md`. *Disjoint writes:* `AI_SETUP_GUIDE.md`, `CODEX_SETUP.md` only. *Acceptance:* `grep -q -- '--update --dry-run' AI_SETUP_GUIDE.md && grep -q -- '--update' CODEX_SETUP.md && grep -q kit_record.json AI_SETUP_GUIDE.md` exits 0.
- [ ] **UPD-012** [P] — `README.md` (§4.10, folder table), `MANIFEST.md` (`update.mjs`, the record under "Files the setup creates", the number of checks), `HUMAN_GUIDE.md` (a section 15 example "Get a newer version of the kit") and the same text in `HUMAN_GUIDE.html`; `tests/README.md` (which cases need the kit's history). *Disjoint writes:* those five files only. *Acceptance:* `for f in README.md MANIFEST.md HUMAN_GUIDE.md HUMAN_GUIDE.html; do grep -q -- '--update' $f || exit 1; done; grep -q update.test.mjs tests/README.md` exits 0.
- [ ] **UPD-013** — Break each rule by hand in a clone and record the red case: conflict written over P; tie to the newer; record written first; `HEAD` replaced by the working text; validity check off; a law file written; deleted file created again; link check off; `.new` check off; digest without CRLF folding. An agent that built nothing does this and tries to lose an owner's line with inputs of its own. *depends: UPD-010.* *Acceptance:* `grep -c '^| B[0-9]' docs/gate-reports/plan-006/breaks.md` prints at least 10, each row naming the case that failed.
- [ ] **UPD-014** — Close-out: every §7 gate green at the final commit, records written (`docs/gate-reports/plan-006/`, `docs/plan_sequence.md`, this plan added to the plan-lint line of `.github/workflows/ci.yml`), the branch pushed and a draft pull request opened. *Acceptance:* `grep -q 006_update_command .github/workflows/ci.yml && test -s docs/gate-reports/plan-006/gates.md` exits 0; a dispatched run at the final commit has `quick`, `linux`, `windows` and `CI gate` green; the draft pull request is open.

Checked on c41d3d1 on 2026-12-28: `--test-name-pattern='^record:' tests/update.test.mjs` exits 1 (no such file); `install.mjs --update --dry-run` exits 2 (`unknown argument "--update"`); every `grep` above finds nothing; `docs/gate-reports/plan-006/` does not exist.

## 7. Testing

**Gates:** `node tests/run.mjs`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/006_update_command.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; `node tests/goldens/create-goldens.mjs --check`; the dashboard self-test with TMPDIR outside `/tmp`; the full CI on Linux and Windows. No database, type check or lint lane exists. Dispatch the Windows job after UPD-004 and after UPD-008, not only at the end.

**The 21 cases** (names start with the word before the colon):

- `record:` (4) an installation writes commit, parts and digests, last · a kit without its own history, or with changes, is recorded as `null`, also inside a project's repository · a part added later joins the record · a damaged record is refused before the first write.
- `update:` (9) an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked `.new` · new, deleted, colliding and removed files · a merge that breaks JSON or a program, and text that cannot be merged, go to `.new` · line endings, mode, `.gitignore` and tokens · rules documents and records are never changed, and are named · the dry run prints the same list and writes nothing · a stopped run is finished by the same command, and a repeat writes nothing · a kept rules folder stays byte for byte and merged text names it · Codex is upgraded after the commit.
- `refuse:` (3) history, version and direction · uncommitted changes and a waiting `.new` · links, a wrong folder, a missing or damaged record.
- `older:` (3) each file is compared with the nearest version, the older on a tie · installations of `5dc1280` and `51f1b22` reach this kit, keep every line the owner added, and pass the strict drift check once settled · `--from`.
- `drift:` (2) what fails · what is named and what is no finding.

**Windows cases inside these:** a CRLF checkout under `core.autocrlf=true`, a project path with a space and an accent (as in `tests/helpers.mjs`), a junction on a planned path, the kit folder given in another letter case or by its 8.3 name.

**Existing results that change.** Found by running the suite on a copy of the kit with a trial record and an empty check; nothing else failed.

| Test or golden | Old | New |
|---|---|---|
| `components.test.mjs` "a part that lacks what it needs…", "each selection writes exactly its own files…" | The kit's files and `.gitignore` | Also `kit_record.json` |
| `components.test.mjs` "each selection…", "a kept folder on record is reused…": every earlier file is unchanged when the dashboard is added | All files | All but the record |
| `components.test.mjs` constants `usage` and `recordedMessage` | Today's text | §4.10 |
| `install.test.mjs` "default installation preserves the recorded file set…" | 85 files | The same 85, the record checked apart (its commit varies); two new digests |
| Goldens `install-1-empty`, `install-3-existing-files`, `install-5-force-after-commit` | — | One output line and one file more |
| 11 goldens `drift-*` and `drift-failures/*` | — | The line `PASS kit-files`, and PASS one higher |

Goldens for the dry run, the hook and "no repository" stay as they are.

## 8. Follow-ups / Out of Scope

- The owner's choice in §4.7 (the marker) is needed before the build.
- Bringing each of the owner's projects onto the kit: a plan in that project, started by the owner. Each project's kit folder must be a git clone.

## 9. Authority Note

None — no authority surface touched. In a project, the update never writes a rules document (§4.4).

## 10. Review history

See `docs/gate-reports/plan-006/review-history.md`.
