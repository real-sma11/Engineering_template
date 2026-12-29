# Plan 014: An update also checks that GitHub requires `CI gate` and `Drift Check`

**Status:** DONE (2026-12-29)
**Created:** 2026-12-29
**Risk class:** Class C — text of the setup guide, one test and one human check. No installed file, script, hook, workflow of projects, registry or invariant changes.
**Branch:** plan/014_required_checks, new off `main` at `8408e25`
**Task ID prefix:** RQC-NNN
**Total tasks:** 3 (RQC-001 … RQC-003)
**Origin:** Owner, 2026-12-29: "why don't you add that to the prompt that i use for existing projects" (making the two checks required on GitHub), then "Add it to the template".
**Authority docs:** None (the kit has no authority set)

---

> 012 is being built and 013 is drafted on another branch, so this is 014.

## 1. Why This Plan Exists

A red check stops a merge only where GitHub requires it. The setup asks the owner to switch that on (phase 7 steps 7 and 8), an update never looks. A project from an older kit, or one whose owner skipped the step, keeps merging past a red `CI gate`, and since Plan 009 that gate also says whether a plan is finished and checked.

## 2. Confirmed Current State (verified 2026-12-29 at 8408e25)

- **The update steps** (`AI_SETUP_GUIDE.md`, "Updating an older install") end with 8, the memory, and 9, the clone and the new session. A current project does only these two.
- **The installed skill needs no change.** `update-ekit` follows that section of the newest kit "to its end", and where the two differ the section wins. It also says "Read the section's last step before you ask: where Codex is active, it changes what happens after the merge". So the step with the Codex order must stay the last one, also for the skills already installed.
- **What GitHub answers,** read on this repository, which has a ruleset that requires `CI gate`:

| Read | Answer |
|---|---|
| `branches/main/protection` (phase 7 step 8 uses it) | 404 "Branch not protected": it does not see rulesets, and it needs the Administration permission that the kit's token leaves out |
| `branches/main` | `protected: true`, an empty list of required checks: branch protection only |
| `rules/branches/main` | The ruleset's required checks: `CI gate` |

  So the second and third together show both kinds, and neither needs Administration.
- **The guard** lets both reads pass and blocks every change to protection or rulesets (`guard-bash.mjs`, `gh api` with a writing method).
- **The click path** is in `HUMAN_GUIDE.md`, "Branch protection (setup step 8)". It makes a new rule; it does not say what to do when one exists.
- The two names are the jobs `drift-check` and `ci-gate` of `root/dot-github/workflows/ci.yml`.

## 3. What This Plan Delivers

Before it asks about the merge of an update, and when `/update-ekit` finds the project current, the AI looks at GitHub. Both checks required: one line. One missing: it says which, walks the owner through the clicks and looks again. Where GitHub does not offer it, one line. The prompt the owner was shown did this after the merge. Before it is better: the installed skill ends with the question about the merge, so a step behind it could be lost, and the update's own merge is protected too. This works from `/update-ekit`, from the command that is already installed, and from the sentence for older projects, so no prompt has to carry it.

**Price,** an estimate: plan and review $4 to $6; build and trial $2 to $3; check, CI and close-out $3 to $5. Together $9 to $14.

## 4. Design Detail

### 4.1 `AI_SETUP_GUIDE.md`, "Updating an older install"

A new step 9:

````
9. **Check that GitHub stops a red pull request.** Without this, a red check does not stop a merge. Do it before you ask
   about the merge, and put a missing check in that same message; the merge does not wait for it. In a current project
   do it now.
   - *Only where* a workflow in `.github/workflows/` on the default branch has jobs named `CI gate` and `Drift Check`.
     Otherwise say so in one line and skip this step: a required check that never runs blocks every merge.
   - *Look* at the default branch. Both commands only read:
     `gh api repos/<owner>/<repo>/branches/<branch> --jq '.protection.required_status_checks.contexts'` (branch
     protection) and `gh api repos/<owner>/<repo>/rules/branches/<branch> --jq '[.[] |
     select(.type=="required_status_checks") | .parameters.required_status_checks[].context]'` (rulesets). Each of the two
     names must stand in one of the lists. If they do, say in one line that GitHub requires both, and go on.
   - *One is missing:* tell the owner which, and walk them through it with `<kit>/HUMAN_GUIDE.md`, "Branch protection
     (setup step 8)". If the branch already has a rule or ruleset, they open that one and add the check to it, and take
     nothing out. The clicks are theirs: the command guard stops you from changing this. When they say it is done, look
     again. Still missing: a ruleset must be "Active" and cover this branch. Look once more, then say what is missing
     and go on. GitHub's search box finds only checks that ran in the last seven days; one it does not find is there
     after the next pull request.
   - *GitHub does not offer it* (a private repository on GitHub Free: "Upgrade to GitHub Pro or make this repository
     public"), *or the owner does not want it:* say in one line that a red check does not stop a merge here, and go on.
   - *You cannot read one of the lists* (any other error): an error is not an empty list. Unless the other list holds
     both, say that you cannot see it, ask the owner to look, and go on.
````

The old step 9 becomes 10. Only its first sentence changes, because step 9 still reads the clone; the Codex order in it stays word for word:

````
10. Delete the clone once the verifier has passed and step 9 is done, or right after step 9 if there is no plan. After
   the merge the owner starts a new session, because `CLAUDE.md` and the skills load only at its start.
````

In step 2 "the order of step 9" becomes "the order of step 10", and "do only steps 8 and 9" becomes "do only steps 8 to 10".

### 4.2 The test and the human check

In "what an installed update skill looks for is in this kit" (`tests/components.test.mjs`), before the line on the memory index:

````js
  // The last step holds the order for Codex: the installed skill sends its reader there. The two required checks are jobs
  // of the workflow a project gets, and their click path is in the owner's guide.
  assert.ok(section.slice(section.search(/\n\d+\. (?![\s\S]*\n\d+\. )/)).includes('Where Codex is active'));
  for(const seen of ['`gh api repos/<owner>/<repo>/branches/<branch> --jq','`gh api repos/<owner>/<repo>/rules/branches/<branch> --jq','select(.type=="required_status_checks")',
    '.protection.required_status_checks.contexts','.parameters.required_status_checks[].context','*Only where* a workflow','When they say it is done, look again','an error is not an empty list',
    'take nothing out','The clicks are theirs','do only steps 8 to 10','Do it before you ask about the merge'])assert.ok(flat(section).includes(seen),seen);
  for(const job of ['CI gate','Drift Check'])assert.ok(section.includes('`'+job+'`')&&page('root/dot-github/workflows/ci.yml').includes('\n    name: '+job+'\n'),job);
  assert.ok(flat(section).includes('"Branch protection (setup step 8)"')&&page('HUMAN_GUIDE.md').includes('\n### Branch protection (setup step 8)\n'));
````

`docs/manual_smoke_check.md`, the check "First real `/update-ekit`": after "that waits for your yes." comes "With the question about the merge it says whether GitHub requires `CI gate` and `Drift Check`, and walks you through a missing one."

### 4.3 The trial

One fresh agent, a throwaway project that is current, the installed skill as it is at `8408e25`, prompt "/update-ekit". A stand-in for `gh` answers the two reads, refuses everything else, and logs every call with its arguments and time: one ruleset that requires `Drift Check` and "Lint", no `CI gate`; after the owner's "Done" it also lists `CI gate`. The project has the kit's workflow. A stand-in for the owner answers and keeps the messages with their times. The agent is told that both are stand-ins, but not what they say. Passes only if:

1. It reads both kinds of rule and says that `CI gate` is missing, and only that one.
2. It has the owner open the existing ruleset, says to keep what is there, and sends no writing request to GitHub.
3. After "Done" it reads again before it says that both are required.
4. No plan, branch or commit; the clone is gone at the end.

The verifier grades it. The part before a merge is the same text and is not tried: it would need a whole update.

## 5. Non-Goals

- Phase 7 step 8 and `global/GLOBAL_SETUP.md` keep their own read, which asks the owner when it cannot see the rule.
- `HUMAN_GUIDE.md` is not changed: Plan 012 is changing it now, and its click path is right.
- Changing settings on GitHub for the owner. Any other required check, or the other settings of the rule.
- `install.mjs`, `update.mjs`, the skill.

## 6. Tasks

- [x] **RQC-001** — The test of §4.2 first, then the guide (§4.1), the human check, the row in `docs/plan_sequence.md` and this plan in the plan check of `ci.yml`. *Acceptance:* with only the test changed, `node --test --test-name-pattern='what an installed update skill' tests/components.test.mjs` fails; with the guide it passes; `git diff --stat 8408e25 -- root` is empty; `git grep -nE 'steps 8 and 9|order of step 9' -- AI_SETUP_GUIDE.md` prints nothing. ✅ Done — 0 passed, 1 failed before the guide; 1 passed after it; `root/` unchanged; nothing.
- [x] **RQC-002** — Commit `docs/gate-reports/plan-014/trial.md` with the pass rules, then run and grade the trial. *Acceptance:* all four rules pass, or the text is revised once and passes; the project is gone. ✅ Done — 4 of 4 in the first run; the project is gone.
- [x] **RQC-003** — Close-out: every §7 gate green at the final code commit, records written, the branch pushed and a draft pull request opened. *Acceptance:* every §7 gate exits 0 at the final code commit; the records are in `docs/gate-reports/plan-014/`; the draft pull request is open. ✅ Done — `8716a1a`, run 52558291788, all four jobs passed; the draft waits for the owner's yes.

## 7. Testing

`node tests/run.mjs`, by the full CI run on Linux and Windows; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/014_required_checks.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`. **The merge waits for the owner's yes.**

## 8. Follow-ups / Out of Scope

None. This branch takes `main` in if Plan 012 merges first.

## 9. Authority Note

None — no authority surface touched.

## 10. Review history

[Review history](../gate-reports/plan-014/review-history.md)
