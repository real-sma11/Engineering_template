// common.mjs — what the dashboard scripts share: the command-line options, where the repository, the output folder
// and the hand-kept config live, the settings with their defaults, a safe way to run a command, and how to find the
// Claude Code CLI. Node built-ins only.
//
// Options every script accepts (all optional):
//   --repo <dir>    the repository to report on (default: the git top-level of the current folder, else of this
//                   script's folder)
//   --out <dir>     where the page, data.json and the other generated files go (default: <repo>/.project-map/dashboard)
//   --config <dir>  the hand-kept config folder (default: <out>/config)

import { readFileSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { execFile, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

export function parseArgs(argv = process.argv.slice(2)) {
  const out = { flags: new Set(), rest: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo' || a === '--out' || a === '--config') {
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) throw new Error(`${a} needs a folder after it`);
      out[a.slice(2)] = path.resolve(v); i++;
    } else if (a.startsWith('--')) out.flags.add(a);
    else out.rest.push(a);
  }
  return out;
}

// The options to hand on to another dashboard script (the loop runs the others with the same folders).
export function passArgs(args) {
  const o = [];
  for (const k of ['repo', 'out', 'config']) if (args[k]) o.push(`--${k}`, args[k]);
  return o;
}

function gitTop(dir) {
  try {
    const s = execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 }).trim();
    return s ? path.resolve(s) : null;
  } catch { return null; }
}

export function resolveContext(args) {
  const repo = args.repo || gitTop(process.cwd()) || gitTop(SCRIPT_DIR) || process.cwd();
  const out = args.out || path.join(repo, '.project-map', 'dashboard');
  const config = args.config || path.join(out, 'config');
  return { repo, out, config };
}

// Every setting, with its default. config/settings.json overrides any of them (a missing key keeps the default).
export const DEFAULT_SETTINGS = {
  projectName: null,                 // null = the GitHub repository's name, else "This project"
  defaultBranch: null,               // null = origin's HEAD, else "main"
  githubRepo: null,                  // "owner/name"; null = read from the origin remote
  plansDir: 'docs/plans',
  planFilePattern: '^(\\d{3})_.*\\.md$', // a numbered plan file; group 1 is its number
  ignorePlanFiles: ['README.md', 'INDEX.md'], // files in the plans folder that are not plans
  worktreePattern: '{repo}-wt{plan}', // a plan's worktree beside the main checkout ({repo} = folder name, {plan} = NNN)
  plansMirrorDir: null,              // optional folder (relative to the repo) with copies of plans that live on branches
  stages: [
    { name: 'drafted', words: 'a first draft of the plan is written',
      what: 'A plan is written: the problem with evidence from the code, the design, the tasks and how each is proved. Open questions are marked in the text and put to you.',
      who: 'The plan author (planner agent).', times: 'One draft, then a short revision per set of answers from you.' },
    { name: 'design review', words: 'reviewers are checking the design',
      what: 'Reviewers try to break the design before any code exists: holes, lost data, clashes with the authority documents, tasks that cannot be checked.',
      who: 'Two reviewers side by side: the design reviewer and the reviewer (security, authority and tests).', times: 'At most two full rounds per plan.' },
    { name: 'revising', words: 'the plan is being corrected after review',
      what: 'Every finding of the round is fixed in the plan. Findings that need a product choice come to you first.',
      who: 'The plan author, who then re-checks their own fixes.', times: 'One fix pass per review round.' },
    { name: 'waiting for build', words: 'the design is finished; building starts when the plans ahead of it have merged',
      what: 'The design is finished. The plan waits for the plans ahead of it to merge, because they change code it builds on.',
      who: 'No builder yet. The orchestrator prepares the build brief.', times: 'Once.' },
    { name: 'building', words: 'the code is being written and tested',
      what: 'The code is written in stages of a few tasks each. Tests are written first and must fail, then the code makes them pass.',
      who: 'A fresh builder per stage (implementer or integrator agent); a fixer for fix rounds and the close-out.', times: 'Usually several stages per plan.' },
    { name: 'verifying', words: 'an independent check of the finished code',
      what: 'An independent reviewer tries to break the finished code: it re-runs the tests and attacks the rules. Every finding is fixed, then checked again.',
      who: 'The pre-merge verifier (reviewer agent); a fixer for the findings.', times: 'One full review, then a narrow check after each fix round.' },
    { name: 'full checks', words: 'the full checks run on the build servers',
      what: 'The full CI checks run on the final commit.', who: 'No AI. The CI servers.', times: 'Once on the final commit; again only after a new commit.' },
    { name: 'ready', words: 'marked ready; merges when its checks pass',
      what: 'The pull request is marked ready. It merges when the required checks pass.', who: 'The orchestrator.', times: 'Once per pull request; one is ready at a time.' },
    { name: 'merged', words: 'the code is on the default branch',
      what: 'The code is on the default branch and the work folder is removed. It reaches users when you deploy.', who: 'The orchestrator merges; you deploy.', times: 'Once.' },
  ],
  parkedStage: { name: 'set aside', words: 'drafted, then set aside until its turn in the work order',
    what: 'A first draft exists, but its turn in the work order comes later. It is off the path above and not counted in the totals.', who: 'No one until its turn.', times: '—' },
  quietStages: ['building', 'verifying'],
  quietAfterMinutes: 90,
  weekStartDay: 1,                    // 0 = Sunday … 6 = Saturday, this computer's local time
  launchList: 'docs/operations/things_to_do_at_launch.md',
  workflowNames: {},                  // { "<CI workflow name>": "<plain words shown instead>" }
  requiredChecks: null,               // null = every job named "... gate" in .github/workflows/*.yml
  lockNames: {},                      // { "<lock folder name>": "<plain words>" }
  mergePlanPattern: null,             // regex on a merge commit's subject, group 1 = plan number; null = the plan files it touched
  // A merge that is one part of a plan ("ABC-012 (2 of 2): …", "ABC-012 (tooling): …", "… (1 of 3) (#40)"): the plan
  // counts as merged this week only when its plan file on the default branch says DONE. The marker is removed from
  // the subject before mergePlanPattern is applied.
  // A bracket at the colon counts only after an id: LETTERS-digits ("ABC-012") or a plain number standing alone
  // ("Plan 12"), so a Conventional Commit scope ("feat(api):") or a version ("v2 (beta):", "1.2 (rc):") is no part.
  mergePartPattern: '\\s*(?:(?<=(?:^|[\\s(])(?:[A-Za-z][A-Za-z0-9]*-\\d+|\\d+))\\s*\\([^)#]*\\)(?=\\s*:)|\\((?:part )?\\d+ of \\d+\\))',
  summaryModel: null,                 // model id for summarize.mjs; empty, or an unfilled install placeholder = no summary
  summaryMaxBudgetUsd: 0.03,
  summaryMaxOutputTokens: 4000,
  collectEverySeconds: 120,
  tokensEveryMinutes: 5,
  summaryEveryMinutes: 15,
};

// How the Codebase boxes count and group the tracked files: config/lines.json overrides any key (a missing key keeps
// the default). Paths are relative to the repository root, with "/" separators.
export const DEFAULT_LINES = {
  codeExtensions: ['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'py', 'rb', 'php', 'go', 'rs', 'java', 'kt', 'kts',
    'scala', 'swift', 'cs', 'fs', 'c', 'h', 'cc', 'cpp', 'hpp', 'm', 'dart', 'lua', 'r', 'ex', 'exs', 'erl', 'clj', 'vue',
    'svelte', 'astro', 'css', 'scss', 'sass', 'less', 'sql', 'sh', 'bash', 'zsh', 'ps1', 'psm1', 'cmd', 'bat', 'yml', 'yaml',
    'toml', 'tf', 'gradle'],
  docExtensions: ['md', 'mdx', 'rst', 'adoc'],
  lockFiles: ['pnpm-lock.yaml', 'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'bun.lock', 'Cargo.lock',
    'poetry.lock', 'Pipfile.lock', 'uv.lock', 'composer.lock', 'Gemfile.lock', 'go.sum', 'mix.lock', 'pubspec.lock'],
  testPattern: '(^|/)(__tests__|tests?|e2e)/|\\.(test|spec)\\.[A-Za-z0-9]+$',
  workspaceDirs: ['apps', 'packages', 'services', 'libs'],   // each child folder gets its own row
  generatedPattern: '(^|/)generated/|\\.generated\\.[A-Za-z0-9]+$',
  migrationsDirs: ['db/migrations', 'migrations', 'prisma/migrations', 'supabase/migrations'],
  agentPaths: ['.claude/', '.codex/', '.cursor/', '.github/instructions/', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md',
    '.github/copilot-instructions.md'],
  codeRules: [],                     // [{ "prefix": "tools/", "group": "Tooling", "label": "Build tools" }] — win over the rest
  docRules: [],                      // [{ "prefix": "docs/adr/", "label": "Decision records" }] — win over the rest
  maxRows: 30,                       // rows shown per box; the rest are summed into one "Other" row
  maxFileMegabytes: 50,              // larger files are not counted (listed as skipped)
  countBudgetSeconds: 30,            // a count that takes longer stops; the Codebase boxes then say so
};

// Reads config/lines.json. A key with the wrong type (or an unusable value) keeps its default and is named in
// `invalid`, so the page can say which keys were not used.
export async function readLinesSettings(configDir) {
  const r = await readJsonFile(path.join(configDir, 'lines.json'));
  const v = r.ok && r.value && typeof r.value === 'object' && !Array.isArray(r.value) ? r.value : {};
  const s = { ...DEFAULT_LINES };
  const invalid = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(v, k) && v[k] !== undefined && v[k] !== null;
  const strList = (x) => Array.isArray(x) && x.every((e) => typeof e === 'string' && e.trim() !== '');
  const ruleList = (x, code) => Array.isArray(x) && x.every((e) => e && typeof e === 'object' && typeof e.prefix === 'string' && e.prefix.trim() !== ''
    && (e.label === undefined || typeof e.label === 'string') && (!code || e.group === undefined || typeof e.group === 'string'));
  const take = (k, ok) => { if (!has(k)) return; if (ok(v[k])) s[k] = v[k]; else invalid.push(k); };
  for (const k of ['codeExtensions', 'docExtensions', 'lockFiles', 'workspaceDirs', 'migrationsDirs', 'agentPaths']) take(k, strList);
  for (const k of ['testPattern', 'generatedPattern']) take(k, (x) => typeof x === 'string' && x !== '');
  take('codeRules', (x) => ruleList(x, true));
  take('docRules', (x) => ruleList(x, false));
  take('maxRows', (x) => Number.isInteger(x) && x >= 1 && x <= 500);
  take('maxFileMegabytes', (x) => typeof x === 'number' && x > 0 && x <= 4096);
  take('countBudgetSeconds', (x) => typeof x === 'number' && x > 0 && x <= 300);
  for (const k of Object.keys(v)) if (!(k in DEFAULT_LINES)) invalid.push(k);
  s.codeExtensions = s.codeExtensions.map((e) => e.replace(/^\./, '').toLowerCase());
  s.docExtensions = s.docExtensions.map((e) => e.replace(/^\./, '').toLowerCase());
  s.codeRules = s.codeRules.map((x) => ({ prefix: x.prefix.replace(/\\/g, '/'), group: String(x.group || 'Other code'), label: String(x.label || x.prefix) }));
  s.docRules = s.docRules.map((x) => ({ prefix: x.prefix.replace(/\\/g, '/'), label: String(x.label || x.prefix) }));
  return { lines: s, invalid, source: r.ok ? (Array.isArray(r.value) || typeof r.value !== 'object' || !r.value ? 'invalid (not an object)' : 'file') : r.missing ? 'missing' : `invalid (${r.error})` };
}

export async function readJsonFile(file) {
  let text;
  try { text = await readFile(file, 'utf8'); } catch { return { ok: false, missing: true }; }
  try { return { ok: true, value: JSON.parse(text.replace(/^﻿/, '')) }; } catch (e) { return { ok: false, error: e.message }; }
}

export async function readSettings(configDir) {
  const r = await readJsonFile(path.join(configDir, 'settings.json'));
  const v = r.ok && r.value && typeof r.value === 'object' && !Array.isArray(r.value) ? r.value : {};
  const s = { ...DEFAULT_SETTINGS };
  for (const [k, x] of Object.entries(v)) if (k in DEFAULT_SETTINGS && x !== undefined) s[k] = x;
  if (!Array.isArray(s.stages) || !s.stages.length) s.stages = DEFAULT_SETTINGS.stages;
  s.stages = s.stages.map((x) => (typeof x === 'string' ? { name: x } : x)).filter((x) => x && x.name).map((x) => ({ ...x, name: String(x.name).toLowerCase() }));
  if (typeof s.parkedStage === 'string') s.parkedStage = { name: s.parkedStage };
  if (!s.parkedStage || !s.parkedStage.name) s.parkedStage = DEFAULT_SETTINGS.parkedStage;
  s.parkedStage = { ...s.parkedStage, name: String(s.parkedStage.name).toLowerCase() };
  const wd = Number(s.weekStartDay);
  s.weekStartDay = Number.isInteger(wd) && wd >= 0 && wd <= 6 ? wd : 1;
  return { settings: s, source: r.ok ? 'file' : r.missing ? 'missing' : `invalid (${r.error})` };
}

// A model id is usable when it is set and is not an unfilled install placeholder (two curly braces).
export const modelIsSet = (m) => typeof m === 'string' && m.trim() !== '' && !/\{\{|\}\}/.test(m);

// Claude Code names a project's log folder after its path: every character that is not a letter or digit becomes "-".
export const claudeSlug = (p) => String(p).replace(/[^A-Za-z0-9]/g, '-');

// Run a command without a shell; never throws. The gh binary may be replaced by DASHBOARD_GH (tests use it).
export function run(cmd, args, opts = {}) {
  const exe = cmd === 'gh' && process.env.DASHBOARD_GH ? process.env.DASHBOARD_GH : cmd;
  const timeout = opts.timeout ?? 15000;
  return new Promise((resolve) => {
    try {
      execFile(exe, args, {
        cwd: opts.cwd || process.cwd(), timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true, encoding: 'utf8',
        env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1', GIT_TERMINAL_PROMPT: '0', GH_PAGER: '', PAGER: '' },
      }, (err, stdout, stderr) => {
        if (!err) return resolve({ ok: true, stdout: stdout || '', stderr: stderr || '' });
        const text = `${stderr || ''}\n${err.message || ''}`;
        const auth = /HTTP 40[13]\b|Bad credentials|gh auth login|not logged in|authentication required|Resource not accessible|401 Unauthorized|403 Forbidden/i.test(text);
        let reason;
        if (err.code === 'ENOENT') reason = `the ${cmd} tool was not found on this computer`;
        else if (auth) reason = 'GitHub refused the request (a sign-in problem); no other sign-in is tried';
        else if (err.killed || err.signal) reason = `no answer within ${Math.round(timeout / 1000)} seconds`;
        else reason = `the request failed: ${((stderr || err.message || '').split(/\r?\n/).find((l) => l.trim()) || 'unknown error').slice(0, 160)}`;
        resolve({ ok: false, auth, reason, stdout: stdout || '', stderr: stderr || '' });
      });
    } catch (e) { resolve({ ok: false, reason: `could not start ${cmd}: ${e.message}` }); }
  });
}

// Find the Claude Code executable on PATH without a shell (no quoting problems on Windows). null when absent.
export function resolveClaude() {
  if (process.env.DASHBOARD_CLAUDE) return existsSync(process.env.DASHBOARD_CLAUDE) ? process.env.DASHBOARD_CLAUDE : null;
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const isWin = process.platform === 'win32';
  for (const d of dirs) {
    if (isWin) {
      const exe = path.join(d, 'claude.exe');
      if (existsSync(exe)) return exe;
      for (const shim of ['claude.cmd', 'claude']) {
        const f = path.join(d, shim);
        if (!existsSync(f)) continue;
        try {
          const t = readFileSync(f, 'utf8');
          const m = t.match(/"%dp0%\\([^"]*claude\.exe)"/i) || t.match(/"\$basedir\/([^"]*claude\.exe)"/i);
          if (m) { const p = path.join(d, m[1].replace(/[\\/]/g, path.sep)); if (existsSync(p)) return p; }
        } catch { /* next */ }
      }
    } else {
      const p = path.join(d, 'claude');
      if (existsSync(p)) return p;
    }
  }
  return null;
}

export const weekdayName = (n) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][n] || 'Monday';

// The start of the current week (local midnight of the configured week-start day).
export function weekStart(nowMs, startDay) {
  const d = new Date(nowMs);
  d.setDate(d.getDate() - ((d.getDay() - startDay + 7) % 7));
  d.setHours(0, 0, 0, 0);
  return d;
}
