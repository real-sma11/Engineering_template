# Engineering template

A starter kit that sets up a software project so that one owner and an AI orchestrator can build it safely: written
law the AI cannot change, a fixed loop every piece of work goes through (plan, review, build, verify, merge), and
records that survive between sessions. It works for a new, empty project and for a project that already has code.

## Who it is for

- **The owner** — the person who decides what the product does. You do not need to be an engineer. You answer
  questions in plain language, set passwords and dashboard settings, and approve. Read `HUMAN_GUIDE.md`.
- **The setup AI** — a Claude Code session that interviews the owner, writes the project's law, installs the kit and
  proves it works. It follows `AI_SETUP_GUIDE.md`.

## What is in the folder

| Folder or file | What it is | Installed where |
|---|---|---|
| `README.md`, `HUMAN_GUIDE.md`, `AI_SETUP_GUIDE.md`, `START_PROMPT.md`, `MANIFEST.md` | The guides and the file list | Stay in this folder |
| `infographic.html` | A one-page picture of the model and the nine setup steps (open it in a browser) | Stays in this folder |
| `grok_implement.md` (+ `.html`) | Reference only: what would change to run the kit under Grok instead of Claude Code. Setup does not use it | Stays in this folder |
| `authority_interview/` | The question bank, the protocol the AI uses to interview the owner, and the survey that scans an existing project to prefill facts and sort its old documents | Stays in this folder |
| `install.mjs` | The installer: copies `root/` into the project, never overwriting the owner's files | Stays in this folder |
| `root/CLAUDE.template.md` | The project's standing instructions for the AI | `CLAUDE.md` at the project root |
| `root/docs/` | The authority documents (the law), templates and record files | `docs/` |
| `root/dot-claude/` | Agent roles, skills (step-by-step protocols), hooks and settings | `.claude/` |
| `root/dot-github/` | The CI workflow and the pull request template | `.github/` |
| `root/scripts/eng/` | Plan lint, next plan number, close-out guard, drift check | `scripts/eng/` |
| `root/gitignore.append.txt` | Lines the project's `.gitignore` must contain | Appended to `.gitignore` by `install.mjs` (only the missing lines) |
| `memory_seed/` | Standing rules for the AI's file memory | Copied by the setup AI into Claude Code's memory folder for this project |
| `global/` | Machine and account checks; optional per-user skills | Skills copied by the setup AI to `~/.claude/skills/`, only with the owner's yes |

`MANIFEST.md` lists every file with its installed path and purpose.

## Five-minute start

1. Install what `global/GLOBAL_SETUP.md` lists if you do not have it yet: git, the GitHub CLI, Node.js, Claude Code.
   (The AI checks each one and tells you what is missing; it never installs anything itself.) If the project is not
   on GitHub yet, decide public or private, create the empty repository on github.com, then a token for it, as
   `HUMAN_GUIDE.md` section 3 says. You can also do this when the AI asks, in its first phase.
2. Copy this whole folder to the root of your project and name it `engineering_template/`. The project root is the
   folder that holds (or will hold) your code.
3. Open a terminal in the project root and start Claude Code there.
4. Open `START_PROMPT.md`, copy the text in the first box, and paste it as your first message.
5. Answer the questions. The AI asks at most four at a time, each with options and a recommendation.

If the session stops before setup is finished (a usage limit, a closed window), start Claude Code again in the same
folder and paste the second box from `START_PROMPT.md`. Progress is saved in
`docs/gate-reports/authority-setup/setup_log.md`.

## Where to read next

- Owner: `HUMAN_GUIDE.md` (about 30 minutes), then open `infographic.html`.
- AI: `AI_SETUP_GUIDE.md`, whole, from phase 0.
- Anyone curious what goes where: `MANIFEST.md`.

## When setup is finished

The setup ends with its own pull request merged (carrying the ruled work order and the first handoff), then plan 001
drafted and reviewed on its own branch, with a second handoff that rides plan 001's pull request. After that the
project no longer needs this folder: everything it installs lives in `CLAUDE.md`, `docs/`, `.claude/`, `.github/`,
`scripts/eng/` and the AI's memory. The setup AI offers to delete `engineering_template/`; keep a copy elsewhere if
you want to start another project with it. The folder is never committed to the project's repository.

## License

MIT. See `LICENSE`.
