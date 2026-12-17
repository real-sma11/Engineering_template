# Engineering kit follow-ups

## Plan 001

All items here block release qualification. The [operator checklist](manual_smoke_check.md) lists the test procedures.

- **Host operator.** Select disposable projects for each local client and the Claude control. Review the project and hooks, isolate active dependencies and worker write sets and confirm memory permissions. No real project trust was changed during the build.
- **GitHub operator.** Restore scoped access for Git and GitHub CLI without putting tokens in chat. The source kit's default branch has no dispatchable CI workflow. Provision a protected, owner-authorized bootstrap before requiring a full draft dispatch. Keep the draft rule and all existing branch protections.
- **Release engineer.** Exercise the native Windows filesystem fixture and Linux CI runner, fill two disposable project profiles including a real database setup run twice, and complete the paired live workflow. Record real version combinations and run identifiers.
- **Independent reviewer.** Resume from the [build handoff](handoff/002_codex_preview.md). Review a disposable clone at the exact proposed head. Independently rerun all tests, break the relevant controls, restore and verify the clean tree. Report findings before any release.

## Plan 004

- **Owner.** Resolve [offline approval, malformed requests and release authority](gate-reports/plan-004/decisions.md) before implementation. No real pilot or publication without a separate decision after the disposable trial.
- **Operator.** Provide isolated authenticated clients and a protected disposable test project only when approved. Run the [manual checks](manual_smoke_check.md) with an independent observer. Do not change trust in existing projects.
