# Kit tests

These test the kit itself (the installers, the optional Codex layer and the shared guard and drift check). They are
not installed into a project.

## Running them

From the kit root, with Node 24 and Git on the path:

```
node tests/run.mjs
```

`run.mjs` runs every `*.test.mjs` file once and compares the cases that ran, by file and name, with
`tests/cases.json`: a missing, renamed, extra, skipped, pending or failed case fails the run. A new test therefore
also needs its name added to `cases.json`. The tests build throwaway projects in the system temporary folder and delete
them afterwards.

`tests/ci-probe.mjs` and `tests/probe.mjs` drive a real Codex CLI with scripted local responses; CI installs the pinned
CLI for them (`.github/workflows/ci.yml`). They are not part of `run.mjs`.

## The guard's own files and the authority docs

`guard-files.test.mjs` tests how the guard protects these two groups of files. `fixtures/guard-files.json` holds one call
per row: the tool, its input, the folder, and the expected result. `guard`, `law` and `both` are caught, `free` passes,
`needless` is caught although it only reads, and `limit` passes although it changes a file (a limit the guides name). Take
the expected result of a new row from `docs/plans/007_guard_fixes.md` §4, never from what the guard prints.

`claude-probe.mjs` checks the same in a real Claude Code, with a scripted model and no account:

```
node tests/claude-probe.mjs
```

It needs Claude Code 2.1.332 or later on this machine and prints `PASS` with the version. It is not part of `run.mjs`,
because CI has no Claude Code: run it by hand after a change of the guard or of the settings template. What only a person
can check stands in `docs/manual_smoke_check.md`, "Plan 007".

## The close-out guard and the leaked-keys check

`closeout.test.mjs` runs `closeout-guard.mjs`, the CI step and the linter's warning in throwaway repositories. GitHub is
a stand-in: a copy of Node named `gh` that answers `gh api` and refuses every other command, as a cloud session does.
`fixtures/ci-runs.json` holds GitHub's recorded answers for thirteen commits of this kit.

`leaked-keys.test.mjs` tests the drift check's search for keys. Write no sample key into a file: put it together at run
time from pieces, as that file does, or GitHub and the check itself report it. Take the expected results of both files
from `docs/plans/009_step_checks.md` §4, never from what the scripts print.

## Older installs need the full history

Two cases of `components.test.mjs` install the kit as it was at commits `5dc1280` and `997dc4c`, then bring that
installation up to date. Every case of `update.test.mjs` works on throwaway clones of this kit that hold the versions
`1606e6d`, `5dc1280`, `51f1b22` and `857ee4b`; its `older:` cases install all four and update them. They read those
commits from this clone, so a shallow clone fails them with a message that says so. Get the history first:

```
git fetch --unshallow
```

## The recorded default install (`fixtures/base-install/`)

`install.test.mjs` installs the kit into a throwaway project and compares every installed file with
`fixtures/base-install/paths.json` (the path and canonical SHA-256 of each file). This is what proves that the
default, Claude-only install did not change by accident. `fixtures/base-install/generated-from.json` records the kit
commit, and the Git tree id of `root/`, the file was generated from. `capabilities.json` records that the default
install has none of the Codex files.

When a change under `root/` (or to `install.mjs`) is intended, the test fails until the record is regenerated:

```
node tests/fixtures/create-manifest.mjs
git diff -- tests/fixtures/base-install/
```

Review the diff: it must list exactly the installed files you meant to change. Commit it together with the change.
Never regenerate the record to silence a difference you cannot explain.

Some cases make a link to a file. Windows allows that only to an administrator or in developer mode; without that right
these parts do not run, and `node --test tests/components.test.mjs` prints `NOT RUN` with the reason. These
parts never run on Windows, for the reason written beside each: `..` behind a link that exists, a link text such as
`note.txt/`, a broken link in the kept folder, and names that are not UTF-8 (only Linux runs those). One case runs only on
Windows: a link text that Windows cannot follow.

## The default behaviour (`goldens/`)

`goldens.test.mjs` runs the installer without options, the drift check and the session-start hook in throwaway projects
and compares their output, exit code and files with `goldens/default/`. The files were first written from the kit at
commit `51f1b22`, before parts of the kit could be chosen, and written again since: in Plans 005 and 011 for one
added skill each, which changed only that skill's line and the file counts in four of them, and in Plan 006 for the kit
record (one output line and one file in the four install goldens) and the line `PASS kit-files` in the drift goldens.
Plan 009 added the line `PASS leaked-keys` to the drift goldens (`WARN`, with the number of missing files, in the two
that delete tracked files). Plans 012 and 013 added one installed file each. So they still prove that a default
installation behaves as it did then, apart from these. Linux and Windows compare with the same files:
`goldens/mask.mjs` takes out the folder names, the timestamps, the path separators and the order in which the system
lists a folder, and nothing else.

```
node tests/goldens/create-goldens.mjs --check
```

names the first difference. A few messages were changed on purpose; they are not in the goldens, and
`components.test.mjs` asserts each of them. Never write the goldens again to silence a difference: fix the change that
caused it, or list the intended lines in the plan that makes it. `--kit <folder>` writes them from another copy of the
kit, such as a worktree of an earlier commit.
