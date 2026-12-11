<!--
HANDOFF TEMPLATE. Write one before a session ends with work in flight, before a long pause (usage limit, owner away),
or whenever the next session would otherwise have to rediscover the state. Copy to docs/handoff/NNN_short_name.md
(NNN from `node scripts/eng/next-plan-number.mjs --kind handoff`). It rides the next pull request; it is never its
own pull request. Until it merges, memory's project_state.md names its absolute path.
Facts only: commit hashes, pull request numbers, branch and worktree paths, exact commands. Keep it under ~150 lines.
A new session (CLAUDE.md is already loaded) reads the memory index and project_state.md first, then the handoff it
names, which is this file.
-->

# Handoff NNN — <one line: after what, before what> (written {{TODAY}}, <time and zone>)

For the next orchestrator session, which has `CLAUDE.md` loaded and has read the memory index and `project_state.md`
(they name this file). {{OWNER_NAME}} is not an engineer: brief every decision in plain product terms, with options and a recommendation.

## 1. State when this was written

- **`{{DEFAULT_BRANCH}}` = `<commit>`** (<last merged plan, pull request #>). Merged this session, in order: <list>.
- **Production runs `<commit>`.** Not yet deployed: <plans>. <Who deploys and when.>
- **In flight:** <plan, pull request #, draft or ready, branch, worktree path, which step it is at>.
- **Running in the background:** <job, how to check it> — or "nothing".
- **Constraints:** <usage left, CI capacity, anything that limits the next session>.

## 2. First thing to do

<The one next action, as numbered steps with exact commands. Start with a check that tells the reader whether the
step is already done (for example `gh pr view <N> --json state,isDraft,headRefOid`), and say which steps to skip if so.>

1. <step>
2. <step>

## 3. The work order after that

<The ruled order (from docs/plan_sequence.md), as a numbered list: plan, one line of what it does, its state
(frozen / in design review / ready to build). Say which order is the owner's ruling and which is the orchestrator's
choice.>

## 4. Rules a new session must not miss

<Only rules a fresh reader would plausibly get wrong, each with where it is written: recent owner rulings, a
trap found this session, a command that must not be run, a check that must pass first. One bullet each.>

- <rule> (source: <file or ruling, date>)

## 5. Waiting on the owner

<Open decisions and actions only {{OWNER_NAME}} can take (secrets, dashboard settings, deploys, product questions).
For each: what, where the brief is, and whether it blocks the work order.> — or "Nothing."

## 6. Owed small work

<Small items that ride a later pull request (a record to update, a stale line to fix, a worktree to remove), each with
the file it touches.> — or "Nothing."

## 7. Where things are

| What | Where |
|---|---|
| Work order | `docs/plan_sequence.md` |
| Open follow-ups | `docs/follow_ups.md` |
| Checks only the owner can run | `docs/manual_smoke_check.md` |
| Launch list | `docs/operations/things_to_do_at_launch.md` |
| Gate records | `docs/gate-reports/plan-NNN/` |
| Worktrees | <paths, and which may be removed> |
| Scratch / logs | <paths> |
