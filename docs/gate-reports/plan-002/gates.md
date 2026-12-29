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
| CMP-001 | Workflow run 52130658937, dispatched on `3a4f1a8` | All four jobs passed; `windows` matches the same committed goldens |
| CMP-002 | `node tests/run.mjs` | Red on purpose: 54 new cases fail, 41 older cases pass (table below) |
| CMP-003 | `node --test tests/components.test.mjs`, ownership and rewrite-table cases | Both pass: 84 default paths, every rewrite entry found once, every line of the search covered |
| CMP-003 | `git diff --stat 51f1b22 -- root` | Empty |
| CMP-004 | `node --test tests/components.test.mjs`: usage and selection cases; `goldens.test.mjs` | Pass. The dependency and grouping cases pass up to their first step that reads a recorded install or the new record line, which CMP-005 adds; they are green there |
| CMP-005 | `node --test tests/components.test.mjs`: union, recorded refusal, list and dashboard cases; `goldens.test.mjs` | Pass, the CMP-004 cases included. The three record cases about a kept folder need `--keep-authority` and turn green at CMP-008 |
| CMP-006 | `node --test tests/components.test.mjs`: `--force`, `.new` and `.gitignore` cases; `goldens.test.mjs`; `grep -c "// after-write" install.mjs` | Pass; `1` |
| CMP-007 | `goldens.test.mjs`; the kept-folder refusal cases of `components.test.mjs` | Goldens pass. The refusal cases build their approved map with `--show`, which CMP-008 adds; all of them pass there, on the code of this task |
| CMP-008 | `node --test tests/components.test.mjs`: rewrite, boundary, added lists, interruption (writes 1, 6 and the last), `--show` and all CMP-007 refusal cases; `goldens.test.mjs` | Pass (37 of 54). The kept-bytes case passes its installer steps and stops at the drift check, which CMP-009 builds |
| CMP-009 | `node --test tests/components.test.mjs`: every `authority-map` finding, the default-branch comparison, the other checks, unsafe paths and line endings; `goldens.test.mjs`; `install.test.mjs` | Pass; every drift golden still matches |
| CMP-009 | `git diff 51f1b22 -- tests/fixtures/base-install/paths.json` | 84 keys; only the digests of `scripts/eng/drift-check.mjs` and `.claude/skills/drift-check/SKILL.md` changed |
| CMP-010 | `node --test tests/components.test.mjs`: both hook cases; `goldens.test.mjs`; `node root/dot-claude/hooks/guard-bash.mjs --self-test` | Pass; the hook goldens match; `guard-bash self-test: 663/663 passed` |
| CMP-010 | `git diff 51f1b22 -- tests/fixtures/base-install/` | 84 keys, exactly three digests changed; `generated-from.json` names `04af7cb` with `uncommittedInstallChanges: []`. The digests went in with the change itself; the commit name needs the commit to exist, so it followed on its own |
| CMP-008 | Workflow run 52132742031, dispatched on `5b92751` with CMP-009 to CMP-015 still to build | `quick` passed; `linux`, `windows` and `CI gate` failed, as expected for unbuilt tasks. One failure was a real Windows one: a test asked `cmd` for a short name with the wrong quoting. The test is fixed; the installer was right |
| CMP-011 | `node --test tests/components.test.mjs`: the phase-ids case, and one added case that runs the digest command printed in `FILLING_PROTOCOL.md` | Pass |
| CMP-011 | `grep -n -- "--keep-authority" AI_SETUP_GUIDE.md`; `grep -n "uncommitted" AI_SETUP_GUIDE.md` | The phase 5 command and the `--force` text of phase 5 step 2 are there |
| CMP-012 | `node --test tests/components.test.mjs`: the guide-commands case | Pass: the three examples have five steps or fewer and their commands run |
| CMP-012 | `grep -c "list-components" README.md HUMAN_GUIDE.md CODEX_SETUP.md MANIFEST.md install.mjs`; `grep -n "uncommitted" install.mjs MANIFEST.md` | 1, 2, 1, 2 and 7; the `--force` text is in both. `HUMAN_GUIDE.html` and `grok_implement.html` were re-rendered for the changed parts by hand, because the kit ships no renderer |
| CMP-013 | `node --test tests/components.test.mjs`: end-to-end (i), its `docs/authority` variant and two CRLF checkouts | Pass. `--strict` gives FAIL 0 once the installed files are filled, before the commit and after it. Unfilled, straight from the installer, it reports only the three checks every new setup still has to fill (placeholders and the two database settings), and nothing about the rules documents |
| CMP-014 | `node --test tests/components.test.mjs`: end-to-end (ii) and (iii) | Pass |
| CMP-015 | `node --test tests/components.test.mjs`: end-to-end (iv-a) from `5dc1280`, (iv-b) from `997dc4c`, and the shallow-clone message | Pass with the full history |
| CMP-017 | `node root/scripts/eng/plan-lint.mjs --root . docs/plans/002_install_components.md` | `1 file(s), 0 FAIL, 0 WARN`; the plan 002 row and this record are written |
| CMP-016 | Workflow run 52134103059, dispatched on `3eed803` | `quick` and `linux` passed; `windows` failed on one case, "the kept folder is stored as it is spelled on disk" (a real defect, fixed with CMP-018) |
| CMP-018 | Each safety rule switched off alone in a throwaway clone | Every rule turns its case red (table below) |
| CMP-018 | `node tests/run.mjs` on the unchanged copy (Linux) | `All 96 passed, 0 skipped, 0 temporary folders left` |
| CMP-018 | `node root/scripts/dashboard/selftest.mjs` (Linux) | `155 passed, 0 failed` with a temporary folder other than `/tmp`. With `/tmp` one case fails, on `51f1b22` too: its sample text holds `/tmp`, which the page then hides. Not changed here |
| CMP-010 | `generated-from.json` after the later fixes | Names the newest commit that changed `root/`; the 84 keys and the three digests are as above |
| CMP-019 | `node tests/run.mjs` (Linux) | `All 109 passed, 0 skipped, 0 temporary folders left` |
| CMP-019 | `node tests/goldens/create-goldens.mjs --check` | `19 goldens match` |
| CMP-019 | `node root/dot-claude/hooks/guard-bash.mjs --self-test` | `663/663 passed` |
| CMP-019 | `node root/scripts/dashboard/selftest.mjs`, temporary folder other than `/tmp` | `155 passed, 0 failed` |
| CMP-019 | `node root/scripts/eng/plan-lint.mjs --root . docs/plans/002_install_components.md` | `1 file(s), 0 FAIL, 0 WARN` |
| CMP-019 | `git diff main -- tests/fixtures/base-install/paths.json` | 84 keys, exactly three digests changed |
| CMP-019 | `git rev-parse origin/main` | `51f1b22`: not moved |

## Workflow runs

Every run for this plan. The run of the final commit is named in the pull request, because a commit cannot
name its own run.

| Run | Commit | Result |
|---|---|---|
| 52128226684 | `5374aa3` | All four jobs passed (before any change) |
| 52130658937 | `3a4f1a8` | All four jobs passed |
| 52132742031 | `5b92751` | `linux`, `windows`, `CI gate` failed: tasks still to build, and one test's quoting on Windows |
| 52133672678 | `f8ef23d` | `linux`, `CI gate` failed: tasks still to build; `windows` was cancelled |
| 52134103059 | `3eed803` | `windows`, `CI gate` failed: an 8.3 path to the kept folder was refused (a real defect, fixed) |
| 52136207126 | `ec1d138` | `windows`, `CI gate` failed: a test compared a CRLF checkout with LF |
| 52139542207 | `8f50b95` | `windows`, `CI gate` failed: a test expected git to list a broken folder link, which it does not on Windows |
| 52140795563 | `1724e84` | All four jobs passed |
| 52144036517 | `af5d087` | `windows`, `CI gate` failed: a test compared a CRLF checkout with LF |
| 52149925471 | `c141d8e` | `windows`, `CI gate` failed: a link to a file whose text ends in "/" was written through (a real defect, fixed) |
| 52154498612 | `0f9ebc4` | All four jobs passed |
| 52154489355 | `0f9ebc4` | The draft pull request's own run: `CI gate` red by design, `linux` and `windows` skipped |

### Added on 29 December 2026 (Plan 009, review of the records, F4, M1 and M3)

**Final code commit:** `5e61180`, merged as #4 (`857ee4b`). Its three runs were not in the table above:

| Run | Started by | Result |
|---|---|---|
| 52162849337 | By hand | All four jobs passed |
| 52162856071 | The draft pull request | `CI gate` red by design, `linux` and `windows` skipped |
| 52316641137 | "Ready for review" | All four jobs passed; the run the merge relied on |

**No other agent checked this commit.** The last check read `0f9ebc4`; `5e61180` then changed 33 lines of `install.mjs`
to fix its findings. The tests covered those lines, and the pull request said so; this record did not.

**Deviation:** the plan was merged with the Status "IN PROGRESS". Plan 005 set it to DONE.

## CMP-002: every new case red before the build

`node tests/run.mjs` on the unchanged kit: the 8 older files pass and all 54 cases of `components.test.mjs` fail, each on
an assertion about a message, a control or a value. None crashes. Most cases about kept documents stop at the same first
control, because `--show` does not exist yet; the tasks that build them show them red again on their own assertion.

| Case | First failed assertion | What the unchanged kit printed |
|---|---|---|
| every file of the kit belongs to exactly one part and the default parts are the recorded install | components.json is missing |  |
| every rewrite entry matches its source once and every line that names a rules file is covered | components.json is missing |  |
| the changed usage line names the new options | Expected values to be strictly equal: | Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a selection is checked before anything is written | refusal of ["--only","claude","--skip","dashboard"] | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a part that lacks what it needs is refused and names what to add | refusal of ["--only","dashboard"] | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| each selection writes exactly its own files and lists them per part | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| leaving out the dashboard keeps its instructions, which apply only when it is on | install: unknown argument "--skip". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| the record line names the parts, comes last and still satisfies the Codex installer | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| the record is read as a union, an old line counts for what it installed, and prose is ignored | install: unknown argument "--list-components". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| a recorded part is refused, also in a dry run, with the way to add another part | refusal of [] | A second run would write a ".new" copy beside every file filled since then. Do not re-run it. To copy one |
| kept and kit rules documents are never switched, with or without --force | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a kept folder on record is reused without naming it again | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the list of parts shows what each holds, needs and what an older install lacks | install: unknown argument "--list-components". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| the dashboard is not added beside a Claude Code kit without its instructions | install: unknown argument "--skip". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| --force refuses uncommitted files and overwrites committed ones | refusal of ["--force"] |  |
| --force on one part leaves every other file as it is | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| an existing .new with other content is never overwritten | refusal of [] |  |
| the new .gitignore lines are added without changing the rest of the file | install: unknown argument "--only". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| a kept folder that is outside, missing, ignored or behind a link is refused | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a kept folder that overlaps a folder the kit writes is refused | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| folder names and document names follow their rules | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the kept folder is stored as it is spelled on disk | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the map is checked before anything is written | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a document with a role is readable text and a rules list has the shape the checks read | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| an owner file at the name of an added file is refused, with or without --force | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the installer refuses every unsafe stored path in the map and the record | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| an installation with kept documents names the owner's files everywhere | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| a role nobody has leaves no dead reference | --show rules/invariant_registry.json --keep-authority rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| text beside the name of the rules folder is left alone | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the kit adds every list the owner lacks, empty and signed off, and only those | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| kept documents keep every byte through the installation, the checks and a later part | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| --force never replaces an added file that a ruling has filled | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| an interrupted run is finished by running the same command again | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| --show prints what the installer would write, also beside an installation | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| --show works before the owner has approved, and the installation does not | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| --show refuses everything that is not an installed path | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the drift check accepts kept documents before and after their commit | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the drift check reports each way kept documents and their map can go wrong | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| an earlier approval and the record are compared with the default branch | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the other checks read the kept documents and never ask to change them | --show rules/registries/error_codes.json --keep-authority rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the drift check refuses every unsafe stored path | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| line endings change neither the documents' digests nor the checks | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the session hook names the kept folder and its constitution | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the session hook survives every unsafe or unreadable setting and never repeats it | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| every phase a part names exists in the setup guide | the guide has a section "Choosing parts" |  |
| the commands in the owner's guide are the ones that work | HUMAN_GUIDE.md has a section "Installing only some parts" |  |
| end to end: the owner's rules documents stay and the rest is installed around them | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| end to end: the owner's rules documents may live in docs/authority | --show docs/authority/invariant_registry.json --keep-authority docs/authority | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| end to end: a checkout with CRLF line endings passes the same checks | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| end to end: Codex is added to a project this kit installed | HUMAN_GUIDE.md has a section "Installing only some parts" |  |
| end to end: Codex is added to a Claude setup this kit did not install | --show docs/rules/invariant_registry.json --keep-authority docs/rules | install: unknown argument "--show". Usage: node engineering_template/install.mjs [--dry-run] [--force] |
| the older-install cases name the missing history in a shallow clone | The input did not match the regular expression /git fetch --unshallow/. Input: |  |
| end to end: Codex is added after an installation from before Codex support is updated | install: unknown argument "--list-components". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |
| end to end: the dashboard is added after an installation from before it existed is updated | install: unknown argument "--list-components". Usage: node engineering_template/install.mjs [--dry-run] [--force] |  |

## CMP-018: each safety rule switched off once

Each rule was disabled alone, in its own throwaway clone, and `node --test tests/components.test.mjs` run there. `safeRel`,
the digest check, the CRLF normalisation, the boundary match and the default-branch comparison live in more than one
place, so each place was switched off by itself: 24 runs for the 18 rules. The table names the rule's own case and what
it printed; the unchanged branch passes all of them.

| Rule switched off | Case that turned red | Output |
|---|---|---|
| The overlap refusal | a kept folder that overlaps a folder the kit writes is refused | "docs/authority_map.json does not exist. Write it with the owner first (AI_SETUP_GUIDE.md, phase 3)." |
| The outside-project refusal | a kept folder that is outside, missing, ignored or behind a link is refused | "../beside/authority_map.json does not exist. Write it with the owner first (AI_SETUP_GUIDE.md, phase 3)." |
| `safeRel` in the installer | the installer refuses every unsafe stored path in the map and the record (and 1 more) | "docs/rules/authority_map.json: its folder is "..", but it is in docs/rules." |
| `safeRel` in the drift check | the drift check refuses every unsafe stored path | Expected "FAIL ENG_AUTHORITY_DIR in .claude/settings.json is not a safe path inside the project", got "FAIL ENG_AUTHORITY_DIR is .., but the setup log records the kept folder docs/rules" |
| `safeRel` in the session hook | the session hook survives every unsafe or unreadable setting and never repeats it | For a constitution listed as "..", the message no longer says that the map could not be read |
| The boundary match, start of a name | text beside the name of the rules folder is left alone | `old/docs/authority/y.md` became `old/docs/rules/y.md` |
| The boundary match, end of a name | text beside the name of the rules folder is left alone | `docs/authority/architecture.mdx` became `docs/rules/ARCHITECTURE.mdx` |
| The rewritten-bytes comparison | an interrupted run is finished by running the same command again | The rerun ended "files-created=72 written-as-new=1 overwritten=0"; expected "written-as-new=0" |
| The digest check in the installer | the map is checked before anything is written (and 1 more) | `--keep-authority docs/rules` installed; expected "PRD.md differs from the newest approval." |
| The digest check in the drift check | the drift check reports each way kept documents and their map can go wrong (and 1 more) | "PASS authority-map"; expected "FAIL docs/rules/PRD.md differs from the newest approval (2026-12-20)." |
| The CRLF normalisation in the installer | line endings change neither the documents' digests nor the checks (and 27 more) | "docs/rules/authority_map.json: PRD.md differs from the newest approval. The owner approves the exact text: record its digest with their words." |
| The CRLF normalisation in the drift check | line endings change neither the documents' digests nor the checks (and 9 more) | "FAIL docs/rules/PRD.md differs from the newest approval (2026-12-20)." |
| The setting-versus-record check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "ENG_AUTHORITY_DIR is docs/law, but the setup log records the kept folder docs/rules" |
| The default-branch comparison of approvals | an earlier approval and the record are compared with the default branch | The expected line is missing: "approval 1 (2026-12-20, Sam Owner) differs from the copy on trunk: an approval is never edited or removed" |
| The default-branch comparison of the record | an earlier approval and the record are compared with the default branch | The expected line is missing: "the setup log no longer holds the record line that trunk has" |
| The kept-folder token exemption | the other checks read the kept documents and never ask to change them | "FAIL docs/rules/LAW.md still has 1 placeholder(s): {{TOKEN}}" |
| The `authority-map` filter | the drift check accepts kept documents before and after their commit (and 1 more) | "FAIL authority-map" in a project that keeps the kit's documents |
| The record-line prefix | the record line names the parts, comes last and still satisfies the Codex installer (and 10 more) | The last line was "installer-run: …"; expected "installer-components: authority installer-run: …" |
| The installer never writing a kept file | an owner file at the name of an added file is refused, with or without --force (and 2 more) | "docs/rules/authority_map.json: registries/bounds.json differs from the newest approval. The owner approves the exact text: record its digest with their words." |
| The walk filter | each selection writes exactly its own files and lists them per part (and 4 more) | `--only authority` also wrote .claude/agents/design-reviewer.md and the rest of the kit |
| Validate-before-first-write | --force refuses uncommitted files and overwrites committed ones (and 4 more) | No refusal: both changed files were already overwritten when the check ran |
| The per-part recorded refusal | a recorded part is refused, also in a dry run, with the way to add another part (and 2 more) | A second run was accepted; expected "refused. … records that the installer already ran" |
| The folder allow-list | folder names and document names follow their rules | "docs/my rules/authority_map.json does not exist. Write it with the owner first (AI_SETUP_GUIDE.md, phase 3)." |
| The `--force` dirty-tree refusal | --force refuses uncommitted files and overwrites committed ones | `--force` ran; expected "--force would overwrite files with uncommitted changes: .claude/settings.json, docs/follow_ups.md." |

The first round left two rules without a red case: the end of the boundary match and the kept-folder token exemption. The
cases "text beside the name of the rules folder is left alone" and "the other checks read the kept documents and never
ask to change them" now cover them; the table shows the second round for both.

## Rules added after the independent check, or found without a test by it

The same method: each rule switched off alone in its own clone. The case for the Git variables was too weak at first and
was corrected; the table shows the second run for it.

| Rule switched off | Case that turned red | Output |
|---|---|---|
| The file a link leads to | --force looks at the file a link leads to and never writes outside the project | A committed file behind a link was refused as uncommitted |
| No write outside the project | --force looks at the file a link leads to and never writes outside the project | A stack trace; expected "scripts/dashboard/README.md would be written outside the project" |
| No write into the kept folder through a link | a kept folder that is outside, missing, ignored or behind a link is refused | The expected line is missing: "docs/templates/builder_brief.md would be written into docs/rules, where the rules documents stay as they are, because a link is on its path. Remove the link, then run again." |
| The second name of a file | --force looks at the file a link leads to and never writes outside the project | The text of AGENTS.md was the kit's; expected "mine" |
| The repository inside the project | --force looks inside a repository within the project | `--force` ran; expected "--force would overwrite files with uncommitted changes: .claude/settings.json." |
| The way of a write | a file where a folder must be, or a folder where a file must be, is found before the first write | "EEXIST: file already exists, mkdir …/docs"; expected "docs is a file, and the kit needs a folder there." |
| The ignored map | the map is checked before anything is written | The expected line is missing: "docs/rules/authority_map.json: git ignores it, so it would never reach the repository. Remove that ignore rule, then run again." |
| Atomic writes | a list or a .gitignore is never left half written | Exit 0; the stop between writing and renaming was never reached |
| An ignored added file | the map is checked before anything is written | The expected line is missing: "docs/rules/authority_map.json: registries/error_codes.json is listed but git ignores it." |
| One document per role, installer | the map is checked before anything is written | "legal/Terms é, 2026.txt is not a text file an agent can read"; expected "… both have the role architecture" |
| One document per role, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL the map has 2 documents with the role architecture: only one may have it, the others are "other"" |
| Letter case in the overlap check | a kept folder that overlaps a folder the kit writes is refused | "SCRIPTS/rules/authority_map.json does not exist."; expected "SCRIPTS/rules is also where the kit writes scripts" |
| Skip-worktree files | --force refuses uncommitted files and overwrites committed ones | The expected line is missing: "--force would overwrite files with uncommitted changes: docs/follow_ups.md. Commit them first, so the old text stays in git." |
| Two kept folders in the record | the installer refuses every unsafe stored path in the map and the record | The message for an installed part; expected "… records two kept folders, docs/rules and docs/law." |
| CRLF in rewritten files | a kit checked out with CRLF line endings writes the same text with CRLF | CLAUDE.md had LF line endings only |
| Git variables in the environment | git variables in the environment do not lead the checks to another repository | `--force` ran; expected "--force would overwrite files with uncommitted changes: CLAUDE.md." |
| Every approval is complete, installer | the map is checked before anything is written | The expected line is missing: "docs/rules/authority_map.json: "approvals" must hold the owner's approval: "on" (YYYY-MM-DD), "by", "words" and "documents"." |
| Role documents in JSON parse | a document with a role is readable text and a rules list has the shape the checks read | "invariant_registry.json has no digest in the newest approval"; expected "codes.json is not valid JSON" |
| Leftover temporary files | a list or a .gitignore is never left half written | "invariant_registry.json.engineering-template.tmp is in the folder but not listed." |
| Unknown role, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL docs/rules/ARCHITECTURE.md has a role the kit does not know" |
| `eol`, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL docs/rules/ARCHITECTURE.md must have "eol": "lf" in the map" |
| A document listed twice, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL docs/rules/ARCHITECTURE.md is in the map twice" |
| An unknown name in the order, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL the order in the map names something that is not a document of the map" |
| No approval, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL the map holds no approval by the owner" |
| A broken link in the folder, drift check | the drift check reports each way kept documents and their map can go wrong | The expected line is missing: "FAIL docs/rules/dangling is in the folder but not in the map" |
| A "#" in a document name | every document name the installer accepts passes the checks | "FAIL docs/INDEX.md names `docs/rules/C` but docs/rules/C does not exist" |
| ".." behind a link is followed, not taken out of the text | a link is followed the way the system follows it | The lines went to `ig` beside the link's folder, not to `x/ig` |
| The system's own answer for a link that exists | a link is followed the way the system follows it | `--force` ran; expected "--force would overwrite files with uncommitted changes: CLAUDE.md." |
| A link to a name that is not UTF-8 | a link is followed the way the system follows it | The kit was installed; expected "… is a link that cannot be followed." |
| A name that is not UTF-8 in the kept folder, installer | the map is checked before anything is written | The kit was installed; expected "caf�.md is in the folder but not listed." |
| A name that is not UTF-8 in the kept folder, drift check | the drift check reports each way kept documents and their map can go wrong | "PASS authority-map"; expected "docs/rules/caf�.md is in the folder but not in the map" |
| A broken link in the kept folder, installer | the map is checked before anything is written | The kit was installed; expected "dangling is in the folder but not listed." |
| The link check for `.gitignore` | --force looks at the file a link leads to and never writes outside the project | The kit was installed; expected ".gitignore would be written outside the project" |
| The link check for `.new` files | --force looks at the file a link leads to and never writes outside the project | The kit was installed; expected "CLAUDE.md.new would be written outside the project" |
| The default installation follows links as before | --force looks at the file a link leads to and never writes outside the project | ".gitignore would be written outside the project"; expected an installation |
| The mode of `.gitignore` | the new .gitignore lines are added without changing the rest of the file | The mode became 644; expected 600 |
| A `.gitignore` with a second name | the new .gitignore lines are added without changing the rest of the file | The two names no longer hold the same text |
| A broken link at the name of a file | a file where a folder must be, or a folder where a file must be, is found before the first write | A crash after files had been written |
| A `.gitignore` that is a folder | a file where a folder must be, or a folder where a file must be, is found before the first write | "EISDIR: illegal operation on a directory"; expected ".gitignore is a folder, and the kit needs a file there." |
| The ignored map under `--show` | the map is checked before anything is written | The file was printed; expected "git ignores it, so it would never reach the repository." |
| A link text that ends in "/" | a file where a folder must be, or a folder where a file must be, is found before the first write | The kit was installed; expected "CLAUDE.md is a link that cannot be followed." |
| A link text that goes through a file | a file where a folder must be, or a folder where a file must be, is found before the first write | "EEXIST: file already exists, mkdir"; expected "… is a link that cannot be followed." |
| The check of the temporary name | the name of the temporary file is not followed, and a file of the owner there stays | The kit was installed; expected ".gitignore.engineering-template.tmp is in the way" |
| Two names that lead to one file | two names that lead to one place lose no text, and a link may lead to a folder this run makes | "files-created=83 written-as-new=0"; expected 82 and 1 |
| A link to a folder this run makes | two names that lead to one place lose no text, and a link may lead to a folder this run makes | ".gitignore is a link that cannot be followed."; expected an installation |
| One name for a file and a folder | two names that lead to one place lose no text, and a link may lead to a folder this run makes | "EEXIST: file already exists, mkdir"; expected "CLAUDE.md cannot be written" |
| A folder made earlier at the name of a file | two names that lead to one place lose no text, and a link may lead to a folder this run makes | ".claude/settings.json cannot be written"; expected an installation with one .new file |
| A kit file at the temporary name | the name of the temporary file is not followed, and a file of the owner there stays | `--force` ran; expected ".gitignore.engineering-template.tmp is in the way" |
| A folder link whose text ends in "/" | two names that lead to one place lose no text, and a link may lead to a folder this run makes | "scripts is a link to something that does not exist."; expected an installation |
| A link on the way to a folder this run makes | two names that lead to one place lose no text, and a link may lead to a folder this run makes | "scripts/dashboard/README.md is a link that cannot be followed."; expected an installation |

Rules with no red case on Linux: "something stands where a broken link leads" (the other rules catch each layout tried
there first; it stays as a last stop, because Windows reads the end of a link's text differently), and four that only
matter on Windows: a separator at the end of a link's text, "/" in a stored text, `..` behind a link, and letter case.
The `windows` job runs the cases for those four.

## Random links against the old installer

A throwaway script made random layouts of links, hard links, files and folders at the names the kit writes, and ran
`51f1b22` and this branch on the same layout without options, then this branch with `--force` and with
`--only authority,claude` beside an uncommitted change. It checked: the same tree and output wherever the old run
finished; no write before a refusal; no crash; no uncommitted text lost; nothing changed outside the project.

| Layouts | Result |
|---|---|
| 1,200 | Two defects: a crash when a link makes one name a file and a folder, and a refusal where the old run finished |
| 1,680 | One defect: the same crash through `.gitignore` |
| 1,680 | None. 547 installed exactly as before; 1,127 where the old run crashed now refuse first; 6 refuse by §4.2 item 4 |
| 1,520 | None. 498 installed exactly as before; 1,020 where the old run crashed now refuse first; 2 refuse by §4.2 item 4 |
| 330 after the check of the last fixes | None. 106 installed exactly as before; 224 where the old run crashed now refuse first |
