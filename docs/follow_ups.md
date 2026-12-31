# Engineering kit follow-ups

## Plan 001

All items here block release qualification. The [operator checklist](manual_smoke_check.md) lists the test procedures.

- **Host operator.** Select disposable projects for each local client and the Claude control. Review the project and hooks, isolate active dependencies and worker write sets and confirm memory permissions. No real project trust was changed during the build.
- **GitHub operator.** Restore scoped access for Git and GitHub CLI without putting tokens in chat. The source kit's default branch has no dispatchable CI workflow. Provision a protected, owner-authorized bootstrap before requiring a full draft dispatch. Keep the draft rule and all existing branch protections. *Note, 29 December 2026: the sentence on the CI workflow is closed. The default branch has had one that can be started by hand since #2.*
- **Release engineer.** Exercise the native Windows filesystem fixture and Linux CI runner, fill two disposable project profiles including a real database setup run twice, and complete the paired live workflow. Record real version combinations and run identifiers.
- **Independent reviewer.** Resume from the [build handoff](handoff/002_codex_preview.md). Review a disposable clone at the exact proposed head. Independently rerun all tests, break the relevant controls, restore and verify the clean tree. Report findings before any release.

## Plan 002

Two items the owner was told about at the close and that stood only in the [handoff](gate-reports/plan-002/memory.md). Added on 29 December 2026.

- **Author address (owner).** Older commits, on `main` too, carry an author address that is not a noreply address. Changing them needs a force-push. No ruling yet.
- **History in the installed CI file.** It checked out without history, so the comparison of earlier approvals with the default branch only warned there. *Closed by Plan 009 (PRF-005): the `Drift Check` job now reads the whole history.*

## Plan 007

None blocks a merge. The guard is a backstop; what it does not see stands in §4.7 of the plan.

- **PowerShell 7.** A line that starts with `| Remove-Item` is not joined to the line before it. A filter with `-match '^docs/authority/'` is not read as naming the folder.
- **Time.** Three functions that call each other 200 times each are refused only after about 11 s.
- **Windows test.** The case of a path on another host proves less there than on Linux.

## Plan 013

None blocks a merge.

- **Next change of the guard.** `…/ccr/auto_merge` passes the guard, and so does the call that switches auto-merge on; `docs/operations/cloud_sessions.md` forbids both by words. The refusal of the merge line names a command that does not work in a cloud session.
- **Test.** No case holds the fetch and "An error or an empty list: the owner clicks" in `cloud_sessions.md`. Its words stand in the [review history](gate-reports/plan-013/review-history.md) (R-4).
- **Mac (owner).** One case of `components.test.mjs` takes every system but Windows as one that tells letter case apart. If Mac is to be supported: correct it, then add a Mac job.
