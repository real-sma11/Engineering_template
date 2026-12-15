# The live dashboard

One page that shows where the project stands, refreshed every two minutes while a small loop runs on this computer:
the plans being worked on and the stage each is in, what is waiting on you, this week's work, the pull requests and
CI runs, the waves of plans, what merged recently, today's decisions, the launch list, the open defects, token use,
and a short summary in plain words.

The facts are gathered by plain code (plan files, git, the GitHub `gh` tool, and a few files the AI keeps by hand).
Only the summary uses a model: a small model, at most every 15 minutes, and only when the facts changed.

It differs from the **project map** that the `project-map` agent draws (`.project-map/index.html`): the map is a
detailed picture drawn by an agent at milestones; this dashboard is a live status board refreshed by a script. When
both exist the dashboard links to the map and shows how old the map is.

Nothing here is committed: the page, its data and the hand-kept config all live in `.project-map/dashboard/`, which
`.gitignore` already leaves out. Only the scripts in this folder are part of the project.

## Open it

Double-click `.project-map/dashboard/index.html` (it opens in your browser and reloads itself every minute). If the
facts are more than ten minutes old the page says so: the loop has probably stopped.

## Start and stop the loop

From the project folder:

| What | Command |
|---|---|
| Start it in the background | `node scripts/dashboard/run-loop.mjs --detach` |
| Is it running? | `node scripts/dashboard/run-loop.mjs --status` |
| Stop it | `node scripts/dashboard/run-loop.mjs --stop` (it exits within a few seconds) |
| One refresh now, then exit | `node scripts/dashboard/run-loop.mjs --once` |
| Only the facts and the page | `node scripts/dashboard/collect.mjs` |

The loop stops when the computer restarts; start it again (the AI does this at the start of a session when you use
the dashboard). It writes `loop.pid` and `loop.log` in `.project-map/dashboard/`. Only one loop runs at a time,
on the safe side: a `loop.pid` counts as a running loop while a process with its number exists (a sleeping computer
never makes a live loop look stopped). A `loop.pid` whose process has ended is removed by the next `--status`,
`--stop` or `--detach` ("stale pid file removed"). Each loop exits by itself when `loop.pid` no longer names it.
Node cannot tell, without extra tools, whether a process number was given to another program after a restart, so
`--status` prints the page's age beside "running" and adds "the page is stale" when it is older than three refresh
intervals: if that is after a reboot, delete `.project-map/dashboard/loop.pid`, then `--detach` (nothing takes over
by itself). Each step also runs on its own: `node scripts/dashboard/tokens.mjs` (token
counts; `--rebuild` reads every log again), `node scripts/dashboard/summarize.mjs` (`--force` writes a summary even
when the facts did not change; `--print-facts` prints exactly what the model would be given, and calls nothing).

**First time:** `node scripts/dashboard/collect.mjs --init` creates `.project-map/dashboard/config/` from
`config.example/` (never overwriting a file that is there). The list files start empty; `--keep-examples` keeps the
sample entries instead.

**Check it works:** `node scripts/dashboard/selftest.mjs` builds throwaway repositories in the temp folder and runs
every script against them (no network, no model call). It prints `… passed, 0 failed`.

## What it costs

- The facts, the page and the token counts: nothing (plain code on this computer).
- The summary: one call to a small model through the local Claude Code CLI, at most every 15 minutes and only when
  the facts that matter changed. The call has no tools and no connections, gets only the facts (no code, no file
  contents), and has a hard spend cap (`summaryMaxBudgetUsd`, 0.03 US dollars by default). Each call is logged with
  its token counts in `summary-usage.log`. With no model set, or no Claude Code CLI, there is simply no summary.

## What each panel shows, and where it comes from

| Panel | Source |
|---|---|
| At a glance: **In work now** (plans being worked on, their tasks done, what waits on you) | `config/active.json`, each plan's file, `config/human.json` |
| At a glance: **Remaining** (plans and tasks completed over the current programme) | `config/waves.json` and the plan files |
| At a glance: **All time, history included** (every plan document) | every file in the plans folder |
| At a glance: **Codebase** (lines in total: code and documents, with the tests inside the code) | the files git tracks in this checkout, `config/lines.json` |
| At a glance: **Codebase, by part** (code without tests by part, tests in a grey column; documents by kind) | the same count, grouped as `config/lines.json` says |
| By stage, merged this week, set aside this week | `config/active.json`, git |
| This week (pull requests, commits, tasks, lines changed, tokens) and the chart | git, plan files, `tokens.json` |
| Tokens (counts, cost at list prices, by job) | the local Claude Code session logs (numbers only), `config/prices.json` |
| In plain words | `summary.json`, written by `summarize.mjs` |
| Needs you | `config/human.json` |
| In flight (one card per plan) | `config/active.json`, plan files, progress files, `gh` |
| Runners (CI runs; heavy local test runs) | `gh`; the lock folder in `config/paths.json` |
| Waves | `config/waves.json`, plan files on the main checkout and in worktrees |
| Merged recently (and plan merges per day) | git |
| Not yet live (optional) | `config/deploy.json` |
| Decisions today | `config/rulings.json` |
| Launch list | `docs/operations/things_to_do_at_launch.md` |
| Open defects | `config/defects.json` |

A source that cannot be read shows **not available** and the reason, and the rest of the page still works. GitHub
panels need the `gh` tool signed in to this repository; when GitHub refuses (401/403) no other sign-in is tried.

How plans are counted: a plan file is `NNN_name.md` in `docs/plans/`; its status is the `**Status:**` line and its
tasks are the `- [x]` / `- [ ]` lines of section `## 6.` (lines inside an HTML comment block are examples and are not
counted). A finished plan counts only its ticked tasks (an unticked task of a finished plan was dropped). Superseded
plans are left out. Older plan files without a number count as completed, with every checklist line they have.
`README.md` and `INDEX.md` in the plans folder are not plans. When two files share one number, one decides: the one
whose status is DONE, else the first by name with a status line; its status and its tasks are used together, and the
foot of the page names the duplicate number under "Please check".

A plan listed in `waves.json` with no file on the main checkout is shown as: **on its own branch** when a worktree, a
plans-mirror copy or a git branch with its number (`plan/007_…`) exists; **to be written** when `toBeWritten` lists
it; otherwise **not written yet**. All three count under "Remaining" (as plans with no tasks yet). Under "All time"
(every plan document) a plan on its own branch and a plan to be written count; a plan not written yet does not.

How lines are counted (the two Codebase groups): every file git tracks in this checkout (`git ls-files`) whose
extension is a code or a document extension in `config/lines.json`. Lock files (`pnpm-lock.yaml`, `yarn.lock`,
`go.sum`, …) are left out; data, records, images and fixtures (any other extension, such as `.json`, `.txt`,
`.html`) are not counted. A file with a NUL byte in its first 8 KB is binary and skipped, and so is a file larger
than `maxFileMegabytes` (50 MB); files above 8 MB are read as a stream. Test files (`testPattern`) count in the code
total and in their part's grey column. Links are never followed: a tracked symbolic link or submodule, a path that is
a link on disk, and a file inside a folder that leads outside the repository (a linked folder or a junction) are
skipped and counted with the skipped files.

The count is made once per commit and kept in `lines.cache.json` (with a version number and the lines settings, so
changing either counts again). It is of the tracked files as they were on disk at the first count after each
commit: uncommitted edits made later are not followed until the next commit (the box says so). The first count of a
large repository takes seconds, not minutes; later refreshes reuse it.

A slow pattern could stall the page (a regular expression can take exponential time, and nothing can interrupt it
once it runs), so a changed `testPattern` or `generatedPattern` first runs in a separate worker, with a time limit, on
long test samples and on every tracked file name; only a pattern that finished there is used for the count. The limit
is 2 s plus 1 s per 10,000 tracked files, at most 15 s. A pattern that is invalid or does not finish in time is
replaced by its default, and the Lines in total box says so. The default patterns skip this step. A count that still takes longer than `countBudgetSeconds` (30) stops: the
Codebase boxes say "not available — counting took too long" and the rest of the page is written as usual. A key of
`lines.json` with the wrong type keeps its default, and the box names it ("lines settings partly invalid").

Code by part: a `codeRules` entry wins first (path prefix → group and label); then generated code (`generatedPattern`)
is its own group, a row per generated folder; then each `migrationsDirs` folder is a row of "Migrations"; then each
child of a `workspaceDirs` folder (`apps/web`, `packages/core`, …) is a row of that folder's group; everything else
is a row per top-level folder in "Other code", with files at the root under "Root files". Documents by kind: a
`docRules` entry wins; then the plans folder ("Plans"); then `agentPaths` ("Agent instructions"); then each folder
directly in `docs/` is a row named after it, files at the top of `docs/` are "Top of docs", documents at the root are
"Root documents", and the rest are "Notes beside the code". Each box shows the `maxRows` largest rows; the rest are
summed into one "Other" row. A plan merged in several pull requests (`mergePartPattern`) counts once in "plans merged
this week", on the day of its last part, and only when its plan file says DONE.

## The hand-kept files (`.project-map/dashboard/config/`)

The AI keeps these current (see `CLAUDE.md`, "Project Map"); you can edit them too. Times are ISO dates
(`2026-01-12T09:30:00Z`); a bare date (`2026-01-12`) is a calendar day. Each list file may also be written as
`{ "items": [ … ] }`.

**`active.json`** — one entry per plan being worked on (and plans set aside):
`plan` (number), `title`, `wave` (the wave id), `stage` (one of the stages below, or the set-aside stage),
`stageSince` (when it entered the stage), `branch` (finds its pull request), `pr` (a number, when the branch is not
enough), `worktree` (folder; default: the worktree the pattern names, else the main checkout's copy), `planFile`
(an explicit plan file), `agent` (who works on it now), `progressFile` (a file whose first line is the latest news;
the card shows "quiet" when it is older than `quietAfterMinutes` in a quiet stage), `note`. Set `stage` to `merged`
when the plan merges (or remove the entry).

**`human.json`** — what waits on you: `what`, `kind` (`decision`, `confirmation`, `setting`, `deploy`, …), `since`
(when it started waiting; leave it out for "coming up"), `blocks` (what it holds up), `note`.

**`waves.json`** — the programme in order: `id`, `name`, `plans` (numbers), `toBeWritten` (numbers of plans not yet
drafted), `note`. "Remaining" is computed over every plan listed here.

**`rulings.json`** — decisions by date: `date`, `plan` (optional), and either `text` or `what` (the question) plus
`said` (your answer). The page shows today's, or the latest day's.

**`defects.json`** — problems found in the product: `what`, `kind` (`security`, `data`, `broken feature`; one or a
list), `foundBy`, `fixedBy` (a plan number, a list of them, or words), `state` (`open`, `being fixed`, `fixed`), `note`.

**`usage.json`** — your weekly usage meter, typed in by hand when you look at it: a list of `{ "weeklyPercent": 40,
"enteredAt": "2026-01-14T18:00:00Z" }`. With two readings this week the page estimates the current figure from the
token counts (roughly).

**`paths.json`** — all optional: `locksDir` (a folder whose sub-folders are locks taken by heavy local test runs, each
with a `holder` file), `transcriptsRoot` (Claude Code's projects folder; default `~/.claude/projects`, or
`$CLAUDE_CONFIG_DIR/projects`), `projectPrefix` (read every log folder whose name starts with this, instead of the
repository's own folder and its plan worktrees' folders).

**`prices.json`** (optional, not created by `--init`) — list prices per model family for the cost view, US dollars
per million tokens: `asOf`, and under `families` one entry per family (`Opus`, `Sonnet`, `Haiku`, …) with `pricedAs`,
`input`, `output`, `write5m`, `write1h`, `read`. The example holds placeholder numbers: copy the current prices from
the provider's pricing page.

**`deploy.json`** (optional, not created by `--init`) — adds the "Not yet live" panel: `production.commit` (the
commit production runs), `production.deployedDate`, `production.note`, `notYetLive` (plans merged but not deployed:
`{ plan, title }`), `pausedJobs` (a count), `pausedJobsNote`, `updated`.

**`lines.json`** — how the Codebase groups count; every key is optional and a missing key keeps its default:

| Key | Default | Meaning |
|---|---|---|
| `codeExtensions` | common source, style, script, SQL and config-as-code extensions (`ts`, `py`, `go`, `rs`, `java`, `css`, `sql`, `sh`, `yml`, …) | Counted as code |
| `docExtensions` | `md`, `mdx`, `rst`, `adoc` | Counted as documents |
| `lockFiles` | the usual package-manager lock files | File names never counted |
| `testPattern` | a `__tests__`, `test`, `tests` or `e2e` folder, or `.test.` / `.spec.` in the name | Test code: in the code total and the grey column |
| `workspaceDirs` | `apps`, `packages`, `services`, `libs` | Each child folder is its own row (a missing folder is simply absent) |
| `generatedPattern` | a `generated/` folder or `.generated.` in the name | Shown as its own group |
| `migrationsDirs` | `db/migrations`, `migrations`, `prisma/migrations`, `supabase/migrations` | Each is a row of "Migrations" |
| `agentPaths` | `.claude/`, `.codex/`, `.cursor/`, `AGENTS.md`, `CLAUDE.md`, … | Documents counted as "Agent instructions" |
| `codeRules` | none | `[{ "prefix": "tools/", "group": "Tooling", "label": "Build tools" }]`; wins over the rest |
| `docRules` | none | `[{ "prefix": "docs/adr/", "label": "Decision records" }]`; wins over the rest |
| `maxRows` | 30 | Rows shown per box; the rest are summed into "Other" |
| `maxFileMegabytes` | 50 | Larger files are skipped (the box says how many were skipped) |
| `countBudgetSeconds` | 30 | A count that takes longer stops; the Codebase boxes then say "not available" |

**`settings.json`** — every key is optional; a missing key keeps its default:

| Key | Default | Meaning |
|---|---|---|
| `projectName` | the product name, filled in at install; when empty: the GitHub repository's name, else "This project" | The page title (the folder's name is never shown: it is part of a local path) |
| `defaultBranch` | origin's HEAD, else `main` | The branch merges land on |
| `githubRepo` | read from the `origin` remote | `owner/name` for `gh` |
| `plansDir` | `docs/plans` | Where plan files live |
| `planFilePattern` | `^(\d{3})_.*\.md$` | A numbered plan file; group 1 is its number |
| `ignorePlanFiles` | `["README.md", "INDEX.md"]` | Files in the plans folder that are not plans |
| `worktreePattern` | `{repo}-wt{plan}` | A plan's worktree beside the main checkout (`{repo}` = folder name, `{plan}` = NNN) |
| `plansMirrorDir` | none | A folder with copies of plans that live only on branches |
| `stages` | drafted → design review → revising → waiting for build → building → verifying → full checks → ready → merged | The stage path, in order: names, or objects `{ name, words, what, who, times }` (the last three fill the "what happens at each stage" table) |
| `parkedStage` | `set aside` | The stage of a plan drafted and then set aside; off the path and not counted |
| `quietStages`, `quietAfterMinutes` | `building`, `verifying`; 90 | When a card says "quiet" |
| `weekStartDay` | 1 (Monday) | 0 = Sunday … 6 = Saturday; for example the day your weekly usage resets |
| `launchList` | `docs/operations/things_to_do_at_launch.md` | The launch list file |
| `workflowNames` | none | Plain words for CI workflow names |
| `requiredChecks` | every CI job named "… gate" | The checks a pull request card lists as required |
| `lockNames` | none | Plain words for lock folder names |
| `mergePlanPattern` | none | A pattern on a merge commit's title whose group 1 is the plan number; without it, a merged pull request belongs to the numbered plan files it changed |
| `mergePartPattern` | a bracket just before the title's colon after an id such as `ABC-012` or a plain number (`ABC-012 (2 of 2): …`; not a Conventional Commit scope such as `feat(api):`, nor a version such as `v2 (beta):`), or `(N of M)` / `(part N of M)` anywhere | Marks a merge that is one part of a plan: the plan counts as merged this week only when its plan file says DONE (the marker is removed before `mergePlanPattern` is applied) |
| `summaryModel` | set at install | The small model id for the summary; empty = no summary |
| `summaryMaxBudgetUsd`, `summaryMaxOutputTokens` | 0.03; 4000 | The summary call's spend cap and output limit |
| `collectEverySeconds`, `tokensEveryMinutes`, `summaryEveryMinutes` | 120; 5; 15 | The loop's cadences |

## Privacy

- Nothing leaves this computer except the `gh` calls to GitHub (read-only) and the summary call (the facts only).
- `tokens.mjs` reads the Claude Code session logs for numbers only: it never copies, stores or prints what was said,
  and `tokens.json` holds totals only (no session ids, no file names).
- In `data.json`, the pages and the facts sent to the summary model, the collector removes absolute paths of this
  computer, tokens and keys before writing (within the limits below). The folders it knows (the project, its parent folder,
  the output and config folders, your home and temp folders) are removed in every form they take (with `/` or `\`,
  URL-encoded, as a `file:///` address, any letter case), with the rest of the path after them; any other
  path-looking text (a drive letter, `~/`, `/home/…`, `/Users/…` and other Unix roots, a network share) is removed
  up to its end, spaces included, and shows as "(a local path)".
- What the scrub guarantees: every string that reaches `data.json`, the pages (the embedded data included) or the
  summary facts goes through it, with no exceptions, and once more just before each file is written. A path runs
  across spaces to the next quote, `<`, `>`, `|`, backtick or line end; it stops earlier at a word ending in
  `, ; . ! ? :` only when no later word on that stretch holds a `\` or `/`. So folder names with spaces, commas,
  full stops or apostrophes are removed whole.
- What it does not guarantee: it finds paths by their shape, so a path written without its start (a bare
  `Users\Ann\x` with no drive letter, or a folder name on its own such as "Secret Stuff") is not recognised; a path
  broken over two lines is caught only when the next line starts with a word holding a `\` or `/`; and it may hide
  ordinary text after a path, up to the end of that line when a later word holds a `/` or `\` ("see C:\x. Pick
  this and/or that" loses everything after "see"; "paths: C:\a, C:\b; done" reads "paths: (a local path); done"),
  or a short form such as `a:/b` that looks like a drive. Keep hand-kept notes free of private details you would
  not want on the page.
- The Codebase groups show only relative folder names (as the repository names them) and the labels of your rules;
  both go through the same path removal and HTML escaping as every other text. `lines.cache.json` holds only counts and
  those labels, in the same scrubbed form; it and `data.json` write `<` as `\u003c`, so no raw markup sits in them.
  File contents are read to count line breaks and are never stored or shown; links are never followed.
- Links on the page point only to `https://` addresses; any other address is shown as plain text.

## A copy for your phone (optional)

`node scripts/dashboard/wrap-publish.mjs` writes `.project-map/dashboard/phone.html`: the same page as one file that
fits a phone screen. Putting it online is optional and never automatic: when you ask, the AI publishes it through
whatever publishing connector you have, as a private page that only you can open, and refreshes it only when you ask
again. The page shows your project's plans and decisions, so it must stay owner-only: never make it public or share
its link.
