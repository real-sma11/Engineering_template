# Start prompt

For local Codex CLI or Desktop open the project root and start the prompt below with “Use the experimental local Codex path in engineering_template/CODEX_SETUP.md alongside AI_SETUP_GUIDE.md. Preserve Claude defaults. Stop before trust decisions and live qualification.” Choose one setup client. The Claude directions below remain the default.

Open Claude Code in your project's root folder (the folder that contains `engineering_template/`) and paste the text
in the first box as your first message. Copy everything between the lines that start with three backticks.

## To start the setup

```text
Please set up this project with the engineering template in engineering_template/.

Read engineering_template/AI_SETUP_GUIDE.md whole, first, and follow it from phase 0, one phase at a time.

About me: I am not an engineer. Ask me in plain language, at most four questions at a time. Give each question a
little context, the options, and your recommendation, so I can answer with a letter.

Do not download or install anything, and do not change any setting outside this project folder, without asking me
first and getting my yes.

Save your progress as you go in docs/gate-reports/authority-setup/setup_log.md, so we can resume if this session
stops. Tell me at the end of each phase what is done and what comes next.
```

## If you already have rules documents

Add this to the first message, with your folder in place of the dots. Use it when you want to keep your documents exactly
as they are; there is then no interview.

```text
I already have rules documents and want to keep them as they are.
My rules documents are in the folder: …
Follow "I already have rules documents" in the section "Choosing parts" of engineering_template/AI_SETUP_GUIDE.md.
```

## To add a part to a project that is already set up

```text
This project was set up with the engineering template in engineering_template/. I want to add a part to it.

Add a part: …   (Live dashboard, Codex, or another part that node engineering_template/install.mjs --list-components shows)

Read the section "Choosing parts" of engineering_template/AI_SETUP_GUIDE.md whole, then follow "Adding a part later" as a
numbered plan in its own worktree. For Codex, follow engineering_template/CODEX_SETUP.md. Change nothing in my rules
documents, and ask me before anything that is mine to decide.
```

## To resume a setup that was interrupted

```text
We were setting up this project with the engineering template and the session stopped.

Read engineering_template/AI_SETUP_GUIDE.md whole, then docs/gate-reports/authority-setup/setup_log.md, and
docs/gate-reports/authority-setup/interview_record.md if it exists. Tell me in two or three plain sentences where we
are, then continue from the first step that is not finished. Re-check that step's entry condition before you act;
do not redo finished phases. The same rules apply: plain language, at most four questions at a time with options and
your recommendation, nothing installed or changed outside this folder without my yes, progress saved as you go.
```
