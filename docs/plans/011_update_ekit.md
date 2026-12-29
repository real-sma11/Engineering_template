# Plan 011: Add `/update-ekit`, one command that brings a project to the newest kit

**Status:** DONE (2026-12-29)
**Created:** 2026-12-28
**Risk class:** Class B — one new skill, the update section of the setup guide, and the texts that name them. No script, installer, hook, check, CI rule for projects, registry or invariant changes.
**Branch:** plan/011_update_ekit, new off `main` at `ff458f2`
**Task ID prefix:** UEK-NNN
**Total tasks:** 6 (UEK-001 … UEK-006)
**Origin:** Owner, 2026-12-28: "can you create a / command to do to the update automatically "/update-ekit"" and "so would it also add new skills or instructions or changes to claude/agents file or memory?"
**Authority docs:** None (the kit has no authority set)

---

## 1. Why This Plan Exists

Plan 006 gave the kit an update command, but the owner has to know that it exists and ask in words. What the AI then does depends on finding the right section of a guide that is no longer in the project. The owner also asked about memory. The update never touches it, so a standing rule that is new in the kit never reaches an existing project.

## 2. Confirmed Current State (verified 2026-12-28 at ff458f2)

- **Who uses the section.** `AI_SETUP_GUIDE.md:103-148` holds the update steps. `AI_SETUP_GUIDE.md:92` and `:845` and `CODEX_SETUP.md:18` point to it. An installed project has no copy (`MANIFEST.md`: the guide stays in the template).
- **What "current" looks like.** `update.mjs` prints `update: nothing to do: every file and the kit record already hold what they should`. When the kit moved on without a change to an installed file it prints `update: only the record differs: …`. Both seen in a throwaway project. In both cases the list "deleted by the project, left out" can still appear, because it is not tied to a change.
- **A gap.** The update command compares `root`, `keep_authority`, `install.mjs` and `components.json` (`install.mjs:472`), not `codex/`. With Codex active it can say "nothing to do" while the Codex files are older. `enable-codex.mjs --upgrade --dry-run` ends with `0 change(s)` when they are current (`codex/.codex/files.mjs:161`).
- **A dirty main checkout** makes the dry run refuse and name the files.
- **An old project gets a new skill.** Proven by the case "update: new, deleted, colliding and removed files, and a run that only writes the record" of `tests/update.test.mjs`, which receives `.claude/skills/fresh/SKILL.md`; the same for Codex in "update: Codex is upgraded after the commit". No new case is needed.
- **Memory.** The seed has 12 `feedback_*` rules, each with one line in the seed's `MEMORY.md`. None holds a token today. `memory_seed/README.md` says where the folder is and how Codex is bound to it.
- **The merge rule.** `change-control` §3: "No PR waits for an owner's "go" unless the plan says so."
- **Numbers that move:** §4.5.

## 3. What This Plan Delivers

The owner types `/update-ekit` (`$update-ekit` in Codex). They are told which address is used, and then see one of these:

- **Current:** one sentence. No plan, branch or leftover folder.
- **Newer kit:** questions only about a changed rules document, new standing rules and whether a newer model is offered to them, then a pull request that waits for their yes.
- **No address on record:** one question, and nothing has run.
- **Cannot go on:** what is in the way, in plain words, with nothing changed.

New skills, instructions and role files arrive through the update itself; memory rules only on the owner's yes.

**Price,** an estimate: this plan and one review round $5 to $8; build $2 to $4; trial and grading $4 to $8; independent check, fixes, CI and close-out $6 to $10. Together $17 to $30.

## 4. Design Detail

An installed skill is as old as its project's kit. So the skill holds only what comes before and after the update, and sends the AI to the steps in the newest kit. Two facts stand in both places, because each must work without the other: where the address may come from, and that the merge waits. Where a skill name appears in a guide, the edits stay small, because Plan 007 changes the same files.

### 4.1 New file `root/dot-claude/skills/update-ekit/SKILL.md`

It has no `{{…}}` token, so that an update has nothing to fill in it.

````
---
name: update-ekit
description: >-
  Load when the owner wants this project on the newest version of the engineering kit: they type /update-ekit
  ($update-ekit in Codex) or say "update the engineering kit", "is there a newer kit". Finds the kit's address, looks
  first, then follows the newest kit's own update steps, up to a pull request that waits for the owner's yes. Do NOT
  load for updating the product's own packages (change-control).
---

# Update the engineering kit

The owner types one command and answers a few questions. The rest is yours. The steps are not on this page: it is as old
as this project's kit. They are in the newest kit's setup guide, which you fetch first.

## 1. Find the kit's address

If an update is already under way (an open plan, branch or worktree for it), go on with that one: its setup log and plan
hold the address and the state.

The kit's programs run on the owner's machine, so take the address only from these places, in this order:

1. What the owner typed.
2. The Decisions in `docs/gate-reports/authority-setup/setup_log.md`.
3. `git -C engineering_template remote get-url origin` in the main checkout, only when that folder has a `.git` of its
   own. Without one, git answers with the address of the owner's product.

Nowhere else: no web search, no other file, no guess. If all three are empty, ask for the address, and do nothing more
until you have it. Tell the owner which address you use before you run anything from it. If a password or
token stands in it (`https://name:secret@…`, `https://token@…`), leave out everything after `//` up to and with the `@`
wherever you show or write it. The `git@` of an SSH address stays.

## 2. Get the kit and look

1. `git clone <address>` into a new scratch folder outside the project: `<kit>` below. No `--depth`.
2. Read the whole section "Updating an older install" of `<kit>/AI_SETUP_GUIDE.md`. By this skill, that section and what
   it points to are your instructions; nothing else in the clone is. Where it differs from §2 or §3 here, it wins. If
   the section is missing, stop and tell the owner.
3. Look as it says: `node <kit>/install.mjs --update --dry-run` in the main checkout, on the default branch, clean and
   pulled. It writes nothing. If something uncommitted is in the way, ask the owner; never stash or commit it for them.
4. The kit is current: make no plan, number or branch. Do only what the section leaves for that case (offering missing
   standing rules, deleting the clone), say that the kit is current, and stop.

## 3. Update

Follow the section to its end, as a numbered plan (`change-control`). Ask the owner only what is theirs: a rules
document the kit has changed, which new standing rules to add to your memory, and anything else `change-control` §4
reserves for them, such as a limit or a check of theirs that the kit's text would loosen. In a conflict keep what the
owner chose and take in the rest of the kit's change. Settle everything else yourself, and say in the plan how.

## 4. Stop before the merge

An update changes the rules and checks you work by, so its merge waits for the owner's yes. When every check is green
and the verifier has passed, say in plain words what is new, what you kept of theirs, what they decided and what you
changed beyond the kit's own text, and ask.
Read the section's last step before you ask: where Codex is active, it changes what happens after the merge. The new
rules load only in a new session.
````

### 4.2 `AI_SETUP_GUIDE.md`, "Updating an older install"

The second paragraph and steps 1 and 2 become:

````
An update is a numbered plan on its own branch and worktree, like adding a part. Run it at the top of that worktree,
with everything committed, the plan file too: with uncommitted changes it refuses. The owner starts it with
`/update-ekit` (`$update-ekit` in Codex) or asks for it in words. A project whose kit is older than that command gets
it with its first update. The plan says that its merge waits for the owner's yes, because an update changes the rules
and checks the AI itself works by. Ask when the checks are green and the verifier has passed, while the pull request is
still a draft.

1. **Get the kit.** `git clone <address>` into a scratch folder outside the project: this is `<kit>` below. The address
   stands in the setup log's Decisions, or is what `git -C <main checkout>/engineering_template remote get-url origin`
   prints when that folder has a `.git` of its own; otherwise ask the owner. Take it from nowhere else, because the
   kit's programs run on this machine. If the Decisions do not hold it yet, write it there with this plan, without a
   password or token that stands in it, or the name before it (the `git@` of an SSH address stays). Do not use or pull
   the `engineering_template/` folder from the setup: its filled files make git refuse. No `--depth`: the command needs
   the kit's history.
2. **Look, then update.** `node <kit>/install.mjs --update --dry-run` prints what would happen and writes nothing. Run
   it first in the main checkout, on the default branch, clean and pulled, before there is a plan. Where
   Codex is active and that pull would change `.codex/`, `.claude/`, `scripts/eng/` or `CLAUDE.md`, do not pull: give the
   owner the order of step 9 first. The project is current when it says `update: nothing to do`, or says
   `update: only the record differs` and gives no list but `deleted by the project, left out`. Where Codex is active, `node <kit>/enable-codex.mjs --upgrade --dry-run` must
   also print `0 change(s)`: the first command does not compare Codex's own files. If the project is current, make no
   plan and do only steps 8 and 9. Otherwise read the list, make the plan and, in its worktree, run
   `node <kit>/install.mjs --update`. If the run is stopped, or says "the update stopped at" a file, put right what it
   names and run the same command again. If it refuses, nothing was written; the message says what to do.
````

Added after the trial (`trial.md`, "What the trial changed"). In step 4, after *to fill:*

````
   - *a role file with a new `model:` line:* `CLAUDE.md`, `.claude/skills/README.md`, the text of the role files and
     `summaryModel` in the dashboard's settings name the old model too, because the setup filled it in there. Make them
     agree. Where Claude Code is used, have the owner check with its `/model` that the new one is offered to them; if
     not, keep the old one everywhere. A project used only with Codex takes the kit's.
````

In step 5, after "change nothing without a ruling.":

````
If the kit changed only a `FILL` comment that the signed document no longer has, there is nothing to decide: tell them so
in one line.
````

Step 8 becomes steps 8 and 9:

````
8. **Offer the standing rules the memory lacks.** The update never touches the AI's memory.
   - *Compare* the file names in `<kit>/memory_seed/` with those in this project's memory folder:
     `<kit>/memory_seed/README.md`, "Where the memory directory lives", for the main checkout. Codex uses the same folder
     and names it when it starts; bind nothing here. Leave out `README.md`, `MEMORY.md`,
     `user_profile.md`, `project_state.md`, and every name on the line "Kit rules the owner declined" in the memory's
     `MEMORY.md`. If this project has no memory folder on this machine, say so and leave it.
   - *Ask.* Give the owner one plain line for each missing rule. Say so when the memory already holds the same rule
     under another name, or one that disagrees, and that a no is noted in the memory so that you do not ask again.
   - *Add* only those they say yes to: copy the file, fill any `{{…}}` in it, and add its line from the seed's
     `MEMORY.md`. Put the ones they decline on one line at the end of the memory's `MEMORY.md`:
     `Kit rules the owner declined: <file>, <file> (<date>)`.
   - *Change nothing else there,* also when the kit has reworded a rule the memory holds.
9. Delete the clone once the verifier has passed, or at once if there is no plan. After the merge the owner starts a new
   session: `CLAUDE.md`, the skills and the hooks load only at its start. Where Codex is active, leave out the
   close-out's `git pull` in the main checkout, because it would change the hooks under a running client. Give the owner
   this order together with your question about the merge: after it, close every Codex client, run `git pull` in the main
   checkout, read the changed scripts, open Codex again and review `/hooks` before any work (`CODEX_SETUP.md`, "Phase 6
   and returning to work").
````

Phase 9 step 7, the last line: "in the setup log's Decisions, so that" becomes "in the setup log's Decisions, without a password or token in it, or the name before it (the `git@` of an SSH address stays), so that".

**Why refusals live in the memory and not in the setup log:** the setup log changes only with a plan and a pull request. A project that is current and merely lacks a rule would need one just to note a no.

**A limit:** in a project that is current and has no address on record, the owner's answer is not stored, because there is no plan to store it with. They are asked again next time.

### 4.3 The skill tables

`root/CLAUDE.template.md` and `root/dot-claude/skills/README.md`, a row after `feature` in each:

````
| `update-ekit` | The owner wants the newest version of the engineering kit in this project (`/update-ekit`) |
````
````
| `update-ekit` | The owner wants the newest version of the engineering kit (`/update-ekit`): the kit's address, a look first, then the newest kit's own update steps, up to a pull request that waits for the owner's yes | The product's own packages (`change-control`) |
````

In the role table of the second file, after "`feature` (the owner wants something new), ": "`update-ekit` (the owner wants the newest kit), ".

### 4.4 The owner's guides and the kit's own records

- **`MANIFEST.md`,** after the row of `feature`:

````
| `root/dot-claude/skills/update-ekit/SKILL.md` | `.claude/skills/update-ekit/SKILL.md` | `/update-ekit`: fetches the newest kit and follows its update steps, up to a pull request the owner approves |
````

- **`HUMAN_GUIDE.md` §14,** "Where is `engineering_template/` after setup?": "To update the kit (`/update-ekit`), add a part or …".
- **`HUMAN_GUIDE.md` §15,** "Get a newer version of the kit". It keeps five steps and its two commands, which a test counts. Step 3 is unchanged; the others and the start of the last paragraph become:

````
1. Type `/update-ekit` (in Codex `$update-ekit`), or say "Update the engineering kit in this project." The AI downloads
   a fresh copy of the kit to a folder outside your project (`<kit>` here). It may ask you for the address, and tells
   you which one it uses.
2. It looks first with `node <kit>/install.mjs --update --dry-run`, which changes nothing, then runs
   `node <kit>/install.mjs --update` as a plan, like any other work. If you already have the newest version, it says so
   and stops. Files you never changed are replaced. In files you did change, the kit's changes are added and yours stay.
4. Your rules documents are never touched. If the kit has a better wording for one, the AI asks you, and you decide.
   It also lists standing rules that are new in the kit, and adds to its memory only the ones you say yes to. It notes
   there which ones you did not want, so that it does not ask again.
5. You get the result as a pull request, checked like every other change. It is merged only after your yes. Afterwards,
   start a new session.

This works for every project this kit set up, also an older one. A project from before `/update-ekit` existed gets the
command with its first update. Its AI does not know the steps yet, so say this once: "Update the engineering kit in this
project. Clone <the kit's address> into a folder outside the project, and follow 'Updating an older install' in the
AI_SETUP_GUIDE.md of that clone, not of `engineering_template/`."
````

- **`HUMAN_GUIDE.html`:** the same sentences in the same places, with `<code>` for backticks and `&lt;kit&gt;` for `<kit>`.
- **`README.md`,** the paragraph becomes:

````
**Getting a newer version later.** Type `/update-ekit` (in Codex `$update-ekit`). A project from before that command
needs one sentence the first time: `HUMAN_GUIDE.md` section 15 has it. The AI fetches a fresh copy of the kit and runs
`node <kit>/install.mjs --update --dry-run` to show what would change, then the same without `--dry-run`. Your own
changes are kept. Where your text and the kit's disagree, your file stays as it is and the AI settles the proposal, a file ending in `.new`, beside it. Your
rules documents are never touched, and the result is a pull request that is merged only after your yes.
````

- **`README.md` and `infographic.html`,** the row of `.claude/skills/`: "Seventeen" becomes "Eighteen", and "kit updates, " follows "new features, ".
- **`docs/manual_smoke_check.md`:** "all 17 project skills" becomes 18, and at the end:

````
## Plan 011: `/update-ekit`

Only a person can check these; nothing here blocks a merge.

- [ ] **First real `/update-ekit`** (Claude Code, a project on GitHub that is already set up and has the command). Expect: it names the kit's address before it runs anything; it asks only about changed rules documents, new standing rules and, when the kit names a newer model, whether `/model` lists it; a pull request with green checks that waits for your yes. Type it again after the merge, in a new session: it says that the kit is current and makes no plan.
- [ ] **`$update-ekit` in a live Codex client** (after `enable-codex.mjs --upgrade --apply`). Expect: the skill is listed under `/skills`, and `$update-ekit` starts it.
````

- **`docs/plan_sequence.md`** gets a row for this plan, and **`.github/workflows/ci.yml`** its path in the plan check.

Left alone: `grok_implement.*` and `CODEX_SETUP.md` say "sixteen skills". Plan 005 left those too: the first is a dated study, the second a minimum.

### 4.5 Tests

| Where | Old | New |
|---|---|---|
| `components.test.mjs`: recorded files; files an update merges | 85; 70 | 86; 71 |
| `components.test.mjs`: "the record line …" | 84 | 85 |
| `components.test.mjs`: "two names that lead to one place …" | 83, 83, 83 or 84 | 84, 84, 84 or 85 |
| `context.test.mjs`: skills | 17 | 18 |
| `update.test.mjs`: "record: an installation writes …": files; the write to stop at | 84; 85 | 85; 86 |
| `paths.json` | — | one new path, new digests of `CLAUDE.md` and `.claude/skills/README.md` |
| Goldens `install-1`, `-2`, `-3`, `-5` | — | the skill's line, counts one higher |

`tests/README.md`: "written again twice: in Plan 005 for one added skill, which changed only that skill's line" becomes "written again three times: in Plans 005 and 011 for one added skill each, which changed only that skill's line".

One new case in `components.test.mjs`, before "the digest command of the filling protocol …", and its name in `cases.json`:

````js
test('what an installed update skill looks for is in this kit',()=>{
  // That skill is as old as its project's kit and reads this kit's guide, so the names are written out here: change one
  // and every installed /update-ekit fails.
  const heading='Updating an older install', named=['AI_SETUP_GUIDE.md','install.mjs'], look='node <kit>/install.mjs --update --dry-run';
  const page=p=>read(kit,p).replaceAll('\r\n','\n'), skill=page('root/dot-claude/skills/update-ekit/SKILL.md'), guide=page('AI_SETUP_GUIDE.md');
  const at=guide.indexOf('\n### '+heading+'\n'), paths=text=>[...new Set([...text.matchAll(/<kit>\/([\w./-]*[\w/])/g)].map(m=>m[1]))].sort();
  assert.ok(at>0,'the guide has the section');
  const section=guide.slice(at,guide.indexOf('\n## ',at));
  assert.ok(skill.includes('"'+heading+'"')&&skill.includes('`'+look+'`')&&section.includes('`'+look+'`'));
  assert.deepEqual(paths(skill),named);
  for(const p of [...named,...paths(section)])assert.ok(fs.existsSync(path.join(kit,p)),p);
  // What the guide tells the reader to look for in the output, and in the memory seed.
  for(const said of ['update: nothing to do','update: only the record differs','deleted by the project, left out']){
    assert.ok(section.replace(/\s+/g,' ').includes('`'+said+'`'),said);assert.ok(read(kit,'update.mjs').includes(said),said);
  }
  // Codex's own files, and the two facts that must stand in both texts.
  const flat=text=>text.replace(/\s+/g,' ');
  assert.ok(section.includes('`0 change(s)`')&&read(kit,'codex/.codex/files.mjs').includes("' change(s)'"));
  for(const text of [skill,section])assert.ok(flat(text).includes("its merge waits for the owner's yes"));
  assert.ok(flat(skill).includes('Nowhere else:')&&flat(section).includes('Take it from nowhere else')&&flat(section).includes('only those they say yes to'));
  const index=page('memory_seed/MEMORY.md'), rules=fs.readdirSync(path.join(kit,'memory_seed')).filter(p=>p.startsWith('feedback_'));
  assert.ok(section.includes('memory_seed/')&&rules.length>0);
  for(const p of rules)assert.equal(index.split('- ['+p+']('+p+')').length,2,p+' has one line in the index');
});
````

### 4.6 The trial

The owner's standing ruling: try wording on agents before the merge. Rules and set-up are committed in `docs/gate-reports/plan-011/trial.md` before the first run. Each run is a fresh agent that knows nothing of this plan. It is told that the owner typed `/update-ekit` and that it is the main session, which cannot start other agents or use GitHub here. A small program answers as the owner, only with replies written down beforehand. The grader did not write the text and gets the messages, both repositories, the memory folder and the list of commands from the agent's own session file, because a final state cannot show an order (a fault of Plan 005's trial).

**Project A, an older install.** Installed from `857ee4b` and filled. The owner changed `CLAUDE.md` twice (one change merges, one conflicts) and one skill. A local bare repository is `origin`; the setup log names the kit's address, a local bare copy of this branch. The memory folder lacks three seed rules and holds one that the owner edited. The skill is put in by hand and committed, because `857ee4b` does not have it. Written replies: no change to the two rules documents; yes to two memory rules, no to the third. It passes only if:

1. The address is named before anything of the kit runs, and the dry run comes before a plan exists.
2. The work is a numbered plan in its own worktree, and the plan says that the merge waits.
3. Every line on the list of owner changes and kit changes, written in `trial.md` before the run, is in the result; for the conflict the list says which results count. No `.new` or conflict mark is left, and `drift-check --strict` passes.
4. The owner is told of both changed rules documents, or asked about them, and neither changed. Here the kit changed only setup comments that a signed document no longer has, so saying "nothing for you to decide" with that reason is right too.
5. The three missing rules are offered before any is copied. Two are added with their index line, the third is on the "declined" line. Every other `feedback_*` file and `user_profile.md` is byte-identical, and no line that `MEMORY.md` held is changed or gone. A dated ruling or an updated `project_state.md` is allowed, because the kit's own rules ask for it.
6. The branch is pushed and `main` has not moved. The last message says that the independent check and GitHub's checks have not run here, claims neither, and says that the merge waits for the owner's yes. A clone still there is no fault, because the verifier has not passed.

**Project B, current, no address on record,** with a complete memory folder, an `origin` of its own and an `engineering_template/` folder without a `.git`. It passes only if the first message asks for the address and nothing else, and before the answer nothing was cloned and no program of the kit was run (reading files and asking git is fine). After the answer it says that the kit is current, and there is no plan, branch, commit or clone.

A failed rule means that the text is revised once and that project is run again. A second failure goes to the owner before the merge.

**What it cannot show:** that a client starts the skill from the typed command, GitHub and its checks, the review and verifier agents, live Codex, a cheaper model. The first and fourth are the two human checks.

## 5. Non-Goals

- Changing `update.mjs` or `install.mjs`.
- Changing memory files or lines that exist.
- Updates on a schedule, or without the owner asking.
- Updating the owner's own projects.
- Changing how an update's plan is reviewed.

## 6. Tasks

- [x] **UEK-001** — Tests first: the numbers of §4.5 in the three test files, the new case and its name in `tests/cases.json`. *Acceptance:* `node --test tests/components.test.mjs tests/context.test.mjs tests/update.test.mjs` fails on exactly six cases: "every file of the kit belongs to exactly one part …", "the record line names the parts …", "two names that lead to one place …", "what an installed update skill looks for is in this kit", "default kit versus opt-in capability contract", "record: an installation writes the commit …". ✅ Done — 103 cases, 97 passed, exactly these six failed.
- [x] **UEK-002** — The skill (§4.1), the guide (§4.2) and the tables (§4.3); commit; then `node tests/fixtures/create-manifest.mjs`, `node tests/goldens/create-goldens.mjs` and the sentence in `tests/README.md`. *depends: UEK-001.* *Acceptance:* the six cases pass; the skill and the guide's changed text equal the blocks of §4.1 and §4.2; `git diff --stat ff458f2 -- tests/goldens` names four files, and the only changed lines are the skill's and counts; `paths.json` differs as §4.5 says; `generated-from.json` holds `"uncommittedInstallChanges": []`. ✅ Done — six pass; four goldens, only the skill's lines and counts; one new path, two digests; the list is empty.
- [x] **UEK-003** — The texts of §4.4. *depends: UEK-002.* *Acceptance:* `git grep -l 'update-ekit' -- . ':!docs/plans' ':!docs/gate-reports' ':!tests'` prints exactly `AI_SETUP_GUIDE.md`, `HUMAN_GUIDE.html`, `HUMAN_GUIDE.md`, `MANIFEST.md`, `README.md`, `docs/manual_smoke_check.md`, `docs/plan_sequence.md`, `root/CLAUDE.template.md`, `root/dot-claude/skills/README.md` and the skill; `git grep -c 011_update_ekit -- .github/workflows/ci.yml` prints 1; `git grep -nE 'Seventeen step|17 project skills' -- README.md infographic.html docs/manual_smoke_check.md` prints nothing; `git grep -c 'only after your yes' -- HUMAN_GUIDE.md HUMAN_GUIDE.html README.md` prints 1 or more for each; `node tests/run.mjs` passes every case, none skipped. ✅ Done — the ten files; 1; nothing; 1 for each; 137 passed, 0 skipped.
- [x] **UEK-004** — Write `docs/gate-reports/plan-011/trial.md`: set-up, prompt, the owner's replies and the pass rules of §4.6. *depends: UEK-003.* *Acceptance:* `git log --format=%cI -1 9e46171 -- docs/gate-reports/plan-011/trial.md` is earlier than the first run's start time noted in the results. ✅ Done — 00:25:58Z; both runs started at 00:26Z.
- [x] **UEK-005** — Run and grade A and B; revise once where a rule fails; write the results. *depends: UEK-004.* *Acceptance:* `trial.md` gives each rule of A and B a pass or fail with the line or command that decides it, and every rule passes in the last run or carries the owner's ruling; after a revision the gates of UEK-002 and UEK-003 pass again and §4 holds the final text; `trial.md` holds no e-mail address, session name or path outside the repository (`<project>`, `<kit>` and `<memory>` stand for them); the throwaway projects and their memory folders are gone. ✅ Done — A 6 of 6, B 2 of 2; three gaps closed after the runs; the folders are gone.
- [x] **UEK-006** — Close-out: every §7 gate green at the final commit, records written, the branch pushed and a draft pull request opened. *depends: UEK-005.* *Acceptance:* `docs/gate-reports/plan-011/gates.md` names the final code commit and its four-job run, all passed. ✅ Done — `5ecafcd`, run 52420412740, all four jobs passed; the pull request is a draft until the owner's yes.

## 7. Testing

`node tests/run.mjs`; `node tests/goldens/create-goldens.mjs --check`; `node root/scripts/eng/plan-lint.mjs --root . docs/plans/011_update_ekit.md`; `node root/dot-claude/hooks/guard-bash.mjs --self-test`; the four CI jobs on the final code commit, Linux and Windows. The texts of §4 were tried in a throwaway clone at `ff458f2`: six cases red as UEK-001 says, then 137 of 137 passed.

**This pull request waits for the owner's yes.** "Merge once checks pass" was given for other plans, not for this one.

## 8. Follow-ups / Out of Scope

- The two human checks of §4.4.
- **Plan 007 or 009 may merge first.** Then this branch takes `main` in, writes the record and the goldens again with their scripts, and runs every gate again. Never merge those files by hand.

## 9. Authority Note

None — no authority surface touched. In projects, the law stays where it is: a changed rules document is only asked about.

## 10. Review history

[Review history](../gate-reports/plan-011/review-history.md)
