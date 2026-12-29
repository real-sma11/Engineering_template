# Authority interview — filling protocol

How the AI runs the interview that turns the owner's answers into a complete, signed-off authority set
(`docs/authority/`). The questions are in `QUESTION_BANK.md`; the shells being filled are in `docs/authority/`.

The owner is not an engineer. The AI does all the writing; the owner decides, corrects and approves.

**Paths during setup.** The interview runs BEFORE the install phase (`AI_SETUP_GUIDE.md` phases 3–4; install is
phase 5). Until then the files `install.mjs` will copy are filled in place inside the template: read every `docs/…`
path in this file as `engineering_template/root/docs/…` (the authority shells, `docs/INDEX.md`, `docs/follow_ups.md`,
`docs/operations/things_to_do_at_launch.md`). `install.mjs` then copies the filled files into the project. The three
setup records are the exception: `docs/gate-reports/authority-setup/interview_record.md`, `setup_log.md` and
`product_brief.md` are written directly at those paths in the project from the start.

## 0. Before the first question

1. Read every shell in `docs/authority/` and `docs/authority/README.md` whole, then `QUESTION_BANK.md` whole.
2. Answer the "questions the AI answers itself" (top of the question bank) by reading the repository. Use read-only
   commands only. Never copy a secret, key, password or connection string into any document — record the *name* of a
   setting, never its value.
3. Create the interview record `docs/gate-reports/authority-setup/interview_record.md` with one row per question:
   `id | status (open / answered / default-accepted / later) | answer (owner's words, verbatim where short) | date |
   provisional? | filled into`. Every answer goes here first, then into the documents. This record is the audit
   trail; it is never edited after sign-off except to append.
4. Open the first batch with the "Repository facts" note: a plain list of what was found, for a yes or correction.

## 0a. An existing project: confirm, don't ask

When phase 2 produced `docs/gate-reports/authority-setup/as_built_survey.md` (`EXISTING_PROJECT_SURVEY.md`):

- **Confirm, don't ask.** A question the survey or an existing document already answers is not asked open. Show
  "what I found" with its source (code `file:line`, or the document's name and section) and ask the owner to confirm
  or correct it, still in batches of at most four, as decision briefs.
- **Facts about the code are drafted from the survey.** Architecture sections that describe what exists — §3
  components, §4 data model, §5 interfaces, §6 providers, §7 environments, §11 CI — are drafted from the survey and
  confirmed at read-back.
- **Product law is never inferred into force.** The constitution's laws, the invariants, the values of limits and the
  build order are proposed when found in code or an old document, marked with their source, and become law only on
  the owner's yes.
- **Source tags.** Every filled section ends with one line `Source: owner` / `Source: existing document: <name>` /
  `Source: code (<file:line>)`, several when mixed. The interview record's `filled into` column names the same source.
- **Existing authority-like documents: one decision brief per document** (the survey's documents inventory, levels
  1–4 and any rules file or agent instructions). One mechanism for every choice: the filled kit shell under
  `engineering_template/root/docs/authority/` is ALWAYS what is read back, signed and installed; the choice decides
  only what is carried into it:
  - **(a) adopt** — the old document's text is carried into the shell verbatim, section by section, in the owner's
    wording; the AI adds only what the kit's required sections lack, by interview;
  - **(b) merge** (the usual recommendation) — its content is carried into the shell and rewritten to fit the kit's
    sections;
  - **(c) archive** — nothing is carried; the document is no longer law.
  Under (a) and (b) each carried section ends with `Source: existing document: <name>`. In all three the original
  moves to `docs/archive/` in phase 5 with a first line `Archived <date>: adopted into / merged into / replaced by
  <kit document>.`, and a pointer is left in `docs/INDEX.md`. Recommend (b) unless the document already follows the
  kit's sections (then (a)) or the currency spot-check found it mostly stale (then (c)). Nothing is deleted.
- **Every carried claim is checked.** The survey's three-claim spot-check only classifies a document as current or
  stale. Under (a) or (b), EVERY factual claim about the code that is carried into a shell is checked against the
  survey or the code; one that cannot be checked is written as `[NEEDS CLARIFICATION: unverified claim from <doc>]`
  for the owner to rule on before sign-off.
- **Contradictions are rulings.** Two documents that disagree, or a document that disagrees with the code, go to the
  owner as a ruling (the survey's §9). The AI never picks a side.
- **An owner who wants to keep every document as it is** follows §0b instead of this section.
- **Files already at the kit's paths.** A project that already has `docs/authority/<name>` gets `<name>.new` (the
  signed shell) from the installer (phase 5). Whatever the choice, phase 5 moves the original to `docs/archive/` and
  renames the `.new` into place — never the reverse, and no `git mv` onto a kit path. The owner's text is kept in the
  archive and, under (a) or (b), in the signed document.

## 0b. Kept documents: the owner already has the rules

For "I already have rules documents" (`AI_SETUP_GUIDE.md`, "Choosing parts"). Nothing is carried, merged, moved or
archived, and §1 to §7 do not run. The documents stay byte for byte where they are; a map beside them says what each one
is, in which order they rule, and what the owner approved.

**The map** is `<folder>/authority_map.json`. Write it with the owner:

```json
{
  "schema": 1,
  "folder": "docs/rules",
  "order": ["PRD.md", "ARCHITECTURE.md", "invariant_registry.json"],
  "documents": [
    { "path": "PRD.md", "role": "constitution", "eol": "lf" },
    { "path": "ARCHITECTURE.md", "role": "architecture", "eol": "lf" },
    { "path": "invariant_registry.json", "role": "invariant_registry", "eol": "lf", "added_by_kit": true }
  ],
  "approvals": [
    { "on": "YYYY-MM-DD", "by": "<the owner>", "words": "<their reply, word for word>",
      "documents": { "PRD.md": "<digest>", "ARCHITECTURE.md": "<digest>", "invariant_registry.json": "<digest>" } }
  ]
}
```

- **Every file in the folder has one entry**, subfolders included, except the map and files git ignores. Paths are
  relative to the folder, with `/`.
- **Roles:** `constitution` (exactly one, required), `architecture`, `build_sequence`, `glossary`, `invariant_registry`,
  `invariant_schema`, `error_codes`, `bounds`, `variable_sources`, each at most once, and `other` for law with no role
  in the kit. A document with a role other than `other` is text an agent can read (Markdown, text, JSON, YAML or TOML,
  in UTF-8).
- **Order:** every document, highest first. A contradiction found later goes to the owner as a ruling.
- **Files the kit adds:** the kit's rules read five lists or pages. For each one the owner does not have, add an entry
  with `"added_by_kit": true` at its fixed name; the installer writes it empty.

| Role | Fixed name in the folder |
|---|---|
| `invariant_registry` | `invariant_registry.json` |
| `error_codes` | `registries/error_codes.json` |
| `bounds` | `registries/bounds.json` |
| `variable_sources` | `registries/variable_registry_sources.json` |
| `invariant_schema` | `invariant_registry.md` |

  An owner's own rules list gets the role `invariant_registry` only when it has the kit's shape (an `invariants` list,
  `registry_version`, `status`, `approved_by`, `approved_on`); otherwise it is `other`, and the kit adds the empty one.
- **`eol`** is `lf`, or `raw` for a file that holds a NUL byte.
- **Digests.** SHA-256 with CRLF read as LF, so that another checkout gives the same value. In Bash (Git Bash on
  Windows), for files:

```bash
node -e "const c=require('crypto'),f=require('fs');for(const p of process.argv.slice(1)){const b=f.readFileSync(p==='-'?0:p);console.log(c.createHash('sha256').update(b.includes(0)?b:Buffer.from(b.toString('latin1').replace(/\r\n/g,'\n'),'latin1')).digest('hex'),p)}" docs/rules/PRD.md
```

  For a file the kit adds, write `on` and `by` first (its text holds them), then pipe
  `node engineering_template/install.mjs --show <folder>/<name> --keep-authority <folder>` into the same command with
  `-` as the file name. `--show` works before the approval is complete; the installation does not.

**The approval message** is one message in plain words: each document in order with what it is for; each file the kit
adds, by name; that the folder must stay inside the project; and that from now on no AI may change a file in it, the map
included, without the owner's ruling. The owner's yes is the sign-off for all of it. Copy their reply word for word into
`words`, fill in the digests, and record it under the setup log's "Decisions". If the date changes before they answer,
change `on` and compute the added files' digests again.

**Afterwards** §8 applies to the whole folder. An edit to a kept document, an added list or the map needs the owner's
ruling, and the same change appends an `approvals` entry with the owner's words and the digests of every document. An
earlier entry is never edited or removed: the drift check compares them with the default branch, and the pre-merge
verifier compares the words with the ruling.

## 1. Order

Follow the stages of the question bank in order (governance, product and users, product contract, data, who may do
what, scale and limits, money, AI, integrations, stack and hosting, release, order of work). Within a stage, ask
REQUIRED questions before LATER ones. Skip a stage or question that an earlier answer made irrelevant, and record it
as `skipped — <reason>` in the interview record (for example `M-03 skipped — M-01: product is free`).

**The product brief comes after stage 2.** Ask O-01 and O-02 (first and next milestones) with stage 2, write the brief
(§2a), get it approved, then go on with stage 3.

Fill documents as answers arrive; do not wait for the end. A typical session: 6–10 batches, one document drafted
per two or three batches.

## 2. Batches: at most four questions, each as a mini decision brief

Each message to the owner carries **at most four** questions. Each question is a short brief:

```
Q <id> — <short name>
Context:  one or two sentences: what this decides and why it matters now (plain words, no jargon; explain any
          unavoidable term in brackets).
Options:  (a) …  (b) …  (c) …   — each with its main consequence in one line.
Recommend: (b), because … (one or two lines).
Answer with a letter, your own words, or "I don't know".
```

Rules:
- Questions in one batch are related and independent of each other's answers. If B depends on A, ask A first.
- Offer options wherever the question allows; a free-text question still carries a recommendation.
- Never bundle a pricing, permission or data-deletion question with trivia; those get their own batch if long.
- Wait for the answers. Do not proceed on an assumed answer.
- Read each answer back in one line in the next message ("Recorded: P-05 — no offline, no chat, no public pages.")
  so a misunderstanding is caught at once.
- If an answer contradicts an earlier one, stop and show both side by side; ask which stands. Never pick one silently.

## 2a. The product brief: one page, approved before the detailed questions

Write `docs/gate-reports/authority-setup/product_brief.md` from `PRODUCT_BRIEF.md`, at that path in the project from the
start, like the interview record. It says in one page what the product is, for a reader who has seen none of the
questions.

- **Nothing new is invented.** Every line comes from an answer. A guess or an accepted default is marked as one.
- **Who approves:** the owner, after showing it to the client when the product is for someone else. Send it with: 'Reply
  "approved", or tell me what to change.' Record the reply word for word in the interview record.
- **What it is for:** later questions, the documents and the build order are checked against it. A later answer that
  contradicts it is shown side by side (§2); change the brief and have it approved again.
- **What it is not:** law. The signed documents rule, and the brief is never cited against them. After sign-off it is a
  dated record and is not kept up to date.
- **An existing project:** draft it from the survey and the README, as "what I found".
- **Skipping it:** a script-sized project, or an owner who says so. Record `product brief skipped — <the owner's
  words>`.

## 3. "I don't know"

1. Propose the question's default (from the bank, adapted to earlier answers) and say in one line what it commits
   to and what it would cost to change later.
2. If the owner accepts: write the default into the document with the marker
   `[PROVISIONAL: default accepted {{TODAY}} — revisit before <milestone or "launch">]`, set the interview record row
   to `default-accepted`, and add an entry to `docs/follow_ups.md` (the decision is still owed). If the default exists
   only because there are no users yet (a low limit, a free tier, a relaxed setting), also add an entry to
   `docs/operations/things_to_do_at_launch.md`.
3. If the owner declines the default and the question is LATER: write `[NEEDS CLARIFICATION: <the question>]` in
   the section it fills and move on.
4. If the owner declines the default and the question is REQUIRED: explain what is blocked, offer the options again
   at a later batch, and do not sign off until it has an answer.
5. If someone else knows the answer (a client, an expert, a colleague): offer to write them a questionnaire from
   `CLIENT_QUESTIONNAIRE.md`, for the owner to send. Go on with questions that do not depend on it. Their reply is
   information: read it back to the owner, who makes the ruling. Record the answer with "from <their role>, confirmed by
   the owner".

A `PROVISIONAL` default is a real ruling the owner accepted; code may be built on it. A `NEEDS CLARIFICATION` marker is
not; no plan that depends on it may move to IN PROGRESS.

## 4. Turning answers into the documents

Write in the owner's terms (from the glossary). One concept, one word, everywhere. Every section of every shell gets
either content, `Not applicable — <reason>`, a `PROVISIONAL` default or a `NEEDS CLARIFICATION` marker; no instruction
comment `<!-- FILL: … -->` may remain at sign-off. Replace `{{…}}` placeholder tokens with their values as they become
known; record the values in the interview record.

Optional sections (constitution §8 AI law, §9 external apps law): if the product has none, replace the section body
with `Not applicable — <question id and answer>. Adding this capability requires an owner ruling that fills this
section first.` Do not delete the heading.

### 4.1 Laws (constitution §3)

Each worst outcome (C-02), each promise (C-01, C-03, C-04) and each hard rule from later stages becomes a numbered law:
`L-<n>`. A law is one or two sentences, normative ("must", "never"), and testable in principle. Keep the list short
(typically 6–15). If two laws conflict, ask the owner which wins and write the precedence into §3.

### 4.2 Deriving invariants (`invariant_registry.json`)

For each law, ask: *can a machine check this, every time, at a definite place in the code?*

- **Yes** → one or more invariant entries. Each entry has:
  - `id` — `<CATEGORY>-<n>` (category prefix in capitals: `DATA-1`, `PERM-3`, `ISO-1`). Never reused, never renumbered.
  - `category` — a short lowercase area name, one of the keys of the registry's top-level `categories` object; keep
    the list of categories small.
  - `title` — a few words naming the rule ("No cross-customer reads").
  - `statement` — the rule, normative, precise enough to test ("every read of customer data is filtered by the
    requesting customer's id").
  - `rationale` — why, in plain words, citing the law (`L-3`) and the question (`R-05`).
  - `risk_class` — `A` if it guards the product contract or a `{{CLASS_A_AREAS}}` area, else `B`.
  - `enforcement_surfaces` — where code enforces it (`file`, `kind`, `match`). Empty `[]` until code exists.
  - `tests` — test files/names that prove it. Empty `[]` until code exists.
  - `status` — `planned` (law declared, no enforcement yet), `active` (enforced and tested), `deprecated`. In an
    existing project, `active` only when an enforcement surface and a test already exist in the code (survey §3,
    §7); otherwise `planned`.
  - `source_refs` — the constitution section and law number.
- The registry's top-level `categories` object maps each category name to a one-line description. Replace the two
  shipped `"EXAMPLE — …"` descriptions with the project's own categories (or delete them) before sign-off; a
  `signed_off` registry with an `EXAMPLE` value left fails the drift check.
- **No** (judgement, process or wording rules — "messages are polite") → stays a law only. Mark it in §3 as
  `(not machine-checked — enforced by review)`.
- Every `planned` invariant must be covered by a task in the build sequence's milestone that makes it `active`.
- The AI may *propose* invariants from the owner's answers; only the owner's sign-off of the registry makes them law.
  The AI never adds an invariant the answers do not support. When unsure whether an answer implies one, ask.

### 4.3 Limits → bounds (`registries/bounds.json`)

Every number the owner gives (or accepts as a default) about size, count, time, rate, retention or money limits
becomes one bound: `name` (UPPER_SNAKE, unit in the name where it helps: `MAX_UPLOAD_BYTES`), `value`, `unit`, `why`
(the question id and the reason), `may_be_raised_by` (from S-08: `owner_ruling`, `plan`, `operator_setting`),
`applies_to`. Every collection the product stores (D-01) needs a maximum; if the owner gave none, propose one as a
PROVISIONAL default. A bound never changes without the authority it names in `may_be_raised_by`. Code imports bounds
from generated artifacts and never writes the number itself.

### 4.4 Failure modes → error codes (`registries/error_codes.json`)

Every refusal or failure the owner described (a limit hit, no permission, an outside service down, a payment
problem, a conflict between two edits, invalid input) becomes one error code: `code` (UPPER_SNAKE, names the
cause not the screen: `PERMISSION_DENIED`, `RATE_LIMITED`), `http_status`, `retriable` (true only if the same request
may succeed later unchanged), `category` (`input`, `auth`, `permission`, `limit`, `conflict`, `dependency`, `internal`),
`user_message` (plain words, says what to do next, reveals nothing another customer owns), `description`, and
`source_refs`. Always include a generic `INTERNAL_ERROR` that reveals nothing.

### 4.5 Configurable values → variable sources (`registries/variable_registry_sources.json`)

List where configurable values may be declared (environment schema, registry JSONs, settings tables in named
migrations, typed settings exports) — not the values. Every provider selector in architecture §6 and every plan
limit must belong to a listed source. Values that are secrets are named, never written.

### 4.6 Providers (architecture §6)

One row per outside service (I-01, R-01, S-04, T-03, A-04, M-06): service, interface location in the code, local
stand-in, production provider, selector variable name. Every selector variable must be covered by a source in 4.5.
Consumers reach a service only through its interface.

### 4.7 Outside the authority documents: `CLAUDE.md`

Some answers fill `CLAUDE.md`, not `docs/authority/`:

- L-05 (how the owner wants to be told), O-06 (how much the AI does alone) and O-07 (parallel work) are recorded in
  the setup log during the interview. In the install phase they fill the "Working agreement" block in `CLAUDE.md`
  ("Working with the Owner"); in the memory phase they become standing-feedback files in the AI's memory.
- The code generator script and generated directory recorded in architecture §3 fill the matching SETUP block in
  `CLAUDE.md` ("Registry Artifacts") in the install phase.

### 4.8 Where a gap is recorded

`docs/follow_ups.md` receives only decisions the owner still owes (a `PROVISIONAL` default included) and work truly
impossible without the owner; anything the AI can do is done now. Checks only a human can run go to
`docs/manual_smoke_check.md`; "for now, no users" decisions go to `docs/operations/things_to_do_at_launch.md`.

## 5. Consistency check before read-back

Run this checklist and fix every miss before showing anything for approval:

- [ ] Every `{{…}}` token is replaced or recorded as unknown with a marker.
- [ ] No `<!-- FILL: … -->` comment remains; each section has content, `Not applicable`, `PROVISIONAL` or a marker.
- [ ] Every `NEEDS CLARIFICATION` marker answers a LATER question; no REQUIRED question is open.
- [ ] Every law in constitution §3 maps to ≥ 1 invariant or is marked "not machine-checked".
- [ ] Every invariant cites a law; every `planned` invariant is reached by a build-sequence milestone.
- [ ] Every component in architecture §3 has exactly one owner of each kind of write; no store has two writers.
- [ ] Every provider row has a selector variable covered by a variable source.
- [ ] Every limit mentioned in any document is a bound, and every bound is cited somewhere.
- [ ] Every refusal described in constitution §10 has an error code.
- [ ] Every term used with a special meaning is in the glossary, used one way only.
- [ ] `{{CLASS_A_AREAS}}` matches constitution §1/§3 and the risk classes in `docs/INDEX.md`.
- [ ] Each JSON file parses (`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`).
- [ ] Example entries (`"_example": true`) are removed from every registry.

## 6. Read-back and confirmation

For each finished document, send the owner a plain-language summary of at most one screen:

```
<Document name> — summary for your approval
What it says: 5–12 bullet points in plain words (no ids, no jargon).
Decided by default (PROVISIONAL): list, each with what it commits to.
Still open (LATER): list.
Reply "approved", or tell me what to change.
```

Corrections loop back to section 4. A document is confirmed only by the owner's explicit approval of the summary of its
current text; any later change to it reopens confirmation for that document. Registries are read back as a table
("Limits: max upload 25 MB — refuse with a message; …"), not as JSON.

## 7. Sign-off record

When every document is confirmed:

1. In each document's header block set `Status: SIGNED OFF`, `Approved by: {{OWNER_NAME}}`, `Date: <date>`,
   `Version: 1.0`. In each registry set `"status": "signed_off"`, `"approved_by"`, `"approved_on"`,
   `"registry_version": "1.0"`.
2. Append one row per document to the "Sign-off log" table in `docs/authority/README.md`: document, version, approved
   by, date, the owner's approving words (quoted), interview-record reference. Replace the table's placeholder row
   (the one holding `<!-- FILL at sign-off … -->`) with the first real row; the comment goes.
2a. Before the sign-off is final, no FILL comment of any kind remains anywhere in `docs/authority/`: not
   `<!-- FILL: … -->`, not `<!-- OPTIONAL. FILL … -->`, not the README's row comment, and not the "How to fill this
   shell" comment at the top of each shell (delete it from every shell). An optional section is either
   written or its body replaced by `Not applicable — <reason>`. No registry value contains the word `EXAMPLE`. The
   drift check counts every one of these as unfilled, and a signed-off registry with an `EXAMPLE` value fails it.
3. Mark the interview record closed with the date.
4. Existing project: compare the survey with the signed documents and write
   `docs/gate-reports/authority-setup/conformance_gaps.md`, one row per gap: what the law says, what the code does,
   `file:line`, risk (A / B / C). Neither side wins by default: the owner rules each gap "fix the code" (recorded in
   `conformance_gaps.md` only; no plan numbers exist yet) or "change the law" (applied before install as a scoped
   ruling logged in the sign-off log; the owner re-confirms the changed section in its read-back). An invariant
   enters the registry as `active` only when an enforcement surface and a test already exist in the code; otherwise
   it is `planned`. Setup phase 8 turns the "fix the code" gaps into plans in `docs/plan_sequence.md`, which also
   names, per `planned` invariant, the plan that will make it active; the registry is not edited for it.
5. The first plan in the build sequence (usually "registries and code generation") can now be drafted.

## 8. After sign-off: read-only

- Authority documents and registries are **read-only**, and so is a folder of kept documents with its map (§0b). No agent
  edits them during ordinary work.
- An edit happens only on an **explicit owner ruling** that decides the change. That ruling is the sign-off for the
  scoped edit it describes — no second approval is needed. The edit goes in its own plan or the plan that needed it,
  and the pre-merge verifier checks that the diff matches the ruling exactly; anything beyond the ruled scope goes back
  to the owner.
- **The Yes on screen comes after the ruling.** Where the hooks are installed, the command guard asks the owner on screen
  before each call that may change a file in `docs/authority/`, or in the folder of kept documents (§0b), its map
  included. That Yes lets one call run and decides nothing. In plan, don't-ask and bypass permissions mode, and in Codex,
  such a call is refused.
- **A larger ruled change is one call.** Copy the files to the scratch folder, edit them there (compute the digests for a
  map from these copies), show the owner the difference with `git diff --no-index`, and copy all of them back with one
  command that names only authority docs. Never use a script file to get around the question. Leave the folder out of
  every bulk rename and formatter run over `docs/`: the guard does not notice those.
- Each edit appends a line to the document's "Change log" (date, ruling quote or reference, what changed) and bumps
  the version (minor for clarifications and new entries, major for a changed or removed law or invariant).
- Resolving a `NEEDS CLARIFICATION` or `PROVISIONAL` item later is the same: decision brief → ruling → scoped edit.
- If code and an authority document disagree, the code is not assumed right: stop, describe the conflict to the
  owner as a decision brief, and wait. Never "fix" the document to match the code.
