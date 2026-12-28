# Plan 006: breaks by hand and an attack (UPD-013)

Made at 65cf258 by an agent that built nothing of it, in clones of its own, on Linux with Node 22 and Git 2.43. Each break
was made alone, the named case was run and failed, and the file was restored (`git diff` empty). Before the breaks all 27
cases passed. The section on U1 to U4 was brought up to date by the agent that fixed the findings.

## The breaks the task names

| No. | Break | Case that failed |
|---|---|---|
| B1 | a conflict is written over the project's file | update: an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked .new |
| B2 | a tie goes to the newer version (comparison) | older: the parts of one line share one version, the older on a tie, and a guess is marked as one |
| B3 | a version is chosen per file | older: the parts of one line share one version, the older on a tie, and a guess is marked as one; older: a deleted section stays out and a kit change left out of a hand merge comes in or is listed, for each older version |
| B4 | the list of differing lines is off | older: the parts of one line share one version, the older on a tie, and a guess is marked as one; older: a deleted section stays out and a kit change left out of a hand merge comes in or is listed, for each older version |
| B5 | a compared version is not marked as a guess | older: the parts of one line share one version, the older on a tie, and a guess is marked as one |
| B6 | --from is not treated as a guess | older: the parts of one line share one version, the older on a tie, and a guess is marked as one |
| B7 | the digest match is off | older: a kit from a zip download and a squash-merged branch are found by their digests |
| B8 | the new text comes from the files of the kit folder | update: nothing is left in the temporary folder or changed in the kit folder |
| B9 | a file filled in the kit folder makes the commit null | record: a kit folder filled as the setup guide says gives the same record as a fresh clone |
| B10 | a file filled in the kit folder gets a digest (installation) | record: an installation writes the commit, the parts and the digests, last; record: a kit folder filled as the setup guide says gives the same record as a fresh clone |
| B11 | a .new has the form of its own path | update: line endings and mode are what the project checks out |
| B12 | the reason of a .new is left out | update: an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked .new; update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B13 | the record is written first (update) | update: a stopped run is finished by the same command, and a repeat writes nothing |
| B14 | the working text is read in place of HEAD | update: a stopped run is finished by the same command, and a repeat writes nothing |
| B15 | uncommitted() is off | refuse: uncommitted changes and a waiting .new |
| B16 | the checkout form is off | update: line endings and mode are what the project checks out |
| B17 | the JSON check is off | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B18 | the duplicate-key check is off | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B19 | a .yml file is merged directly | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B20 | a rules document is written | update: rules documents and records are never changed, and are named, new ones too |
| B21 | a file the project deleted is created again | update: new, deleted, colliding and removed files, and a run that only writes the record |
| B22 | the link check is off | refuse: links, a wrong folder and a project without a record |
| B23 | the drift check does not look for .new | drift: a missing or damaged record, a waiting .new and conflict marks fail |
| B24 | the missing-record check is off | drift: a missing or damaged record, a waiting .new and conflict marks fail |
| B25 | a stray file of the kit folder is recorded | record: a kit folder filled as the setup guide says gives the same record as a fresh clone |
| B26 | the temporary folder is left | update: a stopped run is finished by the same command, and a repeat writes nothing; update: nothing is left in the temporary folder or changed in the kit folder |
| B27 | the digest does not read CRLF as LF (installer) | update: a kept rules folder stays byte for byte and merged text names it; refuse: versions: a kit older than the project names the nearest, and an old installer that refuses the map |

B27 is caught through the approval digests of a kept rules folder and not through the kit record. Both use one function.

## Further breaks

| No. | Break | Case that failed |
|---|---|---|
| B28 | a tie goes to the newer version (digests) | older: a kit from a zip download and a squash-merged branch are found by their digests |
| B29 | a file filled in the kit folder gets a digest (update) | update: an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked .new; update: rules documents and records are never changed, and are named, new ones too |
| B30 | the record is written first (installation) | record: an installation writes the commit, the parts and the digests, last |
| B31 | the look at ignored files is off | refuse: uncommitted changes and a waiting .new |
| B32 | the program check is off | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B33 | a record file is written | update: rules documents and records are never changed, and are named, new ones too |
| B34 | a waiting .new is written over | refuse: uncommitted changes and a waiting .new |
| B35 | the digest does not read CRLF as LF (drift check) | drift: a changed program is named, filled texts and a project without a record are no finding |
| B36 | an update refuses no ignored path to be written | refuse: uncommitted changes and a waiting .new |
| B37 | the ancestor test of --from is off | refuse: history: no history, a shallow clone and a wrong --from |
| B38 | the shallow-clone refusal is off | refuse: history: no history, a shallow clone and a wrong --from |
| B39 | a part joins the record with all other digests lost | record: a part added later joins the record |
| B40 | a removed .gitignore line comes back | update: tokens to fill and .gitignore lines are listed and added |
| B41 | the file mode is lost | update: line endings and mode are what the project checks out |
| B42 | the changed-program warning is off | drift: a changed program is named, filled texts and a project without a record are no finding |
| B43 | conflict marks are not seen | drift: a missing or damaged record, a waiting .new and conflict marks fail |
| B44 | the hidden-file line is left out | update: the dry run prints the same list and writes nothing |
| B45 | a record that names a newer kit falls through to a comparison | refuse: versions: a kit older than the project names the nearest, and an old installer that refuses the map |
| B46 | the plain-LF text of a NUL file is merged | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B47 | the not-UTF-8 check is off | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |
| B48 | the mixed-endings check is off | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason |

## Breaks that were caught only after a new test

At 65cf258 no case noticed these four (finding 9 below). Tests were added to three existing cases at 2b2e8b0. Each break was
made again there, alone and in a clone of its own, and the named case failed.

| No. | Break | Case that fails now | What it asserts |
|---|---|---|---|
| U1 | files of a kept rules folder get into the kit record during an update | update: a kept rules folder stays byte for byte and merged text names it | no path of the folder stands in `files` after the update |
| U2 | a file of somebody else under the temporary name is written over | refuse: uncommitted changes and a waiting .new | such a file refuses, and stays |
| U3 | the user's own git settings reach the temporary repositories | update: a kept rules folder stays byte for byte and merged text names it | the update runs with a user ignore file that holds `*.md` |
| U4 | a file with an unsafe name in a kept folder is copied to the temporary repository | update: a kept rules folder stays byte for byte and merged text names it | not on Windows: a committed `docs/rules/a\b.txt` does not stop the update |

## Breaks from the pre-merge check

At `443c1a4` no case noticed these 14 (`gates.md`, "Pre-merge check", V3). Assertions were added to existing cases at `ed0f8a2`. Each
break was made again there, alone and in a clone of its own, and the named case failed at the new assertion.

| No. | Break | Case that fails now | What it asserts |
|---|---|---|---|
| B49 | the old text between the marks of a conflict counts as the project's | older: the parts of one line share one version, the older on a tie, and a guess is marked as one | no line is called "only in an earlier kit" |
| B50 | a line of an older kit that is little more than a token matches any text | older: the parts of one line share one version, the older on a tie, and a guess is marked as one | the project's own list item is not called "only in an earlier kit" |
| B51 | versions left out of the comparison are not named | refuse: versions: a kit older than the project names the nearest, and an old installer that refuses the map | the output names the version whose installer cannot run |
| B52 | a kept folder whose map changed since is refused as a damaged record | update: a kept rules folder stays byte for byte and merged text names it | after the owner renames a document the recorded version still counts |
| B53 | `--from` wins over the digests | older: a kit from a zip download and a squash-merged branch are found by their digests | the version is found by its digests, and `--from` "was not needed" |
| B54 | a part that leaves the record is not named | older: the parts of one line share one version, the older on a tie, and a guess is marked as one | the output names `dashboard`, which the setup log no longer has |
| B55 | a text committed with CRLF is written with LF | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason | a hook committed with CRLF, without any git setting, keeps it |
| B56 | a token the project already had is listed under "to fill" | update: tokens to fill and .gitignore lines are listed and added | only the kit's new tokens stand there |
| B57 | a byte order mark makes merged JSON invalid | update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason | such a file is merged, not put beside |
| B58 | a record that already has the kit's text is named as changed | update: rules documents and records are never changed, and are named, new ones too | only `docs/follow_ups.md` is named |
| B59 | rules documents in a submodule refuse the update | refuse: links, a wrong folder and a project without a record | the dry run goes through |
| B60 | a `.gitignore` line of a part the project lacks is added | update: tokens to fill and .gitignore lines are listed and added | the dashboard's new line stays out |
| B61 | a `.gitignore` with mixed line endings is rewritten | update: tokens to fill and .gitignore lines are listed and added | its bytes stay, and the new line follows |
| B62 | the temporary repository always has SHA-1 names | update: new, deleted, colliding and removed files, and a run that only writes the record | the project is a SHA-256 repository |

## Attack

**Nothing lost.** 75 updates of real installations of the four older versions, with random edits in about 70% of the kit's
text files and programs (lines added, changed and deleted, a fifth of the files with CRLF), half with the version recorded
and half without: 6,812 added or changed lines of the owner, none lost, neither in the file nor in its `.new`; no file both
written and given a `.new`; no changed file that the output did not name; no new kit line missing without being listed.

**Held.** The update ran correctly, or refused before the first write with a message that fits (but for findings 3, 5 and 6), and never changed anything under
`.git`:

- Project: detached HEAD, a linked worktree, SHA-256 objects, a merge in progress (staged files refuse), a subfolder of a
  bigger repository (refused), odd names (spaces, accents, a leading dash, a tab, a line break, `*.md`, `:(top)x`), CRLF, mixed
  line endings, a byte order mark and a lone CR, files emptied by the project, a line of 5 million characters, a hard link to a
  file outside (the other name keeps its text), a link under the temporary name, an own committed `.new`, a file where the
  kit has a folder and a folder where it has a new file.
- Settings: hooks for four events (none ran), smudge and clean filters, UTF-16 working files, `ident`, 17 git settings that
  change output or line endings, 22 environment variables one at a time (three gave a wrong message, finding 5).
- Kit clone: a local commit ahead, an older branch checked out, a linked worktree, a partial clone, replace refs. After an
  update from a local commit the public kit refuses with the nearest version, as designed.
- Record: names of object prototypes, conflict marks, no digests, two parts with different versions.
- Disk full in the project and a file that cannot be replaced: the run stops, and the same command finishes it. Disk full in
  the temporary folder: refused, nothing left.

**A project from each older version**, filled, updated and settled as the guide says: before the update the kit's own
drift check fails on the missing record alone. Afterwards the kit's copy and the project's copy pass with `--strict`, and
`plan-lint` and the guard's self-test pass, before and after the commit.

**What did not hold at 65cf258** (all fixed since; `gates.md` names the case for each):

| No. | Severity | Finding |
|---|---|---|
| 1 | major | A record whose commit does not fit its own digests is believed: kit changes stay out without a word, and the next record hides them for good |
| 2 | minor | A `.new` loses the exec bit of the file it replaces |
| 3 | minor | Kit files in a submodule that is not checked out are called "deleted by the project" |
| 4 | minor | A guessed version lists the `FILL` comment of `docs/INDEX.md`, which every setup removes, as missing |
| 5 | minor | `GIT_GLOB_PATHSPECS`, `GIT_ICASE_PATHSPECS` and `GIT_LITERAL_PATHSPECS` give a wrong refusal |
| 6 | minor | A sparse checkout is told to commit or remove files; a file replaced by a folder blocks every update as "ignored by git" |
| 7 | minor | A failed write, or a missing temporary folder, ends in a stack trace |
| 8 | minor | Text the project had deleted and the kit moved or renamed comes back with no hint |
| 9 | minor | Four breaks no case caught (U1 to U4) |
| 10 | minor | The update example in the owner's guide is no `###` example, so no test holds its commands |

## Not checked

Windows and macOS (junctions, 8.3 names, letter case, a file held open by another program); Node 24; a real Git LFS
project; two updates at the same time; a kit repository with SHA-256 objects.
