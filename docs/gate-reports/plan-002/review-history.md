# Design review history for Plan 002

[Plan](../../plans/002_install_components.md)

## Outcome

| Round | Design lens | Tests and safety lens | Revision |
|---|---|---|---|
| 1 (2026-12-15) | 0 blockers, 8 majors, 11 minors, 2 nits | 2 blockers, 9 majors, 5+ minors | 2026-12-15: every finding fixed (below); one owner question left open (design M5) |
| 2 (2026-12-15, last round) | 1 blocker, 8 majors, 11 minors, 2 nits | 2 blockers, 8 majors, 9 minors, 1 nit | 2026-12-15: final revision, every finding fixed (below); orchestrator decisions D6–D9 written in; the same owner question open |

Round 1 also carried five orchestrator decisions (D1–D5) and a rebase onto `main` `51f1b22`.

## Round 1 dispositions

### Design lens

| Finding | Fixed in |
|---|---|
| M1 the default install cannot stay byte-identical | §4.7 "The default install"; §4.10 goldens row; CMP-001, CMP-010; the `authority-map` filter in §4.7 and CMP-008 |
| M2 INDEX.md not covered by the rewrite | §4.5 step 1 (INDEX tables regenerated from the map); §4.7 (`authority-map` INDEX checks, folder-aware `index-paths`); CMP-007, CMP-008 |
| M3 the kept folder may overlap folders the kit writes | §4.1 `writesFolders`; §4.4 step 3 (overlap refusal); subfolders count, file list from `git ls-files`; CMP-006 |
| M4 the rewrite rule is underspecified | §4.5 (order: blocks → absent-role lines → paths longest first; boundary match; wildcard and folder forms; no text inside backticks; rewritten-bytes comparison); §4.4 steps 1–2 (normalised POSIX folder, allow-list); §4.2 `--show` (reuse); CMP-007 |
| M5 owner decision on registry-backed rules | §4.6 marker with both branches designed as data; FILLING_PROTOCOL §0b wording in §4.9 |
| M6 the partial-run record is fragile | §4.3 (one record line; kept counts as authority; refusals; folder reuse; missing map in §4.4); CMP-005 |
| M7 example (ii) fails for older installs | §4.1 `currentMarkers`; §4.3 `--list-components` states; §4.8 older-install route; end-to-end case (iv) in CMP-013; CMP-014 `fetch-depth` |
| M8 gaps in path (i) and the ruling-6 route | §4.9 table phases 7 and 8; §4.8 ruling-6 route (folder question, map, approval); §4.7 tracked-file and token-scan exemption, `authority-json` scope |
| m1 stale baseline | header Branch and Authority docs; §2; all citations re-checked at `51f1b22` |
| m2 task order | CMP-002 writes the phase-id and HUMAN_GUIDE-commands cases; CMP-012 (guide) comes before CMP-013 (end to end) |
| m3 missed documents | CMP-012 (`grok_implement.md`/`.html`, `MANIFEST.md:36`, `install.mjs` header, `infographic.html`, README) |
| m4 hook fallback text | §4.7 "The hook"; CMP-009 |
| m5 the folder setting goes stale | §4.7 (setting vs map vs record) |
| m6 formats agents cannot read | §4.4 "Format (D1)" |
| m7 "inside the project only" | §4.0 D3; §4.4 approval message |
| m8 dashboard added to an old install | §4.8 (dashboard markers, refusal text); case (iv) |
| m9 name collision dead end | §4.4 last paragraph (the kit-added name is the map's choice) |
| m10 no precedence for `other` | §4.4 `order`; §4.5 step 1; §4.0 D2 |
| m11 tie the approval to bytes | §4.4 `sha256` and `approvals`; §4.7 |
| nit: `gitignore.append.txt` owner | §4.1 (`claude`) |
| nit: mask the timestamp and path | §4.10 goldens row; CMP-001 |

### Tests and safety lens

| Finding | Fixed in |
|---|---|
| B1 the default-install gate contradicts the edits | §4.7 "The default install"; §4.10; CMP-001 (goldens), CMP-010 (one regeneration, same 84 keys, three named digests — the third is the drift-check skill row, needed so agents can read `authority-map` FAILs) |
| B2 refusal tests pass today on "unknown argument" | §4.10 "Refusals are specific"; CMP-002 acceptance (red on the message or control) |
| M1 INDEX `authority/…` form escapes the rewrite | §4.5 step 1; §4.7 |
| M2 raw-byte identity | §4.10 "Kept bytes" row; CMP-007, CMP-013 (i) |
| M3 traversal through the map and the setting | §4.7 `safeRel`; §4.10 "No traversal" row; CMP-008, CMP-009 |
| M4 re-pointing or deleting the setting; changed documents | §4.7 (setting vs record, SHA-256 against the newest approval); §4.0 recorded guard decision |
| M5 overlap with paths the kit writes | §4.4 step 3 |
| M6 kept counts as authority installed | §4.3 refusals (with and without `--force`) |
| M7 interrupted keep-mode run | §4.4 last paragraph; §4.5 "Interruption"; §4.10 row |
| M8 one record line | §4.3; §4.10 "The record is atomic" row |
| M9 committed golden for installer output | §4.10 first row; CMP-001 |
| minor: Windows spelling | §4.4 step 1; §4.10 row |
| minor: folder allow-list and JSON safety | §4.4 step 2; §4.10 "Names are safe" row |
| minor: tracked entries via `git ls-files` | §4.4 file-list rule; §4.7 |
| minor: kept folder exempt from the token scan | §4.7 `placeholders` |
| minor: boundary match | §4.5 "Matching" |
| minor: hook fallback | §4.7 |
| minor: disable-each-rule step | CMP-016 |
| minor: `--skip dashboard` leaves the instructions | §4.8 last paragraph |
| minor: `--force --only dashboard` | §4.10 "Parts not chosen" row |
| minor: plan 002 in the `quick` plan-lint | CMP-014 |
| minor: the header said "after codex-support merges" | header Branch line |

### Orchestrator decisions written in

| Decision | Where |
|---|---|
| D1 text formats only for role documents | §4.4 "Format (D1)" |
| D2 precedence order in the map and the approval message | §4.4 `order`, approval message |
| D3 inside the project only, stated in the approval message | §4.4 step 4, approval message |
| D4 rewrite at install stays, with the listed fixes | §4.5 |
| D5 older installs updated first, one route, own end-to-end case | §4.8; CMP-013 (iv) |


## Round 2 dispositions (final revision)

Shared findings: tests B1 = design R2-M5, tests B2 = R2-B1, tests M3 = R2-M6, tests M7 = R2-m2, tests m6 = R2-M7.

### Design lens

| Finding | Fixed in |
|---|---|
| R2-B1 raw SHA-256 breaks under `core.autocrlf` | §4.4 "Digest" (CRLF→LF at byte level for files with no NUL, as `files.mjs:52-56`; `eol` field; raw only for the tests' kept-bytes proof); §4.10 "Line endings" row; CMP-009, CMP-013 variant |
| R2-M1 kit-added files cannot be approved before they exist | §4.4 "Kit-added files before approval" (bytes from `keep_authority/` + `approvals[0]` by/on; `--show` before install; digest refusal); map example fixed; §4.9 phase 3; CMP-008 (`--show` pre-install equals installed), CMP-013 (FAIL 0 right after install) |
| R2-M2 the untracked rule makes setup red | rule dropped (§4.7 last bullet note); CMP-009 and CMP-013 run `--strict` before and after the commit |
| R2-M3 `--keep-authority docs/authority` | §4.7 leftover rule (a path resolving inside the kept folder is not left over); §4.4 step 3 (authority's `writesFolders` exempt); §4.10 "Overlap" row; CMP-013 variant |
| R2-M4 rewrite misses INDEX:32 and implementation README | §1 (72 lines, 20 files); §4.5 steps 2–3, "Coverage" (every `rg` hit covered or allow-listed, with `tokens.mjs:75`); CMP-003, CMP-008 |
| R2-M5 hook lines 34/111 change on the default path | §4.7 "The hook" (byte-identical with no setting); CMP-010 (hook golden) |
| R2-M6 older-install case conflates two commits | CMP-015 (iv-a) `5dc1280`, (iv-b) `997dc4c`, exact marker lists; §2 marker evidence; `git ls-tree` + `git cat-file` |
| R2-M7 markers in `root/` would change the default | §4.5 "Locating text" (exact text in `components.json`, matched once); CMP-003 (`git diff --stat main -- root` empty) |
| R2-M8 option (a) not data-only | §4.6 marker and table (fixed names, phase 5 check per branch; "removes them" deleted); §4.9 phase 5 |
| m1 filter misses a kept log without setting | §4.7 (runs when setting set or log records `authority=kept:`) |
| m2 record parse with spaces | D6; §4.3 parse expression; §4.10 record row; CMP-005 |
| m3 document-name rule too narrow | §4.4 "Document names" (refused set only; Unicode and spaces allowed). Departure: a leading dot is refused only for role documents, so an `other` dot-file such as `.gitkeep` is not a dead end |
| m4 `--force` contract unnamed | §3.5; D7; §4.2 changed messages; §4.9 phase 5 step 2; CMP-011, CMP-012 (`install.mjs:21-22`, `MANIFEST.md:36`, `grok_implement.md:34`) |
| m5 interruption seam | §4.2 "Writes"; CMP-006 |
| m6 `invariant_registry` shape | §4.4 roles; §4.7 FAIL list; CMP-007 |
| m7 the map is authority | §4.0 recorded decision; §4.4 approval message; §4.9 §0b |
| m8 checks read only project files | §4.7 |
| m9 CODEX_SETUP routes | §4.8; CMP-012 |
| m10 `--show` and the record | §4.2 `--show` |
| m11 red window | D9; CMP-009, CMP-010 |
| nit: skills copy after a merge | §4.8 older-install step 4 |
| nit: `git archive` | CMP-015 uses `git ls-tree` + `git cat-file` |

### Tests and safety lens

| Finding | Fixed in |
|---|---|
| B1 (= R2-M5) | as above |
| B2 (= R2-B1) | as above |
| M1 hook golden not portable | §4.10 golden row (`mask.mjs`, temp HOME, no `plan/*` branches); CMP-001 (both jobs, one golden) |
| M2 golden scenarios unnamed | §4.10 golden row (scenarios 1–8 and 5b; which stay goldens, which are §4.2 assertions); §4.2 "Changed messages and rules" |
| M3 (= R2-M6) | as above |
| M4 `--force` loses uncommitted work | D7 (i); §4.2 message 3; §4.10 `--force` row with committed control; CMP-006 |
| M5 bad-path table | §4.7 (stored values; CLI normalised first; per-OS backslash; `/etc/passwd`, `//server/share`, `C:/x`; hook outcome); CMP-009, CMP-010 |
| M6 drift golden for failures | §4.10 `drift-failures/` (seven mutations); CMP-009 |
| M7 (= R2-m2) | as above |
| M8 torn kit-added file | §4.2 "Writes" (atomic); §4.10 interruption row (three N values); CMP-006, CMP-008 |
| m1 overlap over every part | §4.4 step 3 (every part; authority exempt by design, R2-M3); §4.10 "Overlap" row |
| m2 forged approval | §4.0 recorded decision; §4.7 default-branch comparison |
| m3 more mutation rules | CMP-018 list |
| m4 `--show` validation | §4.2 `--show` |
| m5 `.new` overwrite | §4.2 message 4; CMP-006 |
| m6 (= R2-M7) | as above |
| m7 platform branches, shallow clone | §4.10 Windows row (Linux branch, short = long); CMP-015 and `tests/README.md` (`git fetch --unshallow`) |
| m8 branch-specific checks | §4.6 table, "Phase 5 check" column |
| m9 collision with `--force` | §4.3; CMP-007 |
| nit: generator for goldens | CMP-001 (`create-goldens.mjs --check`, `tests/README.md`) |

### Orchestrator decisions written in

| Decision | Where |
|---|---|
| D6 no space in the folder | §4.0; §4.4 step 2; §4.3 parse |
| D7 `--force` contract | §4.0; §3.5; §4.2 messages 2–3; §4.3; §4.9; §9 |
| D8 fixed kit-added names | §4.0; §4.6 table; §4.4 map example |
| D9 never red across tasks | §4.0; CMP-009, CMP-010 regenerate in the same commit |

### Fix-check (author, 2026-12-15)

A third "default unchanged" contradiction was found and fixed: making `.gitignore` atomic rewrites it whole, which could change its bytes where today's run appends. §4.2 now requires the result to equal today's append, and golden scenario 3 includes an existing `.gitignore` with CRLF and no final newline. Two smaller conflicts were also fixed: the post-install `rg` would hit rewritten paths inside the kept folder (§4.5, CMP-008), and the overlap rule over "every part" would refuse `docs/authority` (authority exempt, §4.4 step 3).

### Open

- None. The owner answered the §4.6 question on 2026-12-16: "B" (plan §4.0 ruling 7).

## Found while building

| Date | Contradiction | Outcome |
|---|---|---|
| 2026-12-27 | §4.1 and §4.2 refuse the Claude Code kit without rules documents; CMP-004's acceptance expected `--only claude,dashboard` to install in an empty project | Owner ruling 8, "1a": refuse, suggest adding `authority`; CMP-004's acceptance changed |
| 2026-12-27 | §4.2 has `--show` validate a fully approved map; §4.4 needs `--show` to compute the digests that approval holds | Owner ruling 9, "2a": before the approval `--show` works for every file and skips only its words and digests; §4.2 changed |

Defects the tests found in finished tasks, and their fixes:

| Date | Defect | Outcome |
|---|---|---|
| 2026-12-27 | On Windows an absolute 8.3 path to the kept folder was refused as outside the project (run 52134103059), against §4.4 step 1: only the project's own two spellings were recognised | The installer looks for the project folder on the given path by its real name. The case now also gives the project through a linked parent folder, so Linux checks it too |

## Independent check of the build (2026-12-27)

An agent that wrote none of the code checked `ec1d138` against the plan in its own clone, with its own projects. It
confirmed that the default installation equals `51f1b22` outside the listed changes, over 18 starting states and four
sets of options. It reported 15 findings: 1 blocker, 2 major, 8 minor, 4 small.

| # | Finding | Outcome |
|---|---|---|
| 1 | `--force` wrote through links: over uncommitted text, a kept document, or a file outside the project | Fixed. The committed check looks at the file the link leads to; a write outside the project or into the kept folder is refused; a second name on the disk keeps its text |
| 2 | Without `--force`, a kit folder that is a link into the kept folder put kit files there | Fixed by the same check |
| 3 | `--force` overwrote uncommitted text in a submodule | Fixed. Such a file is looked up in its own repository |
| 4 | A kept document with `#` in its name failed `index-paths` for good | Fixed |
| 5 | A file where a folder must be crashed the installer part-way | Fixed. Found before the first write |
| 6 | A map that git ignores was accepted | Fixed. Refused |
| 7 | `docs/INDEX.md` and `docs/implementation/README.md` kept "level 5" beside the owner's own order | Fixed in the rewrite table |
| 8 | Sentences still named an architecture that nobody has | Fixed in the rewrite table, in every installed text file |
| 9 | Several rules had no test | Tests added; each rule was switched off once ([gates](gates.md)) |
| 10 | The handoff was out of date | Rewritten at close-out |
| 11 | Older commits, on `main` too, carry an author address that is not a noreply address | **Open, for the owner.** They were there before this build, and changing them needs a force-push. This build's commits use a noreply address |
| 12 | A `.gitignore` that is a broken link was replaced by a file | Fixed. Written through, as before |
| 13 | A broken link, or a name that is not UTF-8, in the kept folder went unreported | Fixed. On Windows git does not list a broken folder link |
| 14 | A `.gitignore` that is not UTF-8 now keeps its bytes; the old kit damaged it | Kept, and listed in §4.2 |
| 15 | The guide said nothing needs `engineering_template/` after setup, but adding a part does | Fixed in the guides |

It also named four limits of the plan itself. They are left as designed, for the owner:

- FAIL 0 "right after install" cannot hold before the files are filled: `placeholders`, `db-setup-mirror` and
  `db-rls-coverage` always fail on a new project. The cases assert exactly those three, then FAIL 0 after filling and
  after the commit.
- The CI file the kit installs checks out without history, so there the comparison of earlier approvals with the default
  branch only warns (§4.7 asks for that warning).
- A changed `order` or role in the map, without a new approval, is not reported: approvals hold digests of documents only.
- A record line that was wrapped in backticks or given a full stop in the setup log is not read as a record (§4.3).

### Second check, of the fixes (2026-12-27)

Another agent that wrote none of the code checked `1724e84` in its own clone: 2 major, 4 minor and 6 small findings. Again
the default installation equalled `51f1b22` outside the listed changes, over 19 starting states and four sets of options.

| # | Finding | Outcome |
|---|---|---|
| 1 | A link whose text holds `..` behind a linked folder was checked at one file and written at another, so every new link check could be passed | Fixed. The path is resolved once, the way the system does it, and the write goes to exactly that answer |
| 2 | The same in a default run, for `.gitignore` | Fixed by the same change |
| 3 | A broken link whose own folder is missing crashed the installer part-way | Fixed. Found before the first write |
| 4 | §4.2 item 5 said a folder at the name of a kit file is refused; without `--force` the kit's file is written beside it, as before | §4.2 corrected; the behaviour stays |
| 5 | `.gitignore` as a folder gave a stack trace | Fixed. Refused with a message |
| 6 | With a kept architecture, the kit's texts cited section numbers of the kit's own document | Fixed in the rewrite table |
| 7 | A comma was lost in one rewritten sentence | Fixed |
| 8 | Two texts still listed a build sequence or an architecture nobody has | Fixed |
| 9 | A `.gitignore` with a second name on the disk, or that is no ordinary file, was replaced | Fixed. A default run writes it in place, as before |
| 10 | Seven rules had no red case | Tests added; each rule was switched off once ([gates](gates.md)) |
| 11 | Parts that need links to files were left out on Windows without a word | They run there where the account may make such links; otherwise the case says `NOT RUN` |
| 12 | The handoff was out of date | Rewritten at close-out |

### Third check, of the link code (2026-12-27)

A third agent checked `af5d087` in its own clone: 1 major, 4 minor, 1 small. It compared 72,000 generated paths with where
the system really writes.

| # | Finding | Outcome |
|---|---|---|
| 1 | A link whose text ends in `/` or `/.`, or a chain longer than the system follows, was written through although the system cannot open it, and the file behind it lost its text | Fixed. Such a link is refused |
| 2 | A link text that goes through a file crashed the installer part-way | Fixed. Refused before the first write |
| 3 | The temporary file name was not checked, so a link there was followed and an owner's file there was lost | Fixed. Only what a stopped run left there is written over |
| 4 | Two kit names that lead to one file lost one of the two texts without a word, where the old kit wrote a `.new` | Fixed. As before |
| 5 | A default run refused a link into a folder that the kit makes earlier in the same run | Fixed. As before |
| 6 | The handoff was still the old one | Rewritten |

After it, random layouts were run against the old installer ([gates](gates.md)), which found and closed one more crash.

### Last check (2026-12-27)

A fourth agent checked `c141d8e` in its own clone: 1 blocker, 2 minor, 3 small. It ran 12,000 random layouts against the
old installer and 7,600 with options and kept folders, and stopped and reran the installer in each. No uncommitted text
was lost, nothing was written outside the project, and the kept folder gained only the kit's lists.

| # | Finding | Outcome |
|---|---|---|
| 1 | `windows` failed on `c141d8e`: a link to a file whose text ends in "/" was written through there | Fixed. Refused on Windows too |
| 2 | "A stopped run is finished by running it again" is not true for a kit file that was being written at that moment | The statement is corrected; the old installer had the same window, and the owner's text is touched only where a `.gitignore` has a second name on the disk (check of the last fixes, 2) |
| 3 | The gate record left out failed workflow runs | Added, all of them |
| 4 | A kit name linked to the temporary name lost the kit's text | Fixed. Refused |
| 5 | Two more links into folders that the same run makes were refused | Fixed. As before |
| 6 | One gate row named an old commit | Row added |

### Check of the last fixes (2026-12-27, asked for by the owner)

A fifth agent checked `c141d8e..0f9ebc4` in its own clone, Windows first (with a model of its file system, and the log of
the `windows` job): 4 minor and 4 small findings, nothing more serious. No run that completed lost uncommitted text.

| # | Finding | Outcome |
|---|---|---|
| 1 | The statement about a stopped run did not hold for a `.new` or an overwritten file: the next run refuses and names it | Statement corrected; a case shows both ways |
| 2 | "`.gitignore` is never cut short" is not true when it has a second name on the disk | Statement corrected; the old installer had the same window |
| 3 | Where letter case does not count, a link spelled differently from a kit name lost one kit text | Fixed. Looked up without letter case on Windows and macOS |
| 4 | On Windows, two kinds of link text that Windows cannot follow were written through | Fixed. Refused there |
| 5 | With `--force`, a kit name linked to a committed, empty temporary name lost the kit's text | Fixed. Refused |
| 6 | `tests/README.md` left out some parts that do not run on Windows | Corrected; one of them runs there now, the others say `NOT RUN` |
| 7 | Three rules had no red case, and the gate record said one | Two cases added; the third is a rule for Windows, and the record says so |
| 8 | The changed `--dry-run` had no number in §4.2 and no case | Item 7 of §4.2, with its case |
