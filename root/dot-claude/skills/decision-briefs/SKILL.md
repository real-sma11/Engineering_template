---
name: decision-briefs
description: >-
  Load when work needs a decision only the owner can make — a product behaviour, a price or limit, an authority
  edit, a new invariant, a raised bound, deleting live data, a plan's `[NEEDS CLARIFICATION]` markers — or when a
  ruling arrives and must be recorded. Covers the mini-brief per question (context in product terms, options with
  what users would see and the cost, a recommendation), numbering so the owner can answer "1a; 2 yes", grouping,
  plain language, recording the ruling verbatim the same day, and when NOT to ask. Triggers: "ask the owner",
  "needs a ruling", "decision brief", "open questions", "the owner answered". Do NOT load for engineering choices
  the specs settle (decide them), what needs a ruling at all (change-control §4), or status reports (orchestrator §6).
---

# Decision briefs

The owner of {{PROJECT_NAME}} is not an engineer and does not read code. They decide quickly and well when each
question explains its effect on users, offers real options and recommends one. They cannot decide from a list of
IDs, and they do not need an essay for each item.

## 1. When to ask, and when not to

Ask only when the decision is the owner's (`change-control` §4): product behaviour users will see, prices and limits,
authority documents, invariants, bounds, deleting or rewriting live data, deprecations, reversing an earlier ruling,
anything needing their accounts, secrets, dashboards, devices or a deploy.

Do **not** ask about engineering choices the specs, the architecture or an earlier ruling already settle; which
agent or model to use within the standing rules; whether to fix a finding (always fix it); whether to continue the
ruled work order. Decide those and report the outcome. Asking the owner to choose between two implementations of
the same behaviour wastes their time; "code churn" is not a reason to ask either.

Before asking, check memory and the plans for an existing ruling. Re-asking a settled question erodes trust.

## 2. Research before you write

For each question: read the code and the authority documents yourself (not another agent's summary), confirm what
happens today, and work out what each option changes for users and what it costs (time, money, risk, later work).
Quote authority text from the document itself.

## 3. The mini-brief

Use `docs/templates/decision_brief.md`. Each question, numbered:

```
### 1. <the question in one plain line>

What this is: <the feature or situation, in words a user would use>
What happens today: <the current behaviour, from the code, plainly>
Why it needs you: <why it is a product / money / risk decision, not an engineering one>

Options
  a) <option> — users see: <effect>. Cost: <effort, money, risk>.
  b) <option> — users see: <effect>. Cost: <…>.
  (c) …)

Recommendation: <letter>, because <one or two plain reasons>.
```

- Plain language. No file paths, function names, acronyms or internal IDs unless the owner asked for them; when a
  term is unavoidable, explain it in the same sentence.
- Real options only, usually two or three. Include "do nothing / not now" when it is genuinely possible.
- Say what you would do and why; the owner can overrule.
- Lettered options under numbered questions let the owner answer "1a; 2b; 3 yes".
- **A question about how a new screen looks or flows is shown, not described.** Make one self-contained page per option,
  with real words and made-up data, that reads well at a phone and a desktop width.
- **A question about how something behaves** (who may do what, what happens next, what can be undone) can be a page the
  owner clicks through: a button for each action, the current state in plain words, and two or three guided cases, one
  of them awkward.
- Keep such pages with the plan's records (`docs/gate-reports/plan-NNN/`), or in the scratch directory until the plan
  has a number and a worktree; the ruling names the file. No client or personal names in them: they are committed, and
  some repositories are public. They picture the choice and are never reused as product code.
- **The answer is in someone else's head** (a client, an expert): write a one-page questionnaire the owner can forward.
  Why it matters and how long it takes, the most important questions first, one idea per question, room to answer, and
  "I don't know" allowed. The replies are information; the owner still makes the ruling.

For one weighty escalation (an authority conflict, a security trade-off), use the longer form: summary, why the
work exists, options, what the authority documents say (quoted), what the code does, recommendation.

## 4. Sending

- Group related questions; send one group, then stop and wait for a plain-text answer. Do not continue on an
  assumed answer.
- Put the questions first in the message, before any status.
- Send a notification when work stops on a ruling (the owner may not be watching the conversation). Do not notify
  for routine progress.
- If the answer is ambiguous, ask one short follow-up quoting their words; do not interpret silently.

## 5. Recording the ruling (same day, before the next question)

1. **Memory:** one file per ruling, with the owner's words **verbatim**, the date, the question it answered, and a
   "how to apply" line; add one index line to `MEMORY.md`.
2. **The plan:** replace each `[NEEDS CLARIFICATION]` marker with the answer and "(owner, YYYY-MM-DD)"; quote
   authority-related rulings in §9.
3. **The ledgers:** close the `docs/follow_ups.md` entry if there was one; add a
   `docs/operations/things_to_do_at_launch.md` entry if the ruling is "for now, while there are no users".
4. If you interpreted the ruling to apply it, write "my interpretation:" before that part, so it is never mistaken
   for the owner's words.

## 6. Example

> ### 1. When someone deletes their account, what happens to shared projects they own?
> What this is: a user who owns a project other people also work in deletes their account.
> What happens today: the project is deleted with the account, and the other people lose access.
> Why it needs you: it decides whose data survives an account deletion.
> Options
>   a) Hand it to the longest-standing other member — users see: the project stays; one person becomes owner.
>      Cost: about a day; no risk to other data.
>   b) Delete it, but warn members 30 days ahead — users see: a warning e-mail, then the project goes. Cost: two days.
> Recommendation: a, because nobody loses work they did not choose to lose.

## Common mistakes

- **A bare list.** "Q3: recommend B" gives the owner nothing to decide with; they have to ask for context.
- **Mechanism instead of effect.** "Change the foreign key to cascade" means nothing to the owner; "deleting X also
  deletes Y" does.
- **Recording later.** A known failure: a ruling not written down the same day is asked again a week later.
- **Paraphrasing the ruling.** The paraphrase drifted from what was said. Keep the words verbatim.
- **Designing around the question while waiting.** The answer invalidated the design. Wait, or work on something
  else.
