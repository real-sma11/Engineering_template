# Manifest

## Optional Codex layer

| Source | Destination and purpose |
|---|---|
| CODEX_SETUP.md and enable-codex.mjs | Source kit only. Offline preview, opt-in installation, recovery, version upgrades and deactivation. |
| codex/version.txt | Source version for the lifecycle record. |
| codex/.codex/config.toml, hooks.json, runtime.md | Corresponding project .codex files. Discovery, hook registration and operating guide. |
| codex/.codex/agents/*.toml | Eight native roles beneath .codex/agents. |
| codex/.codex/files.mjs, guard.mjs, session.mjs, skills.mjs, watch.mjs | Corresponding .codex programs for file checks, the guard (shell, patches, MCP tools), startup, refresh and supervision. |
| Filled .claude/skills tree | Generated .agents/skills mirror. Edit originals only. |
| Generated .codex/inventory.json | Project-specific managed paths, canonical hashes, type and adoption metadata. |
| tests/ (tests/README.md: how to run them; tests/fixtures/base-install/: the recorded default install and how to regenerate it) and .github/workflows/ci.yml | Kit-only checks. Outside the installation payload. |
| Top-level docs/ (docs/README.md) | The kit's own engineering records: its plans, gate reports, handoffs, work order, follow-ups and manual checks. Not installed: the same-named files a project receives come from root/docs/. |

Every file in `engineering_template/`, where it ends up, and what it is for. `install.mjs` copies only `root/` into the
project (renaming `dot-claude/` → `.claude/`, `dot-github/` → `.github/`, `CLAUDE.template.md` → `CLAUDE.md`,
`*.template.json` → `*.json`). Everything else stays in the template or is copied by the setup AI as noted.

## Parts

The kit is four parts, described in `components.json`: every file under `root/` belongs to exactly one of them.
`install.mjs` installs the first three unless told otherwise (`--only`, `--skip`), and `--list-components` shows what a
project has.

| Part | Id | Files | Needs |
|---|---|---|---|
| Rules documents | `authority` | `root/docs/authority/` (10 files) | Nothing |
| Claude Code kit | `claude` | Everything else under `root/`, `gitignore.append.txt` included | Rules documents: the kit's, or the owner's own (`--keep-authority <folder>`) |
| Live dashboard | `dashboard` | `root/scripts/dashboard/` (20 files) | Claude Code kit |
| Codex | `codex` | `codex/`, added with `enable-codex.mjs` | Claude Code kit at the current level |

| Template path | Installed path | Purpose |
|---|---|---|
| `components.json` | stays in the template | The parts, what each needs and writes, and how the text files name the owner's own rules documents. Also which files are records and which the setup fills in the kit folder. Read by `install.mjs`, `update.mjs` and the tests |
| `keep_authority/invariant_registry.json`, `keep_authority/registries/*.json` | `<kept folder>/` under the same names, only with `--keep-authority` and only the ones the owner lacks | Empty, signed-off lists that the kit's rules read |
| `keep_authority/invariant_registry.md` | `<kept folder>/invariant_registry.md`, under the same condition | How to read and change the invariant registry |

## Top level

| Template path | Installed path | Purpose |
|---|---|---|
| `README.md` | stays in the template | What the folder is, the five-minute start, the starter map (the text of `infographic.html`), the folder contents |
| `HUMAN_GUIDE.md` | stays in the template | The owner's guide: setup steps, interview, owner-only tasks, daily work |
| `HUMAN_GUIDE.html` | stays in the template | A readable copy of `HUMAN_GUIDE.md` for a browser, linked from `infographic.html` and from `README.md` (through GitHub Pages). The `.md` is the source: after editing it, re-render this file or delete it |
| `AI_SETUP_GUIDE.md` | stays in the template | The setup procedure the AI follows, phase 0–9 |
| `START_PROMPT.md` | stays in the template | The messages the owner pastes to start or resume setup |
| `MANIFEST.md` | stays in the template | This list |
| `LICENSE` | stays in the template | The MIT license the template is published under |
| `.nojekyll` | stays in the template | Empty. Tells GitHub Pages to publish the files as they are, so `infographic.html` opens as a page (the README links it there) |
| `infographic.html` | stays in the template | One-page picture of the roles, the nine setup steps, the authority stack and the loop. `README.md` carries the same text: change both together |
| `grok_implement.md` | stays in the template | Reference only, not used by setup: a comparison of what would have to change for the installed kit to run under Grok instead of Claude Code. Nothing in it has been applied to the kit |
| `grok_implement.html` | stays in the template | A readable copy of `grok_implement.md` for a browser. The `.md` is the source |
| `install.mjs` | stays in the template | Copies `root/` into the project; never overwrites (writes `<name>.new` instead); appends missing `.gitignore` lines; prints an `installer-run:` line for the setup log and refuses a second run of the same parts once that line is there (unless `--force`, which refuses to overwrite a file with uncommitted changes). `--list-components` shows the parts and what a project has; `--only` / `--skip` choose parts; `--keep-authority <folder>` keeps the owner's rules documents; `--show <path>` prints one file as it would be written; `--update` brings an installed project to this version (`update.mjs`) |
| `update.mjs` | stays in the template | The code behind `install.mjs --update [--from <commit>] [--dry-run]`: replaces what the project never changed, merges what it did, writes `<name>.new` where the two disagree, and only names rules documents and records. Never commits. Needs the kit's git history, so it runs from a fresh clone |

## `authority_interview/`

| Template path | Installed path | Purpose |
|---|---|---|
| `QUESTION_BANK.md` | stays in the template | The interview questions in twelve stages, with defaults and the sections each fills |
| `FILLING_PROTOCOL.md` | stays in the template | How the AI runs the interview, writes the documents, reads back and records sign-off |
| `EXISTING_PROJECT_SURVEY.md` | stays in the template | Existing projects: the read-only as-built survey (procedure and output format) that prefills facts and inventories old documents |
| `PRODUCT_BRIEF.md` | stays in the template | The form of the one-page product brief the owner approves early in the interview |
| `CLIENT_QUESTIONNAIRE.md` | stays in the template | The form of a one-page questionnaire for someone else who has the answers |

## `global/`

| Template path | Installed path | Purpose |
|---|---|---|
| `GLOBAL_SETUP.md` | stays in the template | Machine and account checks; branch protection; optional helpers |
| `skills/README.md` | stays in the template | What the per-user skills are and how to install them |
| `skills/codebase-memory/SKILL.md` | copied by the setup AI to `~/.claude/skills/codebase-memory/SKILL.md`, only with the owner's yes and only if its MCP server is installed | Structural code queries through a code knowledge graph |

## `memory_seed/`

Copied by the setup AI (phase 6, with the owner's yes) into Claude Code's memory folder for this project,
`~/.claude/projects/<project-path-slug>/memory/`. `README.md` is not copied.

| Template path | Purpose |
|---|---|
| `README.md` | Where the memory folder is, how to install the seed, the memory file format (stays in the template) |
| `MEMORY.md` | The memory index, one line per file |
| `user_profile.md` | The owner: not an engineer; how to explain and report (filled from the interview) |
| `project_state.md` | Where the project stands; points to the newest handoff; says whether the live dashboard is on (kept current by the orchestrator) |
| `feedback_always_checkpoint.md` | Save as you go: commits, progress files, resume note, handoff |
| `feedback_autonomous_operation.md` | Work autonomously; interrupt the owner only when needed |
| `feedback_decision_briefs.md` | Ask with a mini brief per question, one group at a time |
| `feedback_fix_every_finding.md` | Every review finding is fixed; reject only with proof |
| `feedback_full_gates_every_stage.md` | Full gates after every build stage |
| `feedback_no_bandaids.md` | The real fix, never a stub plus a follow-up |
| `feedback_one_ready_pr.md` | One ready pull request at a time |
| `feedback_parallel_subagents.md` | Parallel builders on disjoint write sets; one verifier |
| `feedback_plan_size_limit.md` | Plans at most 20,000 words and 30 tasks |
| `feedback_review_budget.md` | Review only the next two or three plans; at most two rounds |
| `feedback_usage_is_a_constraint.md` | Usage is the scarce resource; never trade a gate for it |
| `feedback_worktree_hygiene.md` | Own worktree per builder; no git state commands in another's checkout |

## `root/` — copied into the project by `install.mjs`

| Template path | Installed path | Purpose |
|---|---|---|
| `root/CLAUDE.template.md` | `CLAUDE.md` | The project's standing instructions, loaded every session |
| `root/docs/INDEX.md` | `docs/INDEX.md` | Map of every authority and spec document: area, dependencies, risk class |
| `root/docs/authority/README.md` | `docs/authority/README.md` | The five levels, conflict and edit rules, the sign-off log |
| `root/docs/authority/system_constitution.md` | `docs/authority/system_constitution.md` | Level 2: the product contract and its laws |
| `root/docs/authority/architecture.md` | `docs/authority/architecture.md` | Level 3: scope, components, data, providers, environments, release |
| `root/docs/authority/build_sequence.md` | `docs/authority/build_sequence.md` | Level 4: milestones in order and their gates |
| `root/docs/authority/invariant_registry.json` | `docs/authority/invariant_registry.json` | Level 1: machine-checked rules |
| `root/docs/authority/invariant_registry.md` | `docs/authority/invariant_registry.md` | How to read and change the invariant registry |
| `root/docs/authority/glossary.md` | `docs/authority/glossary.md` | One meaning per product term |
| `root/docs/authority/registries/error_codes.json` | `docs/authority/registries/error_codes.json` | Error codes: status, retriable, category, user message |
| `root/docs/authority/registries/bounds.json` | `docs/authority/registries/bounds.json` | Named limits and who may raise them |
| `root/docs/authority/registries/variable_registry_sources.json` | `docs/authority/registries/variable_registry_sources.json` | Where configurable variables may be declared |
| `root/docs/implementation/README.md` | `docs/implementation/README.md` | Level 5: how per-area specs are written |
| `root/docs/plans/README.md` | `docs/plans/README.md` | Plan naming, numbering and lifecycle |
| `root/docs/epics/README.md` | `docs/epics/README.md` | When an effort needs an epic file |
| `root/docs/gate-reports/README.md` | `docs/gate-reports/README.md` | Layout of the per-plan gate and review records |
| `root/docs/handoff/README.md` | `docs/handoff/README.md` | When and how to write a handoff |
| `root/docs/follow_ups.md` | `docs/follow_ups.md` | Decisions the owner still owes |
| `root/docs/manual_smoke_check.md` | `docs/manual_smoke_check.md` | Checks only a human can run |
| `root/docs/operations/cloud_sessions.md` | `docs/operations/cloud_sessions.md` | What the AI does in a cloud session or without the command guard: the protection of the default branch, pull requests with `gh api`, who merges |
| `root/docs/operations/things_to_do_at_launch.md` | `docs/operations/things_to_do_at_launch.md` | What must happen before the first real users |
| `root/docs/plan_sequence.md` | `docs/plan_sequence.md` | The owner-ruled order of plans |
| `root/docs/templates/plan.md` | `docs/templates/plan.md` | Plan file template |
| `root/docs/templates/epic.md` | `docs/templates/epic.md` | Epic template for multi-plan efforts |
| `root/docs/templates/handoff.md` | `docs/templates/handoff.md` | Handoff template |
| `root/docs/templates/decision_brief.md` | `docs/templates/decision_brief.md` | Decision brief template |
| `root/docs/templates/builder_brief.md` | `docs/templates/builder_brief.md` | Brief for a builder agent |
| `root/docs/templates/verifier_brief.md` | `docs/templates/verifier_brief.md` | Brief for the pre-merge verifier |
| `root/docs/templates/review_findings.md` | `docs/templates/review_findings.md` | Findings file for a review round, fix-check or verification |
| `root/docs/templates/gate_report.md` | `docs/templates/gate_report.md` | Per-plan gate record (`gates.md`) |
| `root/dot-claude/settings.template.json` | `.claude/settings.json` | Registers the two hooks: the guard for commands, edits, MCP tools and commands a skill runs while it loads (a call is blocked when the guard cannot run), and the session start; sets `ENG_DEFAULT_BRANCH` and the database settings the drift check reads (`ENG_DB_MIGRATIONS_DIR`, `ENG_DB_SETUP_SCRIPT`, `ENG_DB_REQUIRE_RLS`) |
| `root/dot-claude/hooks/guard-bash.mjs` | `.claude/hooks/guard-bash.mjs` | Blocks commands that lose work or bypass checks; asks the owner before a change of the guard's own files or the authority docs, or refuses it where it cannot ask; `--self-test` |
| `root/dot-claude/hooks/approve-change.mjs` | `.claude/hooks/approve-change.mjs` | Run by the owner alone, with a line typed after `!`: shows a change prepared in `.proposed/`, and makes it when the code it printed follows |
| `root/dot-claude/hooks/session-start.mjs` | `.claude/hooks/session-start.mjs` | Points each new session at the handoff, memory and work order |
| `root/dot-claude/agents/planner.md` | `.claude/agents/planner.md` | Drafts and revises plans |
| `root/dot-claude/agents/design-reviewer.md` | `.claude/agents/design-reviewer.md` | Design lens of a review round |
| `root/dot-claude/agents/reviewer.md` | `.claude/agents/reviewer.md` | Security / authority / tests lens, fix-checks, pre-merge verifier |
| `root/dot-claude/agents/implementer.md` | `.claude/agents/implementer.md` | Cheaper-tier builder for well-specified non-core tasks, one attempt |
| `root/dot-claude/agents/integrator.md` | `.claude/agents/integrator.md` | Strongest-tier builder: Class A, security, cross-package, retries |
| `root/dot-claude/agents/fixer.md` | `.claude/agents/fixer.md` | Closes confirmed findings; plan close-out |
| `root/dot-claude/agents/mechanic.md` | `.claude/agents/mechanic.md` | Applies decided edits; runs fixed commands |
| `root/dot-claude/agents/project-map.md` | `.claude/agents/project-map.md` | Draws the status page `.project-map/index.html` |
| `root/dot-claude/skills/README.md` | `.claude/skills/README.md` | Skills index: when to load which, per role |
| `root/dot-claude/skills/orchestrator/SKILL.md` | `.claude/skills/orchestrator/SKILL.md` | Running a session: delegate, verify, merge, report |
| `root/dot-claude/skills/change-control/SKILL.md` | `.claude/skills/change-control/SKILL.md` | Risk class, numbering, branch and PR law, sign-offs, records |
| `root/dot-claude/skills/feature/SKILL.md` | `.claude/skills/feature/SKILL.md` | `/feature`: guided questions that turn the owner's idea into an approved note and a plan |
| `root/dot-claude/skills/update-ekit/SKILL.md` | `.claude/skills/update-ekit/SKILL.md` | `/update-ekit`: fetches the newest kit and follows its update steps, up to a pull request the owner approves |
| `root/dot-claude/skills/plan-authoring/SKILL.md` | `.claude/skills/plan-authoring/SKILL.md` | Writing a plan to the format |
| `root/dot-claude/skills/spec-extraction/SKILL.md` | `.claude/skills/spec-extraction/SKILL.md` | Turning a spec into design and tasks |
| `root/dot-claude/skills/design-review/SKILL.md` | `.claude/skills/design-review/SKILL.md` | Running a design-review round |
| `root/dot-claude/skills/build-stage/SKILL.md` | `.claude/skills/build-stage/SKILL.md` | Building one stage in a worktree, tests first |
| `root/dot-claude/skills/pre-merge-verifier/SKILL.md` | `.claude/skills/pre-merge-verifier/SKILL.md` | Adversarial verification before merge |
| `root/dot-claude/skills/milestone-gate/SKILL.md` | `.claude/skills/milestone-gate/SKILL.md` | Proving a plan done before ready |
| `root/dot-claude/skills/drift-check/SKILL.md` | `.claude/skills/drift-check/SKILL.md` | Running and extending the drift check |
| `root/dot-claude/skills/decision-briefs/SKILL.md` | `.claude/skills/decision-briefs/SKILL.md` | Asking the owner and recording rulings |
| `root/dot-claude/skills/handoff/SKILL.md` | `.claude/skills/handoff/SKILL.md` | Writing the state for the next session |
| `root/dot-claude/skills/debugging-playbook/SKILL.md` | `.claude/skills/debugging-playbook/SKILL.md` | Triage of failing tests, CI runs, production symptoms |
| `root/dot-claude/skills/validation-and-qa/SKILL.md` | `.claude/skills/validation-and-qa/SKILL.md` | Which tests prove a change; what counts as evidence |
| `root/dot-claude/skills/invariants/SKILL.md` | `.claude/skills/invariants/SKILL.md` | Adding, citing and enforcing invariants |
| `root/dot-claude/skills/migration-authoring/SKILL.md` | `.claude/skills/migration-authoring/SKILL.md` | Database migrations, four steps; the consolidated, idempotent setup script CI builds its test database from |
| `root/dot-claude/skills/pr-diagram/SKILL.md` | `.claude/skills/pr-diagram/SKILL.md` | A diagram in every pull request body |
| `root/dot-github/workflows/ci.yml` | `.github/workflows/ci.yml` | `Drift Check`, `Build and Test` (lint included), `Integration Tests` (the test database built twice from the setup script), and the `CI gate` job that requires every job and is red on skipped runs |
| `root/dot-github/pull_request_template.md` | `.github/pull_request_template.md` | Pull request body shape |
| `root/scripts/eng/plan-lint.mjs` | `scripts/eng/plan-lint.mjs` | Checks plan files against the format; warns about task boxes it cannot read |
| `root/scripts/eng/next-plan-number.mjs` | `scripts/eng/next-plan-number.mjs` | Prints the next plan or handoff number across this checkout, every branch, every worktree and the names of `plan/NNN_*` (or `handoff/NNN_*`) branches (`--kind handoff`, `--explain`; run `git fetch --prune` first) |
| `root/scripts/eng/closeout-guard.mjs` | `scripts/eng/closeout-guard.mjs` | `--may-ready-or-merge <N>`: one ready PR, up to date, its plan closed and checked at its latest code, a complete green CI run of that code; `--plan-closed <commit>`: the part about the plan alone, with git only (a step in `ci.yml` runs it); `--may-push <dir>`: not on the default branch, clean tree |
| `root/scripts/eng/drift-check.mjs` | `scripts/eng/drift-check.mjs` | Documents-agree-with-code checks (thirteen, including the kit files against the kit record, leaked keys in only well-known key formats, every CI job under the gate, the setup script mirroring the migrations, row-level security on every table); `--strict` after setup; `--only <check>` runs one |
| `root/scripts/dashboard/collect.mjs` | `scripts/dashboard/collect.mjs` | Collects the facts (plan files, git, `gh`, the hand-kept config) and writes the live dashboard `.project-map/dashboard/index.html`, `publish.html` and `data.json`; `--init` creates the config folder from `config.example/`; `--repo` / `--out` / `--config` |
| `root/scripts/dashboard/common.mjs` | `scripts/dashboard/common.mjs` | Shared by the dashboard scripts: options, folders, settings and their defaults, running a command, finding the Claude Code CLI |
| `root/scripts/dashboard/tokens.mjs` | `scripts/dashboard/tokens.mjs` | Token counts from the local Claude Code session logs of this project and its plan worktrees (numbers only; never message text) |
| `root/scripts/dashboard/summarize.mjs` | `scripts/dashboard/summarize.mjs` | The plain-words summary by a small model (`summaryModel`) through the local Claude Code CLI: no tools, facts only, a spend cap, only when the facts changed |
| `root/scripts/dashboard/facts-hash.mjs` | `scripts/dashboard/facts-hash.mjs` | The one definition of the facts that decide whether a new summary is needed |
| `root/scripts/dashboard/run-loop.mjs` | `scripts/dashboard/run-loop.mjs` | The refresh loop: facts every 2 minutes, tokens every 5, summary every 15; `--detach`, `--stop`, `--status`, `--once`; one loop at a time |
| `root/scripts/dashboard/wrap-publish.mjs` | `scripts/dashboard/wrap-publish.mjs` | Wraps `publish.html` as one phone-sized page (`phone.html`) for an optional owner-only private copy; publishes nothing itself |
| `root/scripts/dashboard/selftest.mjs` | `scripts/dashboard/selftest.mjs` | Proves the dashboard works in any repository: builds throwaway repositories in the temp folder and checks every script (no network, no model call) |
| `root/scripts/dashboard/README.md` | `scripts/dashboard/README.md` | What the dashboard shows, how to start and stop it, what it costs, every config file and setting |
| `root/scripts/dashboard/config.example/settings.json` | `scripts/dashboard/config.example/settings.json` | Example settings (stages, plan files, week start, summary model `{{MODEL_CHEAP}}`); copied to `.project-map/dashboard/config/` by `--init` |
| `root/scripts/dashboard/config.example/lines.json` | `scripts/dashboard/config.example/lines.json` | How the Codebase groups count lines: code and document extensions, lock files, tests, workspace folders, generated code, migrations, rules, the row cap; copied by `--init` |
| `root/scripts/dashboard/config.example/paths.json` | `scripts/dashboard/config.example/paths.json` | Example optional paths (lock folder, Claude Code projects folder); copied by `--init` |
| `root/scripts/dashboard/config.example/active.json` | `scripts/dashboard/config.example/active.json` | Example plan card (plans being worked on and their stage); copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/human.json` | `scripts/dashboard/config.example/human.json` | Example of what waits on the owner; copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/waves.json` | `scripts/dashboard/config.example/waves.json` | Example programme waves; copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/rulings.json` | `scripts/dashboard/config.example/rulings.json` | Example decisions by date; copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/defects.json` | `scripts/dashboard/config.example/defects.json` | Example defect; copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/usage.json` | `scripts/dashboard/config.example/usage.json` | Example weekly usage reading; copied by `--init` as an empty list |
| `root/scripts/dashboard/config.example/prices.json` | `scripts/dashboard/config.example/prices.json` | Example price list for the cost view (placeholder numbers); optional, not copied by `--init` |
| `root/scripts/dashboard/config.example/deploy.json` | `scripts/dashboard/config.example/deploy.json` | Example of what is merged but not yet live; optional, not copied by `--init` |
| `root/gitignore.append.txt` | not copied: its lines are appended to `.gitignore` | Lines `install.mjs` adds to the project's `.gitignore` when missing (`.claude/settings.local.json`, `.project-map/` — which also keeps the live dashboard's page, data and config out of git —, `.proposed/` and `engineering_template/`) |

## Files the setup creates (not in the template)

| Path | Written in | Purpose |
|---|---|---|
| `docs/gate-reports/authority-setup/setup_log.md` | phase 0 onward | Setup progress, token values, decisions; read on resume |
| `docs/gate-reports/authority-setup/kit_record.json` | phase 5, by `install.mjs`; again by each `--update` | Which kit version each part came from, and a digest of each kit file as installed. Committed, never edited; read by `--update` and the drift check |
| `docs/gate-reports/authority-setup/interview_record.md` | phase 3 | Every question and answer; the audit trail of the sign-off |
| `docs/gate-reports/authority-setup/product_brief.md` | phase 3 | The one-page product brief the owner approved, unless it was skipped |
| `docs/gate-reports/authority-setup/as_built_survey.md` | phase 2 (existing projects) | What the code does, the rules it enforces, the documents inventory, contradictions |
| `docs/gate-reports/authority-setup/conformance_gaps.md` | phase 4 (existing projects) | Where the code differs from the signed law; each gap's ruling (plan or law change) |
| `docs/archive/` | phase 5 (existing projects) | Every earlier document adopted, merged or archived during setup (the signed kit document replaces it), each with a first line saying where it went |
| `docs/plan_sequence.md` (filled) | phase 8, before the setup pull request merges | The ruled work order |
| `docs/handoff/001_after_setup.md` | phase 8, before the setup pull request merges (merges with it) | State after setup; named by memory's `project_state.md` |
| `docs/plans/001_<name>.md`, `docs/gate-reports/plan-001/` | phase 8, after the merge, in the plan 001 worktree | The first plan and its review records |
| `.project-map/dashboard/` | phase 9, only with the owner's yes (`collect.mjs --init`) | The live dashboard's page, data, logs and hand-kept `config/`; gitignored, never committed |
| `docs/handoff/002_<name>.md` | phase 9, in the plan 001 worktree (rides plan 001's pull request) | State for the first normal session |

## Conventions: markers and blocks

| Marker | Meaning | Where it appears | When it must be gone |
|---|---|---|---|
| `[NEEDS CLARIFICATION: …]` | An open question in a plan or spec | Plans, specs, authority documents (LATER questions only) | Before the plan that depends on it is IN PROGRESS |
| `[PROVISIONAL: …]` | A default the owner accepted in the interview; also listed in `docs/follow_ups.md` | Authority documents | Revisited before the milestone or launch it names |
| `[PROPOSED: …]` | A new registry item proposed in a spec, awaiting the owner | Implementation specs | When the owner rules |
| `<!-- FILL: … -->`, `<!-- OPTIONAL. FILL … -->` | An unfilled authority section (an optional one is written or replaced by "Not applicable — <reason>") | Authority shells and the authority README's sign-off row | At sign-off |
| `<!-- SETUP: … -->` | A block of `CLAUDE.md` the setup AI fills | `CLAUDE.md` (also `SETUP` notes in `ci.yml` and the agent files) | End of install (phase 5) |
| `{{TOKEN}}` | A placeholder value, including `{{MODEL_STRONG}}` / `{{MODEL_CHEAP}}` (model ids, recorded in phase 1) | Everywhere in the template | End of install, except tokens in `docs/templates/` (filled each time a template is used) |
