# Authority interview — question bank

The questions an AI asks the owner to fill the authority documents of a new project. Run them with
`FILLING_PROTOCOL.md` (batches of at most four, each as a short decision brief). This file says *what* to ask;
the protocol says *how*.

## How to read an entry

```
### P-01 · REQUIRED — <short name>
Ask:      the question in plain words; a non-engineer can answer it.
Why:      what goes wrong later if it is not asked.
Good:     what a usable answer looks like.
Default:  what the AI may propose when the owner has no view (always marked PROVISIONAL when accepted).
Fills:    the exact document section(s) / registry field(s) the answer writes.
```

- **REQUIRED** — setup is blocked until it has an answer (an accepted default counts as an answer).
- **LATER** — may stay in the document as a `[NEEDS CLARIFICATION: …]` marker until the work that needs it starts.
  A plan that depends on it cannot move to IN PROGRESS while the marker stands.
- Document short names: **CONST** = `docs/authority/system_constitution.md`, **ARCH** = `docs/authority/architecture.md`,
  **SEQ** = `docs/authority/build_sequence.md`, **INV** = `docs/authority/invariant_registry.json`,
  **ERR** = `docs/authority/registries/error_codes.json`, **BND** = `docs/authority/registries/bounds.json`,
  **VAR** = `docs/authority/registries/variable_registry_sources.json`, **GLOS** = `docs/authority/glossary.md`.
- **Paths during setup:** the interview runs before the install phase, so read every `docs/…` path in this file
  as `engineering_template/root/docs/…` until `install.mjs` has run (see `FILLING_PROTOCOL.md`, "Paths during
  setup"); `CLAUDE.md` is filled only in the install phase.
- Order matters. Earlier answers narrow later ones: skip a whole stage when an earlier answer rules it out
  (no money → skip stage 6; no AI features → skip stage 7; no outside apps → most of stage 8).

## Questions the AI answers itself by reading the repository

Do not ask the owner these. Read the repository, write the findings as a short "Repository facts" note, and show it to
the owner once (first batch) for a yes/correct. In an existing project these facts, and much more, come from the
as-built survey (`EXISTING_PROJECT_SURVEY.md`, written to `docs/gate-reports/authority-setup/as_built_survey.md`).

**Confirm, don't ask:** any question below that the survey or an existing document already answers is shown to the
owner as "what I found" with its source, to confirm or correct, never asked open (`FILLING_PROTOCOL.md` §0a). Product
law found that way is still only a proposal until the owner says yes.

| Fact | Where to look | Fills |
|---|---|---|
| Is there existing code? How much, in which folders? | file tree, line counts | ARCH §1, §3; SEQ §2 (what already exists) |
| Languages, frameworks, runtime versions | manifest files (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, …), lock files, runtime version files | `{{STACK_SUMMARY}}`, ARCH §3 |
| Package manager and install command | lock file type, `packageManager` field | `{{PKG_MANAGER}}`, `{{INSTALL_CMD}}` |
| Build, test, type-check, lint, integration-test commands | scripts in the manifest, Makefile, task runner config | `{{BUILD_CMD}}`, `{{TEST_CMD}}`, `{{TYPECHECK_CMD}}`, `{{LINT_CMD}}`, `{{INTEGRATION_TEST_CMD}}` |
| Monorepo or single package; package list | workspace config, folder layout | ARCH §3 components table |
| Database in use; migrations folder; schema | ORM config, migration files, connection settings (never copy a value) | `{{DATABASE}}`, ARCH §4, §6 |
| Third-party services already wired | SDK dependencies, environment variable names in example env files | ARCH §6 provider table (draft rows) |
| Environment variables already used | example env files, config schema | VAR (draft list of sources) |
| CI system and its current checks | CI workflow files | ARCH §11 (what runs today) |
| Required CI checks (not asked: the kit fixes them) | the job names in `.github/workflows/ci.yml` | `{{REQUIRED_CI_CHECKS}}` = `Drift Check` and `CI gate` (never `Build and Test`: a skipped job counts as passed; `CI gate` is red when it skips); ARCH §11 |
| Hosting hints | deploy config files, Dockerfiles, platform config | `{{HOSTING}}` (draft), ARCH §7 |
| Default branch, remote owner and name | read-only git (`git remote -v`, `git symbolic-ref refs/remotes/origin/HEAD`) | `{{DEFAULT_BRANCH}}`, `{{REPO_OWNER}}`, `{{REPO_NAME}}` |
| Existing tests and test frameworks | test folders, test config | ARCH §9 (what can be measured), SEQ §3 gates |
| Existing documentation | `README`, `docs/`, ADRs, rules files, an existing `CLAUDE.md` (the survey's documents inventory) | every document — reuse wording the owner already wrote; one decision brief per authority-like document (adopt / merge / archive; the filled kit shell is always what is signed) |
| License | `LICENSE` file | ARCH §1 (note only) |

If the repository is empty, record "new project, no code" and ask T-01 … T-03 normally.

---

## Stage 0 — Governance (who decides)

### G-01 · REQUIRED — The owner
Ask: Who has the final say on what this product does? Give the name to put on approvals.
Why: Every authority document is signed off by one person; rulings later must come from the same person.
Good: One name. "Me" plus the name is fine.
Default: The person running the interview.
Fills: `{{OWNER_NAME}}`; sign-off block of every authority document; README "Sign-off log"; CONST §11 (who rules).

### G-02 · LATER — Delegates
Ask: Is anyone else allowed to make product decisions for you while you are away? On what kind of question?
Why: The AI must know whose message counts as a ruling; nobody else's does.
Good: "No one" or a name plus a scope ("Sam may decide wording, not prices").
Default: No one. Only the owner rules.
Fills: CONST §11 (who may rule).

---

## Stage 1 — Product and users

### P-01 · REQUIRED — Name
Ask: What is the product called?
Why: Used everywhere; renaming later touches every document.
Good: The name, plus a working name if the real one is not chosen.
Default: The repository name.
Fills: `{{PROJECT_NAME}}`; all document titles.

### P-02 · REQUIRED — One sentence
Ask: In one sentence, what does it do and for whom?
Why: Anchors scope; every later "is this in scope?" is checked against it.
Good: "<Who> uses <product> to <do what> so that <benefit>."
Default: Draft one from the README and offer it for edit.
Fills: `{{PROJECT_ONE_LINE}}`; CONST §1; ARCH §1.

### P-03 · REQUIRED — The users
Ask: What kinds of people use it? (For example: people on their own, small teams, companies, the public reading
something someone published, your own staff.)
Why: Decides tenancy, roles and sign-in.
Good: A short list of user kinds with one line each.
Default: None — the owner must answer.
Fills: CONST §1, §5, §7; GLOS (one entry per user kind).

### P-04 · REQUIRED — The first session
Ask: Describe what a new user does in their first ten minutes, step by step.
Why: Reveals the core objects and the first milestone.
Good: 4–8 plain steps ("signs up, creates a project, invites a colleague, …").
Default: None.
Fills: ARCH §1, §2; SEQ §2 (milestone 1 candidate).

### P-05 · REQUIRED — What it is not
Ask: What will people expect it to do that it deliberately will not do?
Why: Non-scope stops the AI from building features nobody asked for.
Good: 3–10 items ("not a chat app", "no offline mode in year one").
Default: The AI lists likely expectations from P-02 and asks which are out.
Fills: ARCH §1 (non-scope), §12; CONST §1.

### P-06 · REQUIRED — Where people use it
Ask: Where will people use it: a website, a phone app, a desktop app, a command line, or other programs talking to it?
Why: Each client is a component with its own build, tests and release.
Good: A list, marked "at launch" or "later".
Default: Website only at launch.
Fills: ARCH §2, §5; SEQ §2.

### P-07 · REQUIRED — Words
Ask: What do you and your users call the main things in the product? (For example "project", "board", "note".)
Why: One word per concept, used the same way in code, documents and screens.
Good: A list of nouns with a one-line meaning each; note words that must NOT be used.
Default: The AI drafts the list from P-02 … P-04 for correction.
Fills: GLOS; CONST §2.

### P-08 · LATER — What people switch from
Ask: What do people use today instead of this? Will they bring their data with them?
Why: Drives import features and the "what must feel better" targets.
Good: Named tools or habits, and whether import matters at launch.
Default: No import at launch.
Fills: ARCH §1, §12.

### P-09 · REQUIRED — The problem
Ask: What goes wrong for these people today, and how do you know? (Something you saw, something they told you, or a
guess: say which.)
Why: Without it nobody can tell whether a feature helps. A guess is fine when it is written down as one.
Good: Two or three sentences about a typical day, and where it comes from. No names or details that identify a real
person or client.
Default: The AI drafts it from P-02 and P-04, marked as a guess.
Fills: the product brief; CONST §1.

### P-10 · REQUIRED — How you will know it worked
Ask: A few months after people start using it, what would tell you it was worth building?
Why: Decides what comes first, and what may be left out.
Good: One or two things you could count or see ("half of them come back each week", "invoices go out the same day").
Default: The AI proposes one from P-09.
Fills: the product brief; SEQ §2.

---

## Stage 2 — The product contract and non-negotiables

### C-01 · REQUIRED — The one promise
Ask: If the product could keep only one promise to its users, what would it be? (For example: "you never lose what you
wrote", "every number is correct to the cent", "nobody sees what they shouldn't".)
Why: This is the product contract. Everything that can break it is high-risk work (Class A).
Good: One sentence a user would recognise.
Default: The AI offers 2–3 candidates from P-02 and recommends one.
Fills: `{{PRODUCT_CONTRACT}}`; CONST §1, §3; INV (the first invariants derive from it).

### C-02 · REQUIRED — Worst outcomes
Ask: What are the three worst things that could happen to a user because of a bug?
Why: Each worst outcome becomes a law, and usually one or more machine-checked invariants.
Good: Concrete harms ("another customer sees my invoices", "my edit silently disappears").
Default: Data loss, data leak between customers, wrong charge — offered for confirmation.
Fills: CONST §3 (laws); INV entries; `{{CLASS_A_AREAS}}`.

### C-03 · REQUIRED — Losing work
Ask: Can a user ever lose work? Do they need undo, a history of versions, or a way to restore an older state?
Why: Decides whether every change is kept as history or simply overwritten — very expensive to change later.
Good: "Undo within a session", "full history for 30 days", "restore any past version", or "no history needed".
Default: Every change is recorded with who and when; restore of deleted items for a limited time.
Fills: CONST §3, §4, §6; BND (retention bounds).

### C-04 · REQUIRED — Same view for everyone
Ask: When two people look at the same thing at the same moment, must they see exactly the same thing? Must changes
appear for others live, within seconds, or is a refresh fine?
Why: Real-time and strict consistency shape the whole architecture.
Good: "Refresh is fine", "within a few seconds", or "live, like a shared document".
Default: Within a few seconds; a refresh always shows the latest saved state.
Fills: CONST §3; ARCH §2, §9.

### C-05 · REQUIRED — Who did what
Ask: Do you, your users or a regulator need to know afterwards who changed what and when?
Why: An audit trail must exist from the first write; it cannot be rebuilt later.
Good: Yes/no, and who reads it.
Default: Yes — every change records actor and time; only admins read the log.
Fills: CONST §6; INV (write-path invariant); ARCH §4.

### C-06 · REQUIRED — Offline
Ask: Must people be able to use it without an internet connection and have their work sync later?
Why: Offline sync is one of the hardest features to add later and is always high-risk.
Good: "No", "read-only offline", or "full offline editing".
Default: No offline use at launch.
Fills: CONST §6; ARCH §5; `{{CLASS_A_AREAS}}` if yes.

### C-07 · REQUIRED — Areas that hurt most
Ask: Which parts of the product would hurt most if they were wrong? (Money, who-can-see-what, deleting data,
syncing, anything legal.)
Why: These become the Class A areas: more tests, the strongest builder, never the cheap path.
Good: A short list of areas.
Default: Permissions, payments (if any), data deletion, and anything named in C-02.
Fills: `{{CLASS_A_AREAS}}`; CONST §3; SEQ §3 (stricter gates for these), §6.

### C-08 · REQUIRED — Speed versus correctness
Ask: When being fast and being exactly right conflict, which wins?
Why: The AI meets this trade-off weekly; it needs a standing rule.
Good: "Correct always wins" or a named exception.
Default: Correctness wins; speed is improved without changing results.
Fills: CONST §3 (tie-break law).

### C-09 · LATER — Legal obligations
Ask: Do any laws or contracts apply to the data or the users? (Privacy law, health, finance, children, accessibility.)
Why: Some obligations are laws in the constitution and must be enforced from the start.
Good: Named obligations, or "not that I know of".
Default: General privacy-law basics: export, deletion on request, no selling of data.
Fills: CONST §4; ARCH §8.

---

## Stage 3 — Data and its sensitivity

### D-01 · REQUIRED — What is stored
Ask: List the things the product keeps. (Accounts, documents, files, messages, payments, settings, …)
Why: The data model and the ownership rules are built from this list.
Good: Nouns, each with a one-line description.
Default: The AI drafts from P-04 and P-07.
Fills: ARCH §4; CONST §2; GLOS.

### D-02 · REQUIRED — Who owns each thing
Ask: For each thing in that list, who owns it: a person, a team, or the company running the product?
Why: Ownership decides deletion, sharing, billing and isolation.
Good: A table: thing → owner kind.
Default: User content belongs to the person or team that created it; system settings belong to the operator.
Fills: CONST §4 (ownership table).

### D-03 · REQUIRED — Sensitive data
Ask: Which of that data would be harmful if it leaked? (Personal details, payment details, health, passwords, private
documents, secrets of other systems.)
Why: Sensitive data gets encryption, log redaction and access rules.
Good: The list, marked by how bad a leak would be.
Default: Personal details and anything users type are sensitive; payment card data is never stored by the product.
Fills: CONST §4; ARCH §8; INV (no-secret-in-logs invariant).

### D-04 · REQUIRED — Deleting
Ask: When a user deletes something, is it gone at once, recoverable for a while (how long), or kept but hidden?
Why: Deletion rules collide with history, backups and audit; they must be decided together.
Good: Per kind of data: "recoverable for 30 days, then gone".
Default: Recoverable for a stated period, then permanently removed, including from history where the law requires it.
Fills: CONST §4; BND (retention window).

### D-05 · REQUIRED — Closing an account
Ask: When someone closes their account, what happens to their data and to things they share with others?
Why: Shared data with a departing owner is a common source of data-loss bugs.
Good: "Their personal data goes after N days; shared team data stays with the team."
Default: Personal data removed after a grace period; team-owned data stays with the team.
Fills: CONST §4, §5.

### D-06 · REQUIRED — Export
Ask: Must users be able to take all of their data out? In what form?
Why: An export guarantee is a law; it constrains how data is stored.
Good: "Yes, as files they can open elsewhere", or "no".
Default: Yes, in an open documented format.
Fills: CONST §4; ARCH §5.

### D-07 · REQUIRED — How changes are kept
Ask: Choose one: (a) only the latest state of everything is kept; (b) every change is kept as a record and the
current state is built from those records; (c) the latest state plus a separate log of changes.
Why: This is the write-path law. (b) gives full history and replay but costs more to build; (a) is simplest.
Good: a, b or c.
Default: (c) — latest state plus an append-only change log — unless C-03 asked for full restore, then (b).
Fills: CONST §6; ARCH §3, §4; INV (write-path invariants).

### D-08 · LATER — Import
Ask: Must users import data from other tools at launch? Which?
Why: Import is a large area with its own error cases.
Good: Named sources and formats, or "not at launch".
Default: Not at launch.
Fills: ARCH §5, §12; SEQ §2.

### D-09 · LATER — Where data lives
Ask: Must the data be stored in a particular country or region?
Why: Constrains hosting and providers.
Good: A region, or "no requirement".
Default: No requirement; one region close to the first users.
Fills: ARCH §7, §8.

### D-10 · LATER — Backups and worst-case loss
Ask: If the servers failed badly, how much recent work would be acceptable to lose (minutes? a day?) and how long
may the product be down while it is restored?
Why: Sets backup frequency and the restore procedure.
Good: Two numbers: maximum data lost, maximum time down.
Default: At most 24 hours lost, back within 24 hours, until there are paying users; then tightened.
Fills: ARCH §9, §11; CONST §10; launch list (tighten before launch).

---

## Stage 4 — Who may do what

### R-01 · REQUIRED — Signing in
Ask: How do people sign in? (Email and password, email link, Google/Microsoft/Apple, company single sign-on.)
Why: Picks the auth provider and the account model.
Good: A list, marked "at launch" or "later".
Default: Email link or password plus one social sign-in.
Fills: ARCH §6 (auth row), §8; CONST §5.

### R-02 · REQUIRED — Roles
Ask: What roles do people have? (For example owner, admin, member, viewer, guest.)
Why: Roles are the basis of every permission check.
Good: Role names with one line each.
Default: Owner, admin, member, viewer.
Fills: CONST §2, §5 (roles); GLOS.

### R-03 · REQUIRED — What each role may do
Ask: For each role: may they view, create, change, delete, invite people, change roles, change billing?
Why: This table becomes the permission law and its tests.
Good: A filled table (the AI prepares it; the owner ticks).
Default: The AI proposes a conventional table for confirmation.
Fills: CONST §5 (permission matrix); INV (permission invariants); ERR (forbidden code).

### R-04 · REQUIRED — When unsure, refuse
Ask: If the system cannot tell whether someone is allowed to do something, should it allow or refuse?
Why: Fail-closed is the safe default; it must be explicit.
Good: "Refuse."
Default: Refuse (deny by default).
Fills: CONST §3, §5; INV.

### R-05 · REQUIRED — Separation between customers
Ask: May anything from one customer (person or team) ever be visible to another customer, except what they chose to
share?
Why: Tenant isolation is almost always a top law and an invariant tested on every data path.
Good: "Never."
Default: Never.
Fills: CONST §7; INV (isolation invariant).

### R-06 · REQUIRED — Sharing
Ask: Can people share things with others outside their team, or publish them publicly (a public link)?
Why: Every sharing path is an exception to isolation and needs its own rule.
Good: "No", "invite by email only", or "public links, read-only".
Default: Invite within a team only at launch.
Fills: CONST §5, §7.

### R-07 · REQUIRED — Staff access
Ask: Will you or your staff run the product as operators? May staff see customers' private content?
Why: Operator powers must be limited and logged.
Good: "Staff see account details, not content, unless the customer asks."
Default: Operators see account and billing data; content only with logged customer consent.
Fills: CONST §5 (operator role), §4; ARCH §8.

### R-08 · REQUIRED — The last owner leaves
Ask: If the only owner of a team leaves or deletes their account, what happens to the team?
Why: A classic gap that ends with orphaned or deleted shared data.
Good: "The longest-standing admin becomes owner; if none, the team is closed after N days."
Default: The longest-standing admin becomes owner, else the oldest member; never silent deletion.
Fills: CONST §5; INV.

### R-09 · LATER — How fast permission changes apply
Ask: When someone's access is removed, must it stop working immediately, or within a few minutes?
Why: Caching permissions is faster but delays revocation.
Good: "Immediately" or a number of minutes.
Default: Immediately for removals; grants may take a minute.
Fills: CONST §5; BND.

---

## Stage 5 — Scale and limits

### S-01 · REQUIRED — How many users
Ask: Roughly how many users do you expect at launch, and in a year?
Why: Sizes the architecture; avoids building for a million when a thousand is the goal.
Good: Two rough numbers.
Default: Hundreds at launch, thousands within a year.
Fills: ARCH §1, §9; SEQ §2.

### S-02 · REQUIRED — Biggest single customer
Ask: What is the most a single customer will have? (Items, files, total size, team members.)
Why: Every collection needs a stated maximum; unbounded lists cause outages.
Good: Numbers per kind of thing.
Default: The AI proposes generous but finite numbers, flagged PROVISIONAL.
Fills: BND (one bound per answer).

### S-03 · REQUIRED — How fast things must feel
Ask: For the actions people do most, how long is acceptable before the result shows? (Instant, under a second, a few
seconds.)
Why: Becomes measurable performance targets (SLOs) and bound values.
Good: A short list of actions with a time each.
Default: Reads under 0.3 s and saves under 0.5 s for 95 % of requests; long jobs show progress.
Fills: ARCH §9; BND.

### S-04 · REQUIRED — Uploads
Ask: Can people upload files? What kinds, and up to what size?
Why: File limits are bounds and security surfaces.
Good: Types and a maximum size, or "no uploads".
Default: Common document and image types, up to a stated size, flagged PROVISIONAL.
Fills: BND; ARCH §6 (object storage row), §8.

### S-05 · REQUIRED — Fair use
Ask: How much may one user do per minute before the product slows them down? (Protects against abuse and runaway
scripts.)
Why: Rate limits are bounds with their own error code.
Good: "A normal person never notices it" plus any numbers you know.
Default: The AI proposes per-minute limits that a human never reaches.
Fills: BND; ERR (rate-limited code).

### S-06 · REQUIRED — What the user sees at a limit
Ask: When someone hits a limit, what should happen: a clear message and refusal, a warning only, or an offer to upgrade?
Why: Turns into error codes with plain user messages.
Good: Per limit, or one rule for all.
Default: Refuse the action with a plain message saying which limit and what to do.
Fills: ERR (`user_message`); CONST §10.

### S-07 · LATER — Background work
Ask: Some work can run in the background (sending emails, processing files). How long may that take before the user
notices it is late?
Why: Sets queue and job limits.
Good: Seconds/minutes per kind of job.
Default: Under a minute for anything the user waits for.
Fills: ARCH §3, §9; BND.

### S-08 · REQUIRED — Who may raise a limit
Ask: Who may change a limit later: only you, staff from an admin screen, or customers by upgrading?
Why: Fills `may_be_raised_by` for every bound; stops the AI raising limits to make a test pass.
Good: One rule, with exceptions.
Default: Only the owner, by a ruling; plan-based limits change only with a pricing ruling.
Fills: BND (`may_be_raised_by`); CONST §11.

### S-09 · LATER — Uptime
Ask: How much downtime is acceptable? (For example "an hour a month is fine".)
Why: Sets monitoring and deployment care.
Good: A rough amount.
Default: Best effort until paying users; then a stated target.
Fills: ARCH §9, §10; launch list.

---

## Stage 6 — Money and plans (skip if M-01 is "no")

### M-01 · REQUIRED — Charging
Ask: Will the product charge money? Subscriptions, one-off payments, usage-based, or free?
Why: Billing is a high-risk area and a whole stage of questions.
Good: The model in one line.
Default: None — the owner must answer.
Fills: ARCH §1; `{{CLASS_A_AREAS}}` if yes.

### M-02 · REQUIRED — Who may change prices
Ask: Prices and plan limits will only ever change on your explicit say-so. Confirm, or name who else may.
Why: The AI must never change a price, plan or limit as a side effect of other work.
Good: "Only me."
Default: Only the owner.
Fills: CONST §11; VAR (pricing source is owner-ruled).

### M-03 · LATER — Plans
Ask: What plans will exist, and what does each include or limit?
Why: Plan limits become bounds per plan and configurable variables.
Good: A table: plan → price → limits.
Default: One free plan with modest limits at launch, flagged PROVISIONAL.
Fills: BND; VAR (plan source); ARCH §4.

### M-04 · LATER — Who pays
Ask: Who pays: the individual, the team, or the company? Can one person pay for a team?
Why: Billing ownership is separate from content ownership and often confused with it.
Good: One sentence.
Default: The account that owns the subscription pays; content ownership is unaffected.
Fills: CONST §4, §5.

### M-05 · LATER — Payment problems
Ask: When a payment fails or a customer goes over their plan, what happens: keep working with a warning, read-only, or
blocked?
Why: Becomes a degradation rule and error codes; must never destroy data.
Good: A grace period and what is restricted.
Default: Warning, then read-only after a grace period; data is never deleted for non-payment within the retention period.
Fills: CONST §10; ERR; BND (grace period).

### M-06 · LATER — Payment provider
Ask: Do you have a payment provider in mind?
Why: Fills a provider-table row; the product never stores card numbers itself.
Good: A name or "you choose".
Default: A hosted checkout provider so the product never handles card data.
Fills: ARCH §6.

### M-07 · LATER — Paying for usage
Ask: Does anything cost you money per use (AI calls, file processing, messages)? Should users have a budget for it?
Why: Usage metering needs limits and records from the first call.
Good: The costly actions and whether users are capped.
Default: Every costly action is counted per account; a cap stops it with a clear message.
Fills: BND; VAR; ARCH §3.

---

## Stage 7 — AI features (skip if A-01 is "no")

### A-01 · REQUIRED — AI in the product
Ask: Will the product itself use AI (writing, summarising, sorting, suggesting, acting for the user)?
Why: Decides whether the constitution's AI law section is filled or removed.
Good: Yes/no, with the planned features.
Default: None — the owner must answer.
Fills: CONST §8 (kept or deleted); ARCH §6.

### A-02 · REQUIRED — What AI may do alone
Ask: Which of these may AI do without the user confirming: read data, suggest changes, make changes, send messages,
spend money?
Why: The core AI law; changes made by AI without consent are a top risk.
Good: A tick per action.
Default: AI may read what the user may read and suggest; any change is shown first and applied only when the user
confirms.
Fills: CONST §8; INV (preview-before-change invariant).

### A-03 · REQUIRED — Checking AI output
Ask: Must every AI-proposed change pass the same checks as a change a person makes?
Why: Stops AI becoming a back door around permissions and validation.
Good: "Yes."
Default: Yes, the same checks, with no exceptions.
Fills: CONST §6, §8; INV.

### A-04 · LATER — Whose AI account
Ask: Will AI run on your account with the AI provider, on the user's own key, or both?
Why: Changes cost, privacy and key storage.
Good: One of the three.
Default: Your account at launch.
Fills: ARCH §6; CONST §8.

### A-05 · LATER — What may be sent to an AI provider
Ask: What user data may be sent to an outside AI provider? Must providers promise not to keep it?
Why: Privacy law and user trust.
Good: A rule, e.g. "only the content the user asked about; no-retention providers only".
Default: Only the data needed for the request; providers that do not train on it.
Fills: CONST §4, §8; ARCH §8.

### A-06 · LATER — AI cost caps
Ask: How much AI use per user per month can you afford on each plan?
Why: Becomes bounds; prevents a single user running up the bill.
Good: A number or a budget per plan.
Default: A small cap per user, flagged PROVISIONAL.
Fills: BND; VAR.

---

## Stage 8 — Integrations and outside apps

### I-01 · REQUIRED — Outside services
Ask: Which outside services must the product use? (Email sending, payments, file storage, maps, calendars, analytics.)
Why: Each becomes a provider behind an interface, with a local stand-in for development.
Good: A list, marked "at launch" or "later".
Default: The AI drafts from the repository and earlier answers.
Fills: ARCH §2, §6.

### I-02 · REQUIRED — When an outside service is down
Ask: For each outside service, if it stops working, should the product keep going with that feature switched off, or
stop and show an error?
Why: The degradation policy; also decides retries and error codes.
Good: Per service: "degrade" or "stop".
Default: Degrade for non-essential features; stop safely (no partial writes) for essential ones.
Fills: CONST §10; ARCH §6; ERR.

### I-03 · REQUIRED — Email
Ask: Which events send an email or other message to users?
Why: Each message is a job with its own failure handling and a template.
Good: A list ("sign-in link, invitation, receipt").
Default: Sign-in and invitation only at launch.
Fills: ARCH §3, §6.

### I-04 · LATER — Others building on it
Ask: Will other developers or other programs connect to the product (a public API, plugins, automations)?
Why: Decides whether the constitution's outside-apps law is needed.
Good: Yes/no and when.
Default: Not at launch.
Fills: CONST §9 (kept or deleted); ARCH §5.

### I-05 · LATER — What outside apps may do
Ask: If outside apps connect, what may they do without the user approving each action?
Why: Outside apps must never bypass the owner's consent or the permission law.
Good: "Read what the user allows; any change needs the user's approval."
Default: Only what the user granted, revocable at any time; no admin powers.
Fills: CONST §9; INV.

### I-06 · LATER — Outgoing notifications to other systems
Ask: Should the product notify other systems when things happen (webhooks)?
Why: Outgoing calls are a security surface.
Good: Yes/no.
Default: Not at launch.
Fills: ARCH §5, §12.

---

## Stage 9 — Stack and hosting

### T-01 · REQUIRED — Technology preferences
Ask: The repository facts show <stack>. Keep it? If there is no code yet: any language or framework you want, or must
avoid?
Why: Fixes the stack summary and the components.
Good: "Keep it" or a preference with a reason.
Default: The repository's current stack; for an empty repository, a mainstream typed stack the AI recommends with reasons.
Fills: `{{STACK_SUMMARY}}`; ARCH §3.

### T-02 · REQUIRED — Hosting
Ask: Where should it run in production? Any provider you already pay for or must avoid?
Why: Fills the hosting placeholder and the environments section.
Good: A provider, or "you recommend".
Default: A managed platform that needs no server administration.
Fills: `{{HOSTING}}`; ARCH §7, §11.

### T-03 · REQUIRED — Database
Ask: Any database already chosen or required?
Why: Fills the database placeholder and the data model's constraints.
Good: A name or "you recommend".
Default: A managed relational database.
Fills: `{{DATABASE}}`; ARCH §4, §6; `{{DB_REQUIRE_RLS}}` (not asked: `yes` when the database supports row-level
security, such as PostgreSQL and Supabase, `no` when it has none; a `no` on a database that has it is the owner's
ruling, recorded in ARCH §8).

### T-04 · REQUIRED — Monthly budget
Ask: Roughly how much can you spend per month on hosting and services before launch, and after?
Why: Decides free versus paid tiers of each provider; free tiers often have limits that must be on the launch list.
Good: Two amounts.
Default: Free tiers before launch, recorded on the launch list for upgrade.
Fills: ARCH §6, §7; launch list.

### T-05 · REQUIRED — Running it locally
Ask: Must the whole product run on a developer's computer with no paid accounts?
Why: Each provider then needs a local stand-in selected by a setting.
Good: "Yes" (recommended) or "no".
Default: Yes — every provider has a local stand-in.
Fills: ARCH §6 (local provider column), §7.

### T-06 · REQUIRED — Environments
Ask: Which environments do you want: local only, local plus production, or local plus a test copy plus production?
Why: Each environment needs its own settings and secrets.
Good: One of the three.
Default: Local plus production until there are users; add a test copy before launch.
Fills: ARCH §7; launch list.

### T-07 · REQUIRED — Secrets and dashboards
Ask: You will hold the passwords and keys for outside services and set dashboard settings; the AI never sees secret
values. Confirm.
Why: Fixes who does the steps only a human can do.
Good: "Confirmed."
Default: The owner holds every secret.
Fills: ARCH §8; CONST §5 (operator duties).

(T-08 is retired: the required CI checks are not asked; the AI sets them, see "Questions the AI answers itself".)

### T-09 · LATER — Alerts
Ask: When something breaks in production, who should be told, and how (email, phone, chat)?
Why: Observability is useless without a recipient.
Good: A person and a channel.
Default: The owner, by email, until there are users.
Fills: ARCH §10.

### T-10 · LATER — App stores
Ask: Will there be phone apps in the app stores? Whose developer accounts?
Why: Store accounts and review take weeks.
Good: Yes/no and when.
Default: Not at launch.
Fills: ARCH §11, §12.

---

## Stage 10 — Release and launch posture

### L-01 · REQUIRED — Real users today
Ask: Is anyone using the product today? If not, when do you expect the first real users?
Why: "No users yet" decisions (low limits, free tiers, relaxed hardening) are allowed but each goes on the launch list.
Good: "No one yet; first users around <month>."
Default: None — the owner must answer.
Fills: ARCH §11; SEQ §2; `docs/operations/things_to_do_at_launch.md`.

### L-02 · REQUIRED — Who deploys
Ask: Who puts new versions into production: you by hand, or automatically after each merge?
Why: Decides deployment wiring and what the AI may trigger.
Good: One of the two.
Default: The owner deploys by hand; the AI never deploys production.
Fills: ARCH §11.

### L-03 · LATER — Going back
Ask: If a release goes wrong, how fast must the previous version be back?
Why: Sets the rollback procedure.
Good: A time.
Default: Within an hour, by redeploying the previous version.
Fills: ARCH §11; CONST §10.

### L-04 · LATER — Before the first real user
Ask: Is there anything you already know must happen before real users arrive? (Security review, legal pages,
upgrading a provider plan, a support address.)
Why: Seeds the launch list.
Good: A list, or "nothing yet".
Default: Security review, privacy policy, backups verified, paid tiers for providers.
Fills: `docs/operations/things_to_do_at_launch.md`; ARCH §12; SEQ §2.

### L-05 · REQUIRED — How you want to be told
Ask: How should the AI report to you: after each merge, once a day, only when it needs a decision? Plain summaries?
Why: Not an authority question; fills the working agreement in `CLAUDE.md` and the AI's memory.
Good: A frequency and a style.
Default: A short plain report after each merged pull request and immediately for any decision or failure.
Fills: `CLAUDE.md` (working agreement); AI memory (standing feedback).

---

## Stage 11 — Order of work

### O-01 · REQUIRED — First milestone
Ask: What is the smallest version that would be worth showing to someone? What must it do?
Why: Milestone 1 of the build sequence.
Good: A list of 3–6 capabilities.
Default: The AI proposes from P-04 (the first session) and C-01.
Fills: SEQ §2, §3.

### O-02 · REQUIRED — The next milestones
Ask: After that, in what order should the rest come?
Why: The build sequence orders the work; plans follow it.
Good: An ordered list.
Default: Foundation (data, sign-in, permissions) → core feature → sharing → billing → launch hardening.
Fills: SEQ §2, §4.

### O-03 · REQUIRED — Proof before moving on
Ask: Before moving to the next milestone, what must be shown to work? (The AI proposes tests; confirm or add what
you personally want to see.)
Why: Gates stop the next stage building on an unproven one.
Good: Per milestone, the things you want to see, and agreement to the tests proposed.
Default: All tests green, the milestone's invariants each have a test, and a short demo record.
Fills: SEQ §3.

### O-04 · REQUIRED — Fixed dates
Ask: Is there a fixed date or outside dependency (a customer, an event, funding)?
Why: Hard blockers and order changes.
Good: A date and what must be ready, or "none".
Default: None.
Fills: SEQ §6.

### O-05 · LATER — What waits until after launch
Ask: What can safely wait until after the first users arrive?
Why: Fills the deliberately-deferred list so the AI does not build it early.
Good: A list.
Default: The AI proposes from earlier LATER answers.
Fills: ARCH §12; SEQ §2 (post-launch milestones).

### O-06 · REQUIRED — How much the AI does alone
Ask: Between your decisions, may the AI plan, build, review and merge work on its own and tell you afterwards?
Why: Fixes the autonomy level; you still decide product, price and authority questions.
Good: "Yes" or "yes, except <area>".
Default: Yes; the owner decides product, pricing and authority questions and is told after every merge.
Fills: `CLAUDE.md` (working agreement); AI memory.

### O-07 · LATER — Work in parallel and cost
Ask: Running several AI agents at once is faster but uses more of your AI budget. Prefer speed or lower cost?
Why: Sets how many plans may be in flight.
Good: "Speed", "cost", or a number of parallel plans.
Default: Two or three plans in flight; one pull request ready to merge at a time.
Fills: SEQ §5; `CLAUDE.md`.

---

## Index — which questions fill which section

| Document / section | Questions |
|---|---|
| Product brief (`PRODUCT_BRIEF.md`) | C-01, O-01, O-02, P-01 ... P-06, P-09, P-10 |
| CONST §1 Purpose and product contract | C-01, P-02, P-03, P-05, P-09 |
| CONST §2 Definitions | D-01, P-07, R-02 |
| CONST §3 The laws | C-01, C-02, C-03, C-04, C-07, C-08, R-04 |
| CONST §4 Data ownership and lifecycle | A-05, C-03, C-09, D-02, D-03, D-04, D-05, D-06, M-04, R-07 |
| CONST §5 Identity, roles and permissions | D-05, M-04, P-03, R-01, R-02, R-03, R-04, R-06, R-07, R-08, R-09, T-07 |
| CONST §6 Write-path law | A-03, C-03, C-05, C-06, D-07 |
| CONST §7 Isolation boundaries | P-03, R-05, R-06 |
| CONST §8 AI behaviour law | A-01, A-02, A-03, A-04, A-05 |
| CONST §9 External apps law | I-04, I-05 |
| CONST §10 Failure and degradation | D-10, I-02, L-03, M-05, S-06 |
| CONST §11 Change procedure | G-01, G-02, M-02, S-08 |
| ARCH §1 Scope and non-scope | M-01, P-02, P-04, P-05, P-08, S-01 |
| ARCH §2 System context | C-04, I-01, P-04, P-06 |
| ARCH §3 Components and write ownership | D-07, I-03, M-07, S-07, T-01 (and repository facts) |
| ARCH §4 Data model overview | C-05, D-01, D-07, M-03, T-03 |
| ARCH §5 Interfaces | C-06, D-06, D-08, I-04, I-06, P-06 |
| ARCH §6 Provider abstraction | A-01, A-04, I-01, I-02, I-03, M-06, R-01, S-04, T-03, T-04, T-05 |
| ARCH §7 Environments | D-09, T-02, T-04, T-05, T-06 |
| ARCH §8 Security posture | A-05, C-09, D-03, D-09, R-01, R-07, S-04, T-07 |
| ARCH §9 Performance targets | C-04, D-10, S-01, S-03, S-07, S-09 |
| ARCH §10 Observability | S-09, T-09 |
| ARCH §11 Deployment and release | D-10, L-01, L-02, L-03, T-02, T-10 |
| ARCH §12 Deliberately deferred | D-08, I-06, L-04, O-05, P-05, P-08, T-10 |
| SEQ §2 Milestones in order | D-08, L-01, L-04, O-01, O-02, O-05, P-04, P-06, P-10, S-01 (and repository facts) |
| SEQ §3 Gates | C-07, O-01, O-03 |
| SEQ §4 Dependencies | O-02 |
| SEQ §5 Parallel work | O-07 |
| SEQ §6 Hard blockers | C-07, O-04 |
| INV | A-02, A-03, C-01, C-02, C-05, D-03, D-07, I-05, R-03, R-04, R-05, R-08 |
| ERR | I-02, M-05, R-03, S-05, S-06 |
| BND | A-06, C-03, D-04, M-03, M-05, M-07, R-09, S-02, S-03, S-04, S-05, S-07, S-08 |
| VAR | A-06, M-02, M-03, M-07 (and repository facts) |
| GLOS | D-01, P-03, P-07, R-02 |