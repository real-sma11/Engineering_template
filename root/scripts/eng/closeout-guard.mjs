#!/usr/bin/env node
// closeout-guard.mjs — may this pull request become ready or merge, and may this folder be pushed?
//
// Why: only one pull request is "ready" (non-draft) at any moment, so every pull request gets exactly one full CI
// run against the default branch it will merge into; a plan merges only when it is closed, checked by another agent and
// tested at its final code; and nobody commits or pushes on the default branch.
//
// Usage:
//   node scripts/eng/closeout-guard.mjs --may-ready-or-merge <PR number> [--repo owner/name]
//       exit 0 only when (1) no OTHER open pull request in the repository is non-draft, (2) the head of PR N is not
//       behind the default branch, (3) its plan is closed (below), and (4) GitHub holds a complete green run of ci.yml
//       for its code: before "ready" at the head or at an earlier commit that differs from it only in records, before
//       the merge the ready run at the head itself. Asks GitHub with `gh api` only; needs the GitHub CLI (gh), signed in.
//   node scripts/eng/closeout-guard.mjs --plan-closed <commit> --branch <name> [--base <branch>]
//       part (3) alone, with git only and no network; the step in ci.yml runs this. Refuses unless the plan's Status is
//       DONE, every task in section 6 is ticked with a "✅ Done" result, plan-lint finds no FAIL, and the header of
//       docs/gate-reports/plan-NNN/gates.md has the one line
//           **Last check:** PASS at `<hash>`
//       with a commit of this branch after which nothing but records changed. A branch plan/NNN_… is judged by plan NNN,
//       any other branch by each plan file it changes (a corrected old plan, a superseded one and a draft are named
//       and left alone). With only records changed, or no plan, there is nothing to judge. A plan may be IN PROGRESS
//       with open tasks when its header has  **Merge with open tasks:** "<the owner's words>" (YYYY-MM-DD)  and had
//       it at the checked commit. Needs Git 2.36 or newer.
//   node scripts/eng/closeout-guard.mjs --may-push <dir>
//       exit 0 only when <dir> is a git work tree, on a branch that is not the default branch, with a clean tracked
//       tree (untracked files are ignored). Needs git only.
//
// What it cannot prove: that the results in the plan are true, or who wrote the line "Last check". It catches forgetting.
//
// Records are docs/plans/, docs/gate-reports/plan-NNN/, docs/handoff/, docs/plan_sequence.md, docs/follow_ups.md,
// docs/manual_smoke_check.md and docs/operations/things_to_do_at_launch.md. Everything else counts as code.
//
// The default branch comes from --base, else the env var ENG_DEFAULT_BRANCH, else the repository's origin/HEAD, else
// "main" (for --may-ready-or-merge, where the env var is not set, from GitHub; its commit always from GitHub).
//
// Exit codes: 0 = allowed, 1 = not allowed (each reason is printed), 2 = usage error, or git or gh missing, failing or
// not signed in.

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { headerFields, lintText, planLines, statusOf, taskBoxes } from './plan-lint.mjs';

// Text from outside (a Status, a file name, a title) must not start a line of its own: GitHub reads a log line that
// begins with "::" as a command. Every line is printed through this.
const shown = (text) => String(text).replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, (c) => ({ '\n': '\\n', '\r': '\\r', '\t': '\\t' })[c] ?? `\\u${c.codePointAt(0).toString(16).padStart(4, '0')}`);
const fail2 = (msg) => {
  console.error(`closeout-guard: ${shown(msg)}`);
  process.exit(2);
};
const firstLine = (e) => String(e.stderr || e.message).trim().split('\n')[0];

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, ...opts }).trim();

const USAGE = '--may-ready-or-merge <PR number> [--repo owner/name] | --plan-closed <commit> --branch <name> [--base <branch>] | --may-push <dir>';
const argv = process.argv.slice(2);
const given = {};
for (let i = 0; i < argv.length; i += 2) {
  const known = ['--may-ready-or-merge', '--may-push', '--plan-closed', '--repo', '--branch', '--base'].includes(argv[i]);
  if (!known) fail2(`unknown argument "${argv[i]}". Usage: ${USAGE}`);
  if (!argv[i + 1]) fail2(`${argv[i]} needs a value. Usage: ${USAGE}`);
  given[argv[i]] = argv[i + 1];
}
const mode = ['--may-ready-or-merge', '--may-push', '--plan-closed'].find((m) => given[m]);
const allowedWith = { '--may-ready-or-merge': ['--repo'], '--may-push': [], '--plan-closed': ['--branch', '--base'] };
if (!mode || Object.keys(given).some((k) => k !== mode && !allowedWith[mode].includes(k)) || (mode === '--plan-closed' && !given['--branch'])) fail2(`usage: ${USAGE}`);
const value = given[mode];

// An unfilled {{DEFAULT_BRANCH}} placeholder in the environment counts as unset.
const envBranch = () => {
  const v = (process.env.ENG_DEFAULT_BRANCH || '').trim();
  return v && !v.includes('{{') ? v : '';
};
const defaultBranchOf = (git) => {
  if (envBranch()) return envBranch();
  try {
    return git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD').replace(/^origin\//, '');
  } catch {
    return 'main';
  }
};

const reasons = [];
const notes = [];

// ---- git, read at a commit and never from the working folder. An unexpected git error ends the run with exit 2: it is
// never read as "that does not exist".
const ENV = { ...process.env, LC_ALL: 'C' };
const rawGit = (args) => execFileSync('git', args, { encoding: 'utf8', env: ENV, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, windowsHide: true });
const git = (...args) => {
  try {
    return rawGit(args);
  } catch (e) {
    if (e.code === 'ENOENT') fail2('git is not installed or not on PATH');
    if (/remerge-diff/.test(String(e.stderr))) fail2('this check needs Git 2.36 or newer');
    return fail2(`git ${args[0]} failed: ${firstLine(e)}`);
  }
};
// The output, or null when git answers "no" (exit 1, nothing else).
const askGit = (...args) => {
  try {
    return rawGit(args);
  } catch (e) {
    return e.status === 1 ? null : git(...args);
  }
};
const listed = (text) => [...new Set(text.split('\0').filter(Boolean))];
// The same list whatever the user's settings say: a moved file is a removed and an added one.
const PLAIN = ['--no-renames', '--no-relative', '--ignore-submodules=none', '--name-only'];
const commitOf = (rev) => askGit('rev-parse', '--verify', '--quiet', '--end-of-options', `${rev}^{commit}`)?.trim() ?? null;
const branchCommit = (name) => commitOf(`refs/remotes/origin/${name}`) ?? commitOf(`refs/heads/${name}`);
const filesAt = (commit, ...where) => listed(git('ls-tree', '-r', '-z', '--full-tree', '--name-only', commit, '--', ...where));
const textAt = (commit, file) => git('cat-file', 'blob', `${commit}:${file}`);
const differ = (a, b) => listed(git('diff', '-z', ...PLAIN, a, b));
const short = (sha) => sha.slice(0, 7);
const five = (list) => list.slice(0, 5).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');

const RECORD = /^docs\/(?:plans\/|gate-reports\/plan-\d{3}\/|handoff\/|(?:plan_sequence|follow_ups|manual_smoke_check)\.md$|operations\/things_to_do_at_launch\.md$)/;
const PLAN = /^docs\/plans\/(\d{3})_[^/]+\.md$/;
const isCode = (file) => !RECORD.test(file);

// ---- The plan is closed and its code was checked (plan 009 of the kit, §4.1, §4.2 and §4.5).
const CHECK_AGAIN = 'have the head checked, then write its hash in "Last check"';
const OPEN_LINE = /^\*\*Merge with open tasks:\*\* "([^"]*[^"\s][^"]*)" \((\d{4}-\d{2}-\d{2})\)$/;
const isDate = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d);
};
// The lines before the first "## " that start with `**<name>`, however the rest is written.
const headerLines = (lines, name) => {
  const end = lines.findIndex((l) => /^## /.test(l));
  return lines.slice(0, end < 0 ? lines.length : end).filter((l) => l.replace(/^\s*(?:[-*]\s+)?/, '').startsWith(`**${name}`)).map((l) => l.trimEnd());
};
const readPlan = (commit, file) => {
  const text = textAt(commit, file);
  const lines = planLines(text);
  const statusText = headerFields(lines).get('status') ?? '';
  return { text, statusText, status: statusOf(statusText), boxes: taskBoxes(lines), openLines: headerLines(lines, 'Merge with open tasks') };
};
const plansAt = (commit) => filesAt(commit, 'docs/plans/').filter((f) => PLAN.test(f));
const numbered = (files, n) => files.filter((f) => PLAN.exec(f)[1] === n);

const judgePlan = (head, base, number, file, plan) => {
  const no = (msg) => reasons.push(msg);
  const gates = `docs/gate-reports/plan-${number}/gates.md`;
  // The commit the last check passed, when it is a commit of this branch.
  let checked = null;
  if (filesAt(head, gates).length === 0) no(`${gates} does not exist`);
  else {
    const lines = headerLines(planLines(textAt(head, gates)), 'Last check');
    const m = lines.length === 1 ? /^\*\*Last check:\*\* (PASS|FAIL) at `([0-9a-f]{7,40})`$/.exec(lines[0]) : null;
    if (!m) no(`${gates}: its header needs exactly one line **Last check:** PASS at \`<hash of the final code commit>\``);
    else if (m[1] === 'FAIL') no(`${gates}: the last check is a FAIL: ${CHECK_AGAIN}`);
    else {
      const sha = commitOf(m[2]);
      if (sha?.startsWith(m[2]) && askGit('merge-base', '--is-ancestor', sha, head) !== null) checked = { sha, name: m[2] };
      else no(`${gates}: ${m[2]} is not a commit of this branch: ${CHECK_AGAIN}`);
    }
  }
  const seenFile = checked && numbered(plansAt(checked.sha), number)[0];
  const seen = seenFile ? readPlan(checked.sha, seenFile) : null;

  let mayBeOpen = false;
  if (plan.openLines.length > 0) {
    const m = plan.openLines.length === 1 ? OPEN_LINE.exec(plan.openLines[0]) : null;
    if (!m || !isDate(m[2])) no(`${file}: the line "Merge with open tasks" needs the owner's words in quotes and a date: "<words>" (YYYY-MM-DD)`);
    else if (checked && seen?.openLines.join('\n') !== plan.openLines[0]) no(`${file}: the line "Merge with open tasks" was added or changed after the PASS`);
    else {
      mayBeOpen = true;
      notes.push(`${plan.openLines[0]}: compare these words with what the owner wrote`);
    }
  }
  if (plan.status !== 'DONE' && !(mayBeOpen && plan.status === 'IN PROGRESS')) no(`${file}: Status is "${plan.statusText}", not DONE`);
  const name = (b) => b.id ?? `line ${b.line}`;
  const open = plan.boxes.filter((b) => b.open);
  if (open.length > 0) (mayBeOpen ? notes : reasons).push(`${file}: ${open.length} of ${plan.boxes.length} tasks are open: ${five(open.map(name))}`);
  const bare = plan.boxes.filter((b) => !b.open && !b.body.includes('✅ Done'));
  if (bare.length > 0) no(`${file}: ${five(bare.map(name))} ticked without "✅ Done" and a result`);
  if (!plan.boxes.some((b) => b.readable)) no(`${file}: no task in section 6 can be read`);
  for (const f of lintText(file, plan.text)) if (f.level === 'FAIL') no(`${file}: ${f.message}`);

  if (!checked) return;
  const gone = [...new Set((seen?.boxes ?? []).map((b) => b.id).filter((id) => id && !plan.boxes.some((b) => b.id === id)))];
  if (gone.length > 0) no(`${file}: ${five(gone)} removed after the PASS`);
  // What each later commit of this branch changed. A merge shows only what its author changed by hand, so a clean merge
  // of the default branch shows nothing.
  const since = listed(git('-c', 'log.showRoot=true', 'log', '-z', '--format=', '--no-show-signature', '--remerge-diff', ...PLAIN, `${checked.sha}..${head}`, '--not', base)).filter(isCode).sort();
  if (since.length > 0) no(`the PASS is for ${checked.name}; changed since, without a check: ${five(since)}: ${CHECK_AGAIN}`);
  notes.push(`plan ${number}: PASS at ${checked.name}, head ${short(head)}`);
};

const planClosed = (head, base, branch) => {
  const fork = askGit('merge-base', base, head)?.trim();
  if (!fork) {
    reasons.push(`${short(head)} and the default branch have no common commit here: git fetch origin (in a shallow clone: git fetch --unshallow)`);
    return;
  }
  const changed = differ(fork, head);
  if (!changed.some(isCode)) {
    notes.push('only records changed: the plan checks do not apply');
    return;
  }
  const now = plansAt(head);
  const own = /^plan\/(\d{3})_/.exec(branch)?.[1];
  const touched = [...new Set(changed.map((f) => PLAN.exec(f)?.[1]).filter(Boolean))];
  const twice = (n) => {
    const files = numbered(now, n);
    if (files.length > 1) reasons.push(`plan number ${n} is used by ${files.length} files: ${files.join(', ')}`);
    return files.length > 1;
  };
  if (own) {
    for (const f of now) if (touched.includes(PLAN.exec(f)[1]) && PLAN.exec(f)[1] !== own) notes.push(`${f} is changed here but not judged: the branch is for plan ${own}`);
    const [file] = numbered(now, own);
    if (!file) reasons.push(`no plan file docs/plans/${own}_….md for the branch ${branch}`);
    else if (!twice(own)) judgePlan(head, base, own, file, readPlan(head, file));
    return;
  }
  const before = touched.length > 0 ? plansAt(fork) : [];
  for (const n of touched) {
    const [file] = numbered(now, n);
    const [oldFile] = numbered(before, n);
    if (!file) {
      reasons.push(`${oldFile} was removed: set its Status to SUPERSEDED instead`);
      continue;
    }
    if (twice(n)) continue;
    const plan = readPlan(head, file);
    const old = oldFile ? readPlan(fork, oldFile) : null;
    if (plan.status === 'SUPERSEDED') notes.push(`${file} is changed here but not judged: it is SUPERSEDED`);
    else if (plan.status === 'DONE' && old?.status === 'DONE') notes.push(`${file} is changed here but not judged: it was DONE before`);
    else if (plan.status === 'PROPOSED' && old?.status === 'PROPOSED' && plan.boxes.every((b) => b.open)) notes.push(`${file} is changed here but not judged: it is still PROPOSED`);
    else judgePlan(head, base, n, file, plan);
  }
  if (touched.length === 0) notes.push('no plan found for this branch (a plan branch is named plan/NNN_…): the plan checks do not apply');
};

if (mode === '--may-push') {
  const dir = path.resolve(value);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) fail2(`"${dir}" is not a directory`);
  const at = (...a) => run('git', ['-C', dir, ...a]);
  try {
    if (at('rev-parse', '--is-inside-work-tree') !== 'true') reasons.push(`${dir} is not inside a git work tree`);
  } catch {
    reasons.push(`${dir} is not a git work tree (or git is not installed)`);
  }
  if (reasons.length === 0) {
    const defaultBranch = defaultBranchOf(at);
    let branch = '';
    try {
      branch = at('symbolic-ref', '--short', 'HEAD');
    } catch {
      reasons.push('HEAD is detached: check out a plan branch first');
    }
    if (branch && branch === defaultBranch) reasons.push(`on the default branch "${defaultBranch}": work happens on a plan branch (plan/NNN_short_name)`);
    const dirty = at('status', '--porcelain', '--untracked-files=no');
    if (dirty) reasons.push(`the tracked tree is not clean (${dirty.split('\n').length} changed file(s)): commit or discard first`);
  }
} else if (mode === '--plan-closed') {
  const baseName = given['--base'] ?? defaultBranchOf((...a) => rawGit(a).trim());
  const head = commitOf(value);
  const base = branchCommit(baseName);
  if (!head) reasons.push(`${value} is not in this repository: git fetch origin`);
  if (!base) reasons.push(`${baseName} is not in this repository: git fetch origin`);
  if (head && base) planClosed(head, base, given['--branch']);
} else {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) fail2(`"${value}" is not a pull request number`);
  const ghArgs = (a) => (given['--repo'] ? [...a, '-R', given['--repo']] : a);
  try {
    run('gh', ['--version']);
  } catch {
    fail2('the GitHub CLI (gh) is not installed or not on PATH. Install it from https://cli.github.com and run "gh auth login".');
  }
  try {
    run('gh', ['auth', 'status']);
  } catch {
    fail2('gh is not signed in. Run "gh auth login" (or set GH_TOKEN), then try again.');
  }
  const gh = (...a) => run('gh', a);
}

if (reasons.length > 0) {
  for (const l of notes) console.log(shown(l));
  for (const r of reasons) console.log(`NOT ALLOWED: ${shown(r)}`);
  process.exit(1);
}
for (const l of notes) console.log(shown(l));
console.log(`closeout-guard: OK (${mode} ${shown(value)})`);
process.exit(0);
