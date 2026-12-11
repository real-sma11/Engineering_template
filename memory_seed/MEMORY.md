# {{PROJECT_NAME}} Memory Index
One line per memory file: `- [file](file) — what it holds`, under ~200 characters. Each file holds one fact or rule
with frontmatter (name, description, metadata.type: user / feedback / project / reference); keep this index short.

- [project_state.md](project_state.md) — START HERE (the one pointer): active plan, next steps, what waits on the owner; names the newest handoff
- [user_profile.md](user_profile.md) — the owner is not an engineer; relies on AI review; explain effects, not mechanisms
- [feedback_autonomous_operation.md](feedback_autonomous_operation.md) — work autonomously; interrupt only for unresolvable failures, authority conflicts, owner-only questions
- [feedback_decision_briefs.md](feedback_decision_briefs.md) — ask with a mini-brief per question (context, options, recommendation), one group at a time
- [feedback_fix_every_finding.md](feedback_fix_every_finding.md) — every finding fixed whatever its severity; reject only with file:line proof
- [feedback_no_bandaids.md](feedback_no_bandaids.md) — do the real fix; never a stub plus a follow-up
- [feedback_one_ready_pr.md](feedback_one_ready_pr.md) — one ready pull request at a time; others stay drafts until their turn
- [feedback_plan_size_limit.md](feedback_plan_size_limit.md) — plans ≤ 20,000 words and ≤ 30 tasks; review history in gate reports; split before review
- [feedback_review_budget.md](feedback_review_budget.md) — review only the next 2–3 plans; ≤ 2 rounds; one fix-check; no final owner approval
- [feedback_parallel_subagents.md](feedback_parallel_subagents.md) — parallel builders on disjoint write sets; verifier stays single
- [feedback_always_checkpoint.md](feedback_always_checkpoint.md) — save as you go: commits, progress files, resume note, handoff
- [feedback_full_gates_every_stage.md](feedback_full_gates_every_stage.md) — full gates after every build stage; whole suite before the verifier
- [feedback_usage_is_a_constraint.md](feedback_usage_is_a_constraint.md) — tokens are the scarce resource; trade time for tokens, never a gate
- [feedback_worktree_hygiene.md](feedback_worktree_hygiene.md) — own worktree per builder; no git state commands in others' checkouts; never stash; safe removal
