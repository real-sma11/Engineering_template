<!-- Open every pull request as a DRAFT. Mark it ready only after the verifier has passed at the final code commit, and only
when no other pull request is ready (scripts/eng/closeout-guard.mjs --may-ready-or-merge <N>). Delete these comments. -->

## Why

<!-- One sentence: the problem this solves, for a reader who has not seen the plan. -->

Plan NNN: <title>. <One sentence on why.>

## Diagram

<!-- The change drawn as a Mermaid diagram (the `pr-diagram` skill): what talks to what, and what is new. GitHub
renders it with nothing installed. Alternative: an SVG drawn with a local tool, attached to the pull request and
linked as ![Overview](overview.svg) in place of the block below. -->

```mermaid
flowchart LR
  A[<component>] --> B[<new or changed part>]
```

## What changed

<!-- Bullets, grouped by area. Name the files that matter. Say what did NOT change when a reader might expect it to. -->

-

## How it was verified

<!-- Facts with identifiers, not "tested locally". -->

- Gates at the final code commit: build / tests / type check / drift check — all exit 0 (paste the counts)
- Pre-merge verifier: <agent run, verdict, findings fixed>
- CI: draft run <id>, ready run <id>; required checks ({{REQUIRED_CI_CHECKS}}) ran and passed (not skipped)
- Class A plans: determinism / contract tests and failure scenarios run: <names>

## What the owner must do after merge

<!-- Only things the owner can do: a dashboard setting, a secret, a deploy, a manual check (also queued in
docs/manual_smoke_check.md). Write "Nothing." if nothing. -->

- Nothing.

## Follow-ups

<!-- Only decisions the owner still owes, or work impossible here because it needs the owner; each is also written to
docs/follow_ups.md in this pull request. Fixable work is fixed in this pull request, not listed here. Human-only checks
go to docs/manual_smoke_check.md; "for now, no users" decisions to docs/operations/things_to_do_at_launch.md.
Write "None." if none. -->

- None.
