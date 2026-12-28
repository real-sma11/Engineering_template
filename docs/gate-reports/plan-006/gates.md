# Plan 006 · Gate record

[Plan](../../plans/006_update_command.md) · **Branch:** `plan/006_update_command`
**Final code commit:** `e3c62d4` (stage 2 ended at `4e7625f`, UPD-013 at `03df197`, the last change of `update.mjs` at `ed0f8a2`). After it only files under `docs/` change.

The case counts are from one run of `node --test --test-reporter=tap tests/update.test.mjs` at `4e7625f` (Linux, Node 22): 27 passed, 0 failed. Each is the number the task's acceptance command counts.

| Task | Command | Result |
|---|---|---|
| UPD-001 | `node --test --test-reporter=tap tests/update.test.mjs` on the unchanged code | `# tests 27`, `# fail 27`: the option, the record or the check did not exist |
| UPD-002 | 5 cases `record:`; `node --test` on the install, components and goldens tests | 5; 14, 68 and 1 passed, 0 failed |
| UPD-003 | 1 case `refuse: history` | 1 |
| UPD-004 | 7 cases `update: (an untouched\|new, deleted\|a merge that\|line endings\|tokens\|the dry run\|nothing is left)` | 7 |
| UPD-004 | The addition for files that git hides: the case `update: the dry run` before and after the code | Before: failed, the two `next:` lines were missing. After: passed |
| UPD-005 | 1 case `update: rules documents` | 1 |
| UPD-006 | 1 case `update: a kept` | 1 |
| UPD-007 | 3 cases `(refuse: (uncommitted\|links)\|update: a stopped)` | 3 |
| UPD-008 | 6 cases `(older:\|refuse: versions)` | 6 |
| UPD-009 | 2 cases `drift:`; `node tests/goldens/create-goldens.mjs --check`; the changed digests in `tests/fixtures/base-install/paths.json` | 2; 19 goldens match; two digests |
| UPD-010 | 1 case `update: Codex` | 1 |
| UPD-011 | The searches of its acceptance | Exit 0 |
| UPD-012 | The searches of its acceptance | Exit 0 |
| UPD-011, UPD-012 | The commands of the guides, run on throwaway projects set up from `5dc1280` and `857ee4b`: from a separate worktree, with Codex active, and with the dashboard added afterwards | Each did what the guide says. After settling and committing, a repeat had nothing to do, and with Codex upgraded the strict drift check had no FAIL |
| Gate | `node --test tests/install.test.mjs tests/components.test.mjs` on the text of `4e7625f` | 82 passed, 0 failed |
| Gate | Guard self-test | 663/663 |
| Gate | `plan-lint` on this plan | 0 FAIL, 0 WARN |
| Gate | `node tests/run.mjs` at the end of stage 1 (by its builder) | 136 passed, 0 skipped, 0 temporary folders left |
| UPD-013 | `grep -cE '^\| B[0-9]+ .*(record\|update\|refuse\|older\|drift): ' docs/gate-reports/plan-006/breaks.md` | 48 at `443c1a4`; 62 with the breaks of the pre-merge check |
| Gate | `node tests/run.mjs` at `03df197` (Linux, Node 22) | 136 passed, 0 skipped, 0 temporary folders left |
| Gate | Goldens `--check`; guard self-test; dashboard self-test with TMPDIR outside `/tmp`, at `03df197` | 19 match; 663/663; 155 passed, 0 failed |
| Gate | `plan-lint` on the five plans of `ci.yml` | 0 FAIL, 0 WARN |
| Gate | `node tests/run.mjs` at `ed0f8a2` (Linux, Node 22) | 136 passed, 0 skipped, 0 temporary folders left |
| Gate | Goldens `--check`; guard self-test; `plan-lint` on the five plans of `ci.yml`, at `ed0f8a2` | 19 match; 663/663; 0 FAIL, 0 WARN |
| Gate | `tests/update.test.mjs` at `443c1a4` and at `ed0f8a2`, side by side | 27 passed each, in 218 s and 225 s |

Not run at `ed0f8a2`: Windows, macOS, Node 24, the dashboard self-test and any workflow run. The workflow run at `e3c62d4` covers all of these except macOS. Not run in stage 2: the whole `tests/run.mjs`, the dashboard self-test, Windows and any workflow run.

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52375611262 | `443c1a4` | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |

## Pre-merge check

An agent that wrote none of the change checked `443c1a4` in its own clone. FAIL with 0 blockers, 0 majors and 4 minors.

| # | Finding | Fixed at `ed0f8a2` |
|---|---|---|
| V1 | The setup guide looks for the kit's address in a folder that a worktree does not have, and does not name the setup log, where it stands | The guide names the setup log's Decisions first, then the folder in the main checkout |
| V2 | "Add a part later" in the owner's guide uses the old setup folder, which may be too old for the commands | A fresh copy, `<kit>`, in both files; `components.test.mjs` holds the commands |
| V3 | 14 behaviours of `update.mjs` that no case held | An assertion for each in nine existing cases; B49 to B62 in `breaks.md`. The 27 names stay |
| V4 | A second check for a linked `.gitignore`, which the check of all planned files makes needless | Line removed. A project with a linked `.gitignore` still gets the same refusal, tried by hand |

- What it ran: the whole `node tests/run.mjs` (136 passed, 0 skipped); 37 breaks of its own, of which 20 turned a case red; probes with CRLF, SHA-256, submodules and missing parts; updates of projects from older versions by the guide; random edits against random later kits.
- The 17 breaks that no case noticed: 14 are V3 and one is V4. One is seen only where the kit is checked out with CRLF, as on Windows (the line endings of the record). One has no effect: a setup log that differs from the last commit is refused as uncommitted.
- Verdict: FAIL at `443c1a4`, the four findings above.
- Narrow re-check of the four fixes by another agent: PASS at `6ce70e2` (code `ed0f8a2`), no findings; 27 and 68 cases passed, and four of the breaks B49 to B62 made again, each red.
- The main session ran every test file itself at `6ce70e2`: 136 passed, 0 skipped; guard 663/663; `plan-lint` 0 FAIL, 0 WARN.
- Then the workflow run at `6ce70e2` failed on Windows, in one case: "tokens to fill and .gitignore lines are listed and added". The case, not the command, was wrong. It turned automatic line endings off and appended an LF line to a file that Windows had checked out with CRLF, and a file with mixed line endings goes to `.new`, as the plan says. `e3c62d4` corrects the case and changes no other file.
- Re-check of `e3c62d4` by a third agent: PASS, no findings. With `core.autocrlf=true` at system level the case fails at `6ce70e2` and passes at `e3c62d4`, the whole file passes (27), and three breaks of `update.mjs` still turn the case red. The main session ran every test file with the corrected case on Linux: 136 passed, 0 skipped.

## Workflow runs

| Run | Commit | Result |
|---|---|---|
| 52360005362 | `f38c5ee` | All four jobs passed: `quick`, `linux`, `windows`, `CI gate` |
| 52363667464 | `65cf258` | All four jobs passed |
| 52375611262 | `443c1a4` | All four jobs passed |
| 52389171437 | `6ce70e2` | FAILED: `windows`, one case (see above), and so `CI gate`. `quick` and `linux` passed |
| 52394188583 | `e3c62d4`, **the final code** | All four jobs passed |
| 52396987988 | `0c8999c`, records only | The run of "ready for review". Cancelled by the run of the push seconds before it (both are in one concurrency group), then started again: all four jobs passed. GitHub still refused the merge, because the draft run 52396988147 had left a red `CI gate` on the same commit |

The automatic runs of a draft pull request are red by design.

## Roles

The builder role for work outside Class A runs on the cheaper model, which the session that built this plan is not offered. The plan is Class A, so nothing changed here: builders and fixers ran on the strong model at `medium`, the design lens at `high`, the other reviewers and the verifier at `medium`.

## Findings of UPD-013

Fixed at `2b2e8b0` and `03df197`. Each case fails when its fix alone is taken out (finding 9: when the break is made). No case was added: the 27 names stay.

| No. | Finding | Case that holds the fix |
|---|---|---|
| 1 | A record whose commit does not fit its digests | `refuse: links`; with a kept folder `update: a kept` |
| 2 | Mode of a `.new` | `update: line endings` |
| 3 | A submodule that is not checked out | `refuse: links` |
| 4 | The `FILL` comment listed as missing | `older: a deleted section`; the helper of both `older:` cases |
| 5 | The `*_PATHSPECS` variables | `update: nothing is left`; for the drift check `update: a kept` |
| 6 | Sparse checkout; a folder in place of a file | `refuse: uncommitted` |
| 7 | A failed write; no temporary folder | `update: a stopped`; `update: nothing is left` |
| 8 | Removed text that comes back; a deleted file that was renamed | `update: new, deleted` |
| 9 | Breaks U1 to U4 | `update: a kept` (U1, U3, U4), `refuse: uncommitted` (U2) |
| 10 | The example in the owner's guide | `the commands in the owner's guide are the ones that work` (`components.test.mjs`) |

## Deviations

Rulings of the orchestrator after stage 1, and one addition. The plan's text was brought in line with what is built.

| § | Old wording | New wording |
|---|---|---|
| 4.2 | "If that installer refuses the map, the update stops with its message." | "If the installer of the version the project has, or of the kit's `HEAD`, refuses the map, the update stops with its message." |
| 4.3 | Nothing on a candidate whose installer refuses the kept map | Such a candidate "is left out of the search, and the output names it" |
| 4.4 | "Only recorded parts are updated" | "Only parts the setup log records are updated"; a part that stands only in the kit record leaves it, "and the output says so" |
| 4.4, Output | Nothing on files that `git status` hides | Each file marked skip-worktree or assume-unchanged that the run writes, or whose `.new` it writes, stands in a `next:` line with the command that shows it |
| 4.7 | "a path that breaks the shared path rule" makes the record damaged | "a path with an unsafe name"; "a recorded path that is a link or lies behind one is no damage" |

- **One command for each mark.** `git update-index --no-skip-worktree --no-assume-unchanged -- <path>` was asked for. Tried: git then removes only assume-unchanged, and a skip-worktree file stays hidden. So the output prints one command for each mark.
- **UPD-009 in two commits.** The recorded files follow the code in a commit of their own, because the record names the commit it was made from.

### Fixes of UPD-013

| § | Old wording | New wording |
|---|---|---|
| 4.3 | 1. **The recorded commit**, when it is an ancestor of the kit's `HEAD`. | 1. **The recorded commit**, when it is an ancestor of the kit's `HEAD`. When a recorded digest is not that of this commit's text, the record is refused as damaged (§4.6). With a kept rules folder that text also follows the owner's present map, so there it is refused only when the digests are those of another candidate. |
| 4.3 | `SETUP` blocks do not count. | `SETUP` and `FILL` blocks do not count, because the setup takes them out. |
| 4.4 | N is gone, O was there \| Listed: "no longer in the kit". Never deleted; the AI decides. A rename shows as one of these and one new file | N is gone, O was there \| Listed: "no longer in the kit". Never deleted; the AI decides. A rename shows as one of these and one new file. If P is not there either, it is listed under "deleted by the project", with the hint that a created file may be its new name |
| 4.4 | The file mode is the working file's; a new file is an ordinary one. | The file mode is the working file's, for a `.new` that of the file it will replace; a new file is an ordinary one. |
| 4.4 | then what to do next. Each `.new` stands | then what to do next; after every replace or merge that includes taking out again what the project had removed on purpose and the kit moved. Each `.new` stands |
| 4.5 | A path that is on disk but not in `HEAD` is refused here; it is never read as "the project deleted it". | A path that is on disk but not in `HEAD` is refused here; it is never read as "the project deleted it", unless `HEAD` has a folder there. |
| 4.5 | So a run stopped anywhere is finished by the same command, | A write that fails (a full disk, a file held by another program) ends the run with exit 2 and `the update stopped at <path>: <reason>. Put that right, then run the same command again: it finishes the rest.` So a run stopped anywhere is finished by the same command, |
| 4.6 | why: marked skip-worktree or assume-unchanged, or ignored by git | why: marked skip-worktree or assume-unchanged, in the last commit but not on disk (a sparse checkout, with the command that ends it), or ignored by git |
| 4.9 | Where the version is a guess, also look for text the project had taken out on purpose and take it out again, and go through | Look there for text the project had taken out on purpose and take it out again. Where the version is a guess, go through |
| 4.6 | Nothing on a record that contradicts itself, a submodule or an unusable temporary folder | Three rows more |

- **Finding 1 goes further than proposed.** A recorded path that the recorded commit does not have counts as a contradiction too. With a kept rules folder the check is not left out: it refuses when the digests are those of another version, and lets a changed map pass.
- **The same mistake elsewhere (finding 5).** `drift-check.mjs` lists a kept rules folder with git, and `GIT_GLOB_PATHSPECS` or `GIT_ICASE_PATHSPECS` could make that fail ("git could not list"). It now leaves the four variables out as well. So `paths.json` has one new digest; no golden changed.

### Fixes of the pre-merge check

| § | Old wording | New wording |
|---|---|---|
| 4.9 | The address is the `origin` of the folder from the setup when that folder has a `.git` of its own, else ask the owner. | The address stands in the setup log's Decisions, or is the `origin` of the folder from the setup in the main checkout when that folder has a `.git` of its own; else ask the owner. |

## Repeated mistakes

- **A break that no case notices** (finding 9, V3): 18 behaviours were right and untested. Proposal: the builder makes one break per rule of the design before the hand-over, not only the plan's list.
- **A test written on Linux that fails only on Windows** (V1): the last batch of cases was not run with Windows' line endings before the push. Proposal: run a changed test file once with `GIT_CONFIG_SYSTEM` naming a file that sets `core.autocrlf=true`; it shows the failure in seconds.
- **Push and "ready" within seconds** (a delay of about 40 minutes): the draft run of the push cancels the ready run and leaves a red `CI gate` on the commit. Rule until something better exists: push, wait until the push's own run has ended, then mark the pull request ready.
- **A guide that names a folder the reader does not have** (F1 of the fix-check, V1): both times the setup folder. Proposal: the acceptance of a guide task is a walk by someone who has only the guide.
