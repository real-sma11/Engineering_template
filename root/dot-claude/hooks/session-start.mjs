#!/usr/bin/env node
// session-start.mjs — Claude Code SessionStart hook.
//
// Prints a short block of facts that Claude Code adds to the session as additional context:
//   - the START HERE pointer: the memory file project_state.md (it names the newest handoff, by absolute worktree path
//     when that handoff is not on the default branch yet), and the memory index MEMORY.md;
//   - the newest handoff file in this checkout's docs/handoff/, or a neutral line saying this checkout has none;
//   - handoff files that exist only on local plan/* branches (read-only: git for-each-ref + git ls-tree), newest first,
//     with the command that shows each one, because a handoff rides its pull request and is not on the default branch
//     until that merges;
//   - where the work order lives (docs/plan_sequence.md).
// It never says "fresh start": a missing handoff in this checkout does not mean there is no state.
// It reads file names and runs read-only git commands only; it changes nothing.
//
// Usage: registered in .claude/settings.json (SessionStart, no matcher) in exec form:
//          { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/session-start.mjs"] }
// The hook runs in the session's current directory, which is not always the project root: the project root is
// CLAUDE_PROJECT_DIR, else the stdin "cwd", else process.cwd(); every file is read relative to it.
// Memory: Claude Code keeps it under ~/.claude/projects/<project root with every non-alphanumeric character as "-">/memory/.
// Input: the hook JSON on stdin (optional; only "cwd" is used). Output: exactly one JSON object on stdout, nothing
//   else, under 9,000 characters: { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: "..." } }.
// Exit codes: always 0. Any error still prints a minimal valid message (a problem here must never stop a session).

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LIMIT = 9000;
const emit = (context) => {
  process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } })}\n`);
};
const FALLBACK =
  "Session start: read the memory file project_state.md (START HERE: it names the newest handoff) and the memory index MEMORY.md, then docs/plan_sequence.md. The authority documents under docs/authority/ are read-only law. (The session-start hook hit a problem and could not list more.)";

const git = (root, args) => {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer: 16 * 1024 * 1024, windowsHide: true });
  } catch {
    return null;
  }
};

const isHandoff = (name) => /^\d{3,}_.*\.md$/i.test(name);
const num = (name) => Number(/^(\d+)/.exec(name)?.[1] ?? 0);

const build = () => {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    input = {};
  }
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const head = [];
  const tail = [];

  // START HERE: memory. In a linked worktree the memory may be kept under the main checkout's path, so both are tried.
  const memFor = (dir) => path.join(os.homedir(), '.claude', 'projects', path.resolve(dir).replace(/[^A-Za-z0-9]/g, '-'), 'memory');
  const candidates = [memFor(root)];
  const common = git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (common && path.basename(common.trim()) === '.git') candidates.push(memFor(path.dirname(common.trim())));
  const memDir = candidates.find((d) => existsSync(path.join(d, 'project_state.md')) || existsSync(path.join(d, 'MEMORY.md'))) ?? candidates[candidates.length - 1];
  const state = path.join(memDir, 'project_state.md');
  const index = path.join(memDir, 'MEMORY.md');
  head.push(
    existsSync(state)
      ? `START HERE: read the memory file ${state}. It names the newest handoff (by absolute worktree path when that handoff is not on the default branch yet).`
      : `START HERE would be the memory file ${state}; it does not exist yet. Until it does, use the newest handoff named below, if any.`,
  );
  head.push(existsSync(index) ? `The memory index is ${index}. It lists the owner's rulings and standing feedback.` : `No memory index exists yet at ${index}.`);

  // handoffs in this checkout
  let here = [];
  try {
    here = readdirSync(path.join(root, 'docs', 'handoff')).filter(isHandoff).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
  } catch {
    here = [];
  }
  head.push(
    here.length > 0
      ? `The newest handoff file in this checkout is docs/handoff/${here[here.length - 1]}.`
      : 'This checkout has no handoff file in docs/handoff/. A handoff rides the next pull request, so the newest one may be on a branch (below) or in a worktree named by project_state.md.',
  );

  // handoffs only on local plan/* branches
  const onBranches = [];
  const refs = git(root, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/plan/']);
  if (refs) {
    const hereSet = new Set(here);
    const seen = new Map(); // file -> [branches]
    for (const br of refs.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const listing = git(root, ['ls-tree', '--name-only', br, 'docs/handoff/']);
      if (!listing) continue;
      for (const line of listing.split('\n')) {
        const name = line.trim().split('/').pop() || '';
        if (!isHandoff(name) || hereSet.has(name)) continue;
        if (!seen.has(name)) seen.set(name, []);
        seen.get(name).push(br);
      }
    }
    const files = [...seen.keys()].sort((a, b) => num(b) - num(a) || b.localeCompare(a));
    for (const f of files) {
      const brs = seen.get(f);
      onBranches.push(`  docs/handoff/${f} on ${brs[0]}${brs.length > 1 ? ` (and ${brs.length - 1} more branch${brs.length > 2 ? 'es' : ''})` : ''}: git show ${brs[0]}:docs/handoff/${f}`);
    }
  }

  if (existsSync(path.join(root, 'docs', 'plan_sequence.md'))) tail.push('The ruled work order is docs/plan_sequence.md.');
  tail.push(
    "Session-start routine: read project_state.md, the newest handoff it names (or the newest listed here), the memory index and docs/plan_sequence.md before starting any work; the authority documents under docs/authority/ are read-only law.",
  );

  // assemble, dropping the oldest branch entries until the JSON fits
  const fits = (lines) => JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: lines.join('\n') } }).length < LIMIT - 200;
  let shown = onBranches.length;
  const compose = () => {
    const mid = [];
    if (onBranches.length > 0) {
      mid.push('Handoff files that exist only on local plan/* branches (newest first):');
      mid.push(...onBranches.slice(0, shown));
      if (shown < onBranches.length) mid.push(`  ... and ${onBranches.length - shown} older one(s) not listed.`);
    }
    return [...head, ...mid, ...tail];
  };
  while (shown > 0 && !fits(compose())) shown--;
  let text = compose().join('\n');
  while (!fits([text]) && text.length > 0) text = text.slice(0, Math.floor(text.length * 0.9));
  return text || FALLBACK;
};

try {
  emit(build());
} catch {
  emit(FALLBACK);
}
process.exit(0);
