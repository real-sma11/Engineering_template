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
