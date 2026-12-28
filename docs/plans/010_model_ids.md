# Plan 010: Move the shipped Claude model ids from 5.5 to 5.6

**Status:** DONE (2026-12-28)
**Created:** 2026-12-28
**Risk class:** Class B — one line in each of eight installed role files and three guides that quote them; one sentence in the setup guide. No script, hook, check, effort level, tool list, registry or invariant changes.
**Branch:** plan/010_model_ids, new off `main` at `c41d3d1`
**Task ID prefix:** MID-NNN
**Total tasks:** 3 (MID-001 … MID-003)
**Origin:** Owner, 2026-12-28: "update models that use 5.5 to using 5.6".
**Authority docs:** None (the kit has no authority set)

---

> The number is 010 because the draft roadmap uses 006 to 009 and the owner calls those plans by these numbers. It is built first, so that later plans run their roles on the new ids.

## 1. Why This Plan Exists

The kit ships a default model id in each role file. All eight name a 5.5 model, and 5.6 models are out: `claude-opus-5-6` and `claude-sonnet-5-6`, at the same list price as the ids they replace. One difference matters for the role files: `claude-opus-5-6` needs 30-day data retention, so an organization with zero data retention gets an error where 5.5 worked. The setup guide says so where the model is chosen.

## 2. Confirmed Current State (verified 2026-12-28 at c41d3d1)

`git grep -nE 'claude-(opus|sonnet)-5-5'` finds:

- **Installed role files:** line 4 of each file in `root/dot-claude/agents/`. Seven name `claude-opus-5-5`; `implementer.md` names `claude-sonnet-5-5`.
- **`CODEX_SETUP.md:9`:** both ids, as "the shipped Claude defaults".
- **`grok_implement.md`:** lines 105 to 112 (the table of role files), 131, and 335. The same three places in `grok_implement.html`: lines 95, 99 and 173.

Line 335 (`.html` line 173, one list item) is a record of one Grok session on 2026-12-09: which agent files with `model: claude-opus-5-5` its list left out. It is history, not a default.

No test, golden, script, seed or other guide holds an id: `CLAUDE.template.md` and the setup guide use `{{MODEL_STRONG}}` and `{{MODEL_CHEAP}}`, filled at setup with what the owner's account offers. The effort levels the roles use (`medium`, `high`) exist on both 5.6 models. "5.5" in `system_constitution.md` is a section number.

Installed text is recorded in `tests/fixtures/base-install/paths.json`, so eight digests change. No golden holds a role file's text.

## 3. What This Plan Delivers

A project set up from now on starts with 5.6 ids in its role files. Projects that are already set up keep their own ids until the owner changes them or the update command (Plan 006) brings the new text in.

## 4. Design Detail

Replace `claude-opus-5-5` with `claude-opus-5-6` and `claude-sonnet-5-5` with `claude-sonnet-5-6` in the places of §2, except the one history item. Nothing else on those lines changes. `AI_SETUP_GUIDE.md`, phase 1 step 5, gets one sentence on zero data retention, without a model id so that it does not go out of date. The record of installed files is written again by its own script after the role files are committed.

## 5. Non-Goals

- Which tier or effort a role uses.
- The example prices of the dashboard: they are marked as examples to replace.
- Any OpenAI model id in the Codex files.

## 6. Tasks

- [x] **MID-001** — Change the eight files in `root/dot-claude/agents/`, run the suite once to see the record of installed files refuse the change, commit them, then write the record with `node tests/fixtures/create-manifest.mjs`. *Acceptance:* before the record is written, `node --test tests/install.test.mjs` fails only on "default installation preserves the recorded file set and digests"; after it, `git diff -U0 c41d3d1 -- tests/fixtures/base-install/paths.json` shows eight changed digests, all under `.claude/agents/`, and `grep -h '^model:' root/dot-claude/agents/*.md | sort | uniq -c` prints 7 `model: claude-opus-5-6` and 1 `model: claude-sonnet-5-6`; `generated-from.json` names the commit of the role files and holds `"uncommittedInstallChanges": []`. ✅ Done — only that case failed before the record was written (13 of 14 passed); eight digests changed; 7 and 1; the record names `5756275`.
- [x] **MID-002** — Change `CODEX_SETUP.md`, `grok_implement.md`, `grok_implement.html` and `AI_SETUP_GUIDE.md`; add this plan to `docs/plan_sequence.md` and to the plan check in `.github/workflows/ci.yml`. *Acceptance:* `git grep -nE 'claude-(opus|sonnet)-5-5' -- . ':!docs/'` prints two lines, `grok_implement.md:335` and `grok_implement.html:173`; `git grep -c 'claude-opus-5-6' -- grok_implement.md grok_implement.html CODEX_SETUP.md` prints 8, 2 and 1; `git grep -l 010_model_ids -- docs/plan_sequence.md .github/workflows/ci.yml` prints both; `git grep -c 'zero data retention' -- AI_SETUP_GUIDE.md` prints 1. ✅ Done — two lines left, both the history item; 8, 2 and 1; both files; `1`.
- [x] **MID-003** — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened. *Acceptance:* `docs/gate-reports/plan-010/gates.md` names the final code commit and its four-job run, all passed. ✅ Done — the final code commit and its run are in the [gate record](../gate-reports/plan-010/gates.md).

## 7. Testing

`node tests/run.mjs` (every case, none skipped); `node root/scripts/eng/plan-lint.mjs --root . docs/plans/010_model_ids.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; the four CI jobs on the final code commit, Linux and Windows.

## 8. Follow-ups / Out of Scope

None.

## 9. Authority Note

None — no authority surface touched.

## 10. Review history

[Review history](../gate-reports/plan-010/review-history.md)
