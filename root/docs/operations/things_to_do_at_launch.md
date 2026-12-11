# Things to do at launch

The single list of what must be done, decided or re-checked before the first real users of {{PROJECT_NAME}} arrive.
Many choices made while building assume **there are no users yet**; this list makes sure none of them is forgotten.

## What goes here

Add an entry **in the same pull request** whenever a plan, a ruling or a session:

- decides something "for now, because there are no users yet" — a free or low tier of a provider, a limit set low,
  a background job paused, a security or deployment setting chosen for a site nobody else uses;
- finds something that must be done, upgraded or re-checked before launch — a known defect to fix before the first
  user, a load test, a legal page, a backup restore drill;
- needs a production step only {{OWNER_NAME}} can do once (a dashboard setting, a domain, a billing account).

This list is in addition to `docs/manual_smoke_check.md` (checks a human runs) and `docs/follow_ups.md` (decisions the
owner still owes); an item may appear in more than one.

## Entry fields

A checkbox bullet under a topic heading: **what to do** (bold, one line), then **why** it was left for launch, the
**numbers** that matter (current limit, the value to raise it to, cost) and **where the detail lives** (plan path and
section, ruling date, file and setting name).

When it is done, tick it and append `Done YYYY-MM-DD — <how>`. **Never delete an entry.**

<!--
Example entry:

## Email

- [ ] **Move the mail provider off its free tier.** The free tier sends at most 100 e-mails a day; with users,
  password resets alone can exceed it. Decided "for now" in Plan 009 §5 (owner ruling 2026-02-20). At launch: choose
  the paid tier in the provider's dashboard, then raise `EMAIL_DAILY_CAP` in
  `docs/authority/registries/bounds.json` in the same pull request.
-->

---

## <Topic, e.g. Hosting and providers>

_None yet._

## <Topic, e.g. Security and access>

_None yet._

## <Topic, e.g. Known defects to fix before the first user>

_None yet._
