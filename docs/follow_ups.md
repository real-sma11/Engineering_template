# Engineering kit follow-ups

## Plan 001

All items here block release qualification. The [operator checklist](manual_smoke_check.md) lists the test procedures.

- **Host operator.** Select disposable projects for each local client and the Claude control. Review the project and hooks, isolate active dependencies and worker write sets and confirm memory permissions. No real project trust was changed during the build.
- **GitHub operator.** Restore scoped access for Git and GitHub CLI without putting tokens in chat. The source kit's default branch has no dispatchable CI workflow. Provision a protected, owner-authorized bootstrap before requiring a full draft dispatch. Keep the draft rule and all existing branch protections.
- **Release engineer.** Exercise the native Windows filesystem fixture and Linux CI runner, fill two disposable project profiles including a real database setup run twice, and complete the paired live workflow. Record real version combinations and run identifiers.
- **Independent reviewer.** Resume from the [build handoff](handoff/002_codex_preview.md). Review a disposable clone at the exact proposed head. Independently rerun all tests, break the relevant controls, restore and verify the clean tree. Report findings before any release.
