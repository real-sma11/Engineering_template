# Skills index — {{PROJECT_NAME}}

A skill is a step-by-step protocol for one kind of work. Each lives at `.claude/skills/<name>/SKILL.md` and is
loaded with the Skill tool by its bare name (for example `orchestrator`).

## How skills load (nothing loads by itself)

A skill enters an agent's context in exactly two ways:

1. **Its description matches the task.** The `description` field in each skill's frontmatter is the trigger
   contract: it says when to load the skill, when not to, and which sibling to use instead. The agent reads the
   descriptions and loads the one that fits.
2. **It is named.** `CLAUDE.md`, an agent definition in `.claude/agents/`, or a delegation brief says "load
   `build-stage` and `validation-and-qa`". A named skill is mandatory for that task.

No hook loads a skill at session start, and no skill loads another. If a brief forgets to name a skill the task
needs, the agent still loads it by description. When in doubt, load it: reading a skill costs little; re-deriving
its protocol from scratch costs a lot and usually misses a lesson.

## The skills

| Skill | Load when | Do not load for |
|---|---|---|
| `orchestrator` | You are the main session: starting up, picking the next plan, delegating, verifying stages, closing out, merging, keeping the owner informed | Doing a build task yourself (`build-stage`) |
| `change-control` | Before any change: risk class, plan number, branch / draft PR / squash merge, required CI checks, what needs the owner's sign-off, follow-ups and manual checks | Writing the plan body (`plan-authoring`) |
| `feature` | The owner wants something new in the product (`/feature`): guided questions, a check against the authority documents, a note they approve, a plan | A defect (`debugging-playbook`); a feature already in a plan |
| `update-ekit` | The owner wants the newest version of the engineering kit (`/update-ekit`): the kit's address, a look first, then the newest kit's own update steps, up to a pull request that waits for the owner's yes | The product's own packages (`change-control`) |
| `plan-authoring` | Writing or revising a plan file to the format: evidence, current state, design, tasks with checkable acceptance, markers, size limit, splitting | The rules for numbering and merging (`change-control`) |
| `spec-extraction` | Turning an implementation spec into a plan's design and task list (the seven categories); full-file reading of governing documents | Writing the plan's other sections (`plan-authoring`) |
| `design-review` | Running a design-review round on a plan: the two lenses, what a finding is, the fix pass, the fix-check, the round budget | Reviewing finished code (`pre-merge-verifier`) |
| `build-stage` | You are a builder agent doing one stage of a plan in your own worktree | Coordinating several stages (`orchestrator`) |
| `pre-merge-verifier` | You are the adversarial verifier of a finished change before it merges | Reviewing a plan before code exists (`design-review`) |
| `milestone-gate` | A plan's last task: proving it is done before the PR is marked ready | Which tests a change needs (`validation-and-qa`) |
| `drift-check` | The drift check failed, or you are adding a registry, a rule or a new check to it | Triage of a failing test (`debugging-playbook`) |
| `decision-briefs` | A question only the owner can answer: how to ask, how to record the answer | Engineering choices you can settle from the specs (just decide) |
| `handoff` | Writing the state for the next session (end of session, usage near its limit, a long pause) | The running resume log during a session (`orchestrator`) |
| `debugging-playbook` | A test, build or CI run fails and you need to know why: this change, a flake, or the environment | Choosing which tests prove a change (`validation-and-qa`) |
| `validation-and-qa` | Deciding which test lanes prove a change, what counts as evidence, CI gates vs non-gates, flaky tests | Decoding one drift-check failure (`drift-check`) |
| `invariants` | Adding, citing, moving or testing an invariant or any code that enforces one | Whether a new invariant is allowed at all (`change-control`: owner ruling) |
| `migration-authoring` | Creating or changing a database migration | Plan-level risk and sign-off (`change-control`) |
| `pr-diagram` | Opening a pull request: every PR description carries a small diagram of the change | Architecture documents (`docs/authority/architecture.md`) |

## Which skills each role loads first

The agent files in `.claude/agents/` name the same skills; the model tiers match the roles table in `CLAUDE.md`
({{MODEL_STRONG}} = strongest model, {{MODEL_CHEAP}} = cheaper model).

| Role (agent file) | Model tier | Always | Also, when |
|---|---|---|---|
| Orchestrator (main session) | {{MODEL_STRONG}} | `orchestrator`, `change-control` | `decision-briefs` (asking the owner), `feature` (the owner wants something new), `update-ekit` (the owner wants the newest kit), `handoff` (session end), `milestone-gate` (close-out), `drift-check`, `debugging-playbook` |
| `planner` | {{MODEL_STRONG}} | `change-control`, `plan-authoring` | `spec-extraction` (the plan builds from a spec) |
| `design-reviewer` | {{MODEL_STRONG}} | `design-review`, `validation-and-qa`, `debugging-playbook` | `invariants` (the plan touches one) |
| `reviewer` — design-review lens | {{MODEL_STRONG}} | `design-review`, `validation-and-qa`, `debugging-playbook` | `invariants` |
| `reviewer` — fix-check | {{MODEL_STRONG}} | `validation-and-qa`, `debugging-playbook` | `design-review` (plan fixes) or `pre-merge-verifier` (code fixes) |
| `reviewer` — pre-merge verifier | {{MODEL_STRONG}} | `pre-merge-verifier`, `validation-and-qa`, `debugging-playbook` | domain skills the brief names |
| `implementer` | {{MODEL_CHEAP}} | `build-stage`, `validation-and-qa` | the domain skills the brief names (`migration-authoring`, `invariants`, …) |
| `integrator` | {{MODEL_STRONG}} | `build-stage`, `validation-and-qa`, `debugging-playbook` | `invariants` and `change-control` (Class A); domain skills the brief names |
| `fixer` | {{MODEL_STRONG}} | `build-stage`, `validation-and-qa` | `debugging-playbook` (a defect in the code), `milestone-gate` (close-out) |
| `mechanic` | {{MODEL_STRONG}} | the skill the brief names, if any | — |
| `project-map` | {{MODEL_STRONG}} | none | — |

## Adding a skill

1. Create `.claude/skills/<name>/SKILL.md` with frontmatter `name` and `description`. Write the description as a
   trigger contract: "Load when …. Do NOT load for … (use `<sibling>`)."
2. Body: numbered steps, exact commands, a checklist, and a "Common mistakes" section drawn from real incidents.
3. Add a row to the table above, and name the skill in `CLAUDE.md` or in the agent files that must load it.
4. Keep one home per fact: when two skills need the same rule, one owns it and the other points to it.
