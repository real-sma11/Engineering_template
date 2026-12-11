#!/usr/bin/env node
// closeout-guard.mjs — the "one ready pull request at a time" guard and the "no work on the default branch" guard.
//
// Why: only one pull request is "ready" (non-draft) at any moment, so every pull request gets exactly one full CI
// run against the default branch it will merge into; and nobody commits or pushes on the default branch.
//
// Usage:
//   node scripts/eng/closeout-guard.mjs --may-ready-or-merge <PR number> [--repo owner/name]
//       exit 0 only when (1) no OTHER open pull request in the repository is non-draft, and (2) the head of PR N
//       is not behind the default branch. Otherwise prints why and exits 1. Needs the GitHub CLI (gh), signed in.
//   node scripts/eng/closeout-guard.mjs --may-push <dir>
//       exit 0 only when <dir> is a git work tree, on a branch that is not the default branch, with a clean tracked
//       tree (untracked files are ignored). Needs git only.
//
// The default branch comes from the env var ENG_DEFAULT_BRANCH, else the repository's origin/HEAD, else "main"
// (for --may-ready-or-merge it comes from the repository itself, via gh).
//
// Exit codes: 0 = allowed, 1 = not allowed (the reason is printed), 2 = usage error, or gh missing / not signed in.

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

const fail2 = (msg) => {
  console.error(`closeout-guard: ${msg}`);
  process.exit(2);
};

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();

const argv = process.argv.slice(2);
let mode = null;
let value = null;
let repo = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--may-ready-or-merge' || a === '--may-push') {
    mode = a;
    value = argv[++i];
  } else if (a === '--repo') repo = argv[++i];
  else fail2(`unknown argument "${a}". Usage: --may-ready-or-merge <N> [--repo owner/name] | --may-push <dir>`);
}
if (!mode || !value) fail2('usage: --may-ready-or-merge <PR number> [--repo owner/name] | --may-push <dir>');

// An unfilled {{DEFAULT_BRANCH}} placeholder in the environment counts as unset.
const envBranch = () => {
  const v = (process.env.ENG_DEFAULT_BRANCH || '').trim();
  return v && !v.includes('{{') ? v : '';
};

const reasons = [];

if (mode === '--may-push') {
  const dir = path.resolve(value);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) fail2(`"${dir}" is not a directory`);
  const git = (...a) => run('git', ['-C', dir, ...a]);
  try {
    if (git('rev-parse', '--is-inside-work-tree') !== 'true') reasons.push(`${dir} is not inside a git work tree`);
  } catch {
    reasons.push(`${dir} is not a git work tree (or git is not installed)`);
  }
  if (reasons.length === 0) {
    let defaultBranch = envBranch();
    if (!defaultBranch) {
      try {
        defaultBranch = git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD').replace(/^origin\//, '');
      } catch {
        defaultBranch = 'main';
      }
    }
    let branch = '';
    try {
      branch = git('symbolic-ref', '--short', 'HEAD');
    } catch {
      reasons.push('HEAD is detached: check out a plan branch first');
    }
    if (branch && branch === defaultBranch) reasons.push(`on the default branch "${defaultBranch}": work happens on a plan branch (plan/NNN_short_name)`);
    const dirty = git('status', '--porcelain', '--untracked-files=no');
    if (dirty) reasons.push(`the tracked tree is not clean (${dirty.split('\n').length} changed file(s)): commit or discard first`);
  }
} else {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) fail2(`"${value}" is not a pull request number`);
  const ghArgs = (a) => (repo ? [...a, '-R', repo] : a);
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
  let info;
  let open;
  let pr;
  try {
    info = JSON.parse(gh(...ghArgs(['repo', 'view', '--json', 'defaultBranchRef,nameWithOwner'])));
    open = JSON.parse(gh(...ghArgs(['pr', 'list', '--state', 'open', '--limit', '500', '--json', 'number,isDraft,title'])));
    pr = JSON.parse(gh(...ghArgs(['pr', 'view', String(n), '--json', 'state,headRefOid,headRefName,isDraft'])));
  } catch (e) {
    fail2(`gh could not read the repository or pull request #${n}: ${String(e.stderr || e.message).trim().split('\n')[0]}`);
  }
  const defaultBranch = envBranch() || info.defaultBranchRef?.name || 'main';
  if (pr.state !== 'OPEN') reasons.push(`pull request #${n} is ${pr.state}, not OPEN`);
  const others = open.filter((p) => p.number !== n && !p.isDraft);
  for (const p of others) reasons.push(`pull request #${p.number} ("${p.title}") is already ready (non-draft): only one pull request is ready at a time`);
  try {
    const behind = Number(gh('api', `repos/${info.nameWithOwner}/compare/${defaultBranch}...${pr.headRefOid}`, '--jq', '.behind_by'));
    if (!Number.isFinite(behind)) reasons.push('could not read how far behind the default branch the head is');
    else if (behind > 0) reasons.push(`the head of #${n} is ${behind} commit(s) behind "${defaultBranch}": bring the branch up to date (while it is still a draft) first`);
  } catch (e) {
    fail2(`gh could not compare #${n} with "${defaultBranch}": ${String(e.stderr || e.message).trim().split('\n')[0]}`);
  }
}

if (reasons.length > 0) {
  for (const r of reasons) console.log(`NOT ALLOWED: ${r}`);
  process.exit(1);
}
console.log(`closeout-guard: OK (${mode} ${value})`);
process.exit(0);
