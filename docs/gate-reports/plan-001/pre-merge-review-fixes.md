# Plan 001 pre-merge review fixes

**Reviewed:** the import commit `04051f8` on branch `codex-support`, against `main` `997dc4c`. **Verdict:** pass with
fixes: 4 majors, 9 minors, 4 nits, all fixed below. Every code fix was
written test first: the new or changed test failed on the imported code and passed after the change.

## Correction: the dashboard

The first pass reported that the import deleted the live dashboard (`5dc1280`) and re-applied that commit. That was
wrong: the dashboard landed on `main` after the import's base `997dc4c`, so the branch was simply behind `main`. The
re-application matched what a merge of `main` brings, and the branch now contains that merge. A default install from
this branch differs from one from `main` only in `.claude/hooks/guard-bash.mjs` and `scripts/eng/drift-check.mjs`.

## Majors

| ID | Finding | Change |
|---|---|---|
| M1 | An adopted `.codex/config.toml` or `hooks.json` was digested whole and verified before every mode, so after the owner edited one of their own keys, drift, dry run, deactivation and even a new `--adopt` receipt all failed. | A receipt for a changed adopted file re-runs the adoption check on the new bytes (the managed block or managed hook events must still be exact) and replaces the recorded digest before the inventory is verified; every other managed file is still checked byte for byte. drift-check and the installer name the receipt to pass. CODEX_SETUP.md, phase 5 step 4, documents the route. |
| M2 | One stale worktree (`prunable` row) or a bare main repository made the Codex guard refuse every command, `git worktree prune` included, with a generic message. | The strict listing check accepts `bare` rows and an optional `prunable` line; `guard.mjs` names the stage that refused (for example "worktree listing", with the repair to run). The Claude hook does not use the strict reader; its self-test is 663/663. |
| M3 | The kit's CI skipped steps, not jobs, on a draft pull request, so both test jobs and the gate were green with no test run. | `linux` and `windows` skip drafts with a job-level condition; a `quick` job (plan lint, guard self-test) runs on every event; `CI gate` needs all three and fails on a draft, an unreadable draft flag, or any job that did not succeed. The test reads the jobs by indentation and runs the gate's own script under bash for every outcome. |
| M4 | Phase 5 step 5 demanded host-enforced isolation with no procedure while the owner's guide said "start with Codex alone"; the memory seed asked the operator to hand-write a binding file. | CODEX_SETUP.md, runtime.md and the owner's guide now say the step needs someone with system-administration experience, what must be achieved, how to tell it is, and that without that help the layer can be installed and used under supervision but not qualified. No per-system commands are given: none has been tested. `session.mjs --bind --consent --existing` writes the binding for a folder another client created (exclusive creation, never replacing one); the memory seed points to it. |

## Minors and nits

| ID | Change |
|---|---|
| m1 | The malformed-input guard cases carry an allowed command (`git status`), plus a wrong event name and a missing `cwd`; removing the event/tool check or the `cwd` check now fails the test. |
| m2 | The worktree-row check has direct cases: one bad row in an otherwise complete listing, prunable, locked and prunable, bare, and a real stale worktree. |
| m3 | `--baseline` ran the candidate code with two Codex assertions off; it is removed. `node tests/run.mjs` runs every case once; the context test checks the default install's missing Codex files before enabling. CI runs the suite once per platform. The qualification record is corrected. |
| m4 | `tests/fixtures/997dc4c/` is now `tests/fixtures/base-install/`, written by `tests/fixtures/create-manifest.mjs`, which records its source commit and `root/` tree id. Every installed file is compared; a failure names the regeneration route (tests/README.md). |
| m5 | drift-check fails, naming `--recover`, while the installer's journal is in the Git directory or when published skill copies exist with no activation record. |
| m6 | The per-session policy digest moved from the shared temporary folder to `<git-dir>/engineering-codex/sessions/` (0700 / 0600, links refused); only a startup or clear creates it; a startup removes records older than 30 days. Tests leave no temporary files. |
| m7 | A time-zone city, local folder and transfer-file names, an account usage note and HTTP 401 notes were removed from the kit's records; the implementation commit cited there (not in this repository) is described as the author's local history, imported here as `04051f8`. `docs/README.md` says top-level `docs/` holds the kit's own records, not installed files; MANIFEST.md lists it. |
| m8 | `actions/checkout` and `actions/setup-node` are pinned to the full commits of their v4.4.0 releases (lightweight tags). `@openai/codex@0.177.4` exists; CI checks the installed packages' recorded registry integrity against `tests/codex-cli-pins.json`, so a different tarball for that version fails the run. |
| m9 | On an existing installation (setup record committed), `--apply`, `--upgrade --apply` and `--deactivate --apply` refuse a dirty tree, listing up to ten paths; files named by `--adopt` receipts are expected edits. A first activation during setup, before the base install is committed (the setup guide commits it in phase 7), is not held to it. The dry run is "strongly advised". |
| n1 | A removal also removes the folders it emptied under `.codex` and `.agents`, nothing else. |
| n2 | `--recover --dry-run` lists what recovery would restore or remove; with no journal both modes say there is nothing to recover. |
| n3 | The Codex check runs only when the project has a trace of the layer; a Claude-only project's drift output, filled or not, plain or `--strict`, is byte-identical to `main`'s. |
| n4 | The phase 7 staging block has a bash version (checked against a scratch project). |

## Results

| Check | Result |
|---|---|
| `node tests/run.mjs` | 35 passed, 0 skipped (was 26), about 90 s on Windows; no files left in the temporary folder |
| `node root/dot-claude/hooks/guard-bash.mjs --self-test` | 663/663 |
| `node root/scripts/dashboard/selftest.mjs` | 155 passed, 0 failed |
| Plan lint, `docs/plans/001_codex_support.md` | 0 FAIL, 0 WARN |
| Reviewer's twelve mutations | Eleven caught, including the three earlier survivors (event and tool check, `cwd` check, worktree-row check). Removing `!st.isSymbolicLink()` in `safe()` is an equivalent mutant: `lstat` of a link is never a file or a directory, so the remaining condition still refuses it. |
| Default install versus `main` | 84 files each; only the two intended scripts differ; `install.mjs` is byte-identical. |

Not verified locally: the Linux runner, and the CLI integrity check (it reads the npm install that only CI performs).

## Second pass (fix-check)

The fix-check passed with fixes, with no blocker or major. Each item was closed test first.

| Item | Finding | Change |
|---|---|---|
| 1 | An owner who put a TOML table before the managed block of an adopted config could not deactivate (the prefix rule ran on the receipt). | On `--deactivate` a receipt is accepted when the file still ends with the exact recorded block, which is then stripped; managed hook events are still checked. While the layer is active the refusal names the file, the line and the way out. |
| 2 | After an interrupted run on a committed installation, the first message asked to commit the half-written files. | The journal check runs first; its message names `--recover --dry-run` and `--recover --apply`. |
| 3 | Before the first commit, an identical rerun and the undo of an activation were refused, listing the files the activation wrote. | The clean-tree rule applies only to a run that would change something; `--deactivate` does not count the managed files it verifies, the inventory or the setup record. An unrelated change still refuses. CODEX_SETUP.md step 3 says so. |
| 4 | Two mutations survived: removing the "resume or compact with no record stops" check, and removing the re-adoption check. | Session refusals are compared exactly. The former pattern `/STOP.*stale/i` also matched words inside the skill text in the briefing. Resume and compact with no record are pinned, and a deactivation with a changed managed hook event must be refused. |
| 5 | A `clear` after a policy change stops; its text was not pinned. | Pinned: "STOP. Stale policy. Start a new session." |
| 6 | Throwaway projects could stay in the temporary folder when a caller passed no real test context. | One prefix; removed at process exit as well; `tests/run.mjs` fails when any is left. |
| 7 | The Grok comparison named the repository the kit was extracted from. | Reworded without the name; no hit in the tree. |

| Check | Result |
|---|---|
| `node tests/run.mjs` | 37 passed, 0 skipped, 0 temporary folders left, about 120 s on Windows |
| Guard self-test / dashboard self-test / plan lint | 663/663 / 155 passed / 0 FAIL, 0 WARN |
| Reviewer's 20 mutations | 19 caught, including both earlier survivors (resume with no record, re-adoption check); the symlink mutant stays equivalent (see above) |
| Default install and drift output versus `main` | only the two intended scripts differ; drift output byte-identical, filled and unfilled, plain and `--strict` |

## Windows short folder names (first CI run)

The pull request's first Windows run failed two context tests: the hosted runner gives the temporary folder in 8.3
short form, while Git and `realpathSync.native` give the long form.

| Test | Cause | Change |
|---|---|---|
| A memory folder another client created is bound … | Test only: the binding command prints the canonical folder, and the test built its expectation from the short form. | The expectation is canonicalised. |
| Project memory … validates registered handoffs | Product: `session.mjs` compared a handoff path named in the memory against Git's worktree list lexically, so a worktree named in short form, another letter case or through a link above it was refused. | Worktree paths and the handoff's folder are compared in canonical form. Links inside a worktree are still refused. A new test covers a link above the worktree, other letter case and, where the volume has 8.3 names, the short name, as well as a link inside the worktree (refused). |

Git records worktree paths in canonical form (checked with a worktree added through a junction), so the guard's
worktree check was already comparing canonical paths on both sides. The whole suite passes with the temporary folder
given in long form and in 8.3 short form: 38 passed, 0 skipped, 0 temporary folders left.

## Third pass

| Item | Finding | Change |
|---|---|---|
| CI | On Windows the pinned-CLI probe passed and then failed in its own clean-up: the CLI's processes still held the throwaway project (EPERM). | The probe stops and waits for every CLI process it started before clean-up, and reports a folder it still cannot remove as a warning instead of failing. Removal retries for up to 10 seconds; a folder still held is retried once more at exit. A new test holds a folder with a child process. The ordinary suite still fails on any folder left behind. |
| Minor | Deactivation rewrote an owner's CRLF lines to LF. | The managed block is cut from the raw bytes, in its LF or CRLF form; every other byte is kept. Tested byte for byte. |
| Nit | A pasted second copy of the managed block outlived deactivation as an orphaned configuration. | Deactivation refuses while the block or its first line appears more than once, naming the lines and what to delete. |
| Nit | The session hook's comment claimed every link inside a worktree is refused. | Reworded: such a link may lead only to a handoff in a registered worktree. The handoff test pins that case. |
