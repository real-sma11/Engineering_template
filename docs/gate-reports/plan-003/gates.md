# Plan 003 · Local verification

[Plan](../../plans/003_hybrid_runtime.md) · [Design review](review-history.md) · [Live checklist](../../manual_smoke_check.md)

Branch `plan/003_hybrid_runtime` started at `51f1b22`. The local checks below ran on Linux with Node 24.24.0 and Git 2.56.1. Dates use the session's local calendar. A green local result does not qualify a live host.

## Development evidence

| Stage | Commit | Observations |
|---|---|---|
| 16 Dec 2026 · baseline | `51f1b22` | 40 tests, 663 guard cases and 155 dashboard checks passed. |
| 16 Dec · review | `9063206` → `a25b4b2` | Two independent reviewers raised twelve findings. The design fix-check passed. |
| 17 Dec · HYB-001 | `4d178d2` | The parent ran both suites before production changes. Two stock controls passed and nineteen cases failed. The base installer allowed forced replacement and Codex accepted ten partial configurations. Seventeen cases stopped at missing capabilities. Dependent checks were exercised again after integration. |
| 17 Dec · HYB-002 to 006 | `50559d2`, `b663ef2`, `1841189`, `3930733`, `b0f504c` | Disjoint worktrees for packaging and activation, verification, adapters and Codex. A partial assembly before the base installer safeguard passed 18/21. The remaining three failures all reproduced the forced overwrite. |
| 17 Dec · HYB-007 | `b0f504c` | Orchestrator rerun passed all 21 focused tests and all 61 registered cases with no skips or leftover projects. No default fixture or source tree changes under `root/`. |
| 17 Dec · recovery | `b0f504c` | Dry run, apply, commit, separate Codex activation, fresh clone and cold isolated home. Doctor refused before restore. Restore, doctor and guard replay passed. Stock and hybrid startup outputs matched. Simulated Codex startup, resume and three compact requests returned the expected context. Strict drift gave 9 PASS, 1 WARN, 0 FAIL. The fixture retains unsigned registry examples. No sign-off was fabricated. |

Planning, security and design review and Class A integration used GPT-6.3 Astra with high effort. A separate packaging review used medium effort. An interruption during test authoring was recovered from the plan branch before any production work.

## Negative controls

In disposable copies each change below failed the specified case. Restoring the original bytes returned it to green.

| Deliberate change | Test that detected it |
|---|---|
| Ignore unequal cache bytes | Tampered cache including a CRLF terminator |
| Omit the vendor digest comparison | Damaged release inputs |
| Skip canonical memory ownership comparison | Colliding memory slugs and linked checkouts |
| Remove runtime content from the session digest | Codex resume and compact after changing the engine |
| Return exit 1 instead of 2 on a load fault | Host fault matrix requiring an explicit refusal |

## Operator and CI checks

On 17 December 2026, the kit workflow at `e25c12a` and operating instructions at `12d5d62` were exercised locally. The quick job names all three plans. Both heavy jobs invoke the kit suite and the pinned CLI launcher. Eight controls passed, including the two disposable setup paths and expected refusal of an incompatible local CLI. HYB-008 stays open for hosted execution. The operator flow included recovery after isolating a damaged cache file. A separate Linux checkout with CRLF conversion passed all 21 hybrid tests. This does not establish Windows behavior.

| Local check | Command | Observed result |
|---|---|---|
| Plan format | `node root/scripts/eng/plan-lint.mjs --root .` | 3 files, 0 failures, 0 warnings |
| Guard | `node root/dot-claude/hooks/guard-bash.mjs --self-test` | 663/663 |
| Dashboard | `node root/scripts/dashboard/selftest.mjs` | 155 passed, 0 failed |
| Kit | `node tests/run.mjs` | 61 passed, 0 skipped, no leftover projects |
| Hybrid | `node --test tests/hybrid.test.mjs tests/hybrid-host.test.mjs` | 21 passed |
| Legacy output | `git diff --exit-code 51f1b22 -- root tests/fixtures/base-install` | No changes |

## Local review findings

On 17 December, independent review of `1337b14` failed despite green local gates. A healthy install passed and six separate invalid fixtures were accepted. The tests now cover these failures. The same independent fixtures passed against `2d3cb08` after integration.

| Finding | Reproduction | Required result |
|---|---|---|
| Git could change the payload on staging | Configure a clean filter named `unset` or `unspecified` and select it for the vendor file | Refuse both before writing |
| An incomplete base could activate | Remove the tracked drift checker or leave a policy sidecar at `CLAUDE.md.new` | Refuse preview and apply |
| A forced base install missed a partial hybrid setup | Leave the hybrid marker in just the Codex guard or just the Codex session hook | Stop before copying any files |

This local review is separate from the required final review on the published pull request.

## Remaining gates

No database, product schema, migration, separate compilation or TypeScript lane applies to this source kit. Installed drift runs against disposable consumers. The source kit has no installed authority registry.

A draft PR, an independent review of the final head and hosted quick, Linux, Windows, pinned CLI and aggregate checks are required before close-out. Branch publication was denied by the GitHub integration. No status or run ID was inferred. The local CLI identified itself as `0.172.0-alpha.2` and failed the required `0.177.4` version check. A separate unpinned baseline experiment stopped during sandbox initialization before any inference. The official pin is unchanged.

Use the [manual checks](../../manual_smoke_check.md) for real clients, isolation, delivery through compaction, trust and recovery. Keep existing installations in place while this preview is unqualified.
