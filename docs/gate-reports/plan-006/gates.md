# Plan 006 · Gate record

[Plan](../../plans/006_update_command.md) · **Branch:** `plan/006_update_command`
**Final code commit:** not yet; stage 2 ended at `4e7625f`. UPD-013 and UPD-014 are open.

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

Not run in stage 2: the whole `tests/run.mjs`, the dashboard self-test, Windows and any workflow run.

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
- **UPD-012, place of the example.** "Get a newer version of the kit" stands in section 15 of `HUMAN_GUIDE.md` before the first `###` example, not as a `###` example. `components.test.mjs` pins the list of those examples and their commands, and that file was outside the stage's write set. So no test holds the two commands of this example.

## Repeated mistakes

None.
