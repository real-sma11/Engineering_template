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

## Transfer limitations at 9a93de4

No database, product schema, migration, separate compilation or TypeScript lane applies to this source kit. Installed drift runs against disposable consumers. The source kit has no installed authority registry.

A draft PR, an independent review of the final head and hosted quick, Linux, Windows, pinned CLI and aggregate checks are required before close-out. Branch publication was denied by the GitHub integration. No status or run ID was inferred. The local CLI identified itself as `0.172.0-alpha.2` and failed the required `0.177.4` version check. A separate unpinned baseline experiment stopped during sandbox initialization before any inference. The official pin is unchanged.

Use the [manual checks](../../manual_smoke_check.md) for real clients, isolation, delivery through compaction, trust and recovery. Keep existing installations in place while this preview is unqualified.

## Windows import checkpoint · 17 December 2026

Verified bundle prerequisite and live main `51f1b22`, 20 commits through `9a93de4651f2d612e7aec99a74e4a52e5c57e82c`, and Git connectivity. Windows 11 Pro 10.0.26300, PowerShell 7.6.9 with Node 24.22.0 and Git 2.51.0.windows.1. All three plans linted without warnings, 663/663 guard decisions and 155 dashboard checks passed. No baseline source or fixture changes. The initial manifest run stopped at `tests/ci.test.mjs:64` because Bash was absent from PATH. Adding the installed Git for Windows bin directory to the test process passed all three CI cases. Use a clean test process without ambient Git configuration overrides. Activation explicitly refuses them.

Both installed npm packages matched the committed integrity pins. The native 0.177.4 CLI used a loopback provider and separate disposable homes. Both stock and hybrid showed the complete normalized policy and both startup skills at startup and after three automatic compactions, three command denials, no startup hook without trust and loss of complete skills with the reduced output limit. Hybrid reported STOP and denied status without a pin. Windows reported EPERM during initial cleanup. Both homes were gone after retries.

### Supplemental app-server observation

A disposable hybrid session used the same local scripted responses, model ID `gpt-6.3-astra` and requested high effort. No authenticated inference occurred. Runtime 0.1.0 digest `c2e243da36d203f114c279e1817ba5e9bcad0657e72dcac09c021a34c0d52ed8`. Strict drift returned 9 PASS, 1 WARN (unsigned examples), 0 FAIL. Skill check reported zero changes.

| Event | Observation in loopback requests |
|---|---|
| Start and first turn after manual compact | Complete normalized policy and both skills, matching startup then compact briefings |
| Restart app-server and resume thread | Resume briefing and complete policy and skills |
| Fork the resumed thread | STOP present alongside inherited context. Treat fork as unsupported. |
| New thread with clear as its start source | Clear briefing and complete policy and skills |

These checks do not establish live host isolation, model behavior, worker permissions or release qualification. The full manifest, hosted checks, fixes and independent verification remained open at import.

## Review fixes and draft · 17 December 2026

[Draft #3](https://github.com/real-sma11/Engineering_template/pull/3) opened on `5736e84`. [Draft event 50127694274](https://github.com/real-sma11/Engineering_template/actions/runs/50127694274) ran quick, skipped both heavy jobs and failed the aggregate as designed. The first dispatch request returned HTTP 403 before any run was issued. Following owner confirmation the same account dispatched [attempt 1 of 50128775075](https://github.com/real-sma11/Engineering_template/actions/runs/50128775075) at `f134ec3804d91940c118349f0a60f8ce5d877663`. Only the dispatch can supply the draft's heavy-job evidence.

The two regression cases in `5c370cd` failed on missing refusals while five-file activation passed. At `f134ec3`, all three focused tests passed without skips. A second scripted Windows run on the corrected sources captured seven local requests. Startup from the root and a subdirectory, the first turn after manual compaction, restart with resume, and clear delivered the full normalized policy and both skills. Fork again produced STOP. These are delivery observations, with no inference or live trust. The fixture's normalized policy SHA-256 was `320b37d064537da404769d323ed9385c425312ac929964dac86d0001d64ae4a3`.

For reproduction, use the pinned CLI's stdio app-server with the loopback fixture in `tests/probe.mjs`. Retain the synthetic thread only inside its disposable home. Use read-only sandboxing and untrusted approvals. Send `thread/start`, `turn/start`, `thread/compact/start`, then another turn. Start a second thread in the docs subdirectory. Restart the app-server, resume the first thread, fork it, then start with `sessionStartSource=clear`. Inspect the full request after each transition, including STOP even if old briefing text remains. Remove disposable homes after exit.

## First hosted dispatch · 17 December 2026

Attempt 1 at `f134ec3` matched [draft event 50128755243](https://github.com/real-sma11/Engineering_template/actions/runs/50128755243). Quick passed. Linux ran 61 cases with zero skips or leftovers, verified two package pins and passed the stock and hybrid CLI probes. [Windows job 154570136733](https://github.com/real-sma11/Engineering_template/actions/runs/50128775075/job/154570136733) passed the first 40 cases then failed eight hybrid cases on Node 24.24.0 and Git 2.56.1.windows.2. The aggregate failed. The watcher could not display raw failing job logs because GitHub CLI suppressed terminal escapes. The parent inspected filtered output from `gh run view --job … --log` and the job list.

The same Windows checkout passed 21/21 with a long temporary directory. Using the 8.3 spelling of a disposable test root for TEMP, TMP and TMPDIR reproduced `Unsafe release input version.txt` and `Unsafe bootstrap path`. The filesystem expanded the alias while the module filename retained it. This broke packing, doctor and recovery for otherwise valid installations. The new tests use a parent alias and preserved module paths so runners without short names exercise the same distinction. They also require rejection of redirected kit sources and linked runtime files.

## Corrected Windows and Linux dispatch · 17 December 2026

The alias tests in `13f8f58` failed on the original code even with long temporary paths. The fix in `2f626803c96f5a75b212f6dcd38fae2488884242` compares native identities and separately checks the entry path. A Windows 8.3 test home passed both pinned CLI profiles, including three denials per profile and missing-pin STOP and denial in hybrid. Both disposable homes were removed after retries. The seven-request app-server observation repeated with the same results, including the fork STOP. The parent discarded an in-flight manifest run that picked up the red tests during editing.

The watcher verified [full dispatch 50131154712](https://github.com/real-sma11/Engineering_template/actions/runs/50131154712), attempt 1, workflow 455890623, draft #3 registration [50131140296](https://github.com/real-sma11/Engineering_template/actions/runs/50131140296) and the exact commit above. The parent read the four job results and logs.

| Job | Result |
|---|---|
| quick | All three plan lints had zero failures or warnings. Guard passed 663/663. |
| linux | 61 passed in 63 seconds, zero skipped, zero temporary folders left. |
| windows | 61 passed in 161 seconds, zero skipped, zero temporary folders left. |
| CI gate | PASS with all three dependencies successful. |

Both heavy jobs verified two package integrity pins for Codex CLI 0.177.4. In each profile they observed three shell denials and passed three automatic compactions, untrusted and spill controls. Each hybrid run also observed missing-pin STOP and denial. These results satisfy HYB-008. Each later head requires its own review and dispatch.

## Internal kit path fix · 17 December 2026

[Dispatch 50185268770](https://github.com/real-sma11/Engineering_template/actions/runs/50185268770) ran on `20c5e50d57b31bf53f00395e6bd27318d67043a5` after the fix in `16ae282`. The watcher matched draft registration [50185258105](https://github.com/real-sma11/Engineering_template/actions/runs/50185258105), workflow 455890623 and attempt 1. Quick passed three plan lints and 663 guard checks. Linux ran 61 tests in 59 seconds and Windows ran 61 in 258 seconds. Both had zero skips and leftovers. Each verified two package pins and ran both CLI 0.177.4 profiles with three automatic compactions, three shell denials, untrusted and spill controls, plus missing-pin STOP and denial for hybrid. The aggregate passed.

Locally the parent passed 21 focused tests, all plan lints, 663 guard cases, 155 dashboard checks, a clean base comparison and 61 registered cases with zero skips or leftovers in 828 seconds. The independent review exposed additional activation gaps. These results cannot close HYB-013.
