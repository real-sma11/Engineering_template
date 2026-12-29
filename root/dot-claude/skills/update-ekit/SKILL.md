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
