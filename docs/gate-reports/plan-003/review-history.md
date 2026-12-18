# Plan 003 design review

## Round 1 · 2026-12-16

Plan `9063206`, source `51f1b22`. Both reviewers requested changes. All findings below were accepted and folded into §§4, 6 and 7. The dispositions describe the revised contract. Implementation evidence belongs in the gates record.

| Finding | Evidence and failure | Revision and proof required |
|---|---|---|
| design-1 major | `install.mjs:69–85,124–149` can force stock hooks over a valid pin. | HYB-005 refuses hybrid traces. HYB-003 verifies both adapter hashes. Test forced rerun and substitution. |
| design-2 major | Terminal CRLF changed the release digest under checkout conversion. | HYB-003 canonicalizes only the payload terminator and keeps exact cache bytes. HYB-005 checks Git attributes. Clone with both autocrlf settings. |
| design-3 major | `enable-codex.mjs:39–41,156–195` can downgrade the session through a valid older upgrade. | HYB-004 omits the literal token but exports the function. HYB-006 loads kit validation lazily and generates both files. Test old activation and upgrade refusal, legacy copied kits and doctor. |
| design-4 major | Claude startup lines 58–71 can select another project's memory by slug. | HYB-003/004 check canonical ownership before import. Test collisions and linked checkout precedence. |
| design-5 minor | New engine sources fail old pristine hook comparison. | HYB-002 emits a standalone staging tree. Test a changed release and rollback without a second install. |
| design-6 minor | Consumer CI template lines 62–65 use Node 22. | HYB-009 specifies dedicated Node 24 and restoring project tooling. Exercise commands under 24. |
| security-1 blocker | `codex/.codex/guard.mjs:19–28` trusts the current Claude guard after partial rollback. | HYB-006 adds independent preflight before every route. Substitute stock guard with and without lock and verify denial. |
| security-2 major | Claude slug lookup ignores Codex ownership records. | HYB-003/004 require verified ownership, explicit consent and safe paths. Test unbound and foreign candidates without leaking pointers. |
| security-3 blocker | Git status ran the reviewer's configured monitor before refusal. | HYB-005 hardens Git before inspection and avoids importing project code. Compare raw snapshots and marker absence. |
| security-4 major | `tests/probe.mjs:14–17` runs only stock activation. | HYB-008 exercises both profiles in isolated homes, including hybrid CLI missing-pin controls. |
| security-5 major | Stock lifecycle cases never inventory generated hybrid files. | HYB-001 adds hybrid lifecycle, receipt, recovery, drift and stale-session controls for HYB-006. |
| security-6 major | A module crash could satisfy a generic nonzero check. | HYB-001 asserts precise refusal and STOP contracts with healthy controls, unchanged records and no canary leaks. |

One verifier serves activation, startup and recovery. The existing binding format avoids a second memory registry. Default installation and legacy Codex output remain unchanged outside hybrid traces. No owner ruling identified.

## Fix-check

The design reviewer checked the changed sections and all twelve dispositions at `a25b4b2` against `9063206`. PASS, no new findings. This ends design review. Runtime proof follows in the build.

## Windows review of the import · 17 December 2026

The independent Astra high reviewer found that `hybrid/pack.mjs` accepted `working-tree-encoding=unspecified` on the vendor. Applying succeeded, then staging failed with exit 128. Literal `unset` passed preview too. The parent confirmed that both produce encoding errors in Git for Windows 2.51.0. A disabled attribute and a literal value can print identically. The reviewer also reported that `ENG_DEFAULT_BRANCH=-invalid` passed preview. A full ref can be legal while the branch name is invalid. The review stopped at a usage limit before a verdict. These findings require regression tests and independent recheck.

### HYB-005 disposition

The new checks in `5c370cd` reproduced both missing refusals on `5736e84`. The integrator fixed them in `f134ec3`. Git's all-attributes view omits absent encoding but reports the two literal names. Refuse any reported output encoding before status or conversion, including an explicitly disabled one whose value is ambiguous. Clearing the attribute with `!working-tree-encoding` remains supported. The installer now checks exact branch spelling using the same Git branch validation as the installed guard. This rejects `HEAD`, a leading dash and previous-branch shorthand. Both preview and apply check for unchanged project, index and cache on refusal. The parent reran both hybrid files with all 21 tests passing.

### Independent fix-check at f134ec3

PASS. In an isolated clone a different GPT-6.3 Astra reviewer at high effort substituted the prior production blobs from `5736e84` under the new tests. Both refusal assertions failed while the five-path control passed. Restoring the reviewed bytes gave three passes and zero skips. Another 35 calls checked encoding values and resets on all five paths. The reviewer found no residual changes or temporary projects.

### Windows path correction

Hosted Windows rejected valid paths. In an independent local reproduction the same directory worked by its long name and failed by its 8.3 name. Regression commit `13f8f58` added a parent alias, a redirected source directory and a linked bootstrap to existing cases. `2f62680` uses a canonical kit root and checks the native identity of each entry against its expected path. All three short-path cases and the adapter parity case passed. Hosted Linux and Windows both passed the manifest and CLI probes. See [dispatch evidence](gates.md).

### Internal kit directory redirect · 17 December 2026

An independent Windows reviewer applied the three alias tests to the prior code. Two failed. All three passed after restoring `2f62680`. A further experiment redirected kit A's `hybrid/` directory through a junction to kit B's `hybrid/`. Normal Node resolution selected B's release 0.1.8 through A's pack command on both long and short paths. A's installer also applied that release. Preserving the main module's path changed the outcome. The reviewer stopped before a verdict. This is a separate defect from accepting a valid alias above the kit root.

At `22ffe8d` all three new controls failed. Direct packaging selected version 0.1.1 from the second kit and both installers ran both redirected modules. The integrator fixed the paths in `16ae282`. The pack command checks the entry relative to the requested root. The installers validate both hybrid module paths before importing either. Tests also cover hard links, unchanged state and valid aliases above the root. Five focused cases passed with zero skips. Direct invocation still requires a trusted executable kit. Entry checks cannot authenticate the program Node has already started.

### Independent review of the full draft at 20c5e50

The reviewer found two more HYB-005 failures. A clean clone with `core.autocrlf=true` and `core.safecrlf=true` accepted preview and apply. Staging either the new guard or payload failed with exit 128 because checkout would replace LF with CRLF. The parent confirmed that reading the Git object hash alone succeeds on a file that Git refuses to stage. A reviewed `text eol=lf` rule allowed the same file to stage.

Separately, activation succeeded without the orchestrator skill or the reviewer role. Doctor and strict drift could pass while Codex rejected the missing role. An unresolved template token in an extra settings environment value also passed preview. These are base-installation requirements even on Claude-only projects. Neither failure needs a change to the default installed files.

The integrator reproduced both defects independently. At `33178c3` the two extended cases failed on the missing orchestrator and strict line-ending refusals. The tests exercise both preview and apply with snapshot checks. Positive controls retain a custom skill, local policy additions, a filled extra setting and successful staging of all five outputs under strict checks.

The fix in `ae092c2` checks the reviewed kit's eight role and sixteen skill names against tracked, filled project definitions. Extra skills cannot stand in for missing definitions. It checks the complete settings environment and restricts incompatible line endings only when activating hybrid. The integrator's five focused Windows tests passed without skips or leftovers. Independent recheck follows.
