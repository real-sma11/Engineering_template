---
name: feature
description: >-
  Load when the owner wants something new in a product that is already set up: they type /feature ($feature in Codex) or
  say "I want to add ...", "can it also ...", "a client asked for ...". A few guided questions, checked against the
  authority documents, that end in a one-page note the owner approves and a numbered plan. Do NOT load for a defect
  (debugging-playbook), a feature already in a plan (orchestrator), or the setup interview of a new project.
argument-hint: "[what you want, in your own words]"
---

# A new feature: from an idea to a plan

The owner has an idea. They need a few good questions, not the setup interview: the authority documents already hold
most of the answers. Nothing is built here. The result is an approved note and a plan.

## 1. Read before you ask

1. The authority documents `CLAUDE.md` lists: what the product promises, what it deliberately is not, who may do what,
   its limits, its words, the order of work.
2. Earlier rulings (your memory, `docs/plans/`, `docs/follow_ups.md`) and the work order (`docs/plan_sequence.md`).
3. The code the feature would touch: what exists already, and who uses it.

Never ask what these answer. Say what you found and where, and let the owner correct it.

## 2. Say what size it is

- **A small change:** say so and skip the questions, never the check. Do §4, then write the note in three lines. If §4
  finds anything, it is not small.
- **One plan:** go on.
- **Several plans:** say so, and agree on the first part that is useful by itself. The rest is noted, not planned.

## 3. Ask, at most two rounds of four

Use the form of `decision-briefs` §3: context, options, your recommendation, answered with "1a; 2b". Ask only what is
still open. In this order:

1. **The problem.** Who needs this, what goes wrong for them today, and is that seen, told or a guess?
2. **The smallest useful version.** What must it do, and what will it not do this time?
3. **Who may use it and see it**, and what changes for people and data already there.
4. **How you will know it works.** What would you try yourself?

Then only what the feature touches: deleting or sharing data, a limit, a price, an outside service, AI, what happens
when it fails. For a new screen or an awkward rule, show a page instead of describing it (`decision-briefs` §3). When a
client has the answer, offer the questionnaire there.

## 4. Check it against the law

For each authority document say one of:

- **Fits.** Name the section it rests on.
- **Needs a ruling.** The feature breaks a law, a limit, an invariant or something the product "is not", or touches
  anything else in `change-control` §4 (that the owner wants the feature is settled by their asking; its place in the
  order is ruled in §6). Quote the text with its document and section, and ask, with "do not build it" as a real option.
  Never bend the feature quietly to fit, and never edit the document before the ruling.

## 5. The note

One page in plain words: the problem; what it does; the first version; what it will not do; who may use it; what it
touches in the rules, with each ruling; how you will check it; what is still a guess. No client or personal names: the
plan is committed, and some repositories are public. The owner replies "approved" or says what to change.

Save the note and the owner's reply, word for word, in your file memory the same day. Until the plan exists, that is the
only copy.

## 6. Turn it into a plan

1. Number, branch and worktree as `orchestrator` §2 says. Move any pages you showed into that worktree's
   `docs/gate-reports/plan-NNN/`.
2. Have the `planner` write the plan there. Its brief holds the whole note, because it cannot see this conversation. The
   note fills the plan: the problem in §1, what it does in §3, what it will not do in §5, how to check it in §7, the
   rulings in §9. "Origin" holds the owner's approving words and the date.
3. Propose its place in the work order; once the owner rules it, add it to `docs/plan_sequence.md` in that worktree.
   Commit and push the branch. Until the plan is on the default branch, your memory's `project_state.md` names it, its
   branch, its worktree path and its ruled place ("not placed yet" before the ruling), or the next session will not see
   it.
4. Stop there. Design review and the build follow the work order.

## Common mistakes

- **Running the interview again.** More than eight questions means you did not read enough first.
- **Asking the owner about engineering.** Which table or library to use is yours to settle.
- **Agreeing with everything.** If the product already does it, or the smallest version is smaller than asked, say so.
