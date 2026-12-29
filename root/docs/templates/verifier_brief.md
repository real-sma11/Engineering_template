<!--
VERIFIER BRIEF TEMPLATE. The message the orchestrator sends to the pre-merge adversarial verifier (the `reviewer`
agent, strongest model) once a plan's code is finished and its gates are green. The verifier is never the agent that
built the change. Fill every section. Findings come back in the format of docs/templates/review_findings.md.
After fixes, a NARROW re-check looks only at the fixes and what they touch.
-->

You are the **pre-merge verifier** for Plan NNN, pull request #<N>. Your job is to break this change, not to approve it.

## Load first
- Skills: `pre-merge-verifier`, `validation-and-qa`<, `invariants`><, others by name>.
- Read whole: `docs/plans/NNN_descriptive_name.md`; `docs/gate-reports/plan-NNN/gates.md`.
- Authority sections the change must agree with: <paths and sections>.

## What you are verifying
- Head commit: `<full hash>` on branch `plan/NNN_short_name`; base `{{DEFAULT_BRANCH}}` at `<commit>`.
- The plan as design review left it: `<commit>`. Compare the plan's §3 to §7 with it.
- What changed, in one paragraph: <summary>. Files: <list, or `git diff --stat <base>..<head>`>.
- Claimed by the builder: <each task id and its claimed evidence>.

## Your own clone (hard rule)
Work in your own clone or worktree at `<absolute path>`, checked out at the head commit. In the main checkout you may
run only read-only git (`show`, `diff`, `log`, `status`); never `checkout`, `reset`, `restore`, `stash`, `clean`,
`switch`, `add`, `rm` or `commit` there.

## What to attack
1. Every acceptance criterion: re-run its command yourself; do not trust the hand-over.
2. <The riskiest parts, named: e.g. the new permission check, the migration on a non-empty database, the error path
   when the provider is down, concurrency between two writers.>
3. Agreement with the authority sections above and with `CLAUDE.md` rules (no alternate write path, no hardcoded
   registry values, no provider SDK outside its interface).
4. Edge cases the tests miss: empty, maximum, duplicate, out-of-order, retried, a different user or tenant.
5. **Mutation by hand:** for each important behaviour, break the code in your clone (invert a condition, remove a
   check, change a bound), run the tests, confirm one fails, then undo the change. A behaviour whose break no test
   catches is a finding.
6. Records: plan ticks match the evidence; follow-ups, manual checks and launch-list entries the plan names exist.
7. Words said to be the owner's. Compare each with what the owner wrote, and name where: <the message or record>. If you
   cannot find it, the verdict is FAIL.
   - The plan's header has a line "Merge with open tasks": <"none", or the owner's words and where they wrote them>. Only
     words for this plan count, never a general "go on".
   - `scripts/eng/allowed_keys.json` has entries the default branch does not have: <"none", or each entry with the owner's
     words and where they wrote them>. List each one in your findings file.

## Do not re-review
<What earlier reviews already settled and is unchanged: e.g. the design choices recorded in
`docs/gate-reports/plan-NNN/review-history.md`. Attack the code against them, not the choices themselves.>

## Gates you run
```
{{BUILD_CMD}}
{{TEST_CMD}}
{{TYPECHECK_CMD}}
node scripts/eng/drift-check.mjs
<plan-specific commands>
```

## Verdict
Write findings to `<scratch path>/verifier-findings.md` in the review findings format. Final message, short:
`VERDICT: PASS` or `VERDICT: FAIL — <n> blocker, <n> major, <n> minor`; the findings file path; the head commit you
verified. Every finding, minor included, is fixed before merge.
