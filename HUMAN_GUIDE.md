# Owner's guide

**Using Codex?** The optional local setup is experimental. You can install it with Codex alone and keep Claude available for later. But before Codex may work without you watching, one setup step (making the computer itself stop the AI from changing its own safety scripts) needs someone with system-administration experience. Without that help, use Codex only while you watch it, or use Claude. Ask the setup assistant to follow CODEX_SETUP.md. You control project trust, permissions and access to shared memory. Verify your chosen client before leaving it to supervise work.

For the person who owns the product and decides what it does. You do not need to be an engineer or to read code.
This guide explains what the setup asks of you, what only you can do, and how to work with the AI afterwards.

---

## 1. The idea in half a page

Four parts work together:

1. **Written law.** A small set of documents (the *authority documents*) says what the product is, what it must never
   do, who may do what, its limits and the order of work. You decide their content in an interview; the AI writes
   them; you approve them. After that the AI may not change them on its own. If code and the law disagree, the AI
   stops and asks you.
2. **A fixed loop.** Every piece of work is a numbered *plan* with a checklist. Each item says how to prove it is
   done. The plan is reviewed before any code is written, built in small stages with tests, attacked by a separate
   reviewer before it merges, and recorded.
3. **An AI orchestrator.** The main AI session runs the loop. It writes briefs for helper agents (a planner,
   reviewers, builders), checks their work itself, and merges finished work.
4. **You decide.** Product, price and law questions come to you as short *decision briefs*: a little context, the
   options, a recommendation. You answer with a letter. Everything else the AI does between your answers.

The point: the AI moves fast, but it cannot quietly change the rules, skip a check or mark something done without
proof.

## 2. Your role

**You do:**

- Answer the setup interview and approve the documents it produces.
- Answer decision briefs (usually a few a week).
- Create the project's GitHub repository (when it has none yet) and the access token the AI uses (section 3).
- Hold every password, key and account; enter secrets yourself.
- Set the GitHub branch protection and any dashboard settings.
- Deploy to production (unless you rule otherwise).
- Approve, or refuse, any tool the AI wants installed.
- Run the few checks only a human can do (a real phone, a real payment, a sign-in), listed for you in one file.

**You never have to:**

- Read or write code, or judge whether code is good.
- Remember the process: it is written into the project and enforced by scripts.
- Chase the AI for status: it tells you after each merge and whenever it needs you.

---

## 3. Before you start

### Accounts and tools

| You need | Why | How the AI checks it |
|---|---|---|
| A GitHub account and a repository for this project. If the project is not on GitHub yet, you create the repository yourself, empty (below); the AI cannot | Code, pull requests, CI | `gh repo view` prints the repository name (setup step 3) |
| git | Version history | `git --version` |
| GitHub CLI (`gh`), signed in with a fine-grained token for this one repository | The AI opens and merges pull requests | `gh auth status` shows your account |
| Node.js (current LTS) | The kit's scripts run on it, whatever language the product uses | `node --version` |
| Claude Code 2.1.332 or newer, signed in with your account | The AI itself | `claude --version`; you type `/model` to list models |
| A choice of CI runner: GitHub's (default) or your own machine | Where the automatic checks run | The first pull request's checks start |

`engineering_template/global/GLOBAL_SETUP.md` has the details. Do these three things in this order.

**1. Decide: public or private.** Branch protection (the rule that stops anything reaching the main branch without
passing the checks, section 6) **is not available for private repositories on GitHub Free**. Choose one:

- **(a) Public.** Protection is free. Anyone can read the code and the project's records.
- **(b) Private, on a paid GitHub plan** (Pro for a personal account, Team for an organisation). Protection works.
- **(c) Private and unprotected, on GitHub Free.** Nothing on GitHub enforces the checks; the AI's command guard is
  the only backstop (it catches the common destructive git commands, not everything), and turning protection on goes
  on the launch list.

The AI asks you to confirm this choice in setup step 3. Visibility can be changed later in the repository settings.

**2. Create the repository** (only if the project is not on GitHub yet). On github.com: the **+** at the top right →
**New repository**; pick the owner and a name; choose the visibility from point 1; **leave "Add a README file",
".gitignore" and "license" all unset** (the repository must be empty); click **Create repository**. Copy the address
it shows (`https://github.com/<you>/<name>.git`) for the AI. The AI connects your project folder to it and, with your
yes, sends the code there. It never creates a repository itself.

**3. Make the token and sign `gh` in.** The token can only be made for a repository that exists, so this comes
after point 2.

- On github.com: your picture → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained
  tokens** → **Generate new token**.
- **Expiration:** pick one (for example 90 days). Tell the AI the date; it records the renewal in
  `docs/follow_ups.md` and in its memory, so the token does not lapse unnoticed.
- **Repository access:** "Only select repositories" → this repository.
- **Repository permissions:** Contents, Pull requests and **Workflows**: read and write (without Workflows, GitHub
  refuses every push that adds or changes the CI file); Actions: read and write (to start and re-run CI runs);
  Checks, Commit statuses and Metadata: read. Never Administration (branch protection stays yours), Secrets or
  Environments.
- In a terminal, run `gh auth login` and answer its questions: **GitHub.com** → **HTTPS** → "Authenticate Git with
  your GitHub credentials?" **Yes** → "How would you like to authenticate?" **Paste an authentication token** → paste
  the token. Done when `gh auth status` shows your account.

Never paste a token into the chat.

### What it costs (in general terms)

- **AI usage.** The interview is light (mostly your reading and answering). Writing the documents, the setup pull
  request and the first plan's review use a noticeable part of a usage window, so setup may span two sessions. In
  normal work, reviews and builds are the heavy part; the AI saves cost by sending small, focused briefs, never by
  skipping a review.
- **Build minutes.** Each pull request gets two full CI runs at the end (one on the finished draft, one when it is
  marked ready); other draft pushes run only a quick check. GitHub's free
  minutes for private repositories are limited per month; a self-hosted runner avoids that.
- **Services.** Hosting, database and other providers are chosen in the interview against the budget you give.
  Free tiers before launch are fine and are listed for upgrade before the first real users.

---

## 4. The nine setup steps

| # | Step | What happens | What you do | Typical time | Done when |
|---|---|---|---|---|---|
| 1 | Check the machine and accounts | The AI checks git, `gh`, Node, Claude Code and asks your CI runner choice | Install what it says is missing; decide public or private, create the empty repository if the project has none, then the token, and sign `gh` in (section 3) | 15–60 min | The AI reports every required item OK |
| 2 | Drop the folder in, paste the start prompt | — | Copy `engineering_template/` to the project root, start Claude Code there, paste `START_PROMPT.md` | 5 min | The AI says it has read the guide and starts at phase 0 (it may do this before step 1 is finished: it checks step 1 for you) |
| 3 | The AI reads what exists | It reads your code (if any): stack, commands, CI, repository; it connects the folder to the GitHub repository. In an existing project it also writes an as-built survey: what the code does, the rules it already enforces, and your existing documents | Confirm or correct its "Repository facts" list and survey summary; confirm public or private; say yes to the first push | 5–15 min (longer for a large existing project) | You said yes to the facts |
| 4 | Interview: fill the authority documents | Batches of up to four questions. What the survey or your documents already answer comes as "what I found" for you to confirm or correct | Answer each batch; choose, per existing document, adopt, merge or archive | 2–4 hours, over one or more sittings (less when much is found) | No required question left open |
| 5 | Read-back and sign-off | One plain summary per document, each part marked with where it came from (you, an old document, the code). In an existing project, then a list of where your code differs from what you signed | Reply "approved" or say what to change; for each difference, "fix the code" or "change the rule" | 30–60 min | Every document approved; the AI says they are now read-only |
| 6 | Install the operating system | The AI runs the installer, fills every blank, sets up checks and hooks | Decide on hooks (recommended: on); use the default mode; answer the guard's questions, which the AI announces (section 11); restart the session when asked | 30–90 min of AI work | The AI reports the drift check with 0 failures and the hook test passed |
| 7 | Seed memory and global skills | The AI writes its standing rules into its memory for this project | Say yes to writing the memory folder; yes or no to optional helpers | 10–20 min | The AI confirms the memory is loaded |
| 8 | Protect the default branch | The setup itself goes through a draft pull request; its first checks run | Set branch protection (section 6) when the AI says the checks exist | 10 min of clicking, plus CI time | The AI has confirmed the protection (or recorded choice (c)) |
| 9 | Rule the work order, draft plan 001 | The AI proposes the order of the first plans. Your ruling, the setup log and the first handoff are added to the setup pull request, which then merges; after the merge the AI drafts and reviews plan 001 on its own branch | Rule the order; answer any brief | 1–3 hours of AI work | You receive the "setup finished" summary |

At the end the AI tells you what is done, what you still owe, and offers to delete `engineering_template/`.

---

## 5. The interview

### The twelve stages

| Stage | Example question |
|---|---|
| 0 Governance | Who has the final say on what this product does? |
| 1 Product and users | In one sentence, what does it do and for whom? |
| 2 The product contract and non-negotiables | If the product could keep only one promise to its users, what would it be? |
| 3 Data and its sensitivity | When a user deletes something, is it gone at once, recoverable for a while, or kept but hidden? |
| 4 Who may do what | May anything from one customer ever be visible to another, except what they chose to share? |
| 5 Scale and limits | How much may one user do per minute before the product slows them down? |
| 6 Money and plans | Will the product charge money: subscriptions, one-off payments, usage-based, or free? |
| 7 AI features | Which of these may AI do without the user confirming: read, suggest, change, send? |
| 8 Integrations and outside apps | If an outside service stops working, does that feature switch off, or does the product stop? |
| 9 Stack and hosting | Where should it run in production? Any provider you already pay for or must avoid? |
| 10 Release and launch posture | Is anyone using the product today? If not, when do you expect the first real users? |
| 11 Order of work | What is the smallest version that would be worth showing to someone? |

Stages that do not apply are skipped (no money → stage 6 skipped; no AI features → stage 7 skipped).

### The product brief

After the first three stages the AI writes one page: the problem, who it is for, what the first version does, what it
will not do, and how you will know it worked. If you are building for a client, this is the page to show them. Reply
"approved" or say what to change; the detailed questions start after that. It guides the rest of the interview, but the
documents you sign later are the law.

### How to answer

Each question comes as a small brief with lettered options and a recommendation. Answer briefly, numbered by
question: **"1a; 2 yes; 3 b but keep deleted items for 90 days; 4 I don't know."** Your own words are always fine.
The AI repeats each answer in one line in its next message; correct it there if it misunderstood.

### "I don't know"

The AI offers a sensible default and says what it commits you to and what changing it later would cost. If you
accept, it is written as **provisional**: usable now, listed for you to revisit before launch. If you decline and the
question can wait, it is written as an open question that blocks only the work that depends on it. A few questions
are required; for those the AI asks again later.

When someone else has the answer, such as your client, ask the AI for a questionnaire: one page you can send them. Their
answers come back to you, and you decide.

### Read-back, sign-off, and why the documents become read-only

When a document is finished you get one screen in plain words: what it says, what was decided by default, what is
still open. You reply "approved" or say what to change. When every document is approved, they are signed in your
name and dated.

From then on they are **read-only**: no agent may edit them on its own. This is what makes the AI safe to leave
running. A builder cannot "fix" a rule it finds inconvenient, and a disagreement between code and law always comes
to you. You can still change them at any time (section 12).

---

## 6. Things only you can do

### The repository and the token (setup step 1)

Section 3, points 1–3: choose public or private, create the empty repository if the project is not on GitHub yet,
then make the token and sign `gh` in. Renew the token before the date you chose; the AI reminds you.

### Branch protection (setup step 8)

The AI tells you when the two checks have run once on the setup pull request (they only appear in GitHub's list
after that). Then:

1. Open the repository on github.com and click **Settings** (top tabs).
2. In the left sidebar, under "Code and automation", click **Branches**.
3. Click **Add branch protection rule** (it may read "Add classic branch protection rule").
4. **Branch name pattern:** your default branch name, usually `main`.
5. Tick **Require a pull request before merging**. Leave "Require approvals" off: you are the only person, and the AI
   cannot approve its own work.
6. Tick **Require status checks to pass before merging**, then **Require branches to be up to date before merging**.
   In the search box type `Drift Check` and select it; type `CI gate` and select it. Do not add "Build and Test":
   GitHub counts a skipped check as passed, and the `CI gate` check exists to close that gap.
7. Leave **Allow force pushes** and **Allow deletions** off. Tick **Do not allow bypassing the above settings**, so that
   the rule also holds for you. An AI in the cloud works with your own rights: what you may skip, it may skip too.
8. Click **Create**.
9. Back in **Settings → General**, section "Pull Requests": tick **Allow squash merging**. You may untick the other
   two merge methods. Tick **Automatically delete head branches**, because an AI in the cloud cannot delete a branch.

Without this rule a red check does not stop a merge. That includes the check that a plan is finished and that the
record shows a second AI's check of its latest code.

Newer GitHub pages offer **Settings → Rules → Rulesets → New branch ruleset** instead; the same choices apply, and the
**Bypass list** stays empty. Branch protection is not available for private repositories on GitHub Free: with choice (c)
from section 3 you skip this step, and the AI puts "turn on branch protection" on the launch list.

**The way out.** If GitHub's checks cannot run and you must merge, set the rule to **Disabled** (older kind: untick the
box from point 7), merge, and switch it back on at once. Never let an AI do this.

### What the setup records say about you

The setup keeps a record of every interview question and your answer (`interview_record.md`) and your product brief
(`product_brief.md`), both in `docs/gate-reports/authority-setup/`. They are committed to the repository with the setup.
On a **public** repository anyone can read them. Before committing them there, the AI asks you: keep both out of the
repository (only on your machine), or commit them with sensitive answers (budget, pricing, legal matters, anything a
client told you) left out.

### Secrets

The AI tells you the *name* of each secret (for example the setting that holds a payment key) and where it goes. You
enter the value yourself: in the hosting provider's dashboard, in GitHub (Settings → Secrets and variables →
Actions) if CI needs it, or in a local settings file on your own machine that is never committed. The AI never asks
for a secret's value and never writes one into a file.

**A check looks for leaked keys** in the project's files and in the earlier commits of the branch, before each merge. It
finds only well-known key formats: GitHub, AWS key IDs, Stripe, Slack, Google, npm, OpenAI, Anthropic and private keys. It
does not find passwords, connection strings, other kinds of keys, or the AWS secret key that belongs to a key ID. So a
green check does not mean that there is no secret.

When the AI tells you that it found a key:

1. **If the key was already sent to GitHub, revoke it now** on the website of the service it belongs to, and make a new
   one. Taking it out of the file is not enough, because GitHub keeps the old version. For an AWS key ID, revoke the pair:
   the secret key beside it leaked too.
2. The AI takes the key out of the file. It never repeats the key in a message.
3. **Some keys may stay.** A Google key for a web page, such as Firebase's, is made to be public: restrict it to your own
   website at Google instead of revoking it. A certificate made only for tests, and an example that only looks like a key,
   do no harm either. The AI asks you, writes your answer with its date on a list, and names each new entry to you before
   the merge.

### Dashboards, deploys and installs

- **Dashboards:** provider settings (hosting, database, email, payments) are yours. The AI writes the exact steps.
- **Deploys:** you put new versions into production, unless you ruled otherwise in the interview. Merging does not
  deploy.
- **Installs:** the AI never downloads or installs a tool without your yes. When it asks, it says what the tool does,
  what it costs and what happens without it.

---

## 7. A normal day after setup

1. The AI takes the next plan from `docs/plan_sequence.md` (the work order you ruled).
2. The plan is reviewed by two reviewers; findings are fixed; questions only you can answer come as decision briefs.
3. Builders write tests first, then code, in stages; the orchestrator re-runs every check after each stage.
4. A separate verifier tries to break the finished work; everything it finds is fixed.
5. The full CI runs on the finished draft; once it is green the pull request is marked ready, its final CI run
   passes, it merges, and you get one or two plain sentences: what changed for users.

**Answering briefs:** "1a; 2 yes" is enough. If you are unsure, ask the AI to explain an option further.

**Asking for something new:** type `/feature` and say what you want in your own words, for example `/feature let clients
download their report`. In Codex type `$feature` instead. The AI reads your rules and the code first, asks at most eight
short questions, tells you when the idea conflicts with a rule you signed, and gives you a one-page note to approve. The
plan is written from that note. Nothing is built until the plan's turn comes.

**Where to look:**

| File | What it tells you |
|---|---|
| `docs/plan_sequence.md` | The work order, what is in progress, what merged |
| `docs/follow_ups.md` | Decisions you still owe |
| `docs/manual_smoke_check.md` | Checks only you can run, step by step (pending and done) |
| `docs/operations/things_to_do_at_launch.md` | What must happen before the first real users |
| `docs/handoff/` (newest file) | Where the last session stopped and what comes next |

You can also ask "where are we?" at any time.

### The live dashboard

If you want it, the AI keeps a live status page for you: `.project-map/dashboard/index.html` in the project
folder. Double-click it to open it in your browser; it reloads itself every minute. It shows the plans being worked on
and the stage each is in, how many tasks are done, what is waiting on you (oldest first), this week's merges and
commits, the pull requests and CI runs, the launch list, the open defects, token use, how many lines of code and
documents the project has (by part), and a few lines in plain words.

- **Start and stop:** the AI starts it with `node scripts/dashboard/run-loop.mjs --detach` when you say yes, and
  again at the start of a session (it stops when the computer restarts). To stop it yourself:
  `node scripts/dashboard/run-loop.mjs --stop`.
- **Cost:** the facts are gathered by plain code every two minutes, at no cost. Only the plain-words summary uses a
  small model, at most every 15 minutes and only when the facts changed.
- **The project map is different:** the `project-map` agent draws a detailed picture of the project at milestones;
  the dashboard is a live board kept fresh by a script. When both exist, each links to the other.
- **A copy on your phone** is optional: when you ask, the AI publishes it through whatever publishing connector you
  have, as a private page only you can open. It is never published automatically and never made public; the kit
  itself publishes nothing.

---

## 8. Reading the AI's reports

A good report has:

- **What changed for users,** in plain words.
- **The evidence:** which checks ran and their result (for example "412 tests passed, CI run green, verifier found 3
  issues, all fixed").
- **What was not checked,** and why.
- **What failed** along the way and how it was resolved.
- **What is next,** and **what waits on you**.

Be wary of "should work", "looks good", a report with no numbers, or "I re-ran it and it passed" with no explanation
of why it failed the first time.

## 9. Keeping the AI honest

- **Ask for the evidence:** "Show me the command and its result." A claim without a run is a guess.
- **Ask for the "not checked" list:** "What did you not verify?" There is always something; a good answer names it.
- **Failed checks are diagnosed, not re-run.** If a check fails, the AI must say why before running it again.
- **Ask where a rule comes from:** "Which document says so?" Every rule should point to a written source or your
  ruling.
- **The builder never grades its own work.** If you hear "I built it and checked it myself", ask for the verifier's
  findings.

## 10. Usage limits

AI usage is limited per period. The AI saves its state as it goes and writes a *handoff* before a long pause. If a
session stops:

- **During setup:** start Claude Code in the project root and paste the second box of `START_PROMPT.md`.
- **After setup:** start Claude Code in the project root and say "Read your memory's project state and the handoff
  it names, and continue." The session-start hook also points it there, and lists any handoff that so far exists
  only on a plan branch. Always open Claude Code at the project root (the main checkout), not inside a worktree
  folder: whether its memory follows a session opened in a worktree has not been verified. (A handoff reaches
  `docs/handoff/` with the next pull request; until then the AI's memory records where it is.)

When usage is tight the AI finishes what is in flight before starting anything new. It never skips a review to save
usage.

## 11. When something goes wrong

- **The AI asks for a ruling.** Answer the brief. Work that does not depend on it continues.
- **A check fails.** The AI diagnoses it and tells you what broke and what it means for users. You act only if it
  needs a dashboard, a secret or a device.
- **Code conflicts with the written law.** The AI stops that work and briefs you: usually (a) change the law, or (b)
  change the plan to fit the law. Either is fine; the point is that you choose.
- **Something is wrong in production.** You deploy the previous version (the procedure is in the architecture
  document); the AI writes a plan for the fix.
- **The command guard asks you something, or everything is blocked.** See the three parts below.

### When the command guard asks you

The *command guard* is a small program that checks what the AI is about to do. It stops the best-known commands that lose
work. It also protects two groups of files, and asks you before the AI may change one:

| The question says | What it is about | Say Yes when | Say No when |
|---|---|---|---|
| `this may change the guard's own files` | The guard and the settings that start it. An AI that changes them could switch the guard off | The AI told you before what it changes and why: during setup, in an update of the kit, or in a plan about the guard | It comes as a surprise, or you do not understand the reason |
| `this may change your authority docs` | The written law of the project (section 12) | You ruled exactly this change | You made no such ruling, or the change shown is more than you ruled |

If the AI only wants to read the file, Yes is safe. A Yes counts for that one call. If you are unsure, say No and ask the
AI to explain: nothing is lost. For the guard's own files Claude Code may show its own words instead of these.

**Sometimes the guard refuses and you see no question.** That depends on the mode Claude Code is in:

- **Default and accept edits:** it asks you about both groups.
- **Auto:** it asks you about the authority docs. It refuses changes of its own files.
- **Plan, don't ask, and permission prompts off (bypass permissions):** it refuses both.
- **Codex:** it refuses both, because Codex cannot show the question.

The AI then gives you a line to type (next part), or asks you to switch to the default mode or to make the change
yourself. A call that names both groups at once is refused in every mode; the AI makes two calls instead.

**What the guard does not notice.** It keeps an honest AI from changing these files unseen. It is not a lock. A program
that writes the file gets past it. So does a rename or a formatter run over the whole `docs/` folder. The AI is told to
leave your authority docs out of those. Such a change still shows in git, and the verifier compares every change of the
law with your ruling.

### When the AI gives you a line to type

Where no question can be shown, you can look at a change and approve it with two lines that you type in the chat. You
switch no mode and open no terminal. A line that starts with `!` runs as your own command, not as the AI's.

1. **Type the first line,** or copy it, with the `!`. It looks like this:
   `! node C:/shop/.claude/hooks/approve-change.mjs`. It only shows you the change; nothing is written yet.
2. **Read what appears.** In Codex press Ctrl+T to see all of it. A line with `-` goes away, a line with `+` is new.
   Look at three things: is it the right project, do you expect every file in the list, and is each change the one you
   ruled or the AI told you about? A sign such as `<U+202E>` stands for a character you would not see otherwise. If two
   lines look the same, ask the AI what differs before you approve.
3. **If it is what you want, type the second line.** It is the last line of what the script shows and ends with six
   letters. The AI may write something below it. Take it only from what the script shows, never from a message of the
   AI. It makes exactly the change you saw. If anything was changed in between, the letters no longer fit and nothing is
   written. In Codex, write a word afterwards so that the AI goes on.

**To say no, do not type the second line,** and tell the AI why. Say no when the line comes as a surprise, when you do
not understand the change, when it is more than you ruled, when it names a file you do not expect, or when it shows a
hidden character that nobody explained to you. If the change is too long to show, you get no second line: the AI makes it
smaller, or you switch to the default mode.

This is a backstop, not a lock. A program that writes the file itself gets past it, and the script cannot tell where the
six letters came from.

**What was tried:** on Windows, that a typed line runs in Claude Code. Codex on Windows and both programs on a Mac are not
tried yet. If nothing appears after the first line, tell the AI and use the default mode.

### When the guard cannot run

If the guard is broken, or Node.js is missing, Claude Code blocks every command and every edit of the AI, and shows the
reason. This is on purpose: the AI stops until the guard works again. You can repair it in one of these ways:

1. **Restore what the message names.** Install Node.js again if it is missing. If a file of the guard is missing or
   damaged, open a terminal in the project folder and type `git checkout HEAD -- .claude/hooks`. This brings back the
   last committed version. If that one is broken too, use way 2.
2. **Let the AI repair it.** Close Claude Code, type `claude --safe-mode` in a terminal in the project folder, and tell
   the AI what the message said. This one session runs without the guard and without the project's rules, so use it
   only for the repair. Then close it and start Claude Code as usual.

The guard needs Claude Code 2.1.332 or newer. With an older version, warnings appear at each start: update Claude Code.

## 12. Changing the law later

Tell the AI in plain words what you want to change. It writes a brief showing the exact change and what it affects.
Your "yes" is the approval for exactly that change, nothing more. The edit goes through a plan and a pull request,
the verifier checks the edit matches your words, and the document's change log records the date and your ruling.
When the AI makes the edit, the command guard asks you once more on screen (section 11). Say Yes if it is the change you
ruled. A larger change comes as one question, after the AI has shown you the difference. Where no question can be shown,
you type two lines instead (section 11).

---

## 13. Glossary

| Word | Meaning |
|---|---|
| Authority documents | The written law of the project, in `docs/authority/`. Read-only after your sign-off: the AI changes them only after your ruling, and the command guard asks you before each such edit. Also called authority docs. |
| Invariant | A rule a machine can check every time (for example "one customer never sees another's data"). |
| Registry | A file of exact values the law refers to: limits, error messages, invariants. Code reads them; nobody retypes them. |
| Plan | A numbered file describing one piece of work, with a checklist; each item says how to prove it is done. |
| Decision brief | A short question to you: context, options, recommendation. |
| Gate | A check that must pass before work moves on (build, tests, type check, drift check). |
| Drift check | A script that checks the documents and the code still agree: for example that every kind of test runs in CI before a merge, and that the database setup script matches the migrations. |
| Worktree | A separate working copy of the code, so each builder works without disturbing another. |
| Pull request | A proposed change, shown on GitHub, that must pass the checks before it merges. A *draft* is one not yet ready. |
| CI | The automatic checks GitHub runs on each pull request. |
| Squash merge | Merging a pull request as one tidy change in the history. |
| Verifier | A separate AI agent that tries to break finished work before it merges. |
| Handoff | A file describing where work stopped, so the next session continues without guessing. |

## 14. FAQ

**I already have a project with code. Does this still work?** Yes. The AI first scans the project (read-only) and
writes an as-built survey: its parts, its data, the rules the code already enforces, its limits, error messages,
outside services and tests. It then *prefills* what is a fact about the code (the parts, the data model, the
interfaces, the services, the environments, CI) and shows you "here is what I found" to confirm or correct, instead
of asking. What it cannot prefill on its own is product law: what the product promises, who may do what, the limit
values, the order of work. A rule it finds in the code is only *proposed* to you, with where it found it; it becomes
law when you say yes. It never overwrites your files: where a file already exists, it merges the new content in and
asks you about any disagreement.

**I already have spec documents (a PRD, architecture notes, rules files, an AI instructions file). What happens to
them?** The AI lists them, checks a few of their claims against the code to see whether they are current, and asks
you about each one: **adopt** it (its text is carried into the kit's document word for word, with the missing
sections added), **merge** it (its content is carried in and rewritten to fit, usually the best choice), or
**archive** it (nothing is carried; it is no longer the rules). Either way the kit's document is what you read back
and sign, every claim carried over is checked against the code, and the original is kept in `docs/archive/`.
Nothing is deleted. If two documents disagree, or a document disagrees with
the code, you decide which is right. To keep your documents exactly as they are, with no kit
documents beside them, see section 15.

**What if my code does not follow the rules I sign?** After you sign, the AI lists every place where the code differs
from the signed rules. For each one you choose: fix the code (it becomes one of the first plans) or change the rule.
Neither wins by default.

**Can I skip the interview?** Yes, if you already have written rules documents and want to keep them exactly as they
are: section 15 shows how. Otherwise not entirely. The documents it produces are what lets the AI work alone safely. You
can keep it short: answer the required questions, and say "I don't know" to the rest to accept sensible provisional
defaults.

**Can I use other AI tools?** The kit is written for Claude Code: its agent files, skills and hooks use Claude Code's
formats. The documents, plans, scripts and CI work with any tool, but another tool would need its own setup and
would not enforce the same rules automatically.

**My product has no AI features, or no database.** That is fine. The interview skips those stages and the AI
removes the parts of the kit that do not apply. The law, the plans, the separate verifier and the records stay.

**Can I stop halfway through setup?** Yes. Progress is saved after every step; use the resume prompt.

**Where is `engineering_template/` after setup?** The AI offers to delete it; nothing that is installed depends on it.
To update the kit (`/update-ekit`), add a part or start another project, a fresh copy of the kit is downloaded.

---

## 15. Installing only some parts

The kit is four parts: the **rules documents** (the authority documents from the interview), the **Claude Code kit**
(instructions, agents, checks, plans and records), the **live dashboard**, and **Codex**. A normal setup installs the
first three. You can leave parts out, keep what you already have, and add a part later. The AI runs the commands below;
you only answer its questions.

### Get a newer version of the kit

The kit improves over time, and your project can follow:

1. Type `/update-ekit` (in Codex `$update-ekit`), or say "Update the engineering kit in this project." The AI downloads
   a fresh copy of the kit to a folder outside your project (`<kit>` here). It may ask you for the address, and tells
   you which one it uses.
2. It looks first with `node <kit>/install.mjs --update --dry-run`, which changes nothing, then runs
   `node <kit>/install.mjs --update` as a plan, like any other work. If you already have the newest version, it says so
   and stops. Files you never changed are replaced. In files you did change, the kit's changes are added and yours stay.
3. Where your text and the kit's disagree, your file is left as it is, and a proposal is put beside it with `.new` at
   the end of its name. The AI settles each one and removes it. The checks fail while one is left.
4. Your rules documents are never touched. If the kit has a better wording for one, the AI asks you, and you decide.
   It also lists standing rules that are new in the kit, and adds to its memory only the ones you say yes to. It notes
   there which ones you did not want, so that it does not ask again.
5. You get the result as a pull request, checked like every other change. It is merged only after your yes. Afterwards,
   start a new session.

This works for every project this kit set up, also an older one. A project from before `/update-ekit` existed gets the
command with its first update. Its AI does not know the steps yet, so say this once: "Update the engineering kit in this
project. Clone <the kit's address> into a folder outside the project, and follow 'Updating an older install' in the
AI_SETUP_GUIDE.md of that clone, not of `engineering_template/`." If the AI changed one of the kit's own scripts for
your project, the checks show a warning about it, not a failure: ask the AI why it was changed.

### I already have rules documents

1. Put your documents in one folder inside the project that holds nothing else, for example `docs/rules`. The folder
   name may use letters, digits, `.`, `_` and `-`, and no spaces.
2. Paste the start prompt from `START_PROMPT.md` with the line "My rules documents are in the folder: …" filled in. There
   is no interview; the AI confirms a few facts such as the project's name.
3. The AI sends you **one approval message**: what each document is, which one wins when two disagree, and the empty
   lists the kit adds to the folder. Your yes is the sign-off, and the AI records it word for word.
4. The AI previews the installation with `node engineering_template/install.mjs --keep-authority docs/rules --dry-run`,
   then installs with `node engineering_template/install.mjs --keep-authority docs/rules`. Your documents are not
   changed, moved or rewritten.
5. From then on they are read-only for every AI. A change needs your decision, and the checks fail if a document
   differs from what you approved.

### I already have rules documents and Claude, and only need Codex

1. The AI looks at what you have with `node engineering_template/install.mjs --list-components`.
2. If the Claude Code kit reads "not installed", your Claude setup did not come from this kit. Follow "I already
   have rules documents", then come back: your own instructions are merged in and kept.
3. If it reads "older than this kit", the AI first updates the kit in your project, as above. Your changes are kept.
4. Close Claude Code and Codex. The preview is `node engineering_template/enable-codex.mjs --dry-run`, and the
   installation is `node engineering_template/enable-codex.mjs --apply`. `CODEX_SETUP.md` has the checks around it.

### Add a part later

1. The AI downloads a fresh copy of the kit to a folder outside your project (`<kit>` here), and may ask you for the
   address. It runs `node <kit>/install.mjs --list-components`, and updates your project first if it is older, as above.
2. For the dashboard it previews `node <kit>/install.mjs --only dashboard --dry-run`, then runs
   `node <kit>/install.mjs --only dashboard`. Files of the other parts are not touched.
3. It adds the last line the installer prints to the setup log, and runs the steps that part needs.

---

## 16. In the Claude app and in Claude Duet

The kit was written for Claude Code in a terminal. You can also use it in the Claude app on your computer (Claude
Desktop) and, when you ask for it, in the cloud: in the threads of a project or in Claude Duet. There, some things are
different.

| | Claude Desktop, or Duet working on your computer | In the cloud, the guard runs | In the cloud, no guard: a thread of a project, probably a Duet task |
|---|---|---|---|
| The kit's rules, skills and roles | Yes | Yes | Yes, with the start sentence below (not tried) |
| The command guard (section 11) | Yes (not tried) | Yes (not tried) | **No.** GitHub protects your main branch; nothing protects files in the session |
| You are asked before your authority docs change | On screen (not tried) | On screen (not tried) | **In the chat only** |
| Building | Yes | Only when GitHub protects your main branch, also against you (section 6) | Only when GitHub protects your main branch, also against you (section 6) |
| Merging | The AI | **You click** | The AI. **You click** when the checks, the guard's files, the AI's own rules or your authority docs change |
| Setup, kit updates, changes of the guard | Yes, in the mode Manual; not from Duet or a project | In Desktop or a terminal instead | In Desktop or a terminal instead |

**Tried so far:** only GitHub, in a Duet task on the kit's own repository: reading, and marking a pull request ready.
Everything else in this table is by the documentation and not tried: Claude Desktop, Duet working on your computer, and a
project with the kit in the cloud.

**What stays open in the cloud.** Such a session acts with your own rights on GitHub. If the AI ignored its
instructions, it could change or switch off the protection of your main branch, overwrite a plan branch that was already
pushed, or start a workflow from a branch, with the secrets that workflow can read. It could also delete work in the
session that was not pushed yet. Nothing on screen would ask you first. Whether Claude's own connection to GitHub would
stop one of these was not tried.

### A task in the cloud

Begin the task with this sentence, because nobody knows whether such a task loads the kit's rules by itself (not tried
yet):

```
Read CLAUDE.md and docs/operations/cloud_sessions.md in the repository first, and follow them.
```

If GitHub does not protect your main branch, or lets you skip the rule, the AI only plans and reviews there. So a private
project on GitHub Free is never built in the cloud. When the AI asks you to merge, open its link and click **Squash and
merge**.

### Duet or a project, working on your computer

This is the way to build with the guard (not tried). Your computer must be awake.

**Setup, kit updates and any change of the guard are different.** Such a task runs in auto mode, and there the guard
refuses them. Start those yourself, in Claude Desktop in the mode Manual or in a terminal in the default mode. The lines
that start with `!` (section 11) are for the terminal; in Duet nobody has tried them.

### Claude Desktop without a terminal

Not tried yet.

1. Install Node.js, Git and `gh` (section 3), then restart the app.
2. Open the **Code** tab, choose **Local** and your project folder, and leave **Worktree** off.
3. Choose the mode **Manual**. The kit's texts call it the default mode.
4. Paste the start prompt from `START_PROMPT.md`.

Commands of your own, such as `gh auth login`, go into the app's Terminal pane. So does
`git checkout HEAD -- .claude/hooks` if the guard is broken. The other repair, `claude --safe-mode`, needs Claude Code in
a terminal. To see the version, type `/status` instead of `claude --version`.

**Leave "Merge when ready" and "Auto-fix" off.** Both go around the kit's last checks before a merge.

**The guard:** by the documentation it runs in Desktop and in Duet on your computer. Not tried yet. If the AI tells you
that the guard does not run in Desktop, do not build there. Use a terminal.
