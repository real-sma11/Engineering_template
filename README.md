# Engineering template

**Experimental local Codex support.** The default install remains Claude Code. For Codex CLI or Codex Desktop start with [Codex setup](CODEX_SETUP.md). It explains the optional second step, shared memory, upgrades and independent qualification. Review the [live test matrix](docs/manual_smoke_check.md) before relying on automated operation.

A starter kit that sets up a software project so that one owner and an AI orchestrator can build it safely: written
law the AI cannot change, a fixed loop every piece of work goes through (plan, review, build, verify, merge), and
records that survive between sessions. It works for a new, empty project and for a project that already has code.

## Who it is for

- **The owner** — the person who decides what the product does. You do not need to be an engineer. You answer
  questions in plain language, set passwords and dashboard settings, and approve. Read `HUMAN_GUIDE.md`.
- **The setup AI** — a Claude Code session that interviews the owner, writes the project's law, installs the kit and
  proves it works. It follows `AI_SETUP_GUIDE.md`.

## Five-minute start

1. Install what `global/GLOBAL_SETUP.md` lists if you do not have it yet: git, the GitHub CLI, Node.js, Claude Code.
   (The AI checks each one and tells you what is missing; it never installs anything itself.) If the project is not
   on GitHub yet, decide public or private, create the empty repository on github.com, then a token for it, as
   `HUMAN_GUIDE.md` section 3 says. You can also do this when the AI asks, in its first phase.
2. Copy this whole folder to the root of your project and name it `engineering_template/`. The project root is the
   folder that holds (or will hold) your code.
3. Open a terminal in the project root and start Claude Code there.
4. Open `START_PROMPT.md`, copy the text in the first box, and paste it as your first message.
5. Answer the questions. The AI asks at most four at a time, each with options and a recommendation.

If the session stops before setup is finished (a usage limit, a closed window), start Claude Code again in the same
folder and paste the second box from `START_PROMPT.md`. Progress is saved in
`docs/gate-reports/authority-setup/setup_log.md`.

**You do not have to install everything.** Keep the rules documents you already have
(`node engineering_template/install.mjs --keep-authority <folder>`), leave a part out (`--only`, `--skip`), or add one
later: `node engineering_template/install.mjs --list-components` shows the four parts and what your project has.
`HUMAN_GUIDE.md` section 15 has the examples.

**Getting a newer version later.** Type `/update-ekit` (in Codex `$update-ekit`). A project from before that command
needs one sentence the first time: `HUMAN_GUIDE.md` section 15 has it. The AI fetches a fresh copy of the kit and runs
`node <kit>/install.mjs --update --dry-run` to show what would change, then the same without `--dry-run`. Your own
changes are kept. Where your text and the kit's disagree, your file stays as it is and the AI settles the proposal, a file ending in `.new`, beside it. Your
rules documents are never touched, and the result is a pull request that is merged only after your yes.

**In Claude Desktop, or in the cloud.** The kit is written for Claude Code in a terminal. `HUMAN_GUIDE.md` section 16 says
what changes in the Claude app and in Claude Duet. Begin a task in the cloud with this sentence (not tried yet):
`Read CLAUDE.md and docs/operations/cloud_sessions.md in the repository first, and follow them.`

## When setup is finished

The setup ends with its own pull request merged (carrying the ruled work order and the first handoff), then plan 001
drafted and reviewed on its own branch, with a second handoff that rides plan 001's pull request. After that the
project no longer needs this folder: everything it installs lives in `CLAUDE.md`, `docs/`, `.claude/`, `.github/`,
`scripts/eng/` and the AI's memory. The setup AI offers to delete `engineering_template/`. A later
update or an added part uses a fresh copy of the kit instead. The folder is never committed to the project's repository.

## Start a new project on an AI-run engineering process

*Engineering template · starter map*

One owner who decides product questions. One AI orchestrator that plans, delegates, checks and merges. Written law the
AI cannot change, and a fixed loop every piece of work goes through. The sections below show the setup, the documents
and the loop.

### 1. Who does what

**Owner (you): decides, never reads code**

- Answers the setup interview
- Rules on product questions from short briefs
- Sets secrets, branch protection, dashboards
- Deploys

**Orchestrator (main AI session): runs the loop**

- Writes briefs, starts agents, checks their work
- Re-runs every gate itself
- Opens, readies and merges pull requests
- Records rulings, state and handoffs

**Agents (sub-sessions): one job each**

- **planner** drafts and revises plans
- **design-reviewer**, **reviewer** try to refute
- **implementer**, **integrator** build
- **fixer**, **mechanic**, **project-map**

### 2. Setup in nine steps

Steps marked **Owner** need the owner. The AI does the others from `AI_SETUP_GUIDE.md`.

| Step | Who | What happens | Where |
|---|---|---|---|
| 1. Check the machine and accounts | **Owner** | git, Node, Claude Code. You create the empty GitHub repository and a token for it, then sign the GitHub CLI in. | `global/GLOBAL_SETUP.md` |
| 2. Drop the folder in, paste the start prompt | **Owner** | Put `engineering_template/` at the project root and give the AI the text in `START_PROMPT.md`. | `START_PROMPT.md` |
| 3. The AI reads what exists | AI | Code, stack and CI. In an existing project it also surveys the rules the code already enforces and your old documents, so it confirms what it found instead of asking. | `authority_interview/` |
| 4. Interview: fill the authority documents | **Owner** | Batches of up to four plain questions, each with options and a recommendation. An old document is adopted (its text carried in word for word), merged or archived, by your choice. You always sign the new document, and the original is kept in `docs/archive/`. | `QUESTION_BANK.md` |
| 5. Read-back and sign-off | **Owner** | The AI summarises each document in plain language. You confirm. From here they are read-only law, and any gap between them and existing code becomes an early plan. | `FILLING_PROTOCOL.md` |
| 6. Install the operating system | AI | `node engineering_template/install.mjs`, then fill the project's placeholders. The installer never overwrites a file you already have. It can also install only some parts, or keep the rules documents you have. | `CLAUDE.md` · `.claude/` · `scripts/eng/` · `docs/` |
| 7. Seed memory and global skills | AI | Standing rules the AI keeps between sessions; optional helper skills per user. | `memory_seed/` · `global/skills/` |
| 8. Protect the default branch | **Owner** | Pull requests only, required checks: drift check and the CI gate. Free for a public repository; a private one needs a paid GitHub plan. | GitHub settings (owner) |
| 9. Rule the work order, draft plan 001 | AI | The work order merges with the setup itself. Plan 001 is drafted next, and the loop starts. | `docs/plan_sequence.md` · `docs/plans/` |

### 3. The authority stack

Highest wins. Code that conflicts with a higher level stops and is flagged; the AI never resolves it and never edits
these without your ruling.

| Level | Document | What it holds | What you are asked |
|---|---|---|---|
| 1 | **Invariant registry**<br>`docs/authority/invariant_registry.json` | Rules a machine can check. Each has an id, where it is enforced and how it is tested. | What must never happen, even once? What would make you take the product offline? Who must never see whose data? |
| 2 | **System constitution**<br>`docs/authority/system_constitution.md` | The product contract and its laws: data, roles, how state may change, what AI features may do. | What is the one promise to users? Who owns the data and what happens when they leave? Who may do what? What may the product never do without a person confirming? |
| 3 | **Architecture**<br>`docs/authority/architecture.md` | Scope, components, data, interfaces, providers behind interfaces, performance targets. | What is in and out of scope for version one? Where does it run? Which outside services does it depend on? How fast must it feel, for how many people? |
| 4 | **Build sequence**<br>`docs/authority/build_sequence.md` | Order of work and what each milestone must prove. Grants no scope. | What must exist before the first real user? What can wait? What depends on what? |
| 5 | **Implementation specs and registries**<br>`docs/implementation/` · `docs/authority/registries/` | Per-area blueprints; error codes, limits and configurable variables as JSON that code imports. | Which numbers are hard limits, and who may raise them? The AI writes the rest per area as plans need it; you confirm the product-facing parts. |

### 4. The loop every piece of work goes through

The five reviews are numbered in the Review column. A task is ticked only when its acceptance check passes.

| Order | Step | Review | What happens |
|---|---|---|---|
| 1 | Plan | | Numbered file, fixed format, at most 20,000 words and 30 tasks. Open questions are written as markers. |
| 2 | Design review | Review 1 | Two reviewers side by side: design, and security · authority · tests. At most two rounds. |
| 3 | Check of the fixes | Review 2 | After every revision: each finding closed, nothing new broken. |
| 4 | Build in stages | | Own worktree, tests first, full gates after every stage. |
| 5 | Stage check | Review 3 | The orchestrator re-runs build, tests and drift check itself. |
| 6 | Pre-merge verifier | Review 4 | A different agent, own clone, breaks the code to prove the tests catch it. |
| 7 | Draft pull request + CI | | Diagram in the description. The full CI runs on the draft's final code commit; then the records are written and it is marked ready. One ready pull request at a time. |
| 8 | Acceptance review | Review 5 · optional | User-visible behaviour judged against a written record. |
| 9 | Squash merge + records | | Gate report, follow-ups, manual checks, launch list, memory, handoff. |

### 5. What the kit installs

| Where | What | Why it has to be there |
|---|---|---|
| `CLAUDE.md` | The project's standing instructions | Loaded every session: the authority stack, plan format, roles, git workflow, forbidden patterns |
| `docs/authority/` | Constitution, architecture, build sequence, invariant registry, registries, glossary | The law the AI works under and cannot change |
| `.claude/agents/` | Eight role files | Each agent's job, tools, model tier and hard rules |
| `.claude/skills/` | Eighteen step-by-step protocols | Orchestration, change control, new features, kit updates, plan authoring, design review, build stage, verifier, gates, briefs, handoff |
| `.claude/hooks/` + `settings.json` | A command guard and a session-start reminder | A backstop that blocks the best-known commands that lose work, and asks the owner before the AI changes the guard's own files or the authority docs (or refuses, where it cannot ask). It points a new session at the handoff. It is not a guarantee. |
| `scripts/eng/` | Plan lint, next plan number, close-out guard, drift check | Rules enforced by a script instead of remembered: plan format, every test in CI, the database setup script matching the migrations, access rules on every table |
| `.github/workflows/ci.yml` | Drift check, build and test, integration tests on a database built from the setup script, a gate job | Every kind of test runs before a merge; a skipped job can never show green |
| `docs/templates/` and shells | Plan, brief, findings, gate report, handoff; follow-ups, manual checks, launch list, plan sequence | Every record has one place and one shape |
| AI memory (per user) | Standing rules and rulings, one fact per file | Decisions survive between sessions |

### 6. Rules that keep it safe

- The AI never invents a rule, raises a limit or edits an authority document on its own. The command guard asks the owner
  on screen before such an edit.
- Every finding from a review is fixed. Nothing is waved through as "minor".
- The builder never checks its own work: a different agent does.
- Tests are written first and shown failing for the stated reason. A run that tested nothing is a failure, and every
  kind of test runs in CI before a merge.
- Every database change is also written into one setup script that builds the database from nothing; CI builds its
  test database from it, twice.
- Agents build in their own worktree, never in the main checkout.
- One pull request is ready at a time; CI runs on the draft's final code commit before it is marked ready.
- A failed check is diagnosed and recorded. It is never re-run just to get a green.
- Questions for the owner come as short briefs: context, options, a recommendation.
- Every ruling and every defect found is written down the same day.
- Secrets, production data and deployments stay with the owner.

### 7. Where to go next

- **Owner:** [the owner's guide](https://real-sma11.github.io/Engineering_template/HUMAN_GUIDE.html) — what you will
  be asked, what you must set yourself, and how to read the AI's reports.
- **AI:** [`AI_SETUP_GUIDE.md`](AI_SETUP_GUIDE.md) — the setup procedure, phase by phase, with the checks that prove
  each phase is done.
- **Everyone:** [the infographic](https://real-sma11.github.io/Engineering_template/infographic.html) — this starter
  map as one illustrated page.

The details are in the two guides.

## The live dashboard

An optional page that shows where the project stands: the plans being worked on and the stage each is in, how many
tasks are done, what is waiting on you, this week's merges and commits, the pull requests and CI runs, the launch list,
the open defects, token use, how many lines of code and documents the project has (by part), and a few lines in
plain words. Open `.project-map/dashboard/index.html` in a browser.

- **Start it:** `node scripts/dashboard/run-loop.mjs --detach` (the AI does this when you want it). **Stop it:**
  `node scripts/dashboard/run-loop.mjs --stop`. It stops when the computer restarts.
- **Cost:** the facts are gathered by plain code every two minutes. Only the plain-words summary uses a small model,
  at most every 15 minutes and only when the facts changed.
- **Difference from the project map:** the `project-map` agent draws a detailed map at milestones; the dashboard is
  a live status board kept fresh by a script. Each links to the other.

Details: `root/scripts/dashboard/README.md` (installed as `scripts/dashboard/README.md`).

## What is in the folder

| Folder or file | What it is | Installed where |
|---|---|---|
| `README.md`, `HUMAN_GUIDE.md`, `AI_SETUP_GUIDE.md`, `START_PROMPT.md`, `MANIFEST.md` | The guides and the file list | Stay in this folder |
| `infographic.html` | A one-page picture of the model and the nine setup steps (open it in a browser; the same content is in this README) | Stays in this folder |
| `grok_implement.md` (+ `.html`) | Reference only: what would change to run the kit under Grok instead of Claude Code. Setup does not use it | Stays in this folder |
| `authority_interview/` | The question bank, the protocol the AI uses to interview the owner, the forms for the product brief and a client questionnaire, and the survey that scans an existing project to prefill facts and sort its old documents | Stays in this folder |
| `install.mjs` | The installer: copies `root/`, or chosen parts of it, into the project, never overwriting the owner's files | Stays in this folder |
| `update.mjs` | The update: `install.mjs --update` brings a project to this version of the kit and keeps the project's own changes | Stays in this folder |
| `components.json`, `keep_authority/` | The four parts as data, and the empty lists the kit adds beside rules documents the owner keeps | Stay in this folder; an added list goes into the kept folder |
| `root/CLAUDE.template.md` | The project's standing instructions for the AI | `CLAUDE.md` at the project root |
| `root/docs/` | The authority documents (the law), templates and record files | `docs/` |
| `root/dot-claude/` | Agent roles, skills (step-by-step protocols), hooks and settings | `.claude/` |
| `root/dot-github/` | The CI workflow and the pull request template | `.github/` |
| `root/scripts/eng/` | Plan lint, next plan number, close-out guard, drift check | `scripts/eng/` |
| `root/scripts/dashboard/` | The live dashboard: the collector, the refresh loop, the token counter, the summary step, example config and a self-test | `scripts/dashboard/` |
| `root/gitignore.append.txt` | Lines the project's `.gitignore` must contain | Appended to `.gitignore` by `install.mjs` (only the missing lines) |
| `memory_seed/` | Standing rules for the AI's file memory | Copied by the setup AI into Claude Code's memory folder for this project |
| `global/` | Machine and account checks; optional per-user skills | Skills copied by the setup AI to `~/.claude/skills/`, only with the owner's yes |

`MANIFEST.md` lists every file with its installed path and purpose.

## License

MIT. See `LICENSE`.
