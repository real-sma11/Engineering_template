<!--
BUILDER BRIEF TEMPLATE. The message the orchestrator sends to a builder agent for one build stage. Fill every
section; a builder given less guesses. Pick the agent by tier: `implementer` (cheaper model) only for well-specified
non-core tasks outside a Class A plan, one attempt, hand-over checked; `integrator` (strongest model) for Class A,
security, cross-package work, conflict resolution and any retry of a failed implementer attempt.
The brief names files and sections to read so the builder does not re-read whole trees.
-->

You are the **<implementer | integrator>** building Plan NNN, stage <k> of <n>: <one line of what this stage does>.

## Load first
- Skills: `build-stage`, `validation-and-qa`<, `invariants` if any enforcement code is touched><, `migration-authoring`
  if a migration is written><, others by name>.
- Read whole: `docs/plans/NNN_descriptive_name.md` (§4 and §6 at least), and these sections:
  <`docs/authority/<file>.md` §x.y>, <`docs/implementation/<file>.md` §x>.
- Code to read before editing: <file:line ranges the plan cites>.

## Where to work
- Worktree: `<absolute path>` on branch `plan/NNN_short_name` at `<commit>`. Work only there. Do not touch the main
  checkout.
- Commit identity: `{{GIT_USER_NAME}} <{{GIT_USER_EMAIL}}>`. Commit messages start with the task id.

## Tasks (in this order)
- **<PREFIX>-00a** — <task text from §6>. *Acceptance:* <copied exactly from §6>.
- **<PREFIX>-00b** — <...>. *Acceptance:* <...>.

Write the tests first and show they fail for the right reason before writing the code.

## Write set
You may write only: <exact files or directories>. Anything else you think needs changing: stop and say so in the
hand-over; do not edit it.

## Imports, not constants
Import <error codes / bounds / types> from <generated artifact paths>. Never hardcode a value a registry holds. A
new configurable value goes into a registry source first (see `docs/authority/registries/`).

## Gates (run after the stage, all must pass)
```
{{BUILD_CMD}}
{{TEST_CMD}}
{{TYPECHECK_CMD}}
node scripts/eng/drift-check.mjs
<the plan's own test command, e.g. {{INTEGRATION_TEST_CMD}}>
```
Tests that must pass by name: <list>.

## Records
- Progress file (update after each task, so a stopped run can resume): `<scratch path>/progress.md`.
- Hand-over file (write at the end): `<scratch path>/handover.md` — every task with its status and evidence, each
  gate's command, exit code and counts, the commit hash, files changed, anything you could not do and why.

## Hard rules
- Follow `CLAUDE.md`. No alternate write path around the one the architecture names; no hardcoded registry values;
  no provider SDK imported outside its interface; no edit to `docs/authority/`.
- Do not mark a task done unless its acceptance passed; the orchestrator re-runs every gate and checks your claims.
- Do not push, open or merge a pull request. No git state commands outside your worktree.
- If a spec is unclear or conflicts with the code: stop and report it; do not choose.
- One attempt <for implementer>: if a gate fails and the fix is not obvious inside your write set, stop and report.

## Final message
Short: the commit hash; each task id with done / not done and its evidence; gates with exit codes; the hand-over file
path; open questions. No code recap.
