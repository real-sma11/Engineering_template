# Sessions in the cloud, and sessions without the command guard

For the main session. `CLAUDE.md`, "Starting a Session", says when to read this. In the lines below `R` stands for
`repos/<owner>/<repo>` and `<default>` for the default branch.

1. **Find out where you are.** If the test was not run yet, run `git stash drop no-such-stash`. Only a refusal that
   carries the text `guard-bash:` means that the command guard runs. `$CLAUDE_CODE_REMOTE` is `true` in a cloud session.
   **No guard on the owner's own computer:** stop, change nothing, and say so. In Claude Desktop say: "The guard does
   not run here. Do not build in Desktop. Use a terminal." In a terminal: something is broken (`HUMAN_GUIDE.md` of the
   kit, section 11). Points 2 to 9 are for the cloud.
2. **First commands,** because a cloud clone may hold one branch and no history: `git remote set-branches origin '*'`,
   then `git fetch --prune --unshallow`. If git says that the clone is complete: `git fetch --prune`.
3. **Is the default branch protected against this session?** Check it before anything is built. One of the two kinds of
   rule must pass whole. An error, an empty answer or a missing item counts as not protected.
   - Ruleset: `gh api R/rules/branches/<default> --jq '.[] | [.type, .ruleset_id, ([.parameters.required_status_checks[]?.context] | join(","))] | @tsv'`
     lists `pull_request`, `non_fast_forward`, and `required_status_checks` with `CI gate`. For every number it shows,
     `gh api R/rulesets/<number> --jq .current_user_can_bypass` prints `never`.
   - Older kind: `gh api R/branches/<default>/protection --jq '[(.required_status_checks.contexts | index("CI gate")) != null, (.required_pull_request_reviews | . != null and ([.bypass_pull_request_allowances[]?[]?] == [])), .enforce_admins.enabled, .allow_force_pushes.enabled == false]'`
     prints `[true,true,true,true]`: the check, no direct push, no bypass, no force-push.

   **Not protected:** tell the owner what is missing, and do plans and reviews only. If `Drift Check` is not named, tell
   the owner and go on: `CI gate` is red when Drift Check is.
4. **Without the guard its rules in `CLAUDE.md` still hold, by your own care:** no push to the default branch, no
   force-push, no `git stash` but the test, no change of rulesets, protection or repository settings, although this
   session's rights would allow it. Before a change of the authority docs: get the ruling, then show the exact change in
   the chat and wait for the yes. Do not hand out the `!` line of `change-control` §4 in a cloud session: nobody has seen
   it run there. Commit and push after each green step, because this session's disk can vanish.
5. **Pull requests.** The refusal of `gh pr` prints the lines for create, ready and back to draft. Use them, and always
   create with `-F draft=true`. Never use `…/ccr/auto_merge`, although the refusal offers it too. `gh run`,
   `gh workflow` and `gh pr diff N` work unchanged. The rest:
   - Checks: `gh api R/commits/<head>/check-runs --jq '[.check_runs[]] | group_by(.name)[] | max_by(.started_at) | [.name,.status,.conclusion] | @tsv'`.
     Only the newest run of each name counts: the draft's own red `CI gate` stays on the commit.
   - Bring up to date: `gh api -X PUT R/pulls/N/update-branch`
   - Merge: `gh api -X PUT R/pulls/N/merge -f merge_method=squash -f sha=<head>`. With `sha` GitHub refuses when the
     branch moved after the check.
6. **Who merges.** `closeout-guard.mjs` runs before ready and before the merge, as everywhere. Then **the owner clicks**
   "Squash and merge", with the link and the reason from you, in two cases: the guard runs here (it refuses the merge
   line), or the pull request changes `CLAUDE.md`, `docs/operations/cloud_sessions.md`, or a file in `.github/`,
   `.claude/`, `.codex/`, `scripts/eng/` or the authority docs. To see that, from any folder: `git fetch origin`, then
   `git diff --no-renames --name-only origin/<default>...<head>`, where `<head>` is the commit you would give as `sha`.
   An error or an empty list: the owner clicks. Otherwise you merge with the line above. A refusal is never a reason to
   look for another way.
7. **Models and roles.** A role whose model is not offered runs on the strongest model that is, never on a weaker one
   without the owner's ruling. Write role, wanted and used model into the table "Stages" of `gates.md`. If the skills or
   roles are not registered, read the skill's file `.claude/skills/<name>/SKILL.md`, and give the agent the path of its
   role file. Every brief says whether a guard runs.
8. **What is missing.** No memory folder: start from the newest handoff and `docs/plan_sequence.md`, and write rulings
   into the plan or the handoff the same day. No watchdog where an agent call blocks: make the stages smaller. "Auto-fix"
   of the app stays off: two hands on one branch break the close-out order.
9. **Setup, `/update-ekit` and changes of the guard's files:** stop, and ask the owner to start it on their computer, in
   Claude Desktop (mode Manual) or in a terminal (default mode), not from Duet or a project. Such a task runs in auto
   mode, and there the guard refuses.
