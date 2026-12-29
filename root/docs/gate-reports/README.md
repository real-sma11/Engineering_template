# Gate reports

The evidence that each plan was reviewed, built and checked. One folder per plan; the records live here, never in the
plan file.

## Layout

```
docs/gate-reports/
  plan-NNN/
    gates.md            every gate run: command, result, commit, who ran it; stages; verifier; CI run ids; deviations
    review-history.md   one table per design-review round: finding, lens, severity, fix; fix-check results
    extraction.md       the seven-category spec extraction table (only when the plan was extracted from a spec)
    design-rounds/      the reviewers' findings files, one per reviewer per round (r1-design.md, r1-security.md, ...)
  authority-setup/
    interview_record.md the setup interview record (authority_interview FILLING_PROTOCOL §0); append-only after sign-off
    product_brief.md    the one-page product brief the owner approved (FILLING_PROTOCOL §2a), unless it was skipped
    setup_log.md        the setup AI's progress, one entry per finished phase (AI_SETUP_GUIDE phase 0)
    as_built_survey.md  existing projects: the read-only survey of the code and old documents (phase 2)
    conformance_gaps.md existing projects: where the code differs from the signed law, and each gap's ruling (phase 4)
```

These are the only folders: one `plan-NNN/` per plan, and the one non-plan folder `authority-setup/`.

Add other files to the folder only when the plan needs them (a migration apply record, a measurement table).

## Rules

- `gates.md` starts from `docs/templates/gate_report.md`; findings files from `docs/templates/review_findings.md`.
- Record a red result as it happened, then the fix and the green re-run. Do not overwrite history.
- A gate counts only at a named commit. The top of `gates.md` names the final code commit, the last one that changes
  anything but records, and under it the line "Last check", which `scripts/eng/closeout-guard.mjs` reads.
- The plan keeps one pointer section to `review-history.md`; review text is never pasted into the plan.
- The records ride the plan's own pull request. Nothing is committed after the CI run the merge relies on.
