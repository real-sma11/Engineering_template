# Planning checks for Plan 001

**14 December 2026** · [Plan](../../plans/001_codex_support.md) · [Experiments](design-evidence.md) · [Review history](review-history.md) · [Handoff](../../handoff/001_codex_support.md)

## Decision

Two design rounds and two independent checks closed all 23 reported findings, including overlapping reports. The design adds a separately enabled Codex layer to the existing installer. The first build checkpoint is a controlled CLI proof. The design requires evidence from each live client before advertising support. This record covers planning only. It cannot be used to tick implementation tasks or authorize a release.

## Scope and isolation

The 98 tracked files at `997dc4ce3ed30131f85f23048df4abc58db1cb28` include 12 kit-level files, three interview files, three global files, 16 seed files and 64 files under `root/`. A full-tree text scan covered all 98. The design uses the installer, operating rules, setup instructions, scripts and role contracts as its primary sources. Keeping the policy at its installed name preserves references in the interview, authority templates and builder briefs.

The source checkout was read-only. Its main tip agreed with GitHub. A Git bundle of that exact revision provided the base for a separate clone and linked worktree on `plan/001_codex_support`. The numbering helper returned 001 for the new plan and handoff. The queue, reviews, handoff and plan live outside the install payload. No change to the source checkout, global configuration, user memory or remote repository was required.

## Who did what

The parent coordinated from the kit's own written process. The Claude roles were mapped to the available GPT-6.3 Astra subagents. The planner used medium effort, the design reviewer high and the security and test reviewer medium. A separate medium-effort reviewer checked revisions. None was the final implementation verifier. No cheaper builder was involved.

Written briefs restricted edits, and Git commits froze the inputs. Independent reviews ran concurrently. Parent-side background processes checked worker progress every ten seconds against five-minute deadlines. The parent repeated checks and inspected the resulting files. This exercised supervised agents in this session. It did not exercise the proposed production watcher, a live Actions failure or the behavior of a suspended desktop client.

## Reproduction

Run from the kit worktree at `de6e7ce52c79e004235a2d4564cc6d4a2951fade` with Node 24.22.0 on Windows. Use a fresh empty Git repository as the target of both installer commands. The commands below use PowerShell.

```powershell
$kit = (Get-Location).Path
node root/scripts/eng/plan-lint.mjs --root . docs/plans/001_codex_support.md
node root/scripts/eng/next-plan-number.mjs --root . --explain
node root/dot-claude/hooks/guard-bash.mjs --self-test
git diff --check main
$fixture = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
git init --quiet -b main "$fixture"
Push-Location -LiteralPath $fixture
try {
    node "$kit/install.mjs" --dry-run
    node "$kit/install.mjs"
    node scripts/eng/drift-check.mjs
} finally {
    Pop-Location
}
```

| Check | Result |
|---|---|
| Plan | 17 ordered unchecked tasks, each with acceptance criteria. Zero unresolved markers. Lint reported zero failures and zero warnings. Next plan number 002. |
| Node syntax and command guard | Seven modules passed `node --check`. Guard reported 663/663. |
| Fixture | Preview wrote nothing. Installed 63 files and appended three ignore lines. Found 16 skills and eight agents. No kit planning documents appeared in the consumer. |
| Installation equivalence | Same path and byte digest as the base, SHA-256 `ba97321e9d81e9f1f567a40795465b485bd6a4bd0d8cae7b6014fc621b673831`. Concatenate files sorted by Windows path, each UTF-8 relative path with forward slashes, a NUL byte, then raw contents. Exclude Git metadata. |
| Unfilled project | 5 passed, 4 warnings, 0 failed. Registry sign-off, placeholders, database setup and row-level security require filled values. As a negative control, `--strict` exited 1 with 5 passes, 1 warning and 3 failures for the placeholders and two database checks. Withholding the settings file in a disposable install gave the same respective totals and exits. These are expected failures on an unconfigured consumer. Strict release verification of a filled project remains outstanding. |
| Remote | Read-only GitHub checks found main only and zero open PRs. No authenticated GitHub CLI access was used. No remote CI, PR or publication attempted. |

All live qualification, including paired Claude and Codex runs, child permissions, automatic trust behavior across updates and end-to-end CI recovery, belongs to implementation. No model compliance conclusion follows from the scripted endpoint.
