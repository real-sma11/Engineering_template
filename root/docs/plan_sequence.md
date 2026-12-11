# Plan sequence — the ruled work order

**Updated:** {{TODAY}} · **Ruled by:** {{OWNER_NAME}}

The one ordered list of open plans for {{PROJECT_NAME}}. The orchestrator builds plans in this order, one merge at a
time.

## Rules

- **Only {{OWNER_NAME}} reorders this list.** The orchestrator proposes an order as a decision brief and writes the
  ruling here with its date. Where an order below is the orchestrator's own choice inside a ruling, it says so.
- Only the next two or three plans in the order get design review; plans further back stay frozen until they near
  their turn, because the code they cite changes as earlier plans merge.
- When a plan merges, move it to `## Done` with its pull request number and date.
- A new plan goes under `## Not placed yet` until {{OWNER_NAME}} places it.

**Words used here.** *Wave*: a group of plans built and merged as one stretch of work. *Frozen*: designed, waiting for
its turn. *Merged*: on `{{DEFAULT_BRANCH}}`. *Deployed*: running in production ({{HOSTING}}).

## Current wave — <name>

| # | Plan | What it does (one line) | State |
|---|---|---|---|
| 1 | <NNN> | <...> | <in design review / building / draft pull request #N> |
| 2 | <NNN> | <...> | <frozen> |

## Next waves

### Wave <k> — <name>

| # | Plan | What it does (one line) | State |
|---|---|---|---|
| 1 | <NNN> | <...> | frozen |

## Not placed yet

<Plans drafted but not given a place by {{OWNER_NAME}}, each with one line and the decision brief that asks where it
goes.> _None._

## Planned invariants

<Each invariant whose registry status is `planned`, with the plan that will make it active (an enforcement surface
and a test). Existing projects fill this in setup phase 8 from `conformance_gaps.md`; the registry is not edited for
it. Remove a row when its plan merges and the invariant becomes `active`.> _None._

| Invariant | Plan that makes it active |
|---|---|
| <ID> | <NNN> |

## Done

| Plan | Pull request | Merged | Deployed |
|---|---|---|---|
| <NNN> | #<N> | <date> | <date or "not yet"> |

## Rulings

<Each ruling that set or changed this order: date, the question, the answer verbatim.>
