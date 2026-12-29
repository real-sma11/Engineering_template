<!--
PLAN TEMPLATE. Copy to docs/plans/NNN_descriptive_name.md (NNN = highest existing number + 1, three digits;
`node scripts/eng/next-plan-number.mjs` prints it). Replace every <angle-bracket> instruction, delete these
comments, keep the section numbers and titles exactly as they are.

Size limit (hard): at most 20,000 words and at most 30 tasks (aim for 15-25). One area of the system, one pull
request. A plan that would exceed a limit is split into two numbered plans BEFORE its first design review.
Review history never goes in the plan: it lives in docs/gate-reports/plan-NNN/review-history.md.

Open questions: while Status is PROPOSED, write each question the documents do not settle inline, where it
applies, as `[NEEDS CLARIFICATION: the question, with the options]` (without the backticks in a real plan).
Never invent an answer. Markers are FORBIDDEN once Status is IN PROGRESS; the plan lint fails on them. A
marker written inside backticks or a code fence (as in this comment) is documentation and is ignored.
-->

# Plan NNN: <one line saying exactly what this plan does, specific enough to identify the work>

**Status:** PROPOSED <!-- PROPOSED | PROPOSED — awaiting owner decision on <what> (§5) | IN PROGRESS | DONE (YYYY-MM-DD) | SUPERSEDED by Plan NNN | BLOCKED on <what> -->
**Created:** {{TODAY}}
**Risk class:** Class <A|B|C> — <one line why. Name what is touched and what is not. Class A: touches
{{PRODUCT_CONTRACT}} or one of {{CLASS_A_AREAS}}. Class C: tooling, tests or docs only, no product code, schema,
migration, registry or invariant. Class B: everything else.>
**Branch:** `plan/NNN_short_name`, new off `{{DEFAULT_BRANCH}}` <commit> <!-- or: shared with Plan NNN -->
**Task ID prefix:** `<PREFIX>-NNN` <!-- a stem of 2-4 capital letters chosen for this plan (e.g. ABC); {{TASK_ID_PREFIX}} is only a project-wide fallback stem -->
**Total tasks:** <count> (<PREFIX>-001 … <PREFIX>-0NN)
**Origin:** <how the work surfaced: the review, failing test, owner request or incident, with dates; say whether it
is related to the work that exposed it>
**Authority docs:** <every authority or spec document this plan must agree with, by path AND section, e.g.
`docs/authority/system_constitution.md` §3; `docs/authority/invariant_registry.json` (INV-004). Write `None` only
when the plan touches no authority surface.>

---

## 1. Why This Plan Exists

<The problem, with evidence: file paths with line numbers, command output, failing test names. Facts, not intentions.>

<!-- Example: `POST /items` accepts a quantity of 0 (`src/api/items.ts:88` has no lower bound); the test
`items.test.ts` "rejects zero" does not exist. Reported by the owner on 2026-03-02. -->

## 2. Root Cause (confirmed)

<For a fix: the confirmed cause, proved, not guessed. For new work, retitle this section
"## 2. Confirmed Current State (verified YYYY-MM-DD at <commit>)" and describe the code as it is today.>

<!-- Example: the request schema `ItemInput` (`src/api/schemas.ts:14`) declares `quantity: number` with no minimum;
the bound `ITEM_QUANTITY_MIN` exists in `docs/authority/registries/bounds.json` but is never imported. -->

## 3. What This Plan Delivers

<The outcome in a short numbered list. A reader who stops here knows what will be true after the merge.>

<!-- Example: 1. A quantity below ITEM_QUANTITY_MIN is refused with error VALIDATION_FAILED (400). 2. A test proves it. -->

## 4. Design Detail

<Schemas, algorithms, migration SQL, function signatures, error codes, the order of steps. Cite the code it changes
by file:line. Import registry values from generated artifacts; never write a constant a registry already holds.>

<!-- Example: `ItemInput.quantity` gains `.min(ITEM_QUANTITY_MIN)` imported from `src/generated/bounds.ts`; the
handler maps the schema failure to `VALIDATION_FAILED` from `src/generated/error-codes.ts`. -->

## 5. Non-Goals

<What this plan deliberately does not do. If the plan waits on a choice only the owner can make, retitle this section
"## 5. Decision Required": name each option (Path A, Path B) with what the user would see and the cost, and give a
recommendation. Write the question as a decision brief (docs/templates/decision_brief.md).>

<!-- Example: does not change the maximum quantity; does not touch the mobile client's own check. -->

## 6. Tasks

<Tasks in dependency order. Tests are written before the code they test. The last task is the close-out.
`[P]` marks a task safe to run at the same time as its siblings; it is valid ONLY with a "Disjoint writes:" line
listing every file the task writes. Tick `[x]` only when the acceptance passes, and append "✅ Done — <the verified
result>".>

- [ ] **<PREFIX>-001** — <imperative change, naming the exact file(s)>. *Acceptance:* <a checkable result: a command
  and its expected output, a test name that passes, a count>.
- [ ] **<PREFIX>-002** [P] — <imperative change>. *Disjoint writes:* `<path/one.ts>`, `<path/one.test.ts>` only.
  *Acceptance:* <checkable result>.
- [ ] **<PREFIX>-0NN** — Close-out: every §7 gate green at the final code commit, records written, the branch pushed and
  a draft pull request opened. *Acceptance:* every §7 gate command exits 0 at the final code commit; the records are in
  `docs/gate-reports/plan-NNN/`; the draft pull request is open. (Marking it ready and merging are the
  orchestrator's steps after this task.)

<!-- Example: - [ ] **ABC-001** — Add the test "rejects quantity below minimum" to `src/api/items.test.ts`.
  *Acceptance:* the test fails on {{DEFAULT_BRANCH}} with "expected 400, got 201". -->

## 7. Testing

<Exact commands and what each must show. Say which lanes apply and which do not, and why:
unit (`{{TEST_CMD}}`), integration (`{{INTEGRATION_TEST_CMD}}`), invariant tests, drift check. A Class A plan names
its determinism / contract tests and the failure scenarios it covers. Every new error code and every invariant the
plan touches has a test. A new lane, or tests the existing commands do not collect, is wired into CI under the
`CI gate` in this plan (drift check `ci-gate`); the CI run's test count shows the new tests. A schema change names
its migration, the setup-script mirror (`db-setup-mirror`) and the rebuild of the test database from that script.>

## 8. Follow-ups / Out of Scope

<Only what this pull request cannot do because it needs the owner: a decision still owed, or work that needs the
owner's account, dashboard or ruling. Each such entry is also added to docs/follow_ups.md in the same pull request.
Fixable work is fixed in this plan, never parked here. Any check only a human can run goes to
docs/manual_smoke_check.md. Anything decided "because there are no users yet" goes to
docs/operations/things_to_do_at_launch.md. Write "None." if there is nothing.>

## 9. Authority Note

<When the plan touches or disagrees with an authority document, the product contract or an invariant: state the
conflict and leave it for the owner. Never resolve it here; never edit an authority document without the owner's
explicit ruling. Write "None — no authority surface touched." if so.>

## 10. Review history

See `docs/gate-reports/plan-NNN/review-history.md`.
