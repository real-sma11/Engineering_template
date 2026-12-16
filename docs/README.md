# The kit's own records

This folder holds the engineering records of the engineering template itself: its plans (`plans/`), gate and review
records (`gate-reports/`), handoffs (`handoff/`), work order (`plan_sequence.md`), follow-ups (`follow_ups.md`) and
manual checks (`manual_smoke_check.md`).

None of it is installed into a project. `install.mjs` copies only `root/`; the files with the same names that a project
receives (`docs/plan_sequence.md`, `docs/follow_ups.md`, `docs/manual_smoke_check.md`, `docs/plans/README.md`, ...)
come from `root/docs/` and start as templates.
