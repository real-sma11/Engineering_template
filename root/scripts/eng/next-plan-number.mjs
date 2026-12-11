#!/usr/bin/env node
// next-plan-number.mjs — print the next free plan number (or handoff number), three digits.
//
// Rule: the highest NNN_ prefix found ANYWHERE in the repository, plus one; 001 when there is none. Numbers are
// monotonic: never reuse a number, even for a deleted or superseded plan (a gap is fine, never fill it).
// "Anywhere" means, for --kind plan the folder docs/plans/ and for --kind handoff the folder docs/handoff/:
//   1. that folder in the project root given (its files on disk, committed or not);
//   2. that folder's tree on EVERY local branch and EVERY remote-tracking branch (git for-each-ref refs/heads
//      refs/remotes + git ls-tree; read-only), so a plan drafted on another branch is counted;
//   3. that folder on disk in EVERY checkout listed by `git worktree list` (uncommitted drafts in parallel worktrees
//      are counted);
//   4. the NAME of every local and remote-tracking branch, and of every worktree's branch, of the form
//      plan/NNN_… (for --kind handoff: handoff/NNN_…), so a number is taken as soon as its branch exists, before
//      the plan file is written.
// Outside a git repository (or without git installed) only (1) is used. Remote-tracking branches are only as fresh as
// the last `git fetch`; run `git fetch --prune` first when other machines or sessions push plans.
// Always take a number with this script, and create the branch and worktree straight after: from that moment the
// branch name reserves the number for every other session on this machine.
//
// Usage: node scripts/eng/next-plan-number.mjs [--kind plan|handoff] [--root <project root>] [--dir <folder>] [--explain]
//   --kind     plan (default): docs/plans; handoff: docs/handoff
//   --root     project root (default: two levels above this script); git runs there
//   --dir      override the folder in (1) (default: <root>/docs/plans or <root>/docs/handoff)
//   --explain  also print, on stderr, where the highest number was found
// Prints e.g. "007" on stdout.
// Exit codes: 0 = printed a number, 2 = usage error.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NUM = /^(\d{3,})_.+/;
const SUBDIR = { plan: 'docs/plans', handoff: 'docs/handoff' };
// A branch named plan/NNN_… (handoff/NNN_… for handoffs), local or remote-tracking, holds its number even before
// the file exists.
const BRANCH_NUM = {
  plan: /^refs\/(?:heads|remotes\/[^/]+)\/plan\/(\d{3,})_/,
  handoff: /^refs\/(?:heads|remotes\/[^/]+)\/handoff\/(\d{3,})_/,
};

const git = (root, args) => {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  } catch {
    return null;
  }
};

const numbersInFolder = (dir) => {
  const out = [];
  try {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
      const m = NUM.exec(name);
      if (m) out.push(Number(m[1]));
    }
  } catch {
    // unreadable folder: nothing from it
  }
  return out;
};

/** Returns { next: 'NNN', max, where } for the given kind ('plan' | 'handoff'). */
export const nextNumber = ({ root, kind = 'plan', dir = null }) => {
  const sub = SUBDIR[kind];
  let max = 0;
  let where = 'nothing found';
  const see = (n, from) => {
    if (n > max) {
      max = n;
      where = from;
    }
  };
  const folder = dir ?? path.join(root, ...sub.split('/'));
  for (const n of numbersInFolder(folder)) see(n, `folder ${folder}`);
  if (git(root, ['rev-parse', '--git-dir']) !== null) {
    const refs = (git(root, ['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes']) || '').split('\n').map((l) => l.trim()).filter((r) => r && !r.endsWith('/HEAD'));
    for (const ref of refs) {
      const named = BRANCH_NUM[kind].exec(ref);
      if (named) see(Number(named[1]), `branch name ${ref}`);
      const listing = git(root, ['ls-tree', '--name-only', ref, `${sub}/`]);
      if (!listing) continue;
      for (const line of listing.split('\n')) {
        const m = NUM.exec(line.trim().split('/').pop() || '');
        if (m) see(Number(m[1]), `branch ${ref}`);
      }
    }
    const wt = git(root, ['worktree', 'list', '--porcelain']) || '';
    let p = null;
    for (const line of wt.split('\n')) {
      if (line.startsWith('worktree ')) {
        p = line.slice(9).trim();
        for (const n of numbersInFolder(path.join(p, ...sub.split('/')))) see(n, `worktree ${p}`);
      } else if (line.startsWith('branch ')) {
        const named = BRANCH_NUM[kind].exec(line.slice(7).trim());
        if (named) see(Number(named[1]), `branch of worktree ${p}`);
      }
    }
  }
  return { next: String(max + 1).padStart(3, '0'), max, where };
};

/** Kept for callers of the earlier version: the next number from one folder only. */
export const nextPlanNumber = (plansDir) => String(Math.max(0, ...numbersInFolder(plansDir)) + 1).padStart(3, '0');

const isMain = () => {
  try {
    return path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1] ?? '');
  } catch {
    return false;
  }
};

if (isMain()) {
  const argv = process.argv.slice(2);
  let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  let dir = null;
  let kind = 'plan';
  let explain = false;
  const usage = 'Usage: [--kind plan|handoff] [--root <dir>] [--dir <folder>] [--explain]';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) root = path.resolve(argv[++i]);
    else if (argv[i] === '--dir' && argv[i + 1]) dir = path.resolve(argv[++i]);
    else if (argv[i] === '--kind' && SUBDIR[argv[i + 1]]) kind = argv[++i];
    else if (argv[i] === '--explain') explain = true;
    else {
      console.error(`next-plan-number: unknown or incomplete argument "${argv[i]}". ${usage}`);
      process.exit(2);
    }
  }
  const r = nextNumber({ root, kind, dir });
  if (explain) console.error(`next-plan-number: highest ${kind} number ${String(r.max).padStart(3, '0')} (${r.where})`);
  console.log(r.next);
}
