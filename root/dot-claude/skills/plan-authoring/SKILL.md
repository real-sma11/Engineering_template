---
name: plan-authoring
description: >-
  Load when writing a new plan file or revising one after review — the fixed format (title, metadata header,
  sections 1–9), evidence first, confirming current state by reading the code, design detail, §6 tasks with
  checkable acceptance criteria in tests-first order, the `[NEEDS CLARIFICATION: …]` marker rule, the size limit
  (20,000 words, 30 tasks) and how to split, and the revision discipline (simplify machinery, never features or
  security). Triggers: "write a plan", "draft Plan NNN", "revise the plan", "fold the review findings", "the plan is
  too long". Do NOT load for the plan number / branch / merge / sign-off law (change-control), decomposing an
  implementation spec into tasks (spec-extraction, load it alongside), running the review itself (design-review),
  or closing a plan out (milestone-gate).
---

# Plan authoring

A plan is the contract for one piece of work: why, what is true now, what changes, the tasks, and how each task is
proven. Start from `docs/templates/plan.md`. Check the result with `node scripts/eng/plan-lint.mjs <file>`.

## 1. Before writing a word: gather evidence

1. Reproduce or locate the problem. Collect the failing output, the file:line references, the search results.
2. Read every file the change will touch, at the current `{{DEFAULT_BRANCH}}`. Record the commit you read
   (`git rev-parse --short HEAD`). A plan written from memory or from an earlier plan's description is wrong.
3. Read in full the authority sections and specs the work depends on (`spec-extraction` for full-file reading).
4. Search for earlier plans and rulings on the same area (`docs/plans/`, the memory index). Never quietly reverse
   one.
5. Any design that depends on an outside system's behaviour (a hosting API, a CLI, git) gets a small probe in the
   scratch directory first. Record the probe and its output as evidence.
6. Search for everything that uses what will change (callers, jobs, screens, stored data, tests) and for code that
   already does part of the work. Put both searches in §2 of the plan.

## 2. The format

```
# Plan NNN: <one line that says what changes, specific enough to identify the work>

**Status:** PROPOSED
**Created:** YYYY-MM-DD
**Risk class:** Class X — what it touches; what it does NOT touch (code, schema, migration, registry, invariant)
**Branch:** plan/NNN_short_name, new off {{DEFAULT_BRANCH}} <sha>
**Task ID prefix:** ABC-NNN (2–4 capital letters, chosen for this plan)
**Total tasks:** N (ABC-001 … ABC-00N)
**Origin:** how it surfaced (the review, failure, ruling or session), with dates
**Authority docs:** each document and the exact sections, or None
---
```

Body sections, numbered and titled exactly:

1. **Why This Plan Exists** — the problem with evidence (paths, output, counts). Facts, not intentions.
2. **Root Cause (confirmed)** for a fix, or **Confirmed Current State (verified YYYY-MM-DD at <sha>)** — what the
   code does today, with file:line for every claim.
3. **What This Plan Delivers** — the result in a few sentences, in terms of what users or developers can now do. A plan
   that changes a screen says what the user sees in each state: loading, empty, failed, some data missing, done, not
   allowed.
4. **Design Detail** — data shapes, algorithms, migrations, code shape, error codes, limits (cited from the
   registries, never invented).
5. **Non-Goals**, or **Decision Required** with options and a recommendation when the plan waits on the owner.
6. **Tasks** — the checklist (below).
7. **Testing** — the exact commands and which lanes apply (`validation-and-qa`).
8. **Follow-ups / Out of Scope** — only items that need an owner decision or a human-only check; each also goes
   in `docs/follow_ups.md` or `docs/manual_smoke_check.md` in the same PR ("for now, no users" decisions go to
   `docs/operations/things_to_do_at_launch.md`).
9. **Authority Note** — any authority document, invariant or product-contract surface touched, with the owner's
   ruling quoted verbatim. Flag conflicts; never resolve them in the plan.
10. **Review history** — one pointer line to `docs/gate-reports/plan-NNN/review-history.md` (optional).

Sections 1–8 are required, in order (`plan-lint` fails otherwise); 9 and 10 are added as the work requires.
Status is one of `PROPOSED`, `IN PROGRESS`, `DONE (YYYY-MM-DD)`, `SUPERSEDED`, `BLOCKED`; risk class is `Class A`,
`Class B` or `Class C`.

## 3. Tasks (§6)

```
- [ ] **ABC-001** — <imperative change, naming the exact files>. *Acceptance:* <a command and its expected result>.
```

- **Tests first.** The first task of a behaviour change writes the tests and shows them failing on the starting
  commit for the stated reason. Implementation tasks follow. The last task is the close-out, worded: "Close-out: every §7 gate
  green at the final code commit, records written, the branch pushed and a draft pull request opened". Ready and merge
  are the orchestrator's steps after it.
- **Changing behaviour that exists:** list each existing test whose expected result changes, old and new.
- **Work that must not change behaviour** (a refactor, a move, an upgrade) has no failing test to start from. Its first
  task shows tests of today's behaviour passing, and failing when that behaviour is broken by hand.
- **Two sides of one interface** are built in parallel only after an earlier task has committed the shared type or
  schema. One test passes real output from one side to the other.
- **Checkable acceptance.** A command result, a count, a file that exists with given content, a gate that is
  green. Never "works", "looks right" or "reviewed".
- Dependency order, top to bottom. A task that needs another names it (`depends: ABC-002`).
- `[P]` marks a task safe to run in parallel only with a `Disjoint writes:` (or `Write set:`) line naming its files. Without one the tag
  is an unverifiable claim.
- Every error code the plan emits, every bound it uses and every invariant it enforces gets a test task.
- Code-only fixes found in review become explicit tasks, not prose promises.
- Aim for 15–25 tasks. More than 30 means the plan must be split.

## 4. Open questions: the marker

When the specs do not settle something, write the question inline where it matters:

`The retention period is [NEEDS CLARIFICATION: 30 days, or the account's own setting?].`

- Allowed and expected while the plan is `PROPOSED`. It is the written form of "ask the owner".
- Forbidden once Status is `IN PROGRESS`: the plan linter and the drift check fail on it. Get the ruling, replace
  the marker with the answer and the ruling's date, or move the plan back to `PROPOSED`.
- Each marker becomes a numbered question in a decision brief (`decision-briefs`).
- A marker inside backticks or a code block is documentation about the convention and is ignored.

## 5. Size limit and splitting

- At most **20,000 words** and **30 tasks**; one area of the system; one pull request.
- Review history never lives in the plan: it goes to `docs/gate-reports/plan-NNN/review-history.md`. The plan keeps
  one pointer line.
- A plan over a limit is split before its first design review round (or before its next round if it grew). Each
  part is its own plan with the next free number. Split along write sets and dependency: the part others depend on
  gets the lower number. Carried-over task IDs may keep their prefix so references stay valid.
- Why: plans several times this size kept producing dozens of findings per review round; nobody — human or model —
  can keep a document that long consistent.

## 6. Revising after a review round

1. **Fix every finding**, minor ones included. No "accepted residuals".
2. **Simplify the machinery, never the features or security.** Prefer a simpler mechanism with the same
   guarantees. Never remove a feature, a user-visible behaviour, an owner's ruling or a security property to close
   a finding — that is a ruling for the owner, raised with options.
3. **Fix the class, not the example.** Name the general defect and check every place it applies.
4. **Probe before designing on an assumption** about an outside system.
5. **Raise owner-only questions at once**, as markers plus a brief; never design around them.
6. List in the review history what you simplified and confirm no feature or security property changed.
7. Re-check your own edits (the fix-check) before handing back.

## Common mistakes

- **Current state from memory.** A known failure: a plan cites functions that have moved, and the reviewers spend a round finding it.
  Every claim in §2 carries file:line at a named commit.
- **Acceptance that cannot fail.** "Tests pass" with no command, or a test that was never red. Name the command and
  the red-first step.
- **Fixes that add mechanism.** Late revisions that add guards on guards tend to be found wrong or partial in the
  next round. Each revision should leave the design simpler or the same size.
- **Designing around an open question.** The owner's later answer invalidated the design. Ask first.
- **Silent scope growth.** New feature work found while drafting goes to the owner, not into §6.
