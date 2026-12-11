<!--
DECISION BRIEF TEMPLATE. One brief per question the owner must decide: a product, pricing, authority or direction
question the documents do not settle. The owner is not an engineer: write in terms of what users see, what it costs
and what can go wrong; no code, no file paths in the options. Group related briefs, send one group at a time, wait
for the answers. Record each answer verbatim, with the date, where it applies (the plan, docs/follow_ups.md, and
the AI's memory), and remove the matching marker from the plan.
-->

## Q<n> — <the question in one line, in product terms>

**What this is about.** <Two to four sentences: the situation, why it needs a decision now, which plan it blocks.>

**Options.**

- **(a) <short name>** — <what the user would see>. *Cost:* <build effort, running cost, risk, what it rules out>.
- **(b) <short name>** — <what the user would see>. *Cost:* <...>.
- **(c) <short name, if there is one>** — <...>. *Cost:* <...>.

**Recommendation: (<letter>).** <One to three sentences: why, and what would change the recommendation.>

**If there is no answer.** <What happens meanwhile: the plan waits / the work goes on with the safe default <x>, which
is easy to change later / nothing is blocked.>

**Reply with:** the letter, or your own answer in a sentence.

---

<!--
EXAMPLE (a made-up product: a shared shopping-list app)

## Q1 — What happens to a shared list when its owner deletes their account?

**What this is about.** Lists can be shared with family members. When the person who created a list deletes their
account, we currently delete the list too, and the others lose it without warning. Plan 014 (account deletion) cannot
be finished until this is decided.

**Options.**

- **(a) Delete the list** — the others see it disappear the moment the account is deleted. *Cost:* none; it is what
  the code does today. Users may lose lists they rely on.
- **(b) Hand the list to the longest-standing member** — the others keep the list; one of them becomes its owner and
  is told by e-mail. *Cost:* about two days of work; one new e-mail.
- **(c) Warn first, then delete after 30 days** — the others get a notice and can copy the list. *Cost:* about three
  days; a daily background job.

**Recommendation: (b).** Nobody loses data, and it is cheaper than (c). If lists ever hold private notes, (c) would be
safer, since a new owner would see the creator's notes.

**If there is no answer.** Plan 014 waits; nothing else is blocked.

**Reply with:** the letter, or your own answer in a sentence.
-->
