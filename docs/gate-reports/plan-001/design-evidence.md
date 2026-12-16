# Plan 001 • Evidence before implementation

On 14 December 2026, the orchestrator tested the kit at `997dc4ce3ed30131f85f23048df4abc58db1cb28` on Windows. These are baseline observations and disposable experiments. They do not clear any implementation task.

## Where the harness runs

The source kit holds its deliverables under `root/`. Its own root has no installed workflow, package manifest, signed authority set or existing plan queue. The source plan, its reviews and its handoff belong in the top-level `docs/` directory, outside that payload. The script defaults resolve two levels above the running script. Use `--root .` for kit numbering and plan linting. Run project drift checks inside a disposable **installed** project.

| Baseline check | Observation |
|---|---|
| Node 24.22.0 syntax check | All seven tracked JavaScript modules parsed. |
| `node root/dot-claude/hooks/guard-bash.mjs --self-test` | 663 of 663 cases passed with the intended parser. |
| Clean Git repository, dry run then install | Dry run left only Git metadata. Install copied 63 files and added three ignore lines. Installed 16 project skills and eight role definitions. |
| Installed `node scripts/eng/drift-check.mjs` before filling project values | Five passes, four warnings and zero failures. The warnings concern registry sign-off, placeholders, database setup and row-level security. This is an unfilled fixture, not a release gate. |

## What the CLI sent after three compactions

A temporary project and isolated Codex home used the Windows desktop bundle's CLI 0.177.4, a read-only session and a scripted Responses endpoint on loopback. The endpoint returned fixed outputs. No authenticated model was involved. The experiment copied the project skills to `.agents/skills`, configured the fallback filename `CLAUDE.md` and gave project instructions 131,072 bytes. It requested both startup skills explicitly. The test edited a unique policy marker on disk immediately after the first request.

A disposable hook used Git root discovery, included a handoff named `005_smoke.md` and, for compact events, added both skill files to the briefing. The configured context limit was 9,500 approximate tokens. A separate hook denied harmless test commands with exit 2. The local endpoint reported 140,000 input tokens against an 80,000 threshold on requests 1, 3 and 5. Even-numbered requests asked for summaries. The recorded event order for each cycle was PreToolUse, PreCompact (auto), PostCompact (auto), SessionStart (compact), then the next request.

| Request | Complete original policy | Changed policy marker | Complete orchestrator | Complete change-control | Handoff named |
|---|---|---|---|---|---|
| 1, initial | Yes | Before edit | Yes | Yes | Yes |
| 3, first continuation | Yes | Absent | Yes | Yes | Yes |
| 5, second continuation | Yes | Absent | Yes | Yes | Yes |
| 7, third continuation | Yes | Absent | Yes | Yes | Yes |

The comparison searched outgoing message text for each whole file after normalizing line endings and trimming outer whitespace. Separate controls in the preceding evaluation found both skill end markers missing without injection and one missing at the default output limit. The recovered text can therefore include stale instructions even when both skills arrive intact. A path or a marker alone cannot prove full delivery.

## Where a green result can mislead

- **Trust.** The hook list showed new, trusted and modified definitions as expected. A script-only comment edit left local trust unchanged. In a separate control an edited command definition was skipped while the process still exited successfully. Check both trust and execution. Keep the trust decision with the operator.
- **Shell.** Default, PowerShell and Bash requests all yielded the same command-only input under the Bash tool name. No shell or subagent identifier was present. The hook denied each call before the shell ran. These observations concern the payload only.
- **Guard trade-off.** Earlier replay on this revision found 30 of 98 prohibited PowerShell fixtures missed by Bash alone. Blocking if either parser objects retained all expected blocks and rejected eight of 195 allowed cases. This follows from including the correct parser for each fixture. New adversarial inputs and independent allowed examples are necessary.
- **Limits.** The probes do not establish model compliance, Desktop behaviour, crash recovery, subagent isolation, GitHub permissions or live CI. Record those separately before claiming support. The prototype and simulation settings belong in test fixtures only.

## Reference points

OpenAI documents [instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [hook lifecycle and context limits](https://learn.chatgpt.com/docs/hooks), [agent permissions](https://learn.chatgpt.com/docs/agent-configuration/subagents), [skills](https://learn.chatgpt.com/docs/build-skills) and [compaction configuration](https://learn.chatgpt.com/docs/config-file/config-reference). Recheck the installed client when reproducing this experiment.
