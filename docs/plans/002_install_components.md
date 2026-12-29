# Plan 002: Install chosen parts of the kit, keep a project's existing rules documents in a folder the owner chooses, and add a part later

**Status:** DONE (2026-12-28, merged as #4)
**Created:** 2026-12-15
**Risk class:** Class A — changes the installer, the drift check and the session-start hook that every installed project runs, and how the rules documents (the kit's law) can be set up. No product code; the kit has no registry or invariant of its own.
**Branch:** `install-components`, new off `main` at `51f1b22` (plan 001 merged as #2; the dashboard as #1, `5dc1280`)
**Task ID prefix:** CMP
**Total tasks:** 19 (CMP-001 … CMP-019)
**Origin:** Owner request, 2026-12-15: "i want the ability in the template to install parts of the template, eg. i already have authority docs, so I don't need that process. or i already have authority docs and claude installed and i just need the codex component." Owner rulings, 2026-12-15 (verbatim): "1a; 2a; 3a with requirement to select directory where authority docs are hosted; 4a; 5a; 6a" (§4.0); 2026-12-16, on the registries question: "B" (§4.0 ruling 7, §4.6). Design review rounds 1 and 2, 2026-12-15 (§10); round 2 was the last.
**Authority docs:** None (the kit has no authority set). Compatibility baseline, at `main` `51f1b22`: `install.mjs` (whole); `enable-codex.mjs` `base()` (22–45), `requireCommitted()` (109–121), `// after-write` seam (210); `codex/.codex/files.mjs` `digest()` (52–56); `root/scripts/eng/drift-check.mjs` settings reader (649–657), `codexTrace` (728), `codexIntegrity` `file()` (738–745), checks `authority-json` (811), `invariants` (830), `registry-signoff` (897), `placeholders` (950), `index-paths` (1227), `runChecks` (1257); `root/dot-claude/hooks/session-start.mjs` (34, 111); `root/CLAUDE.template.md` §§ Authority Stack, Registry Artifacts, File Routing, Project Map; `root/docs/INDEX.md`; `root/docs/implementation/README.md`; `AI_SETUP_GUIDE.md` phases 0–9 and "Adapting the kit"; `authority_interview/FILLING_PROTOCOL.md` §0a, §7, §8; `CODEX_SETUP.md`; `tests/` (README, `run.mjs`, `cases.json`, `helpers.mjs`, `install.test.mjs`, `fixtures/create-manifest.mjs`, `fixtures/base-install/`); `.github/workflows/ci.yml`.

---

> **Done** (note of 2026-12-29): merged as #4 on 2026-12-28. Before that: the owner confirmed on 2026-12-27 that this plan goes ahead and that Plan 003 (hybrid runtime) is parked. See the [working memory and handoff](../gate-reports/plan-002/memory.md).

## 1. Why This Plan Exists

The installer has one mode, copy everything. `install.mjs:124-149` walks all of `root/`; the only flags are `--dry-run`, `--force` and `--help` (`:34`), and any other argument exits 2 with a usage line (`:35-40`). Once the setup log holds an `installer-run:` line, every later run is refused unless `--force` is given (`:68-87`), so no part can be added later.

The setup process assumes the kit writes the rules documents:

- An existing project's documents get "adopt / merge / archive". All three carry the text into the kit's shells and move the originals to `docs/archive/` (`AI_SETUP_GUIDE.md:231-243`, `FILLING_PROTOCOL.md:41-57`).
- `HUMAN_GUIDE.md:376` answers "Can I skip the interview?" with "Not entirely".

The installed files hard-code the kit's folder:

- `drift-check.mjs:814` FAILs without `docs/authority`, and `:830` requires `docs/authority/invariant_registry.json`.
- `root/CLAUDE.template.md` names `docs/authority` 22 times (`:49-56,63,73,87-100,107,116,139,143,636,656,662,874-875`), including the wildcard `docs/authority/registries/*.json` (`:55`).
- `root/docs/INDEX.md:16-32` names the same files relative to `docs/` (`authority/system_constitution.md`); line 32 is prose naming `authority/architecture.md`.
- `root/docs/implementation/README.md:37,58,61` name `build_sequence.md`, `registries/error_codes.json` and `registries/bounds.json` bare.
- Skills, templates (`builder_brief.md:15,35`), `epics/README.md:4`, `follow_ups.md:40`, the launch list (`:35`) and `session-start.mjs:34,111` name it too. In all, `rg -n "authority/|registries/|build_sequence|glossary|invariant_registry\.md" root --glob '!**/docs/authority/**'` finds 72 lines in 20 files, one of them a false match (`scripts/dashboard/tokens.mjs:75`, a regular expression).

For "add only Codex", `enable-codex.mjs` runs on an existing installation (`CODEX_SETUP.md:11`). It refuses a Claude layout without the recorded `installer-run:` line (`enable-codex.mjs:25`), the kit's eight roles (`:35-38`), or the current guard, drift check and close-out guard (`:39-41`). Every install made before plan 001 merged lacks `codex-integrity` and `export const strictGit`. Nothing tells the owner any of this.

## 2. Confirmed Current State (verified 2026-12-15 at `main` `51f1b22`)

| Part | Holds | Evidence |
|---|---|---|
| Rules documents | `root/docs/authority/**` (10 files); guide phase 2 step 11, phases 3–4, phase 5's `docs/authority/*.new` rule (`AI_SETUP_GUIDE.md:344`); records `interview_record.md`, `as_built_survey.md`, `conformance_gaps.md` | `MANIFEST.md` |
| Claude Code kit | `CLAUDE.md`, 8 agents, 16 skills + README, 2 hooks, `settings.json` (29 files), plus plans, records and checks: `docs/INDEX.md`, `docs/implementation/README.md`, four folder READMEs, follow-ups, smoke checks, launch list, `plan_sequence.md`, 8 templates, `scripts/eng/*` (4), `.github/` (2) — 24 files | `MANIFEST.md` "`root/`" table |
| Live dashboard | `scripts/dashboard/**` (20 files); phase 9 step 5; its instructions live in Claude Code kit files (`CLAUDE.template.md:804-818`, `orchestrator/SKILL.md:130`), conditional on memory's `Dashboard: on` | `root/scripts/dashboard/README.md` |
| Codex | `codex/.codex/**` via `enable-codex.mjs`; an existing installation changes only from a clean tree (`:109-121`) | `CODEX_SETUP.md` |
| Memory seed | copied by the setup AI in phase 6 with the owner's yes | `memory_seed/README.md` |

10 + 53 + 20 files + `.gitignore` = the 84 keys of `tests/fixtures/base-install/paths.json`. Three of them are files this plan edits: `.claude/hooks/session-start.mjs` (`:11`), `scripts/eng/drift-check.mjs` (`:83`) and `.claude/skills/drift-check/SKILL.md`. `tests/install.test.mjs:23` fails on any digest change, and `tests/fixtures/create-manifest.mjs` regenerates the record for an intended change.

Old markers, checked with `git show`: `5dc1280` has `--may-ready-or-merge` and both dashboard instructions, but neither `export const strictGit` nor `codex-integrity`. `997dc4c` (before the dashboard) has `--may-ready-or-merge` only.

The tests: `tests/run.mjs` fails on a case missing from `tests/cases.json`, on a skipped or pending case, and on a leftover `engineering-kit-test-` folder. `tests/helpers.mjs` `fixture()` records only the installer's last stdout line in the setup log. `snapshot()` hashes text with CRLF folded, so it cannot prove raw-byte identity. `codex/.codex/files.mjs:52-56` hashes text with CRLF folded to LF.

CI (`ci.yml`) runs plan-lint on plan 001 only in `quick` (`:37`) and checks out shallow (`:28,44,63`). The drift check runs no git command today. The guard hook protects no document path. The kit has no `tests/goldens/` folder.

Hard dependencies: Claude Code kit → Rules documents (`CLAUDE.template.md:47-66`; `drift-check.mjs:814,830`); Dashboard → Claude Code kit (its plan files, launch list and instructions); Codex → Claude Code kit at plan-001 level and a recorded installer run.

## 3. What This Plan Delivers

1. `install.mjs --list-components` shows four parts: what each holds, what it needs, whether it is installed, and what an older install must update first.
2. `--only` / `--skip` install a chosen set; a choice that lacks a needed part is refused with a specific message. With no flags, a fresh install writes the same files and prints the same output (masked for time and path) as today; goldens pin it. The intentional changes on the no-flag path are listed in one place, §4.2 "Changed messages and rules", each with its own assertion.
3. `--keep-authority <folder>`: the owner names the folder that holds their rules documents. They stay byte-identical and become the read-only rules, in an order of precedence the owner approves. Every kit file that names the kit's rules files points into that folder. There is no interview: a few values and one approval message.
4. Parts can be added later. One record line per run names the parts. A rerun of a recorded part is refused without `--force`; an interrupted run is finished by running the same command again (the one kit file it was writing at that moment may be cut short: when the run was creating it, its whole text then comes as `.new`; a `.new` or an overwritten file is named in a refusal, and is deleted or restored first).
5. `--force` changes its contract (D7): it refuses to overwrite a file with uncommitted changes, never writes into the kept folder, and never switches between kept and kit rules documents.
6. The guides show both of the owner's examples, and each example and each older-install route is an end-to-end test.

## 4. Design Detail

### 4.0 Rulings and decisions

**Owner rulings, 2026-12-15 (1–6) 2026-12-16 (7) and 2026-12-27 (8–9):**

1. **Four parts are shown:** "Rules documents", "Claude Code kit" (plans, records and checks are inside it), "Live dashboard", "Codex". Memory stays a yes/no setup question.
2. **The dashboard can be left out;** it is installed by default.
3. **"I already have rules documents"** means keep them in place as the read-only rules and skip the interview. The owner selects the folder that hosts them.
4. **One approval message** listing each kept document and its role is the sign-off.
5. **No machine-checkable rules list:** the kit adds an empty one in the chosen folder, shown in the approval message.
6. **Codex on a Claude setup this kit did not install:** first add the kit's Claude Code kit, merged with the owner's instructions, then Codex.
7. **The other lists the kit's rules rely on** (error codes, limits, configurable-variable sources, and the rules-list schema page): the kit adds each one the owner does not have, empty, with a fixed name, in the chosen folder, named in the approval message. Every kit rule stays on.

8. **The Claude Code kit without rules documents is refused** (2026-12-27, "1a", on a contradiction found while building: §4.1 and §4.2 refuse it, the first text of CMP-004 expected it to install). The refusal stays, its message suggests adding `authority`, and CMP-004's acceptance is changed to match.
9. **`--show` works before the approval is complete** (2026-12-27, "2a", on a second contradiction: §4.2 had `--show` check a fully approved map, while §4.4 needs `--show` to compute the digests that approval holds). For every file, `--show` skips only the approval's words and digests; every other check of the folder and the map stays, and the real install still checks the full approval.

**Orchestrator decisions:**

- **D1.** Role documents must be in a text format agents can read (§4.4).
- **D2.** The map carries the precedence order, and the approval message shows it.
- **D3.** The folder must be inside the project; the approval message says so.
- **D4.** Rewriting at install stays, with the rules of §4.5.
- **D5.** An older install is brought up to date before Codex or the dashboard is added, through one route with its own end-to-end cases (§4.8).
- **D6.** The folder name allows no space (§4.4). Document names may hold spaces, Unicode and most punctuation.
- **D7.** `--force` keeps today's meaning for chosen parts (overwrite changed files, also on a recorded part), but (i) refuses, before any write, when a file it would overwrite is untracked or has uncommitted changes; (ii) never writes into the kept folder and never replaces a kit-added file; (iii) never switches between kept and kit rules documents or to another folder. A no-flag rerun on a recorded project still exits 1; its advice now names `--list-components` and `--show`. Every changed message is listed in §4.2 with its own assertion.
- **D8.** Kit-added files have fixed names under the folder (§4.6); the map cannot rename them. An owner file already at such a path is refused before any write, naming the path and the two ways out: move or rename the owner's file under their own ruling, or give it the matching role if it has the kit's shape.
- **D9.** The base-install record is regenerated in the same task, and the same commit, as each change to one of its three files (CMP-009, CMP-010), so the default case is green at every task's commit.

**Recorded decision (no change):** the guard hook does not path-protect the kept folder, the same as `docs/authority/` today. Read-only is enforced by the rules text, the pre-merge verifier, and the drift check's per-document digest against the approvals (§4.7). These catch an accidental edit, not a forged approval: the map is itself authority, a new `approvals` entry must quote an owner ruling word for word, and the verifier checks the quote against the setup log or the ruling's record.

### 4.1 Component manifest (data)

`components.json` at the kit root is read by `install.mjs`, the tests and the documents.

| id | title | installer | requires | default |
|---|---|---|---|---|
| `authority` | Rules documents | `install.mjs` | — | yes |
| `claude` | Claude Code kit | `install.mjs` | `authority`, or a kept folder | yes |
| `dashboard` | Live dashboard | `install.mjs` | `claude` | yes |
| `codex` | Codex | `enable-codex.mjs` | `claude` (current scripts) | no |

Each entry also has:

- `paths`: prefixes under `root/`, before `dot-` renaming. Every file under `root/` belongs to exactly one `install.mjs` part; `root/gitignore.append.txt` (never copied) belongs to `claude`.
- `gitignore`: `engineering_template/` and `.claude/settings.local.json` go to `claude`; `.project-map/` to `claude` and `dashboard`.
- `writesFolders`: folders the part writes now or during later work, for the overlap rule (§4.4): `docs/authority` (authority); `docs/plans`, `docs/epics`, `docs/gate-reports`, `docs/handoff`, `docs/archive`, `docs/templates`, `docs/operations`, `docs/implementation`, `.claude`, `.github`, `scripts` (claude); `scripts/dashboard`, `.project-map` (dashboard); `.codex`, `.agents` (codex).
- `currentMarkers`: `{file, text}` pairs the installed files must contain to count as current. For Codex: `export const strictGit` in `.claude/hooks/guard-bash.mjs`, `codex-integrity` in `scripts/eng/drift-check.mjs`, `--may-ready-or-merge` in `scripts/eng/closeout-guard.mjs`. For the dashboard: `**Live dashboard.**` in `CLAUDE.md` and `- Live dashboard, when the` in `.claude/skills/orchestrator/SKILL.md`.
- `phases`: the guide phase and step ids the part needs.

`components.json` also carries the rewrite table (§4.5), its allow-list, `keepAuthority.adds` (§4.6), and the kit sources of added files, under `keep_authority/` outside `root/` so the default install is unchanged.

### 4.2 Installer interface (one entry point)

```
node engineering_template/install.mjs --list-components
node engineering_template/install.mjs [--only a,b | --skip a,b] [--keep-authority <folder>] [--dry-run] [--force]
node engineering_template/install.mjs --show <path> [--keep-authority <folder>]
```

**Selection:**

- With no selection flag, the three `default` parts are chosen.
- `--only` and `--skip` cannot be combined. `--keep-authority` implies skipping `authority`.
- `--only authority` with `--keep-authority` exits 2: `"authority" installs the kit's rules documents; --keep-authority keeps yours. Choose one.`
- Naming `codex` exits 2: `Codex is added with enable-codex.mjs; see CODEX_SETUP.md.`
- An unknown part exits 2: `unknown part "<id>"; parts: authority, claude, dashboard, codex`.

**Dependencies:** each `requires` entry must be chosen or recorded (§4.3); `authority` is also met by a kept folder. Otherwise exit 2, for example: `"dashboard" needs "claude": add it (--only claude,dashboard) or install it first.` The suggested `--only` list names every part still missing, so in an empty project it is `--only authority,claude,dashboard` (ruling 8).

**Copying:** the walk is filtered to the chosen parts; a part not chosen is never read, written or given a `.new`. Keep mode compares rewritten bytes (§4.5). Unchanged: no overwrite without `--force`; an identical file is skipped; a different file gets `.new`; no network; nothing outside the project.

**Before the first write** the installer validates everything: arguments, record refusals, the `--force` dirty-tree rule, the `.new` rule, the folder and map (§4.4), and the would-be bytes of every file. A refused run writes nothing.

**Writes:** kit-added files and `.gitignore` are written atomically (a temporary file in the same folder, then rename; `.gitignore` is rewritten whole with the new lines appended, and the result is byte-identical to today's append, which golden scenarios 1 and 3 pin for a new `.gitignore` and an existing one with CRLF and no final newline). `install.mjs` gains one `// after-write` comment in its write helper, after each completed write, the seam the interruption cases replace (as in `enable-codex.mjs:210`).

**`--show <path>`** prints to stdout the exact bytes the installer would write at that installed path, rewritten for the recorded or given folder, and writes nothing. It is never refused because of the record. It accepts only an exact installed path from a part's file list or a kit-added path (`<folder>/invariant_registry.json` and the other §4.6 names, before or after install). It refuses (exit 2, naming the rule) `..`, an absolute path, an owner file in the kept folder, and `components.json`. With `--keep-authority` it runs the folder and map validation of §4.4, except the approval's words and digests (ruling 9). It is the reuse point for the merges in §4.8 and for hashing kit-added files before approval (§4.4).

**Output:** with a selection flag, the created / identical / `.new` lists are grouped per part. The last stdout line of a real run is the record line (§4.3).

**Changed messages and rules (the only intentional changes on the no-flag path; each asserted in `tests/components.test.mjs`):**

1. The usage line of `--help` and of an unknown argument lists the new options: `Usage: node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>] [--show <path>] [--dry-run] [--force]`.
2. The recorded-run refusal (exit 1) keeps its first two lines and replaces the advice with: `The part(s) <ids> are already installed. To add another part: --list-components, then --only <part>. To bring one file up to date: --show <path>, then merge it by hand. Only if you really mean to overwrite the installed files with the template again: add --force.`
3. `--force` with an untracked or uncommitted file it would overwrite exits 2 before any write: `install: --force would overwrite files with uncommitted changes: <list>. Commit them first, so the old text stays in git.`
4. A `.new` is written only when absent or identical; otherwise exit 2 before any write: `install: <file>.new already exists with other content. Merge or delete it, then run again.`
5. Something on the path of a write that makes the write impossible exits 2 before any write, where the run used to crash part-way: `install: <path> is a file, and the kit needs a folder there. Move or rename it, then run again.` The same holds for a folder where a file must be written (a folder at the name of a kit file still gets the kit's file beside it as `.new`), and for a link that cannot be followed: a broken one where a folder is needed or whose own folder is missing, one that leads back to itself, one to a name that is not UTF-8, or one that makes one name both a file and a folder of the kit. A few of these, such as a link to a name that is not UTF-8, used to work by luck.
6. The lines added to `.gitignore` leave its other bytes as they are, also when it is not UTF-8; the run used to damage such a file. Without options, a `.gitignore` with a second name on the disk, or that is no ordinary file, is written in place and not atomically, so its other name shows the same text as before. When something of the owner's stands at the name of the temporary file (`<file>.engineering-template.tmp`), the run exits 2 before any write.
7. With two names that lead to one file, `--dry-run` reports what the real run does: one of the two texts goes beside it as `.new`.

Items 5 to 7 were added on 2026-12-27, after the independent checks of the build.

**Links (2026-12-27, from the same check).** Item 3 is about the file a link leads to, and a file in a repository inside the project (a submodule) is looked up in that repository. With `--force`, chosen parts or a kept folder, a write that a link would lead outside the project or into the kept folder exits 2 before any write. A no-flag run without `--force` creates its files through the owner's links as it always did. Overwriting a file that has a second name on the disk (a hard link) leaves the other name's text alone.

Nothing else on the no-flag path changes: the files, the other output lines, and the `installer-run:` line are as today.

### 4.3 The record line; adding a part later

Each real run prints one record line, and only one, as its last stdout line:

```
installer-run: <UTC> files-created=<n> written-as-new=<n> overwritten=<n>                       (no selection flag, no kept folder: today's text)
installer-components: claude,dashboard authority=kept:docs/rules installer-run: <UTC> files-created=<n> written-as-new=<n> overwritten=<n>
```

It still matches `enable-codex.mjs:25` (prefix allowed). `tests/helpers.mjs` records only the last line, and that line carries everything. The header comment (`install.mjs:17-25`) and phase 5 step 2's "record this exact line" stay true. A line is read with `^.*installer-components: ([a-z]+(?:,[a-z]+)*)(?: authority=kept:(\S+))? installer-run: \S+ files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$`; the folder holds no space (D6), so it is one token.

**The installed set** is the union over the recorded lines: an `installer-components:` line contributes its ids, and `authority=kept:<f>` counts as `authority` installed with folder `<f>`; a line without it contributes `authority`, `claude`, and `dashboard` when `scripts/dashboard/collect.mjs` exists.

**Refusals:**

- A chosen part that is already recorded: exit 1 without `--force`, dry runs included as today (message 2 of §4.2). With `--force`: today's overwrite, under D7 (i) and (ii).
- With or without `--force` (exit 1, naming the record line): `authority` chosen, explicitly or by a no-flag run, when a kept folder is recorded; `--keep-authority` when `authority` is recorded from the kit; `--keep-authority` naming another folder. Message for the first: `this project keeps its rules documents in <f>; "authority" would install the kit's. Use --only claude,dashboard (add --force to overwrite).`
- A kit-added path collision (D8): with or without `--force`.

A later run in a project with a recorded kept folder reuses that folder without the flag; the same folder given again is accepted.

**`--list-components`** prints, per part, one of: `installed`; `not installed`; `installed, but older than this kit: update <files> first (install.mjs --show <file>; see …)`, from the `currentMarkers` of the parts that depend on it (§4.8). For Codex it reads the last `codex-event:` line.

### 4.4 Keeping existing rules documents: the folder and the map

**The folder is the owner's explicit choice.** The setup AI asks for it and never proposes one from a guess. Before anything is written, the installer:

1. **Normalises the command-line value.** The project-relative path must resolve inside the project, both sides compared through `realpathSync.native` (case, 8.3 short names, and on Windows `\` as a separator). It is stored in the on-disk spelling with `/`. On Linux `\` is part of a name, so it is refused by step 2.
2. **Checks each stored segment** against the shared path rule (§4.7) and the folder allow-list (D6): ASCII letters, digits, `.`, `_` and `-`; not starting or ending with `.`. A link anywhere on the path is refused.
3. **Refuses an overlapping folder:** one that equals, contains, or sits inside any `writesFolders` entry of **every** part except `authority` (whose folder keep mode replaces, so `docs/authority` itself may be kept), or any file a chosen or recorded part writes; the project root; `docs`; `engineering_template/`; `.git/`; or the setup log's folder. Example: `docs is also where the kit writes its plans and records; keep the rules documents in their own folder (for example docs/rules) and run again.` A folder inside `.codex` is refused even when Codex is not installed.
4. **Refuses a folder outside the project:** `The rules documents must be inside the project folder, so that the checks, CI and every agent can read them. Copy or move them into the project (for example docs/rules/) and run again.`
5. **Refuses a folder git ignores** (`git check-ignore`).

**Document names** (every map path): the shared path rule, plus no `` ` ``, `|`, `"`, `<`, `>`, `*`, `?`, `:`, `\` or control character, and no segment ending in a dot or space. A role document's name may not start with a dot; a dot-file of role `other` (for example `.gitkeep`) is allowed. Unicode, spaces and other punctuation are allowed.

**The map**, `<folder>/authority_map.json`, is drafted by the setup AI with the owner:

```json
{ "schema": 1, "folder": "docs/rules",
  "order": ["PRD.md", "ARCHITECTURE.md", "invariant_registry.json"],
  "documents": [
    { "path": "PRD.md", "role": "constitution", "eol": "lf" },
    { "path": "ARCHITECTURE.md", "role": "architecture", "eol": "lf" },
    { "path": "invariant_registry.json", "role": "invariant_registry", "eol": "lf", "added_by_kit": true } ],
  "approvals": [ { "on": "YYYY-MM-DD", "by": "<owner>", "words": "<the owner's reply, word for word>",
                   "documents": { "PRD.md": "<digest>", "ARCHITECTURE.md": "<digest>", "invariant_registry.json": "<digest>" } } ] }
```

**Digest (R2-B1).** A document's digest is SHA-256 of its bytes with every CRLF replaced by LF, the normalisation of `codex/.codex/files.mjs:52-56` applied at the byte level to any file with no NUL byte (`"eol": "lf"`), so a Latin-1 `other` file cannot throw; a file with a NUL byte is hashed raw (`"eol": "raw"`). A checkout with `core.autocrlf=true` therefore gives the same digest. Raw bytes are used only by the tests' kept-bytes proof (§4.10).

**Roles:** `constitution` (exactly one, required), `architecture`, `build_sequence`, `glossary`, `invariant_registry`, `invariant_schema`, `error_codes`, `bounds`, `variable_sources`, and `other` (law with no kit role). The `invariant_registry` role needs the kit's shape (an `invariants` array and the four fields `registry_version`, `status`, `approved_by`, `approved_on`); an owner list without it is `other`, and the kit adds the empty one. `order` is the precedence, highest first, over every document. A contradiction found later goes to the owner as a ruling, as the Authority Stack's conflict rule says.

**The file list:** every file in the folder and its subfolders from `git ls-files` plus `git ls-files --others --exclude-standard`, except the map, has exactly one entry; an ignored file is not listed; every entry exists, except kit-added files before install.

**Format (D1).** A role other than `other` needs a text extension (`.md`, `.markdown`, `.txt`, `.rst`, `.adoc`, `.json`, `.yaml`, `.yml`, `.toml`), valid UTF-8 and no NUL byte. Otherwise: `<file> is not a text file an agent can read (role <role>). Ask the owner for a text or Markdown version, or list it as "other".`

**Kit-added files before approval (R2-M1).** Their bytes are the `keep_authority/` source with `approved_by` and `approved_on` taken from `approvals[0]`'s `by` and `on`. The setup AI prints them with `install.mjs --show <folder>/<name> --keep-authority <folder>`, computes their digests, and puts them in `approvals[0].documents` in phase 4. The installer refuses (exit 2) an `added_by_kit` entry whose digest is missing from the newest approval or differs from the bytes it would write. So `drift-check --strict` gives FAIL 0 right after install.

**Missing or invalid map:** exit 2. The message names the first problem and, when the map is absent, says to write it first (guide phase 3).

**The approval message (ruling 4, D2, D3)** is sent by the setup AI in plain words. It lists each document in `order` with its role; each file the kit adds (§4.6) with its fixed name; that the folder must stay inside the project; and that from now on the AI may not change any file in the folder, the map included, without the owner's ruling. The owner's reply, word for word, and the digests become the first `approvals` entry, and a setup-log Decisions line records it. That is the sign-off.

### 4.5 The rewrite (D4)

In keep mode, every chosen `.md`/`.json`/`.yml` file is rewritten before comparison and writing; `.mjs` files never are (they read the setting, §4.7). The table in `components.json` is applied in this order:

1. **Blocks.** The Authority Stack list (`CLAUDE.template.md:49-56`) and INDEX's level and registry tables (`root/docs/INDEX.md:16-31`) are regenerated from the map's `order`: each document with its role, as a project-relative path; `other` documents included, absent roles dropped.
2. **Absent-role lines.** For each kit sentence or table row that names a role nobody has, the table gives a whole replacement line, or deletion. This covers absent `architecture`, `build_sequence` or `glossary`, including `INDEX.md:32` and `implementation/README.md:37,58,61`. No "not kept" text is put inside backticks or a path.
3. **Paths, longest first.** Each kit path becomes `<folder>/<path of the document with that role>`; `implementation/README.md`'s bare `registries/…` and `build_sequence.md` forms become the full project path. Then the wildcard and folder forms: `docs/authority/registries/*.json` → `<folder>/registries/*.json`; `docs/authority/registries/` → `<folder>/registries/`; `docs/authority/<file>.md` → `<folder>/<file>`; bare `docs/authority/` → `<folder>/`.

**Locating text (R2-M7).** Blocks and absent-role lines are located by exact text stored in `components.json`; no marker is added to `root/`. Each entry must match exactly once in the current `root/` sources.

**Coverage (R2-M4).** Every line the §1 `rg` finds in `root/` is covered by a table entry or named in the table's allow-list with a reason (for example `scripts/dashboard/tokens.mjs:75`, a regular expression; `.mjs` files that read the setting). After a keep-mode install the same `rg` over the written files, excluding the kept folder, finds only allow-listed lines and paths that resolve inside the kept folder.

**Matching:** `docs/authority` matches only at a path boundary: before it, start of text or a character outside `[A-Za-z0-9._/-]`; after it, `/` or a character outside `[A-Za-z0-9._-]`. So `docs/authority_docs` and `docs/authority-docs` are never matched. The drift check uses the same expression.

**Also written in keep mode:** `"ENG_AUTHORITY_DIR": "<folder>"` in the `env` of the written `.claude/settings.json` (or its `.new`; phase 5 keeps `env` keys when merging), and the kit-added files (§4.6).

**Comparison and scan:** the identical / `.new` / `--force` comparison and the placeholder scan (`install.mjs:114-148,182`) use the rewritten bytes.

**Interruption:** a kit-added file equal to its expected bytes counts as identical. Running the same command again writes only what is missing or different, prints no `.new` for files the first run finished, and prints the record line once.

### 4.6 Registry-backed kit rules when the owner keeps their documents

`CLAUDE.template.md:72-110` makes error codes, bounds and configurable-variable sources registry law, and the `invariants` skill points to `invariant_registry.md` for the entry shape (`invariants/SKILL.md:22`). With kept documents these registries usually do not exist.

So the kit adds every one of them the owner does not have (rulings 5 and 7). The names are fixed (D8) and stored in `keepAuthority.adds`:

| Role | Fixed name under the folder |
|---|---|
| `invariant_registry` | `invariant_registry.json` |
| `error_codes` | `registries/error_codes.json` |
| `bounds` | `registries/bounds.json` |
| `variable_sources` | `registries/variable_registry_sources.json` |
| `invariant_schema` | `invariant_registry.md` |

No absent-role line is needed for these roles. Setup phase 5 checks that the added files pass `registry-signoff` and are hashed in the first approval.

Each kit-added file comes from `keep_authority/` (empty, signed-off registries, and a token-free copy of the schema page), is placed at its fixed name, and is hashed into the approval (§4.4). A role the owner already has (with the kit's shape) is not added. One case installs with none of the five roles mapped and expects all five files; a second maps one of them to an owner file with the kit's shape and expects the other four only.

### 4.7 Checks, hook and the shared path rule

**Shared path rule.** `safeRel(root, rel)`, factored out of `codexIntegrity`'s `file()` (`drift-check.mjs:738-745`), rejects an empty, `.`, `..` or `.git` segment; `\`, `:` and control characters; a trailing dot or space; a link on the path. It applies to **stored** values: the `ENG_AUTHORITY_DIR` setting, the map's `folder` and paths, and the record's kept folder. The installer normalises its command-line value first (§4.4 step 1), then applies it. The installer, drift check and hook carry the same rule; one table of bad values feeds all three: `..`, `../x`, `.git`, `docs/.git/x`, a junction or symlink, `C:/x`, `C:x`, `/etc/passwd`, `//server/share`, a backslash, a trailing dot, a trailing space, a control character, empty.

**`ENG_AUTHORITY_DIR`** is read from `.claude/settings.json` as a file (`drift-check.mjs:649-657`). Unset means `docs/authority`, and every existing check is byte-identical to today. The new `authority-map` check runs when the setting is set **or** the setup log records `authority=kept:`; otherwise it is filtered out the way `codex-integrity` is (`:1257`), so the default output gains no line. The checks and the hook read only project files and the project's git, never `engineering_template/`.

**`authority-map` FAILs on any of:**

- a stored value that breaks `safeRel`;
- the setting differing from the map's `folder` or from the recorded `authority=kept:<f>`, or the setting missing while a kept folder is recorded;
- an unlisted, missing or ignored file, a second `constitution`, an `order` that does not cover every document, or an `invariant_registry` without the kit's shape;
- a document whose digest (§4.4) differs from its value in the newest `approvals` entry (a ruling edit appends a new entry with the owner's words and the new digests);
- an older `approvals` entry, or the record line, that differs from or is missing in the default branch's copy (`git show <ENG_DEFAULT_BRANCH>:<path>`, else `origin/<ENG_DEFAULT_BRANCH>`); each new entry is a WARN naming it; when neither ref resolves, one WARN says so;
- a boundary-matched `docs/authority` path, or an INDEX `authority/…` span, left in `CLAUDE.md`, `.claude/**` except hooks, `docs/templates/**` or `docs/INDEX.md`, unless it resolves inside the kept folder (so `--keep-authority docs/authority` passes);
- an INDEX that does not list each map document.

An untracked listed file is not a finding: the check passes before and after the setup commit.

**The other checks, when a kept folder is in use:** `authority-json` parses the role documents with `.json` and the kit-added files only (owner JSON of role `other` is not parsed); `invariants` reads the `invariant_registry` document; `registry-signoff` checks the kit-added files only; `placeholders` skips the folder for both the `{{TOKEN}}` and FILL scans (kept text is never edited to satisfy a check); `index-paths` also checks INDEX spans that start with the folder.

**The hook.** `session-start.mjs` reads the setting and the map as files, with `safeRel`. With no setting, its output is byte-identical to today, lines 34 and 111 included. With a setting it names the folder and the constitution in place of the `docs/authority` text of those two lines. When the setting or map is bad or unreadable it still exits 0, prints exactly one JSON object, never echoes the bad value, and adds `the rules folder's map could not be read; run the drift check`.

**The default install.** `drift-check.mjs`, `session-start.mjs` and `.claude/skills/drift-check/SKILL.md` (its table gains the `authority-map` row) change. The base-install record is regenerated in the task that changes each (D9). The proof: the same 84 keys, exactly those three digests changed against `main`, and behaviour equal to the goldens (§4.10).

### 4.8 Codex and the dashboard, now or later

**Claude Code kit installed by this kit at plan-001 level** (the owner's example (ii)): `install.mjs --list-components` shows `Codex: not installed`; commit any setup changes; `enable-codex.mjs --dry-run`, then `--apply`. `install.mjs` copies nothing.

**Older install (D5).** When `--list-components` reports `installed, but older than this kit`:

1. For each named file, `install.mjs --show <file>` prints the current kit bytes, rewritten for a kept folder.
2. The setup AI merges them into the installed file, keeping project edits, as `CODEX_SETUP.md:11` asks.
3. Commit, and re-run `--list-components` until it says `installed`.
4. In a project where Codex is active and a merged file is a skill, run `node .codex/skills.mjs --apply` and commit the copies with the originals.

The same route brings in the dashboard instructions before `install.mjs --only dashboard`, which exits 2 while a dashboard marker is missing: `the Claude Code kit's dashboard instructions are missing: update CLAUDE.md and .claude/skills/orchestrator/SKILL.md first (install.mjs --show <file>).`

**A Claude setup this kit did not install (ruling 6):** follow the path (i) table (§4.9) phases 2–5 — folder question, map, approval message, `install.mjs --only claude,dashboard --keep-authority <folder>` (or the interview and `--only authority,claude,dashboard`), merge the `.new` files keeping the owner's instructions (`AI_SETUP_GUIDE.md:336-338`), fill, record, commit — then `enable-codex.mjs`. `CODEX_SETUP.md` carries all three routes.

**`--skip dashboard`.** The `CLAUDE.md` and `orchestrator` instructions stay installed; they apply only when memory's `Dashboard:` line is `on`. Phase 9 step 5 is logged `skipped — part not chosen` and the line is set to `off`. A test asserts the condition sentence is present.

### 4.9 Guides and start prompt

`AI_SETUP_GUIDE.md` gets a "Choosing parts" section, read in phase 0: each part's `phases`, and the rule that a phase serving only parts that were not chosen is logged `skipped — part not chosen`.

Path (i), "I already have rules documents":

| Phase | Runs | Skipped / changed |
|---|---|---|
| 0, 1 | as today | — |
| 2 | steps 1–10; ask the owner for the folder; step 11 only the survey's documents inventory for that folder (`EXISTING_PROJECT_SURVEY.md` §8), to propose roles and order | code survey §1–§7, §9 |
| 3 | only G-01, P-01, P-02, C-01, C-07, T-01–T-03, L-05, O-06, O-07 as "what I found" confirmations; draft the map; print kit-added files with `--show` and record their digests | the twelve-stage interview |
| 4 | the approval message (§4.4); the reply recorded in the map and the setup log | shells, read-back, signing, conformance gaps |
| 5 | step 2 runs `install.mjs --keep-authority <folder>` once (no `--force`); then as today. The `CLAUDE.md` setup blocks are filled from the kept documents with a `Source:` line per block, and a decision brief goes to the owner where they are silent. Then the §4.6 phase 5 check | the `docs/authority/*.new` rule |
| 6 | as today | — |
| 7 | step 3 also adds the folder by path (`git add -- <folder>`) | — |
| 8 | step 6's verifier scope reads: the kept documents' digests equal the newest approval; the map equals the approved message; no kept file changed | "authority documents equal the approved read-backs" |
| 9 | as today; phase 8 orders the plans from the `build_sequence` document, or asks the owner for one | — |

Phase 5 step 2's `--force` text (`AI_SETUP_GUIDE.md:330-334`) is updated to D7: never in a setup, and when used later it refuses uncommitted files and never touches the kept folder.

Adding a part later is a numbered plan in a worktree: `--list-components`, update anything older (§4.8), `--only <part> --dry-run`, the real run, record the line, then that part's phases.

`FILLING_PROTOCOL.md` §0b "Kept documents": nothing is carried, moved or archived; edit a kept or kit-added authority file, or the map, only under the owner's ruling, appending an `approvals` entry with the owner's words and the new digests; §8 applies to the whole folder.

`START_PROMPT.md` gets two boxes: "My rules documents are in the folder: …" and "Add a part: …".

### 4.10 Safety rules and how each is proven

| Rule | Proof |
|---|---|
| The default is unchanged | Goldens in `tests/goldens/default/`, generated at `51f1b22` by `tests/goldens/create-goldens.mjs` (with a `--check` mode). Installer scenarios kept as goldens: (1) empty project, (2) `--dry-run`, (3) existing different files (`.new`) and an existing `.gitignore` with CRLF and no final newline, (5) recorded log and `--force` with the edits committed, (8) no `.git`. Scenarios (4) recorded log with no flags, (5b) `--force` with an uncommitted edit, (6) `--help`, (7) unknown argument are the §4.2 changed messages and are assertions. Also: the drift output (`--strict` and not) on the unfilled and the filled default install; `drift-failures/`, one mutation each with `--strict` output and exit — broken JSON in `docs/authority`, the registry deleted, `docs/authority` removed, an unknown invariant cited in a `.mjs`, a FILL comment in `system_constitution.md`, an EXAMPLE entry with `status: signed_off`, a `{{TOKEN}}` in `docs/INDEX.md`; the hook output with no setting. Masking is one shared `tests/goldens/mask.mjs`: timestamps and the temp root to `<ROOT>`; the hook output is JSON-parsed, the memory path set to `<MEMORY>`, `\` to `/`; hook cases run with `HOME`/`USERPROFILE` set to a temp folder and no `plan/*` branches. Both CI jobs compare with the same committed golden |
| Refusals are specific | Every refusal case asserts exit code **and** exact stderr, and runs a positive control (the corrected command exits 0) in the same project |
| Kept bytes are untouched | Raw-byte SHA-256 of documents with CRLF, no final newline, a BOM, a Latin-1 byte (role `other`), the read-only attribute, and a subfolder; checked after install, `drift-check --strict`, the hook and an add-a-part rerun. The installer never opens a kept file for writing (a case makes every kept file read-only and the install still exits 0) |
| Line endings | The kept fixture committed with `core.autocrlf=false`, then `core.autocrlf=true` and a re-checkout (CRLF in the tree): `--strict` FAIL 0; a clone with each setting: FAIL 0; one changed word: FAIL `authority-map` |
| Parts not chosen are untouched | A snapshot before and after `--only`; `--force --only dashboard` leaves every other file byte-identical |
| `--force` contract (D7) | Uncommitted or untracked target: exit 2, nothing written, files named; control: after a commit it overwrites and `git show HEAD:<file>` returns the old text. Kept folder and kit-added files never written under `--force` |
| No traversal | The §4.7 table of bad stored values is refused by the installer (in the map and the record), the drift check and the hook; the hook outcome is exit 0, one JSON object, the value not echoed, the map line |
| Windows spelling | On Windows, `DOCS\Rules` and an 8.3 short name resolve to the stored `docs/rules` (where no 8.3 name exists the case asserts short equals long). On Linux, `DOCS/Rules` is refused as not existing and `docs\rules` by the name rule. No branch skips |
| Names are safe | The folder allow-list and the document-name rule; a folder with a space, `"` or `` ` `` is refused; a document name with a space and Unicode is accepted; the written `settings.json` parses |
| Overlap | Each part's `writesFolders` refuses an overlapping folder, `.codex` without Codex installed included; `docs/authority` is accepted |
| Interruption | A copied kit with its single `// after-write` replaced to exit 73 at write N, for N = 1, N = the write after the kit-added files, and N = the last write before `.gitignore`; each followed by the same command: exit 0, kept digests unchanged, no `.new`, the record line printed once |
| The record is atomic | The helper records only the last line; the union gives the right parts and folder; the parse case reads a line with a kept folder and ignores prose that mentions `installer-components:` |

## 5. Non-Goals

- No change to the Codex layer's lifecycle, inventory or `codex-event:` format.
- No uninstalling of a part through `install.mjs`.
- No conformance gap list for kept documents.
- No rules documents outside the project.
- No conversion of kept documents into kit shells (adopt / merge / archive stays offered).
- No path protection in the guard hook (§4.0).
- No automatic merge into an older install: `--show` prints, the setup AI merges.

## 6. Tasks

Tests first: CMP-001 pins today's behaviour; CMP-002 writes every new case, each failing for its stated reason. Every later task turns named cases green; the golden and base-install cases stay green at every task's commit (D9). The tasks are sequential. No `[P]`: CMP-004 to CMP-010 share `install.mjs`, `drift-check.mjs` and `components.json`, and CMP-013 to CMP-015 share `tests/components.test.mjs`.

- [x] **CMP-001** ✅ — Add `tests/goldens/create-goldens.mjs` (with `--check`), `tests/goldens/mask.mjs`, the goldens of §4.10's first row generated from `51f1b22`, the case `default behaviour equals the goldens`, and a goldens section in `tests/README.md`. *Acceptance:* the case passes at `51f1b22` on Linux and Windows against the same committed files; `node tests/goldens/create-goldens.mjs --check` exits 0; `grep -rE 'engineering-kit-test-|[0-9]{4}-[0-9]{2}-[0-9]{2}T' tests/goldens/default` prints nothing.
- [x] **CMP-002** ✅ — Write `tests/components.test.mjs` with every case named in §4.2, §4.3, §4.4, §4.5, §4.6, §4.7, §4.10 and CMP-013 to CMP-015, and add their names to `tests/cases.json`. *Acceptance:* `node tests/run.mjs` lists each new case as failing on its message, control or value assertion, never on an exit code alone or a crash; the output is recorded in `docs/gate-reports/plan-002/gates.md`.
- [x] **CMP-003** ✅ — Add `components.json` (§4.1, the rewrite table with exact-text entries, its allow-list, `keepAuthority.adds`), the `keep_authority/` sources, and a "Parts" section in `MANIFEST.md`. *Acceptance:* the ownership case passes: every `root/` file and `gitignore.append.txt` belongs to exactly one part, and the default parts' installed paths equal the 84 keys of `paths.json`; the table case passes: every entry matches exactly once in the current `root/` sources, and every line of the §1 `rg` is covered by an entry or the allow-list; no file under `root/` changes (`git diff --stat main -- root` is empty).
- [x] **CMP-004** ✅ — In `install.mjs`, add `--list-components`, `--only`, `--skip`, the selection and dependency refusals, the new usage line, and per-part grouping (§4.2). *Acceptance:* the selection, dependency and usage cases pass with message and control; in an empty project `--only dashboard` exits 2 with the §4.2 text, `--only claude,dashboard` exits 2 with a message that suggests adding `authority`, and `--only authority,claude,dashboard` exits 0 (ruling 8); the golden case passes.
- [x] **CMP-005** ✅ — In `install.mjs`, add the record line, its parsing, the union with the legacy rule, the recorded refusals and their new advice text, and the `--list-components` states (§4.3). *Acceptance:* the record cases pass: on a legacy log `--only dashboard` is allowed only without `collect.mjs`; the switching and second-folder refusals hold with and without `--force`; a no-flag rerun exits 1 with message 2 of §4.2; only the last line is recorded and the union is right; the parse case passes; the line matches the `enable-codex.mjs:25` pattern.
- [x] **CMP-006** ✅ — In `install.mjs`, add the D7 `--force` rules, the `.new` rule, validate-before-first-write, atomic writes for kit-added files and `.gitignore`, and the `// after-write` seam (§4.2). *Acceptance:* the `--force` contract cases (refusal and committed control) and the `.new` case pass; a refused run leaves the project's snapshot unchanged; `grep -c "// after-write" install.mjs` is 1; the golden case passes.
- [x] **CMP-007** ✅ — In `install.mjs`, add `--keep-authority` validation (§4.4): normalisation, allow-list (D6), document names, overlap over every part's `writesFolders`, outside-project, ignored folders, the map, formats, the `invariant_registry` shape, digests, and the D8 collision refusal. *Acceptance:* the kept-folder refusal cases pass with message and control, the collision refusal with and without `--force`; each refused run leaves the snapshot unchanged; the Windows-spelling, names and overlap cases pass on both systems.
- [x] **CMP-008** ✅ — In `install.mjs`, add the rewrite (§4.5), `ENG_AUTHORITY_DIR`, the kit-added files with their bytes and digest check (§4.4, §4.6), the rewritten-bytes comparison, interruption recovery, and `--show` with its validation. *Acceptance:* under `docs/rules` every hit of the post-install `rg` is allow-listed or resolves inside `docs/rules`; `docs/rules_docs` and `docs/authority-docs` are left intact; `--show <folder>/invariant_registry.json --keep-authority <folder>` before install equals the installed file; `--show CLAUDE.md` equals the installed `CLAUDE.md`; the `--show` refusal cases pass; the kept-bytes, interruption (three N values) and both §4.6 cases pass.
- [x] **CMP-009** ✅ — In `root/scripts/eng/drift-check.mjs`, add `safeRel` (shared with `codexIntegrity`), the `authority-map` check with its filter, the digest, the default-branch comparison and the kept-folder exception, and the folder-aware checks (§4.7); update the header comment and the `drift-check` skill table; regenerate `tests/fixtures/base-install/` (D9). *Acceptance:* the kept fixture gives `--strict` FAIL 0 before and after its commit; each FAIL of §4.7 is produced by its case; the line-ending and traversal cases pass; with no setting, every drift golden (`drift-failures/` included) matches; `git diff main -- tests/fixtures/base-install/paths.json` shows the 84 keys with only the `scripts/eng/drift-check.mjs` and `.claude/skills/drift-check/SKILL.md` digests changed.
- [x] **CMP-010** ✅ — In `root/dot-claude/hooks/session-start.mjs`, read the setting and map and name the folder (§4.7); regenerate `tests/fixtures/base-install/` (D9). *Acceptance:* with no setting, the hook golden matches byte for byte after masking; in the kept fixture, one JSON object naming `docs/rules/PRD.md`; each bad value gives exit 0, one JSON object, no echo, and the map line; `guard-bash.mjs --self-test` passes; `git diff main -- tests/fixtures/base-install/paths.json` shows exactly three changed digests (the two of CMP-009 and `.claude/hooks/session-start.mjs`); `generated-from.json` names this branch's commit with `uncommittedInstallChanges: []`; `default installation preserves the recorded file set and digests` passes.
- [x] **CMP-011** ✅ — Update `AI_SETUP_GUIDE.md` ("Choosing parts", the §4.9 table, phase 5 step 2's `--force` text, adding a part later, the older-install route, an "Adapting the kit" row), `FILLING_PROTOCOL.md` §0b, and an `EXISTING_PROJECT_SURVEY.md` line for a folder-only inventory. *Acceptance:* the phase-ids case passes; `grep -n -- "--keep-authority" AI_SETUP_GUIDE.md` shows the phase 5 command; `grep -n "uncommitted" AI_SETUP_GUIDE.md` shows the D7 text in phase 5 step 2.
- [x] **CMP-012** ✅ — Update the owner-facing and reference texts: `HUMAN_GUIDE.md` ("Installing only some parts", each example in five steps or fewer including the older-install step, the FAQ "Can I skip the interview?" per ruling 3) and its re-rendered `.html`; `README.md` and `infographic.html`; `START_PROMPT.md`; `CODEX_SETUP.md` (all three §4.8 routes, the foreign one pointing to the path (i) table phases 2–5, and the skills step); `MANIFEST.md:36`; the `install.mjs` header (`:1-28`, including the D7 `--force` sentence at `:21-22`); `grok_implement.md:34` and `.html`. *Acceptance:* the `HUMAN_GUIDE.md` commands case passes; `grep -c "list-components" README.md HUMAN_GUIDE.md CODEX_SETUP.md MANIFEST.md install.mjs` is at least 1 in each; `grep -n "uncommitted" install.mjs MANIFEST.md` shows the D7 text in both.
- [x] **CMP-013** ✅ — Make end-to-end case (i) pass, running the commands copied from `HUMAN_GUIDE.md`: a project with `docs/rules/` (constitution, architecture, an `other` file with CRLF and a Latin-1 byte, a `.gitkeep`) and no rules list; the map drafted, kit-added digests from `--show`, install with `--keep-authority docs/rules`, fill, commit. Variants: the same with `--keep-authority docs/authority`, and the `core.autocrlf=true` re-checkout. *Acceptance:* in each, `drift-check --strict` gives FAIL 0 right after install and after the commit; kept raw bytes are identical; the kit-added files are present; the hook names the folder.
- [x] **CMP-014** ✅ — Make end-to-end cases (ii) and (iii) pass: (ii) a default install, filled and committed; `--list-components` shows Codex not installed; `enable-codex.mjs --dry-run` then `--apply` exit 0; `--list-components` shows Codex installed; `--strict` FAIL 0. (iii) A foreign Claude setup: `enable-codex.mjs` refuses with its `:25` message; after the ruling-6 route it exits 0. *Acceptance:* both cases pass in `node tests/run.mjs`.
- [x] **CMP-015** ✅ — Make the older-install cases pass, each materialised from a commit with `git ls-tree -r <commit> root install.mjs` and `git cat-file blob`, then filled and committed. (iv-a) From `5dc1280`: `--list-components` lists exactly the two Codex markers (`strictGit`, `codex-integrity`); `enable-codex.mjs` refuses; after the `--show` merge and a commit it exits 0. (iv-b) From `997dc4c`: `--list-components` lists exactly those two and the two dashboard markers; `--only dashboard` exits 2 with the §4.8 text; after the merge and a commit it exits 0. In a shallow clone the cases fail with a message naming `git fetch --unshallow`, also written in `tests/README.md`. *Acceptance:* both cases pass in `node tests/run.mjs` with a full clone; the shallow-clone message case passes.
- [x] **CMP-016** ✅ — In `.github/workflows/ci.yml`, add `docs/plans/002_install_components.md` to the `quick` job's plan-lint line (`:37`), and set `fetch-depth: 0` on the `linux` and `windows` checkouts. *Acceptance:* `grep -n "002_install_components" .github/workflows/ci.yml` prints the line; a dispatched run shows (iv-a) and (iv-b) passed on both jobs.
- [x] **CMP-017** ✅ — Write the kit records: the plan 002 row in `docs/plan_sequence.md`, and `docs/gate-reports/plan-002/gates.md` with each task's command and result. *Acceptance:* `node root/scripts/eng/plan-lint.mjs --root . docs/plans/002_install_components.md` exits 0; `gates.md` has one row per task.
- [x] **CMP-018** ✅ — In a throwaway copy of the branch, disable each safety rule one at a time, show its named case turn red, then restore. The rules: the overlap refusal, the outside-project refusal, `safeRel`, the boundary match, the rewritten-bytes comparison, the digest check, the CRLF normalisation, the setting-versus-record check, the default-branch comparison, the kept-folder token exemption, the `authority-map` filter, the record-line prefix, the installer never writing a kept file, the walk filter, validate-before-first-write, the per-part recorded refusal, the folder allow-list, and the `--force` dirty-tree refusal. *Acceptance:* `gates.md` lists each disabled rule with the case that turned red and its output line; the restored copy runs `node tests/run.mjs` green.
- [x] **CMP-019** ✅ — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened. *Acceptance:* a dispatched kit CI run of the final commit shows `quick`, `linux` and `windows` run (not skipped) and `CI gate` green; the pull request is a draft.

## 7. Testing

```bash
node tests/run.mjs                                    # every case once, 0 skipped, no temp folders left
node tests/goldens/create-goldens.mjs --check         # goldens match their generator
node root/dot-claude/hooks/guard-bash.mjs --self-test
node root/scripts/dashboard/selftest.mjs              # "… passed, 0 failed"
node root/scripts/eng/plan-lint.mjs --root . docs/plans/002_install_components.md
git diff main -- tests/fixtures/base-install/paths.json   # 84 keys, three digests
```

Gates:

- The default behaviour equals the goldens except the seven changes listed in §4.2, each asserted; the base-install record changes only in the three named digests.
- Every selection writes exactly its manifest set.
- Kept documents are raw-byte identical through install, drift check, hook and rerun, and their digests are stable across `core.autocrlf`.
- All end-to-end cases ((i) with variants, (ii), (iii), (iv-a), (iv-b)) pass.
- Every refusal is matched on its message, with a passing control.
- The CMP-018 mutation run turns each named case red.
- CI's `quick`, `linux` and `windows` jobs all ran and passed.

The kit has no invariant or replay lane.

## 8. Follow-ups / Out of Scope

Nothing is deferred.

## 9. Authority Note

The kit has no authority set, but this plan changes its own rule that the interview always writes the rules documents (`HUMAN_GUIDE.md:376`, `AI_SETUP_GUIDE.md:745`, `FILLING_PROTOCOL.md:41-57`). The owner ruled it on 2026-12-15 (ruling 3). "Never drop" stays true: kept documents are read-only law, approved by the owner in one message, hashed, and checked by the drift check. The `--force` contract change (D7) is an orchestrator decision within the kit's own safety rules, not a relaxation: it refuses more than today.

## 10. Review history

Review dispositions are in [`docs/gate-reports/plan-002/review-history.md`](../gate-reports/plan-002/review-history.md).
