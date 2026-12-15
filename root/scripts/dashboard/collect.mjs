#!/usr/bin/env node
// collect.mjs — zero-token collector for the live project dashboard.
// Gathers facts by plain code (plan files, git, the already-signed-in gh CLI, the hand-kept config) and writes
//   index.html   — one self-contained page (data inlined) for this computer,
//   publish.html — the same content as page content only (no doctype/head/refresh), for an optional private copy, and
//   data.json    — the same facts, for summarize.mjs.
// Node built-ins only. Never throws on a missing source: that panel says "not available" and why.
// Never uses a credential other than the gh CLI's own sign-in; a 401/403 is "not available", never retried.
// No absolute local path, token or key ever reaches the page or data.json (see scrub()).
//
// Usage (from the repository root):
//   node scripts/dashboard/collect.mjs            collect once and write the three files
//   node scripts/dashboard/collect.mjs --init     create the config folder from config.example/ (never overwrites);
//                                                 list files start empty (add --keep-examples to keep the samples)
//   Options: --repo <dir> --out <dir> --config <dir> (see common.mjs).

import { readFile, writeFile, stat, lstat, realpath, readdir, rename, open, mkdir, copyFile } from 'node:fs/promises';
import { Worker } from 'node:worker_threads';
import { existsSync, createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { factsHash } from './facts-hash.mjs';
import { SCRIPT_DIR, parseArgs, resolveContext, readSettings, readLinesSettings, DEFAULT_LINES, run as runCmd, resolveClaude, modelIsSet, weekdayName, weekStart } from './common.mjs';

const T0 = Date.now();
// Set in main() from the options and config/settings.json; the renderers read them.
let DIR = '';              // output folder
let CONFIG = '';           // hand-kept config folder
let REPO = '';             // repository root
let MAIN_REF = 'HEAD';     // the default branch as git should read it (origin/<branch>, else <branch>)
let MAIN_NAME = 'main';    // its short name, for the page
let NO_COMMITS = false;    // a new repository: nothing to read from git yet
const noHistory = () => `there are no commits on ${MAIN_NAME} yet`;
let SETTINGS = null;
let PROJECT = '';
let GH_REPO = null;        // "owner/name", or null when there is no GitHub remote
let GH_REASON = '';        // why GitHub panels are not available, when GH_REPO is null
let GH_WEB = '';
let WEEK_START_DAY = 1;
let STAGES = [];
let PARKED_STAGE = 'set aside';
let STAGE_WORDS = {};
let STAGE_INFO = [];
let QUIET_STAGES = new Set();
let QUIET_AFTER_MIN = 90;
let WORKFLOW_WORDS = {};
let LOCK_WORDS = {};
let REQUIRED_GATES = [];
let PLAN_FILE_RE = /^(\d{3})_.*\.md$/;
let IGNORE_PLAN_FILES = new Set();
let MERGE_PLAN_RE = null;
let MERGE_PART_RE = null;  // the marker of a merge that is one part of a plan
const CMD_TIMEOUT_MS = 15000;
const run = (cmd, args, opts = {}) => runCmd(cmd, args, { cwd: REPO || process.cwd(), timeout: CMD_TIMEOUT_MS, ...opts });

// ---------------------------------------------------------------- helpers

const sources = {}; // name -> { ok, reason }
function noteSource(name, ok, reason = '') { sources[name] = { ok, reason: ok ? '' : reason }; }

// Remove tokens/keys and absolute local paths from any text that could reach the page, data.json or the summary.
// A path starts at (1) a folder this run knows (the repository, its parent, the output, config and script folders,
// the home and temp folders), in every form it takes: as written, with / or \, JSON-escaped (\\), URL-encoded or as a
// file:/// URL, in any letter case; or (2) any other path-looking start: a drive letter (not inside a URL), a UNC
// share, file://, ~/ or a Unix root folder (/home, /Users, /tmp, ...). From there it runs on, across spaces, to the
// end of its run: a quote, < > | a backtick or the line end. A word ending in , ; . ! ? or : ends it earlier (the
// punctuation is kept) only when no later word of the run holds a \ or / (a URL's "://" does not count): so
// "C:\Users\Mary Ann Lee\x.md and more" and "...\OneDrive - Acme, Inc\Clients\x.xlsx" become "(a local path)",
// "see D:\x\y. Next sentence here." keeps ". Next sentence here." and "paths: C:\a, C:\b; done" reads
// "paths: (a local path); done". Hiding a little prose after a path is accepted; a leaked fragment never is.
// An apostrophe inside a word ("O'Brien") does not end a path; one followed by a space, punctuation or the end does
// (a closing quote). Best effort: a path broken over two lines continues when the next line's first word holds a
// separator.
const LOCAL_PATH = '(a local path)';
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const GENERIC_START = [
  String.raw`file:\/\/\/?`,
  String.raw`(?<![A-Za-z0-9/\\])[A-Za-z]:[\\/]`,
  String.raw`(?<!\\)\\\\[A-Za-z0-9._$-]+[\\/]`,
  String.raw`(?<![\w.:/~-])~[\\/]`,
  String.raw`(?<![\w.:/-])\/(?:c|d|e|Users|home|tmp|mnt|var|private|opt|srv|root|Volumes|workspace|workspaces|run|media|data)(?=[\\/])`,
].join('|');
let PATH_START_RE = new RegExp(GENERIC_START, 'gi');
function setKnownPaths(list) {
  const forms = new Set();
  for (const p of list) {
    if (!p) continue;
    const abs = path.resolve(String(p));
    for (const f of new Set([abs, abs.replace(/\\/g, '/'), abs.replace(/\//g, '\\')])) {
      forms.add(f);
      forms.add(f.replace(/\\/g, '\\\\'));
      forms.add(encodeURI(f));
      forms.add(encodeURI(f.replace(/\\/g, '/')));
    }
    try { const u = pathToFileURL(abs); forms.add(u.href); forms.add(u.pathname); forms.add(decodeURI(u.pathname)); } catch { /* ignore */ }
  }
  const known = [...forms].filter((f) => f.length > 3 && f !== '/' && !/^[A-Za-z]:[\\/]?$/.test(f)).sort((a, b) => b.length - a.length);
  // A known folder counts only where it ends (not "repo" inside "repo2" or "repo-wt001"); there its parent does.
  const knownRe = known.length ? String.raw`(?:file:\/\/\/?)?(?:${known.map(escapeRe).join('|')})(?![A-Za-z0-9._-])` : null;
  PATH_START_RE = new RegExp(knownRe ? `${knownRe}|${GENERIC_START}` : GENERIC_START, 'gi');
}
setKnownPaths([os.homedir(), os.tmpdir()]);
const BACKTICK = String.fromCharCode(96);
function isEnd(t, i) {
  const c = t[i];
  if (c === undefined || c === '"' || c === '<' || c === '>' || c === '|' || c === BACKTICK || c === '\r' || c === '\n') return true;
  return c === "'" && (i + 1 >= t.length || /[\s,;.!?:)\]}'"]/.test(t[i + 1]));
}
// Does a word from i on, before the run ends, still hold a path separator (a URL's "://" does not count)? Then a
// word ending in punctuation before it is still inside the path ("OneDrive - Acme, Inc\Clients", "Smith, John/x").
function laterSeparator(t, i) {
  while (!isEnd(t, i)) {
    while (t[i] === ' ' || t[i] === '\t') i++;
    const a = i;
    while (!isEnd(t, i) && t[i] !== ' ' && t[i] !== '\t') i++;
    const w = t.slice(a, i);
    if (/[\\/]/.test(w) && !w.includes('://')) return true;
  }
  return false;
}
// Best effort for a path broken over two lines: the next line's first word holds a separator (not a URL).
function nextLineContinues(t, i) {
  let k = i;
  if (t[k] === '\r') k++;
  if (t[k] !== '\n') return -1;
  k++;
  while (t[k] === ' ' || t[k] === '\t') k++;
  let e = k;
  while (!isEnd(t, e) && t[e] !== ' ' && t[e] !== '\t') e++;
  const w = t.slice(k, e);
  return w && /[\\/]/.test(w) && !w.includes('://') ? k : -1;
}
// Where a path that has started ends (i = just after its start): the clause rule above.
function pathEnd(t, i) {
  for (;;) {
    while (!isEnd(t, i) && t[i] !== ' ' && t[i] !== '\t') i++;
    let j = i;
    while (j > 0 && /[,;.!?:]/.test(t[j - 1])) j--;
    if (j < i && !laterSeparator(t, i)) return j;
    let k = i;
    while (t[k] === ' ' || t[k] === '\t') k++;
    if (isEnd(t, k)) {
      const n = j < i ? -1 : nextLineContinues(t, k);
      if (n < 0) return i;
      i = n;
      continue;
    }
    i = k;
  }
}
function scrub(s) {
  if (s == null) return s;
  const t = String(s).replace(/\b(gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|sk-[A-Za-z0-9_-]{16,}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/g, '[hidden]');
  let out = '', last = 0, m;
  PATH_START_RE.lastIndex = 0;
  while ((m = PATH_START_RE.exec(t))) {
    const end = Math.max(pathEnd(t, m.index + m[0].length), m.index + m[0].length);
    out += t.slice(last, m.index) + LOCAL_PATH;
    last = end;
    PATH_START_RE.lastIndex = end;
  }
  return out + t.slice(last);
}
// The finished page, scrubbed once more outside its inline data block (which is built from scrubbed facts; scrubbing
// its escaped JSON text could break the escaping). Markup text ends at "<", attribute values at '"', so a path inside
// either is cut there; on a clean page this changes nothing (the self-test checks that).
let GUARD_HITS = 0;
function guardHtml(html) {
  const a = html.indexOf('window.DASHBOARD_DATA = ');
  const b = a < 0 ? -1 : html.indexOf(';\n', a);
  const out = b < 0 ? scrub(html) : scrub(html.slice(0, a)) + html.slice(a, b) + scrub(html.slice(b));
  if (out !== html) GUARD_HITS++;
  return out;
}
// JSON text with "<" written as \u003c (the same data when parsed): no raw markup in the files on disk.
const jsonText = (v, indent) => JSON.stringify(v, null, indent).replace(/</g, '\\u003c');
function scrubDeep(v) {
  if (typeof v === 'string') return scrub(v);   // no exemptions: scrub() leaves https:// addresses alone
  if (Array.isArray(v)) return v.map(scrubDeep);
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = scrubDeep(x); return o; }
  return v;
}

async function readJsonConfig(name) {
  const file = path.join(CONFIG, `${name}.json`);
  let text;
  try { text = await readFile(file, 'utf8'); } catch { return { ok: false, missing: true, reason: `config/${name}.json was not found (run collect.mjs --init)` }; }
  try { return { ok: true, value: JSON.parse(text.replace(/^﻿/, '')) }; } catch (e) { return { ok: false, reason: `config/${name}.json is not valid JSON (${scrub(e.message).slice(0, 120)})` }; }
}
function asList(v, keys = ['items', 'plans', 'waves', 'rulings', 'defects', 'list']) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object') for (const k of keys) if (Array.isArray(v[k])) return v[k];
  return null;
}
async function readHead(file, bytes = 16384) {
  const fh = await open(file, 'r');
  try { const buf = Buffer.alloc(bytes); const { bytesRead } = await fh.read(buf, 0, bytes, 0); return buf.subarray(0, bytesRead).toString('utf8'); }
  finally { await fh.close(); }
}
const planNumOf = (name) => { const m = String(name).match(PLAN_FILE_RE); return m ? Number(m[1]) : null; };
async function planFilesIn(dir, plan) {
  try {
    const names = await readdir(dir);
    return names.filter((n) => planNumOf(n) === plan).sort().map((n) => path.join(dir, n));
  } catch { return null; }
}
const plansDirOf = (root) => path.join(root, SETTINGS.plansDir);
// A plan's worktree beside the main checkout, by the configured pattern.
function worktreeOf(num) {
  const name = String(SETTINGS.worktreePattern || '').replace(/\{repo\}/g, path.basename(REPO)).replace(/\{plan\}/g, String(num).padStart(3, '0'));
  return name ? path.join(path.dirname(REPO), name) : null;
}
function statusOf(text) { const m = text.match(/^\*\*Status:?\*\*:?[ \t]*(.+)$/m); return m ? m[1].replace(/<!--.*?-->/g, '').trim() : null; }
function statusWord(s) { const m = (s || '').match(/^(DONE|IN PROGRESS|PROPOSED|SUPERSEDED|BLOCKED|RULED|DRAFT)/i); return m ? m[1].toUpperCase() : null; }
// Section 6's checklist: "- [x]" lines are done, "- [ ]" lines are open. An HTML comment block (a line that starts
// with "<!--", up to the line holding "-->") holds examples, not tasks (the plan template keeps one there), and is
// not counted. A "<!--" later in a line, or inside a fenced code block, is text about comments and is left alone.
function visibleLines(text) {
  const out = [];
  let inComment = false, inFence = false;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw;
    if (inComment) { const e = line.indexOf('-->'); if (e < 0) continue; inComment = false; line = line.slice(e + 3); if (!line.trim()) continue; }
    else if (!inFence && /^\s*<!--/.test(line)) { const e = line.indexOf('-->'); if (e < 0) { inComment = true; continue; } line = line.slice(e + 3); if (!line.trim()) continue; }
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    out.push(line);
  }
  return out;
}
function tasksOf(text) {
  let inSection = false, found = false, done = 0, open = 0;
  for (const line of visibleLines(text)) {
    if (/^##\s+6\./.test(line)) { inSection = true; found = true; continue; }
    if (inSection && /^##\s/.test(line)) inSection = false;
    if (!inSection) continue;
    if (/^\s*[-*]\s+\[[xX]\]/.test(line)) done++;
    else if (/^\s*[-*]\s+\[ \]/.test(line)) open++;
  }
  return found ? { done, total: done + open } : null;
}
// When two files share one plan number, one file decides: the one whose Status says DONE, else the first (by name)
// that has a Status line, else the first that can be read. Its status and its tasks are used together, never the
// status of one file and the tasks of another; the page names the duplicate number (warnings).
const warnings = new Set();
const choiceCache = new Map();
async function choosePlanFile(files) {
  const key = (files || []).join('\n');
  if (!files || !files.length) return null;
  if (choiceCache.has(key)) return choiceCache.get(key);
  const read = [];
  for (const f of [...files].sort()) { try { const t = await readFile(f, 'utf8'); read.push({ file: f, status: statusOf(t), tasks: tasksOf(t) }); } catch { /* skip */ } }
  const pick = read.find((x) => statusWord(x.status) === 'DONE') || read.find((x) => x.status) || read[0] || null;
  const res = pick ? { file: pick.file, status: pick.status, word: statusWord(pick.status), tasks: pick.tasks && pick.tasks.total ? pick.tasks : null } : null;
  if (files.length > 1) {
    const names = [...files].map((f) => path.basename(f)).sort();
    const num = planNumOf(names[0]);
    warnings.add(`plan ${String(num).padStart(3, '0')} has more than one file (${names.join(', ')})${res ? `; its status and tasks come from ${path.basename(res.file)}` : ''}`);
  }
  choiceCache.set(key, res);
  return res;
}
function planOfBranch(b) { const m = (b || '').match(/(?:^|\/)(\d{3})[_-]/); return m ? Number(m[1]) : null; }
function localDayKey(d) { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
const minutesSince = (iso) => { const t = Date.parse(iso); return Number.isNaN(t) ? null : Math.max(0, Math.round((T0 - t) / 60000)); };
const isPrMerge = (subject) => /\(#\d+\)\s*$/.test(subject);
const weekWords = () => `weeks run ${weekdayName(WEEK_START_DAY)} to ${weekdayName(WEEK_START_DAY)}`;

// ---------------------------------------------------------------- repository facts

// The default branch, the GitHub repository and the required checks: detected, unless config/settings.json says.
async function detectRepo() {
  let branch = SETTINGS.defaultBranch;
  if (!branch) {
    const r = await run('git', ['-C', REPO, 'symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD']);
    if (r.ok && r.stdout.trim().startsWith('origin/')) branch = r.stdout.trim().slice('origin/'.length);
  }
  if (!branch) branch = 'main';
  MAIN_NAME = scrub(branch);   // for the page; git is given the branch as configured
  const remote = await run('git', ['-C', REPO, 'rev-parse', '--verify', '--quiet', `refs/remotes/origin/${branch}`]);
  if (remote.ok) MAIN_REF = `origin/${branch}`;
  else {
    const local = await run('git', ['-C', REPO, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]);
    MAIN_REF = local.ok ? branch : 'HEAD';
  }
  NO_COMMITS = !(await run('git', ['-C', REPO, 'rev-parse', '--verify', '--quiet', MAIN_REF + '^{commit}'])).ok;
  GH_REPO = null;
  if (SETTINGS.githubRepo && /^[\w.-]+\/[\w.-]+$/.test(SETTINGS.githubRepo)) GH_REPO = SETTINGS.githubRepo;
  else {
    const u = await run('git', ['-C', REPO, 'remote', 'get-url', 'origin']);
    const m = u.ok ? u.stdout.trim().match(/github\.com[:/]+([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i) : null;
    if (m) GH_REPO = `${m[1]}/${m[2]}`;
    else GH_REASON = u.ok ? 'the origin remote is not a GitHub repository (set githubRepo in config/settings.json)' : 'this repository has no origin remote on GitHub';
  }
  GH_WEB = GH_REPO ? `https://github.com/${GH_REPO}` : '';
  REQUIRED_GATES = (Array.isArray(SETTINGS.requiredChecks) ? SETTINGS.requiredChecks.map(String) : await discoverGates()).map(scrub);
}

// Every CI job whose name contains "gate" (the template's ci.yml has "CI gate"); read from .github/workflows.
async function discoverGates() {
  const dir = path.join(REPO, '.github', 'workflows');
  let names; try { names = await readdir(dir); } catch { return []; }
  const out = [];
  for (const n of names.filter((x) => /\.ya?ml$/.test(x)).sort()) {
    let t; try { t = await readFile(path.join(dir, n), 'utf8'); } catch { continue; }
    for (const m of t.matchAll(/^ {4}name:\s*["']?([^"'\r\n#]*\bgate\b[^"'\r\n#]*)["']?\s*$/gim)) out.push(m[1].trim());
  }
  return [...new Set(out)];
}

// The plan numbers a commit on the default branch merged: from its subject when mergePlanPattern is set, else from
// the numbered plan files a pull-request merge touched.
async function planFilesByCommit(sinceArgs) {
  if (MERGE_PLAN_RE) return null;
  const r = await run('git', ['-C', REPO, 'log', MAIN_REF, ...sinceArgs, '--format=%x1e%H', '--name-only', '--', SETTINGS.plansDir]);
  const map = new Map();
  if (!r.ok) return map;
  for (const block of r.stdout.split('\x1e')) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const nums = new Set(lines.slice(1).map((f) => planNumOf(path.basename(f))).filter((n) => n != null));
    if (nums.size) map.set(lines[0], [...nums].sort((a, b) => a - b));
  }
  return map;
}
const isPartMerge = (subject) => !!(MERGE_PART_RE && MERGE_PART_RE.test(subject));
function plansOfCommit(hash, subject, byCommit) {
  if (MERGE_PLAN_RE) {
    const m = subject.match(MERGE_PLAN_RE) || (MERGE_PART_RE ? subject.replace(MERGE_PART_RE, '').match(MERGE_PLAN_RE) : null);
    return m && m[1] ? [Number(m[1])] : [];
  }
  if (!isPrMerge(subject)) return [];
  return (byCommit && byCommit.get(hash)) || [];
}

// ---------------------------------------------------------------- collectors

async function collectPaths() {
  const r = await readJsonConfig('paths');
  const v = r.ok && r.value && typeof r.value === 'object' ? r.value : {};
  noteSource('paths', r.ok || r.missing, r.reason);
  const abs = (p) => (p ? path.resolve(REPO, String(p)) : null);
  return { locksDir: abs(v.locksDir) };
}

async function collectNeedsYou() {
  const r = await readJsonConfig('human');
  const list = r.ok ? asList(r.value) : null;
  noteSource('human', !!list, r.reason || 'config/human.json is not a list');
  if (!list) return { available: false, reason: r.reason || 'config/human.json is not a list', items: [] };
  const items = list.filter((x) => x && x.what).map((x, i) => ({
    what: String(x.what), kind: x.kind || 'decision', since: x.since || null, blocks: x.blocks || null, note: x.note || null, order: i,
  }));
  items.sort((a, b) => {
    const ta = Date.parse(a.since), tb = Date.parse(b.since);
    const na = Number.isNaN(ta), nb = Number.isNaN(tb);
    if (na && nb) return a.order - b.order;
    if (na) return 1; if (nb) return -1;
    return ta - tb || a.order - b.order;
  });
  return { available: true, items };
}

async function collectActivePlans() {
  const r = await readJsonConfig('active');
  const list = r.ok ? asList(r.value) : null;
  noteSource('active', !!list, r.reason || 'config/active.json is not a list');
  if (!list) return { available: false, reason: r.reason || 'config/active.json is not a list', plans: [], raw: [] };
  const stageNames = STAGES;
  const plans = await Promise.all(list.filter((p) => p && p.plan != null).map(async (p) => {
    // Scrubbed exactly as the stage names in config/settings.json are, so the two still match.
    const stage = scrub(String(p.stage || '').trim().toLowerCase());
    const out = {
      plan: Number(p.plan), title: p.title || '', wave: p.wave == null ? '—' : String(p.wave), branch: p.branch || null,
      stage, stageIndex: stageNames.indexOf(stage), stageSince: p.stageSince || null,
      agent: p.agent || null, note: p.note || null, hasWorktree: !!p.worktree,
      status: null, statusWord: null, tasks: null, tasksNote: null,
      progress: null, quiet: false, prConfigured: p.pr ?? null, pr: null,
    };
    // Plan file: explicit planFile, else <worktree>/<plansDir>/<plan>_*.md, else the worktree the pattern names, else
    // the main checkout's copy.
    let files = null, where = '';
    const rel = (x) => path.resolve(REPO, String(x));
    if (p.planFile) { files = [rel(p.planFile)]; where = 'its planFile'; }
    else {
      const wt = p.worktree ? rel(p.worktree) : worktreeOf(out.plan);
      if (wt && existsSync(wt)) { files = await planFilesIn(plansDirOf(wt), out.plan); where = 'its worktree'; }
      if (!files || !files.length) { const m = await planFilesIn(plansDirOf(REPO), out.plan); if (m && m.length) { files = m; where = 'the main checkout'; } }
    }
    if (!files) out.tasksNote = 'no plan file found (no worktree, and none on the main checkout)';
    else if (!files.length) out.tasksNote = `no plan file found in ${where || 'its worktree'}`;
    else {
      let chosen = null;
      for (const f of files) {
        try { const t = await readFile(f, 'utf8'); if (!chosen || /^##\s+6\./m.test(t)) chosen = t; if (/^##\s+6\./m.test(t)) break; } catch { /* next */ }
      }
      if (!chosen) out.tasksNote = 'its plan file could not be read';
      else {
        out.status = statusOf(chosen); out.statusWord = statusWord(out.status);
        out.tasks = tasksOf(chosen);
        if (!out.tasks) out.tasksNote = 'its plan file has no task list yet';
      }
    }
    // Progress file: first line + modified time.
    if (p.progressFile) {
      const pf = rel(p.progressFile);
      try {
        const st = await stat(pf);
        const head = await readHead(pf, 4096);
        const first = (head.split(/\r?\n/).find((l) => l.trim()) || '').trim();
        out.progress = { firstLine: first.slice(0, 400), at: st.mtime.toISOString() };
        const age = minutesSince(out.progress.at);
        out.quiet = QUIET_STAGES.has(stage) && age != null && age > QUIET_AFTER_MIN;
      } catch { out.progress = { missing: true }; }
    }
    return out;
  }));
  return { available: true, plans };
}

function summarizeChecks(rollup) {
  const items = (rollup || []).map((c) => {
    const name = c.name || c.context || 'check';
    let state;
    if (c.__typename === 'StatusContext' || (c.state && !c.status)) {
      state = { SUCCESS: 'passed', FAILURE: 'failed', ERROR: 'failed', PENDING: 'running', EXPECTED: 'waiting' }[c.state] || 'other';
    } else if (c.status && c.status !== 'COMPLETED') state = 'running';
    else state = { SUCCESS: 'passed', NEUTRAL: 'passed', FAILURE: 'failed', TIMED_OUT: 'failed', ACTION_REQUIRED: 'failed', STARTUP_FAILURE: 'failed', CANCELLED: 'cancelled', SKIPPED: 'skipped' }[c.conclusion] || 'other';
    return { name, state };
  });
  const counts = {};
  for (const i of items) counts[i.state] = (counts[i.state] || 0) + 1;
  const overall = counts.failed ? 'failed' : (counts.running || counts.waiting) ? 'running' : counts.passed ? 'passed' : items.length ? 'other' : 'none';
  const gates = REQUIRED_GATES.map((g) => { const f = items.find((i) => scrub(i.name) === g); return { name: g, state: f ? f.state : 'not reported' }; });
  return { overall, counts, total: items.length, gates };
}

async function collectPullRequests(activePlans) {
  if (!GH_REPO) {
    noteSource('pull requests', false, GH_REASON);
    for (const p of activePlans) p.pr = p.prConfigured != null ? { number: Number(p.prConfigured), url: '', unavailable: true, reason: GH_REASON } : { unavailable: true, reason: GH_REASON };
    return { available: false, reason: GH_REASON, list: [] };
  }
  const r = await run('gh', ['pr', 'list', '-R', GH_REPO, '--state', 'open', '--json', 'number,title,isDraft,headRefName,updatedAt']);
  let open = null, reason = r.reason;
  if (r.ok) { try { open = JSON.parse(r.stdout); } catch { reason = 'GitHub answered with something unreadable'; } }
  noteSource('pull requests', !!open, reason);
  const prs = { available: !!open, reason, list: [] };
  if (open) prs.list = open.map((x) => ({ number: x.number, title: x.title, isDraft: !!x.isDraft, branch: x.headRefName, plan: planOfBranch(x.headRefName), updatedAt: x.updatedAt, url: `${GH_WEB}/pull/${x.number}` }));
  await Promise.all(activePlans.map(async (p) => {
    let n = p.prConfigured != null ? Number(p.prConfigured) : null;
    if (n == null && open && p.branch) { const m = open.find((x) => x.headRefName === p.branch); if (m) n = m.number; }
    if (n == null) { p.pr = open || p.prConfigured != null ? { none: true } : { unavailable: true, reason }; return; }
    if (!open) { p.pr = { number: n, url: `${GH_WEB}/pull/${n}`, unavailable: true, reason }; return; }
    const v = await run('gh', ['pr', 'view', String(n), '-R', GH_REPO, '--json', 'number,state,isDraft,url,statusCheckRollup']);
    if (!v.ok) { p.pr = { number: n, url: `${GH_WEB}/pull/${n}`, unavailable: true, reason: v.reason }; return; }
    try {
      const j = JSON.parse(v.stdout);
      p.pr = { number: j.number, url: j.url || `${GH_WEB}/pull/${n}`, state: String(j.state || '').toLowerCase(), isDraft: !!j.isDraft, checks: summarizeChecks(j.statusCheckRollup) };
    } catch { p.pr = { number: n, url: `${GH_WEB}/pull/${n}`, unavailable: true, reason: 'GitHub answered with something unreadable' }; }
  }));
  return prs;
}

async function collectRuns() {
  if (!GH_REPO) { noteSource('runs', false, GH_REASON); return { available: false, reason: GH_REASON, inProgress: [], recent: [] }; }
  const r = await run('gh', ['run', 'list', '-R', GH_REPO, '--limit', '20', '--json', 'databaseId,name,status,conclusion,headBranch,event,createdAt']);
  let list = null, reason = r.reason;
  if (r.ok) { try { list = JSON.parse(r.stdout); } catch { reason = 'GitHub answered with something unreadable'; } }
  noteSource('runs', !!list, reason);
  if (!list) return { available: false, reason, inProgress: [], recent: [] };
  const runs = list.map((x) => {
    const done = x.status === 'completed';
    const result = done ? ({ success: 'passed', failure: 'failed', cancelled: 'cancelled', skipped: 'skipped', timed_out: 'failed (too slow)', startup_failure: 'failed to start', action_required: 'needs action', neutral: 'finished', stale: 'stale' }[x.conclusion] || x.conclusion || 'finished') : (x.status === 'queued' || x.status === 'waiting' || x.status === 'pending' || x.status === 'requested' ? 'waiting for a runner' : 'running');
    const onMain = x.headBranch === MAIN_NAME;
    const event = { push: onMain ? 'after a merge' : 'after a push', pull_request: 'for a pull request', pull_request_target: 'for a pull request', workflow_dispatch: 'started by hand', schedule: 'on its schedule' }[x.event] || x.event;
    return { id: x.databaseId, name: x.name, plainName: WORKFLOW_WORDS[x.name] || x.name, status: x.status, conclusion: x.conclusion || null, result, done, branch: x.headBranch, plan: planOfBranch(x.headBranch), onMain, event, createdAt: x.createdAt, url: `${GH_WEB}/actions/runs/${x.databaseId}` };
  });
  return { available: true, inProgress: runs.filter((x) => !x.done), recent: runs.filter((x) => x.done).slice(0, 5) };
}

// ---------------------------------------------------------------- the codebase: lines in the tracked files
// Lines in the files git tracks in this checkout: code and documents, by the extensions in config/lines.json. Lock
// files are left out; data, records, fixtures and anything else that is neither code nor a document are not counted;
// a file with a NUL byte in its first 8 KB is binary and skipped, and so is a file above maxFileMegabytes. Files up to
// 8 MB are read whole, larger ones as a stream. The count is cached per commit in lines.cache.json (output folder),
// with a version number and a key of the lines settings, so a 2-minute refresh only counts again after a new commit.
// Every label is a relative folder name or a rule's label: the facts go through the path scrub like everything else.
// Links are never followed: index entries with the symlink (120000) or submodule (160000) mode, a path that is a
// symbolic link on disk (lstat), and a file whose folder resolves outside the repository (a linked folder or a
// junction) are all skipped and counted under "skipped" as links.
const LINES_VERSION = 3;
let LINES = null;
let LINES_NOTES = [];      // what was wrong with config/lines.json, shown in the Lines in total box
// A changed testPattern / generatedPattern is user text and a regular expression can take exponential time, which
// nothing on the main thread could interrupt. So each changed pattern first runs in a worker, with a time limit, over
// long samples that make a catastrophic pattern backtrack AND over every tracked file name it will meet; only a pattern
// that finished there is used on the main thread (on those same names). An invalid pattern, or one that does not
// finish in time, is replaced by its default and the page says so. Default patterns skip the worker. The limit is
// 2 s plus 1 s per 10,000 tracked names, at most 15 s (the loop gives collect 60 s).
const patternLimitMs = (n) => Math.min(15000, 2000 + Math.ceil(n / 10)) ;
function patternFinishes(source, names) {
  return new Promise((resolve) => {
    const code = `const { parentPort, workerData } = require('node:worker_threads');
      const re = new RegExp(workerData.source);
      const samples = [];
      for (const c of ['a', 'x', 'k', '0', '/', '.', '-', '_', ' ', 'a/', 'ab', 'a.']) { samples.push(c.repeat(48) + '!'); samples.push(c.repeat(48) + '!.ts'); }
      samples.push('a/'.repeat(60) + 'b.test.ts', 'src/' + 'generated/'.repeat(20) + 'x.generated.ts');
      for (const t of samples) re.test(t);
      for (const t of workerData.names) re.test(t);
      parentPort.postMessage('ok');`;
    let done = false;
    const w = new Worker(code, { eval: true, workerData: { source, names } });
    const finish = (ok) => { if (done) return; done = true; clearTimeout(timer); w.terminate().catch(() => {}); resolve(ok); };
    const timer = setTimeout(() => finish(false), patternLimitMs(names.length));
    w.on('message', () => finish(true));
    w.on('error', () => finish(false));
    w.on('exit', () => finish(false));
  });
}
// The effective patterns for this count, and notes for the ones replaced.
async function linePatternsFor(names) {
  const notes = [];
  const eff = { testPattern: LINES.testPattern, generatedPattern: LINES.generatedPattern };
  await Promise.all(Object.keys(eff).map(async (k) => {
    if (eff[k] === DEFAULT_LINES[k]) return;
    try { new RegExp(eff[k]); } catch { notes.push(`${k} is not a valid pattern; the default is used`); eff[k] = DEFAULT_LINES[k]; return; }
    if (!(await patternFinishes(eff[k], names))) { notes.push(`${k} is too slow on the tracked file names; the default is used`); eff[k] = DEFAULT_LINES[k]; }
  }));
  return { eff, notes: notes.sort() };
}
const insideRepo = new Map();   // folder -> is its real path inside the repository
let REAL_REPO = null;
async function folderInside(dir) {
  if (insideRepo.has(dir)) return insideRepo.get(dir);
  let ok = false;
  try {
    const real = await realpath(dir);
    const a = process.platform === 'win32' ? real.toLowerCase() : real;
    const b = process.platform === 'win32' ? REAL_REPO.toLowerCase() : REAL_REPO;
    ok = a === b || a.startsWith(b.endsWith(path.sep) ? b : b + path.sep);
  } catch { ok = false; }
  insideRepo.set(dir, ok);
  return ok;
}
async function countFileLines(file) {
  let st;
  try { st = await lstat(file); } catch { return { skip: 'unreadable' }; }
  if (st.isSymbolicLink()) return { skip: 'link' };
  if (!st.isFile()) return { skip: 'unreadable' };
  if (!(await folderInside(path.dirname(file)))) return { skip: 'link' };
  if (st.size > LINES.maxFileMegabytes * 1024 * 1024) return { skip: 'large' };
  const isBinary = (b) => b.subarray(0, 8192).includes(0);
  if (st.size <= 8 * 1024 * 1024) {
    let buf;
    try { buf = await readFile(file); } catch { return { skip: 'unreadable' }; }
    if (isBinary(buf)) return { skip: 'binary' };
    let n = 0;
    for (let i = 0; i < buf.length; i++) if (buf[i] === 10) n++;
    if (buf.length && buf[buf.length - 1] !== 10) n++;
    return { n };
  }
  return new Promise((resolve) => {
    let n = 0, first = true, last = 10;
    const s = createReadStream(file);
    s.on('data', (b) => {
      if (first) { first = false; if (isBinary(b)) { s.destroy(); resolve({ skip: 'binary' }); return; } }
      for (let i = 0; i < b.length; i++) if (b[i] === 10) n++;
      if (b.length) last = b[b.length - 1];
    });
    s.on('error', () => resolve({ skip: 'unreadable' }));
    s.on('end', () => resolve({ n: n + (last !== 10 ? 1 : 0) }));
  });
}
const underPrefix = (name, prefix) => (prefix.endsWith('/') ? name.startsWith(prefix) : name === prefix || name.startsWith(`${prefix}/`));
const groupName = (dir) => dir.charAt(0).toUpperCase() + dir.slice(1);
// Where a code file belongs: [group, row label].
function codePart(name, gen) {
  const rule = LINES.codeRules.find((r) => underPrefix(name, r.prefix));
  if (rule) return [rule.group, rule.label];
  const m = name.match(gen);
  if (m) {
    const i = name.search(/(^|\/)generated\//);
    const label = i >= 0 ? name.slice(0, name.indexOf('generated/', i) + 'generated'.length) : (path.posix.dirname(name) === '.' ? 'Root files' : path.posix.dirname(name));
    return ['Generated code', label];
  }
  const mig = LINES.migrationsDirs.find((d) => underPrefix(name, d.replace(/\/+$/, '')));
  if (mig) return ['Migrations', mig.replace(/\/+$/, '')];
  const p = name.split('/');
  if (p.length > 1 && LINES.workspaceDirs.includes(p[0])) return [groupName(p[0]), p.length > 2 ? p[1] : `(top of ${p[0]})`];
  return ['Other code', p.length > 1 ? p[0] : 'Root files'];
}
// Which kind a document is: a row label.
function docKind(name) {
  const rule = LINES.docRules.find((r) => underPrefix(name, r.prefix));
  if (rule) return rule.label;
  const plans = String(SETTINGS.plansDir || '').replace(/\\/g, '/').replace(/^\.\/|\/+$/g, '');
  if (plans && underPrefix(name, plans)) return 'Plans';
  if (LINES.agentPaths.some((a) => underPrefix(name, a))) return 'Agent instructions';
  const p = name.split('/');
  if (p[0] === 'docs') return p.length === 2 ? 'Top of docs' : p[1];
  if (p.length === 1) return 'Root documents';
  return 'Notes beside the code';
}
const byLabel = (a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0);
async function collectCodebase() {
  let patternNotes = [];
  const fail = (reason) => { noteSource('codebase', false, reason); return { available: false, reason, notes: [...LINES_NOTES, ...patternNotes] }; };
  if (NO_COMMITS) return fail(noHistory());
  const head = await run('git', ['-C', REPO, 'rev-parse', 'HEAD']);
  if (!head.ok) return fail(`git could not read this checkout (${head.reason})`);
  const commit = head.stdout.trim();
  const br = await run('git', ['-C', REPO, 'rev-parse', '--abbrev-ref', 'HEAD']);
  const branch = br.ok ? br.stdout.trim() : '';
  const key = createHash('sha256').update(JSON.stringify({ LINES, plans: SETTINGS.plansDir })).digest('hex').slice(0, 16);
  const cacheFile = path.join(DIR, 'lines.cache.json');
  try {
    const c = JSON.parse(await readFile(cacheFile, 'utf8'));
    if (c && c.v === LINES_VERSION && c.commit === commit && c.key === key) { noteSource('codebase', true); return { ...c, branch, notes: [...LINES_NOTES, ...(c.patternNotes || [])], available: true, cached: true }; }
  } catch { /* count again */ }
  const t = Date.now();
  const deadline = t + LINES.countBudgetSeconds * 1000;
  try { REAL_REPO = await realpath(REPO); } catch { return fail('the repository folder could not be resolved'); }
  // -s gives each entry's mode: "<mode> <object> <stage>\t<path>".
  const ls = await run('git', ['-C', REPO, 'ls-files', '-s', '-z'], { timeout: 60000 });
  if (!ls.ok) return fail(`git could not list the tracked files (${ls.reason})`);
  const docExt = new Set(LINES.docExtensions), codeExt = new Set(LINES.codeExtensions), locks = new Set(LINES.lockFiles);
  const out = { v: LINES_VERSION, key, commit, docs: 0, code: 0, tests: 0, docFiles: 0, codeFiles: 0, otherFiles: 0, lockFiles: 0, skipped: { binary: 0, large: 0, unreadable: 0, link: 0 } };
  const codeRows = new Map(), docRows = new Map();
  const entries = ls.stdout.split('\0').filter(Boolean).map((e) => { const tab = e.indexOf('\t'); return { mode: e.slice(0, 6), name: e.slice(tab + 1) }; });
  const seen = new Set();
  const names = [];
  for (const e of entries) {
    if (seen.has(e.name)) continue;       // a file in a merge conflict is listed once per stage
    seen.add(e.name);
    if (e.mode === '120000' || e.mode === '160000') out.skipped.link++; else names.push(e.name);
  }
  // Changed patterns are proved on these names in a worker first (see linePatternsFor).
  const pats = await linePatternsFor(names);
  patternNotes = pats.notes;
  out.patternNotes = patternNotes;
  const testRe = new RegExp(pats.eff.testPattern), genRe = new RegExp(pats.eff.generatedPattern);
  const countOne = async (name) => {
    if (locks.has(path.posix.basename(name))) { out.lockFiles++; return; }
    const ext = (name.match(/\.([A-Za-z0-9]+)$/) || [])[1];
    const e = ext ? ext.toLowerCase() : '';
    const kind = docExt.has(e) ? 'docs' : codeExt.has(e) ? 'code' : null;
    if (!kind) { out.otherFiles++; return; }
    const r = await countFileLines(path.join(REPO, name));
    if (r.skip) { out.skipped[r.skip]++; return; }
    const n = r.n;
    out[kind] += n; out[kind === 'docs' ? 'docFiles' : 'codeFiles']++;
    if (kind === 'docs') {
      const label = docKind(name); const row = docRows.get(label) || { label, lines: 0, files: 0 };
      row.lines += n; row.files++; docRows.set(label, row);
      return;
    }
    const isTest = testRe.test(name);
    if (isTest) out.tests += n;
    const [group, label] = codePart(name, genRe); const k = `${group}\u0001${label}`;
    const row = codeRows.get(k) || { group, label, code: 0, tests: 0 };
    if (isTest) row.tests += n; else row.code += n;
    codeRows.set(k, row);
  };
  for (let i = 0; i < names.length; i += 64) {
    await Promise.all(names.slice(i, i + 64).map(countOne));
    if (Date.now() > deadline) return fail(`counting took too long (over ${LINES.countBudgetSeconds} s); check the patterns in config/lines.json`);
  }
  out.total = out.docs + out.code;
  // Code by part: the groups in a fixed order (rule groups, workspace folders, generated, migrations, the rest); the
  // maxRows largest rows are shown and each group's other rows are summed into one "Other (N parts)" row.
  const all = [...codeRows.values()].sort((x, y) => (y.code + y.tests) - (x.code + x.tests) || byLabel(x, y));
  const keep = new Set(all.slice(0, LINES.maxRows));
  const order = [...new Set([...LINES.codeRules.map((r) => r.group), ...LINES.workspaceDirs.map(groupName), 'Generated code', 'Migrations', 'Other code', ...all.map((r) => r.group)])];
  out.codeBy = order.map((g) => {
    const mine = all.filter((r) => r.group === g);
    if (!mine.length) return null;
    const shown = mine.filter((r) => keep.has(r)).sort((x, y) => y.code - x.code || y.tests - x.tests || byLabel(x, y)).map(({ label, code, tests }) => ({ label, code, tests }));
    const rest = mine.filter((r) => !keep.has(r));
    if (rest.length) shown.push({ label: `Other (${rest.length} part${rest.length === 1 ? '' : 's'})`, code: rest.reduce((a, r) => a + r.code, 0), tests: rest.reduce((a, r) => a + r.tests, 0), other: true });
    return { group: g, code: mine.reduce((a, r) => a + r.code, 0), tests: mine.reduce((a, r) => a + r.tests, 0), rows: shown };
  }).filter(Boolean);
  const docsAll = [...docRows.values()].sort((x, y) => y.lines - x.lines || byLabel(x, y));
  out.docsBy = docsAll.slice(0, LINES.maxRows);
  const docRest = docsAll.slice(LINES.maxRows);
  if (docRest.length) out.docsBy.push({ label: `Other (${docRest.length} kind${docRest.length === 1 ? '' : 's'})`, lines: docRest.reduce((a, r) => a + r.lines, 0), files: docRest.reduce((a, r) => a + r.files, 0), other: true });
  out.countMs = Date.now() - t;
  // The cache holds the scrubbed form only (rule labels are user text), with "<" escaped like data.json.
  const safeOut = scrubDeep(out);
  try { await writeFile(cacheFile, `${jsonText(safeOut)}\n`); } catch { /* the next run counts again */ }
  noteSource('codebase', true);
  return { ...safeOut, branch, notes: [...LINES_NOTES, ...patternNotes], available: true, cached: false };
}

async function collectMerged(prodCommit) {
  if (NO_COMMITS) { noteSource('git log', false, noHistory()); return { available: false, reason: noHistory(), list: [] }; }
  const r = await run('git', ['-C', REPO, 'log', MAIN_REF, '-15', '--format=%H%x1f%cI%x1f%s']);
  noteSource('git log', r.ok, r.reason);
  if (!r.ok) return { available: false, reason: `git could not read the history of ${MAIN_NAME} (${r.reason})`, list: [] };
  let notLive = null, sinceProd = null;
  if (prodCommit && /^[0-9a-f]{6,40}$/i.test(prodCommit)) {
    const rl = await run('git', ['-C', REPO, 'rev-list', `${prodCommit}..${MAIN_REF}`]);
    if (rl.ok) { const hs = rl.stdout.split(/\r?\n/).filter(Boolean); notLive = new Set(hs); sinceProd = hs.length; }
  }
  const byCommit = await planFilesByCommit(['-15']);
  const list = r.stdout.split(/\r?\n/).filter(Boolean).map((line) => {
    const [hash, date, subject = ''] = line.split('\x1f');
    let s = subject;
    const plans = plansOfCommit(hash, subject, byCommit);
    const idm = s.match(/^([A-Z][A-Z0-9]*-\d+(?:-\d+)?(?: \([^)]*\))?):\s*/);
    if (idm) s = s.slice(idm[0].length);
    const prM = s.match(/\s*\(#(\d+)\)\s*$/);
    if (prM) s = s.slice(0, prM.index);
    const cut = s.indexOf(' — ');
    return {
      hash: hash.slice(0, 8), date, plan: plans.length ? plans[0] : null, pr: prM ? Number(prM[1]) : null,
      headline: cut > 0 ? s.slice(0, cut) : s, detail: cut > 0 ? s.slice(cut + 3) : '',
      live: notLive ? !notLive.has(hash) : null,
    };
  });
  return { available: true, list, sinceProd };
}

async function collectThroughput() {
  if (NO_COMMITS) { noteSource('throughput', false, noHistory()); return { available: false, reason: noHistory(), days: [] }; }
  const start = new Date(T0); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 13);
  const since = [`--since=${start.toISOString()}`];
  const r = await run('git', ['-C', REPO, 'log', MAIN_REF, ...since, '--format=%H%x1f%cI%x1f%s']);
  noteSource('throughput', r.ok, r.reason);
  if (!r.ok) return { available: false, reason: `git could not read the history of ${MAIN_NAME} (${r.reason})`, days: [] };
  const byCommit = await planFilesByCommit(since);
  const counts = new Map();
  for (const line of r.stdout.split(/\r?\n/).filter(Boolean)) {
    const [hash, date, subject = ''] = line.split('\x1f');
    if (!plansOfCommit(hash, subject, byCommit).length) continue;
    const k = localDayKey(date); counts.set(k, (counts.get(k) || 0) + 1);
  }
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = localDayKey(d);
    days.push({ day: k, label: d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2) + ' ' + d.getDate(), count: counts.get(k) || 0 });
  }
  return { available: true, days, total: days.reduce((a, b) => a + b.count, 0) };
}

async function collectWaves(activeList) {
  const r = await readJsonConfig('waves');
  const list = r.ok ? asList(r.value) : null;
  if (!list) { noteSource('waves', false, r.reason || 'config/waves.json is not a list'); return { available: false, reason: r.reason || 'config/waves.json is not a list', list: [] }; }
  const plansDir = plansDirOf(REPO);
  let names;
  try { names = await readdir(plansDir); } catch { const why = `the plans folder (${SETTINGS.plansDir}) was not found on the main checkout`; noteSource('waves', false, why); return { available: false, reason: why, list: [] }; }
  noteSource('waves', true);
  const byNum = new Map();
  for (const n of names) { const k = planNumOf(n); if (k != null) { if (!byNum.has(k)) byNum.set(k, []); byNum.get(k).push(path.join(plansDir, n)); } }
  const active = new Map(activeList.map((p) => [p.plan, p]));
  // A plan's branch worktree, by the configured naming pattern, when it exists.
  async function branchStatus(num) {
    const wt = worktreeOf(num);
    if (!wt) return null;
    const files = await planFilesIn(plansDirOf(wt), num);
    if (!files || !files.length) return null;
    for (const f of files) {
      try { const t = await readFile(f, 'utf8'); const s = statusOf(t); if (s) return { status: s, tasks: tasksOf(t) }; } catch { /* next */ }
    }
    return null;
  }
  const statusCache = new Map();
  async function mainStatus(num) {
    if (statusCache.has(num)) return statusCache.get(num);
    const files = byNum.get(num) || [];
    const c = await choosePlanFile(files);
    const res = { exists: files.length > 0, done: !!c && c.word === 'DONE', status: c ? c.status : null, tasks: c ? c.tasks : null };
    statusCache.set(num, res); return res;
  }
  // Plan numbers that have a branch (local or on the remote), for plans with no file on the main checkout yet.
  const branchPlans = new Set();
  if (!NO_COMMITS) {
    const refs = await run('git', ['-C', REPO, 'for-each-ref', '--format=%(refname:short)', 'refs/heads', 'refs/remotes']);
    if (refs.ok) for (const b of refs.stdout.split(/\r?\n/)) { const n = planOfBranch(b.trim()); if (n != null) branchPlans.add(n); }
  }
  // The plan's task count from the first file of a folder whose section 6 has a checklist.
  async function tasksIn(files) {
    for (const f of files || []) { try { const t = tasksOf(await readFile(f, 'utf8')); if (t && t.total) return t; } catch { /* next */ } }
    return null;
  }
  const mirrorDir = SETTINGS.plansMirrorDir ? path.resolve(REPO, SETTINGS.plansMirrorDir) : null;
  async function planInfo(num, toWrite) {
      const ms = await mainStatus(num);
      const a = active.get(num);
      let state, branch = null;
      if (ms.done || (a && a.stage === 'merged')) state = 'done';
      else if (a && a.stage !== PARKED_STAGE) state = 'inflight';
      else {
        branch = await branchStatus(num);
        if (branch && /^IN PROGRESS\b/i.test(branch.status)) state = 'paused';
        else if (!ms.exists) {
          // No file on the main checkout: to be written (listed in toBeWritten), on its own branch (a worktree, a
          // plans-mirror copy or a branch with its number), else not written yet.
          const elsewhere = branch || branchPlans.has(num) || (mirrorDir && ((await planFilesIn(mirrorDir, num)) || []).length);
          state = toWrite.has(num) ? 'towrite' : elsewhere ? 'branch' : 'unwritten';
        }
        else state = 'notstarted';
      }
      // Programme totals: the best task count known for the plan. A finished plan is read on the main checkout; a plan
      // in flight from its card (its branch); any other from its branch worktree, then the plans mirror, then main.
      let tasks = null;
      if (state === 'done') tasks = ms.tasks;
      else if (state === 'inflight' && a && a.tasks && a.tasks.total) tasks = { done: a.tasks.done, total: a.tasks.total };
      if (!tasks && state !== 'done') {
        if (!branch) branch = await branchStatus(num);
        if (branch && branch.tasks && branch.tasks.total) tasks = branch.tasks;
      }
      if (!tasks && mirrorDir) tasks = await tasksIn(await planFilesIn(mirrorDir, num));
      if (!tasks) tasks = ms.tasks;
      return {
        plan: num, state, status: ms.status ? ms.status.slice(0, 160) : null, stage: a ? a.stage : null,
        branchStatus: branch ? branch.status.slice(0, 160) : null, branchTasks: branch ? branch.tasks : null, tasks,
      };
  }
  const waves = await Promise.all(list.filter((w) => w && Array.isArray(w.plans)).map(async (w) => {
    const toWrite = new Set((w.toBeWritten || []).map(Number));
    const plans = await Promise.all(w.plans.map(Number).map((num) => planInfo(num, toWrite)));
    const counts = { done: 0, inflight: 0, paused: 0, notstarted: 0, branch: 0, towrite: 0, unwritten: 0 };
    for (const p of plans) counts[p.state]++;
    return { id: String(w.id ?? ''), name: w.name || String(w.id ?? ''), note: w.note || null, plans, counts, total: plans.length };
  }));
  // Numbered plans on the cards that no wave lists (tooling and fix plans), for the programme totals.
  const inWaves = new Set(waves.flatMap((w) => w.plans.map((p) => p.plan)));
  const otherNums = [...new Set(activeList.map((p) => p.plan).filter((n) => Number.isFinite(n) && !inWaves.has(n)))];
  const others = await Promise.all(otherNums.map((num) => planInfo(num, new Set())));
  return { available: true, list: waves, others };
}

// Every plan the repository has: the numbered plan files on the main checkout, the programme's plans that live on
// branches, and every older unnumbered plan file (numbering may have started later in a project's life; such files
// are taken as finished historic work whose status lines and tick boxes were not kept up, so each counts as completed
// with every checklist line it has). A superseded plan is left out. A finished numbered plan's tasks are its ticked
// ones (an unticked task of a finished plan was dropped, not left to do). Files named in ignorePlanFiles
// (README.md, INDEX.md by default) are not plans.
async function collectHistory(waves) {
  const plansDir = plansDirOf(REPO);
  let names;
  try { names = await readdir(plansDir); } catch { return { available: false, reason: `the plans folder (${SETTINGS.plansDir}) was not found on the main checkout` }; }
  const prog = new Map();
  for (const w of waves?.list || []) for (const p of w.plans || []) if (!prog.has(p.plan)) prog.set(p.plan, p);
  for (const p of waves?.others || []) if (!prog.has(p.plan)) prog.set(p.plan, p);
  const byNum = new Map(); const legacy = [];
  for (const n of names) {
    if (!n.endsWith('.md') || IGNORE_PLAN_FILES.has(n)) continue;
    const k = planNumOf(n);
    if (k != null) { if (!byNum.has(k)) byNum.set(k, []); byNum.get(k).push(path.join(plansDir, n)); } else legacy.push(path.join(plansDir, n));
  }
  const out = { available: true, plansDone: 0, plansTotal: 0, tasksDone: 0, tasksTotal: 0, superseded: 0, legacyCounted: 0, legacyTasks: 0 };
  const add = (done, tasks) => {
    out.plansTotal++; if (done) out.plansDone++;
    if (tasks && tasks.total) { out.tasksDone += tasks.done; out.tasksTotal += done ? tasks.done : tasks.total; }
  };
  for (const num of new Set([...byNum.keys(), ...prog.keys()])) {
    const p = prog.get(num);
    // A programme plan with no document anywhere (not written yet, and not listed to be written) is not counted.
    if (p) { if (p.state !== 'unwritten') add(p.state === 'done', p.tasks); continue; }
    const c = await choosePlanFile(byNum.get(num));
    const word = c ? c.word : null, tasks = c ? c.tasks : null;
    if (word === 'SUPERSEDED') { out.superseded++; continue; }
    add(word === 'DONE', tasks);
  }
  for (const f of legacy) {
    let n = 0;
    try { n = ((await readFile(f, 'utf8')).match(/^\s*[-*]\s+\[[ xX]\]/gm) || []).length; } catch { /* counted as a plan with no checklist */ }
    out.legacyCounted++; out.legacyTasks += n;
    add(true, n ? { done: n, total: n } : null);
  }
  out.plansPct = out.plansTotal ? Math.round((100 * out.plansDone) / out.plansTotal) : 0;
  out.tasksPct = out.tasksTotal ? Math.round((100 * out.tasksDone) / out.tasksTotal) : 0;
  return out;
}

// Optional: config/deploy.json (not created by --init). Without it the "Not yet live" panel is left out.
async function collectDeploy() {
  const r = await readJsonConfig('deploy');
  if (r.missing) return { available: false, absent: true, reason: 'config/deploy.json was not found' };
  noteSource('deploy', r.ok, r.reason);
  if (!r.ok || !r.value || typeof r.value !== 'object') return { available: false, reason: r.reason || 'config/deploy.json is not an object' };
  const v = r.value;
  const notYetLive = (asList(v.notYetLive) || []).map((x) => (typeof x === 'object' ? { plan: x.plan ?? null, title: x.title || '' } : { plan: x, title: '' }));
  return { available: true, commit: v.production?.commit || null, deployedDate: v.production?.deployedDate || null, note: v.production?.note || null, notYetLive, pausedJobs: v.pausedJobs ?? null, pausedJobsNote: v.pausedJobsNote || null, updated: v.updated || null };
}

async function collectRulings() {
  const r = await readJsonConfig('rulings');
  const list = r.ok ? asList(r.value) : null;
  noteSource('rulings', !!list, r.reason || 'config/rulings.json is not a list');
  if (!list) return { available: false, reason: r.reason || 'config/rulings.json is not a list', list: [] };
  // An entry is { date, plan?, text } or { date, plan?, what, said } (what was asked, what the owner said).
  // Each part is scrubbed on its own before they are joined, so a path in "what" cannot swallow "you said: …".
  const textOf = (x) => (x.text ? scrub(String(x.text)) : [x.what ? scrub(String(x.what)) : null, x.said ? `you said: ${scrub(String(x.said))}` : null].filter(Boolean).join(' — '));
  const all = list.filter((x) => x && (x.text || x.what)).map((x) => ({ date: x.date || null, plan: x.plan ?? null, text: textOf(x) }));
  const today = localDayKey(T0);
  let shown = all.filter((x) => x.date === today), day = today, isToday = true;
  if (!shown.length && all.length) { day = all.map((x) => x.date).filter(Boolean).sort().pop() || null; shown = all.filter((x) => x.date === day); isToday = false; }
  return { available: true, day, isToday, list: shown };
}

async function collectLaunch() {
  const rel = String(SETTINGS.launchList || '');
  if (!rel) { noteSource('launch list', false, 'no launch list is configured'); return { available: false, reason: 'no launch list is configured (launchList in config/settings.json)' }; }
  let text;
  try { text = await readFile(path.join(REPO, rel), 'utf8'); } catch { const why = `the launch list (${rel}) was not found on the main checkout`; noteSource('launch list', false, why); return { available: false, reason: why }; }
  noteSource('launch list', true);
  let done = 0, total = 0; const openTitles = [];
  // Entries inside an HTML comment block are the file's examples, not entries.
  for (const line of visibleLines(text)) {
    const m = line.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
    if (!m) continue;
    total++;
    if (m[1] !== ' ') done++;
    else { const t = (m[2].match(/\*\*(.+?)\*\*/) || [null, m[2]])[1]; openTitles.push(t.replace(/[`*]/g, '').slice(0, 120)); }
  }
  if (!total) { // fall back to headings
    const hs = visibleLines(text).filter((l) => /^###\s/.test(l));
    total = hs.length; done = hs.filter((l) => /✓|\bDONE\b|~~/.test(l)).length;
  }
  return { available: total > 0, reason: total ? '' : 'the launch list has no entries to count yet', done, total, openTitles, file: rel };
}

async function collectLocks(locksDir) {
  if (!locksDir) { noteSource('locks', false, 'config/paths.json names no lock folder'); return { available: false, reason: 'config/paths.json names no lock folder (locksDir); none is needed unless heavy local runs take a lock', list: [] }; }
  let entries;
  try { entries = await readdir(locksDir, { withFileTypes: true }); } catch { noteSource('locks', false, 'the lock folder was not found'); return { available: false, reason: 'the lock folder was not found (it may live in a temporary folder that can be cleared)', list: [] }; }
  noteSource('locks', true);
  const list = await Promise.all(entries.filter((e) => e.isDirectory()).map(async (e) => {
    const dir = path.join(locksDir, e.name);
    let holder = null, at = null;
    try { holder = (await readFile(path.join(dir, 'holder'), 'utf8')).trim().slice(0, 60); at = (await stat(path.join(dir, 'holder'))).mtime.toISOString(); }
    catch { try { at = (await stat(dir)).mtime.toISOString(); } catch { /* ignore */ } }
    return { name: e.name, words: LOCK_WORDS[e.name] || e.name, holder, at };
  }));
  return { available: true, list };
}

async function collectDefects() {
  const r = await readJsonConfig('defects');
  const list = r.ok ? asList(r.value) : null;
  noteSource('defects', !!list, r.reason || 'config/defects.json is not a list');
  if (!list) return { available: false, reason: r.reason || 'config/defects.json is not a list', list: [] };
  const order = { 'being fixed': 0, open: 1, fixed: 2 };
  const items = list.filter((x) => x && x.what).map((x, i) => ({
    what: String(x.what), kinds: (Array.isArray(x.kind) ? x.kind : [x.kind || 'broken feature']).map(String),
    foundBy: x.foundBy || null, fixedBy: x.fixedBy ?? 'not yet assigned', note: x.note || null,
    state: String(x.state || 'open').toLowerCase(), order: i,
  }));
  items.sort((a, b) => (order[a.state] ?? 1) - (order[b.state] ?? 1) || a.order - b.order);
  return { available: true, list: items };
}

async function collectUsage() {
  // config/usage.json: a LIST of readings { weeklyPercent, enteredAt }, newest shown (a single object, or
  // { readings: [..] }, is read too). The percentage is the owner's weekly usage meter, typed in by hand.
  const r = await readJsonConfig('usage');
  const v = r.ok ? r.value : null;
  const raw = Array.isArray(v) ? v : (v && typeof v === 'object' ? (Array.isArray(v.readings) ? v.readings : Array.isArray(v.items) ? v.items : [v]) : []);
  const when = (x) => { const t = toDate(x).getTime(); return Number.isNaN(t) ? 0 : t; };
  const readings = raw
    .filter((x) => x && x.weeklyPercent != null && !Number.isNaN(Number(x.weeklyPercent)))
    .map((x) => ({ weeklyPercent: Number(x.weeklyPercent), enteredAt: x.enteredAt || null }))
    .sort((a, b) => when(a.enteredAt) - when(b.enteredAt));
  if (!readings.length) { noteSource('usage', false, 'not entered'); return { entered: false, readings: [] }; }
  noteSource('usage', true);
  const last = readings[readings.length - 1];
  return { entered: true, weeklyPercent: last.weeklyPercent, enteredAt: last.enteredAt, readings };
}

// tokens.json, written by tokens.mjs from the local session logs (numbers only).
async function collectTokens() {
  let t;
  try { t = JSON.parse(await readFile(path.join(DIR, 'tokens.json'), 'utf8')); }
  catch { noteSource('tokens', false, 'no token counts yet'); return { available: false, reason: 'no token counts yet: tokens.mjs has not run' }; }
  if (!t || t.error) { noteSource('tokens', false, t && t.error ? t.error : 'tokens.json is empty'); return { available: false, reason: t && t.error ? t.error : 'tokens.json is empty' }; }
  if (!t.week || !t.week.totals || !t.today) { noteSource('tokens', false, 'tokens.json is incomplete'); return { available: false, reason: 'tokens.json is incomplete' }; }
  noteSource('tokens', true);
  return { available: true, gen: t.gen, week: t.week, today: t.today, days: t.days, stats: t.stats ? { ms: t.stats.ms, bytesRead: t.stats.bytesRead, files: t.stats.files } : null };
}

// "This week": from the week-start day 00:00 in this computer's local time until now. Pull requests and commits come
// from git; tasks of plans merged this week from their plan files on the main checkout. Also the same three figures
// per day (days still to come are null), with a check that each daily series adds up to its weekly total (the chart
// is "not available" otherwise).
async function collectWeek() {
  const start = weekStart(T0, WEEK_START_DAY);
  const end = new Date(start); end.setDate(start.getDate() + 6);
  const base = { start: start.toISOString(), end: localDayKey(end) };
  if (NO_COMMITS) { noteSource('this week', false, noHistory()); return { ...base, available: false, reason: noHistory() }; }
  const since = `--since=${start.toISOString()}`;
  const [mainLog, allLog] = await Promise.all([
    run('git', ['-C', REPO, 'log', MAIN_REF, since, '--format=%H%x1f%cI%x1f%s']),
    run('git', ['-C', REPO, 'log', '--all', since, '--format=%H%x1f%cI']),
  ]);
  if (!mainLog.ok) { const why = `git could not read the history of ${MAIN_NAME} (${mainLog.reason})`; noteSource('this week', false, why); return { ...base, available: false, reason: why }; }
  noteSource('this week', true);
  const SEP = String.fromCharCode(31);
  const todayKey = localDayKey(T0);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    days.push({
      key: localDayKey(d),
      name: `${d.toLocaleDateString('en-GB', { weekday: 'short' })} ${d.getDate()}`,
      short: d.toLocaleDateString('en-GB', { weekday: 'narrow' }),
      full: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }),
      isToday: localDayKey(d) === todayKey,
      future: d.getTime() > T0,
    });
  }
  const keys = days.map((d) => d.key);
  const blank = () => days.map((d) => (d.future ? null : 0));
  const daily = { days, prs: blank(), commits: blank(), tasks: blank() };
  let outside = 0;
  const bump = (arr, iso, n = 1) => { const i = keys.indexOf(localDayKey(iso)); if (i < 0 || days[i].future) { outside += n; return; } arr[i] += n; };

  const rows = mainLog.stdout.split(/\r?\n/).filter(Boolean).map((l) => { const [hash, date, ...rest] = l.split(SEP); return { hash, date, subject: rest.join(SEP) }; });
  const prRows = rows.filter((r) => isPrMerge(r.subject));
  for (const r of prRows) bump(daily.prs, r.date);

  // Plans merged this week (newest merge first). A plan merged twice counts once, on its later day. A plan that
  // landed in several pull requests (mergePartPattern) counts once, on the day of its last part, and only when its
  // plan file in the main checkout says DONE: the same file, chosen the same way (choosePlanFile), that the rest of the
  // page reads for a plan's status (a part of a plan still in work does not count).
  const byCommit = await planFilesByCommit([since]);
  const planDay = new Map();
  for (const r of rows) if (!isPartMerge(r.subject)) for (const n of plansOfCommit(r.hash, r.subject, byCommit)) if (!planDay.has(n)) planDay.set(n, r.date);
  const doneOnMain = new Map();
  for (const r of rows) {
    if (!isPartMerge(r.subject)) continue;
    for (const n of plansOfCommit(r.hash, r.subject, byCommit)) {
      if (planDay.has(n)) continue;
      if (!doneOnMain.has(n)) {
        const pick = await choosePlanFile(await planFilesIn(plansDirOf(REPO), n));
        doneOnMain.set(n, !!pick && pick.word === 'DONE');
      }
      if (doneOnMain.get(n)) planDay.set(n, r.date);
    }
  }
  const mergedPlans = [...planDay.keys()];
  let mergedTasks = 0; const notCounted = []; const perPlan = [];
  const dir = plansDirOf(REPO);
  for (const n of mergedPlans) {
    const files = await planFilesIn(dir, n);
    let t = null;
    for (const f of files || []) { try { const x = tasksOf(await readFile(f, 'utf8')); if (x) { t = x; break; } } catch { /* next */ } }
    if (t) { mergedTasks += t.done; perPlan.push({ plan: n, done: t.done, day: localDayKey(planDay.get(n)) }); bump(daily.tasks, planDay.get(n), t.done); }
    else notCounted.push(n);
  }

  let commitsAll = null, allReason = null;
  if (allLog.ok) {
    const seen = new Map();
    for (const l of allLog.stdout.split(/\r?\n/)) { const [h, date] = l.trim().split(SEP); if (h && !seen.has(h)) seen.set(h, date); }
    commitsAll = seen.size;
    for (const date of seen.values()) bump(daily.commits, date);
  } else { allReason = allLog.reason; daily.commits = null; }

  // The three daily series must add up to the weekly totals shown in the row above the chart.
  const sum = (a) => (a || []).reduce((x, y) => x + (y || 0), 0);
  const problems = [];
  if (outside) problems.push(`${outside} counted outside this week's past days`);
  if (sum(daily.prs) !== prRows.length) problems.push('pull requests');
  if (commitsAll == null) problems.push(`commits on all branches are not available (${allReason})`);
  else if (sum(daily.commits) !== commitsAll) problems.push('commits');
  if (sum(daily.tasks) !== mergedTasks) problems.push('tasks');
  daily.ok = problems.length === 0;
  daily.reason = daily.ok ? '' : `the daily figures do not add up to the week's totals (${problems.join('; ')})`;

  // Lines changed on the default branch this week: one comparison of its last commit before the week's start with
  // its newest commit (what the week's merges added and removed in the end, not every intermediate edit).
  let lines = { available: false, reason: 'not computed' };
  const baseRev = await run('git', ['-C', REPO, 'rev-list', '-1', `--before=${start.toISOString()}`, MAIN_REF]);
  const baseSha = baseRev.ok ? baseRev.stdout.trim() : '';
  if (!baseSha) lines = { available: false, reason: baseRev.ok ? `no commit on ${MAIN_NAME} before this week` : baseRev.reason };
  else {
    const st = await run('git', ['-C', REPO, 'diff', '--shortstat', baseSha, MAIN_REF]);
    if (!st.ok) lines = { available: false, reason: st.reason };
    else {
      const num = (re) => { const m = st.stdout.match(re); return m ? Number(m[1]) : 0; };
      const added = num(/(\d+) insertions?\(\+\)/), removed = num(/(\d+) deletions?\(-\)/), files = num(/(\d+) files? changed/);
      lines = { available: true, added, removed, total: added + removed, files, base: baseSha.slice(0, 8) };
    }
  }

  return { ...base, available: true, prsMerged: prRows.length, commitsMain: rows.length, commitsAll, allReason, mergedPlans, mergedTasks, perPlan, notCounted, daily, lines };
}

async function collectSummary() {
  // summary.json, written by summarize.mjs: { now: [..], next: [..], needsYou: [..], factsHash, generatedAt, model }.
  // When there is none, the reason is worked out here so the panel can say why.
  let j = null;
  try { j = JSON.parse(await readFile(path.join(DIR, 'summary.json'), 'utf8')); } catch { /* none yet */ }
  const list = (v) => (Array.isArray(v) ? v : (v == null || v === '' ? [] : [v])).map((x) => String(x ?? '').trim()).filter(Boolean).slice(0, 8);
  if (j && typeof j === 'object') {
    const now = list(j.now), next = list(j.next), needsYou = list(j.needsYou ?? j.you);
    if (now.length || next.length || needsYou.length) return { available: true, now, next, needsYou, generatedAt: j.generatedAt || null, model: j.model || null, factsHash: j.factsHash || j.basedOnHash || null };
  }
  let reason;
  if (!modelIsSet(SETTINGS.summaryModel)) reason = 'no summary model is set (summaryModel in config/settings.json)';
  else if (!resolveClaude()) reason = 'the Claude Code CLI was not found on this computer';
  else reason = `no summary yet: summarize.mjs has not written one (it runs every ${SETTINGS.summaryEveryMinutes} minutes while the loop runs, and only when the facts changed)`;
  noteSource('summary', false, reason);
  return { available: false, reason };
}

// ---------------------------------------------------------------- rendering

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function dur(ms) {
  if (!(ms >= 0)) ms = 0;
  const s = Math.floor(ms / 1000); if (s < 60) return `${s} seconds`;
  const m = Math.floor(s / 60); if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60); if (h < 48) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} days`;
}
const fmtTime = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }); };
// A bare date ("2026-01-12") is a calendar day, not UTC midnight: build it in local time.
const toDate = (v) => { const m = typeof v === 'string' && v.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(v); };
const fmtDay = (iso) => { const d = toDate(iso); return Number.isNaN(d.getTime()) ? String(iso || '') : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
function fmtWhen(iso) { const t = Date.parse(iso); if (Number.isNaN(t)) return ''; return localDayKey(t) === localDayKey(T0) ? fmtTime(iso) : `${fmtDay(iso)} ${fmtTime(iso)}`; }
function ago(iso, { prefix = '', suffix = ' ago' } = {}) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  return `<span class="ago" data-since="${esc(new Date(t).toISOString())}" data-prefix="${esc(prefix)}" data-suffix="${esc(suffix)}">${esc(prefix + dur(T0 - t) + suffix)}</span>`;
}
const badge = (text, kind = 'idle') => `<span class="badge b-${kind}">${esc(text)}</span>`;
function panel(id, title, inner, { available = true, reason = '', sub = '' } = {}) {
  return `<section id="${id}" class="panel"><h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${available ? inner : `<p class="na">${badge('not available')} ${esc(reason)}</p>`}</section>`;
}
// A link only for an https:// address; anything else (javascript:, data:, a local path) is shown as plain text.
const safeUrl = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : null);
const link = (u, text) => { const h = safeUrl(u); return h ? `<a href="${esc(h)}">${text}</a>` : text; };
const planChip = (n) => (n == null ? '' : `<span class="pnum">Plan ${esc(n)}</span>`);

function renderSummary(s, currentHash) {
  if (!s.available) return panel('summary', 'In plain words', '', { available: false, reason: s.reason || 'no summary yet' });
  const fresh = s.factsHash && s.factsHash === currentHash;
  const sub = `Written by a small AI model${s.model ? ` (${esc(s.model)})` : ''}${s.generatedAt ? ` at ${esc(fmtWhen(s.generatedAt))} (${ago(s.generatedAt)})` : ''} from the facts on this page. If it disagrees with the panels below, the panels win.${fresh ? '' : ` <b>The facts have changed since it was written;</b> a new one is written within ${esc(SETTINGS.summaryEveryMinutes)} minutes while the loop runs.`}`;
  const ul = (items) => (items.length ? `<ul class="bullets">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="empty">Nothing to report.</p>');
  return panel('summary', 'In plain words', `<div class="sumgrid"><div><h3>Happening now</h3>${ul(s.now)}</div><div><h3>Next</h3>${ul(s.next)}</div><div><h3>Needs you</h3>${ul(s.needsYou)}</div></div>`, { sub });
}

// The "at a glance" strip: computed from what collect already read (no model).
function computeStrip(data) {
  const a = data.active || {};
  if (!a.available) return { available: false, reason: a.reason || 'config/active.json could not be read' };
  const parkedAll = (a.plans || []).filter((p) => p.stage === PARKED_STAGE);
  // The "By stage" rows show this week only (the week-start day 00:00 local, as collectWeek): plans set aside this week and
  // plans merged this week. Every set-aside plan, whatever its week, stays listed under "In flight".
  const wk = data.week || {};
  const weekStartMs = (() => { const t = Date.parse(wk.start); if (!Number.isNaN(t)) return t; return weekStart(T0, WEEK_START_DAY).getTime(); })();
  const parked = parkedAll.filter((p) => { const t = Date.parse(p.stageSince); return !Number.isNaN(t) && t >= weekStartMs; });
  const mergedWeek = wk.available && Array.isArray(wk.mergedPlans) ? [...wk.mergedPlans].sort((x, y) => x - y) : null;
  const plans = (a.plans || []).filter((p) => p.stage !== 'merged' && p.stage !== PARKED_STAGE);
  const waveCounts = new Map();
  for (const p of plans) waveCounts.set(String(p.wave), (waveCounts.get(String(p.wave)) || 0) + 1);
  const waveOrder = (data.waves?.list || []).map((w) => w.id);
  const waves = [...waveCounts.entries()]
    .sort((x, y) => { const ix = waveOrder.indexOf(x[0]), iy = waveOrder.indexOf(y[0]); return (ix < 0 ? 999 : ix) - (iy < 0 ? 999 : iy) || x[0].localeCompare(y[0]); })
    .map(([wave, count]) => ({ wave, count }));
  let done = 0, total = 0; const notCounted = [];
  for (const p of plans) { if (p.tasks) { done += p.tasks.done; total += p.tasks.total; } else notCounted.push(p.plan); }
  const byStage = STAGES.map((s) => ({ stage: s, plans: plans.filter((p) => p.stage === s).map((p) => p.plan) })).filter((x) => x.plans.length);
  const other = plans.filter((p) => p.stageIndex < 0);
  if (other.length) byStage.push({ stage: 'other', plans: other.map((p) => p.plan) });
  // The whole programme: every plan of every wave, plus numbered plans on the cards that no wave lists.
  const all = new Map();
  for (const w of data.waves?.list || []) for (const p of w.plans || []) if (!all.has(p.plan)) all.set(p.plan, { done: p.state === 'done', tasks: p.tasks || null });
  for (const p of data.waves?.others || []) if (!all.has(p.plan)) all.set(p.plan, { done: p.state === 'done', tasks: p.tasks || null });
  const programme = { plansDone: 0, plansTotal: all.size, tasksDone: 0, tasksTotal: 0, noTasks: 0, available: !!data.waves?.available };
  for (const v of all.values()) {
    if (v.done) programme.plansDone++;
    if (v.tasks) { programme.tasksDone += v.tasks.done; programme.tasksTotal += v.done ? v.tasks.done : v.tasks.total; } else programme.noTasks++;
  }
  programme.plansPct = programme.plansTotal ? Math.round((100 * programme.plansDone) / programme.plansTotal) : 0;
  programme.tasksPct = programme.tasksTotal ? Math.round((100 * programme.tasksDone) / programme.tasksTotal) : 0;
  const n = data.needsYou || {};
  const items = n.available ? n.items : [];
  const nowMs = Date.parse(data.generatedAt);
  const waitingNow = items.filter((x) => { const t = Date.parse(x.since); return !Number.isNaN(t) && t <= nowMs; }).length;
  return {
    available: true, programme, history: data.history || null, codebase: data.codebase || null, plans: plans.length, waves, done, total, pct: total ? Math.round((100 * done) / total) : 0, notCounted, byStage, parked: parked.map((p) => p.plan), parkedEarlier: parkedAll.length - parked.length, mergedWeek, otherPrsWeek: wk.available && mergedWeek ? Math.max(0, (wk.prsMerged || 0) - mergedWeek.length) : null,
    waiting: n.available ? items.length : null, waitingNow, comingUp: n.available ? items.length - waitingNow : null,
  };
}

const statCell = (label, inner) => `<div class="stat"><div class="stat-label">${esc(label)}</div>${inner}</div>`;
const fmtNum = (n) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('en-GB'));
// Short form for large counts: 1,234 -> 1.2 K, 412,345,678 -> 412 M, 16,129,483,168 -> 16.1 B.
function shortN(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  const x = Number(n), a = Math.abs(x);
  const f = (v, u) => { const s = v >= 100 ? String(Math.round(v)) : v.toFixed(1); return `${s.endsWith('.0') ? s.slice(0, -2) : s} ${u}`; };
  if (a >= 1e9) return f(x / 1e9, 'B');
  if (a >= 1e6) return f(x / 1e6, 'M');
  if (a >= 1e3) return f(x / 1e3, 'K');
  return String(x);
}

function renderStrip(st, wk, tk) {
  const week = renderWeek(wk, tk);
  if (!st || !st.available) return `<section id="at-a-glance" class="panel"><h2>At a glance</h2><p class="na">${badge('not available')} ${esc(st ? st.reason : 'not computed')}</p>${week}</section>`;
  const waves = st.waves.length ? st.waves.map((w) => `wave ${esc(w.wave)}: ${w.count}`).join(' · ') : 'none';
  const plans = statCell('Plans being worked on now', `<div class="stat-num">${st.plans}</div><div class="small muted">${waves}</div>`);
  const pg = st.programme, hs = st.history;
  const pair = (o, plansNote, tasksNote) => statCell('Plans completed', `<div class="stat-num">${fmtNum(o.plansDone)} <span class="stat-of">of ${fmtNum(o.plansTotal)}</span> <span class="stat-of">(${o.plansPct} %)</span></div>
    <div class="bar thin" role="img" aria-label="${o.plansDone} of ${o.plansTotal} plans completed"><span class="seg-done" style="width:${o.plansPct}%"></span></div>
    <div class="small muted">${plansNote}</div>`) + statCell('Tasks completed', `<div class="stat-num">${fmtNum(o.tasksDone)} <span class="stat-of">of ${fmtNum(o.tasksTotal)}</span> <span class="stat-of">(${o.tasksPct} %)</span></div>
    <div class="bar thin" role="img" aria-label="${o.tasksDone} of ${o.tasksTotal} tasks completed"><span class="seg-done" style="width:${o.tasksPct}%"></span></div>
    <div class="small muted">${tasksNote}</div>`);
  const group = (title, cols, inner) => `<div class="strip-group"><h4 class="strip-h">${esc(title)}</h4><div class="strip strip-${cols}">${inner}</div></div>`;
  const remaining = !pg || !pg.available ? '' : group('Remaining', 2, pair(pg,
    `${fmtNum(pg.plansTotal - pg.plansDone)} plans left · the current programme, every wave`,
    `${fmtNum(pg.tasksTotal - pg.tasksDone)} tasks left${pg.noTasks ? ` · ${pg.noTasks} plan${pg.noTasks === 1 ? '' : 's'} not yet broken into tasks` : ''}`));
  const allTime = !hs || !hs.available ? '' : group('All time, history included', 2, pair(hs,
    `every plan document: numbered plans`,
    `${hs.legacyTasks ? `includes ${fmtNum(hs.legacyTasks)} checklist tasks of the older plans · ` : ''}${hs.superseded} superseded plans are not counted`));
  const tasks = statCell('Tasks done, plans in work', `<div class="stat-num">${st.done} <span class="stat-of">of ${st.total}</span> <span class="stat-of">(${st.pct} %)</span></div>
    <div class="bar thin" role="img" aria-label="${st.done} of ${st.total} tasks done"><span class="seg-done" style="width:${st.pct}%"></span></div>
    ${st.notCounted.length ? `<div class="small muted">not counted: ${st.notCounted.map((x) => esc(x)).join(', ')}</div>` : ''}`);
  const waiting = statCell('Waiting on you', st.waiting == null
    ? `<div class="small">${badge('not available')}</div>`
    : `<div class="stat-num"><a href="#needs-you">${st.waiting}</a></div><div class="small muted">${st.waitingNow} waiting now · ${st.comingUp} coming up · <a href="#needs-you">see below</a></div>`);
  const ln = st.codebase;
  const countOf = (n, one, many) => `${fmtNum(n)} ${Number(n) === 1 ? one : many}`;
  const pctOf = (n, t) => (t ? Math.round((100 * n) / t) : 0);
  // The count is made once per commit (cached): uncommitted edits made after that first count are not followed.
  const where = ln && ln.available ? `tracked files${ln.branch && ln.branch !== 'HEAD' ? ` on ${esc(ln.branch)}` : ''}, as on disk at the first count after commit ${esc(String(ln.commit || '').slice(0, 8))}` : '';
  const lnNotes = ln && Array.isArray(ln.notes) && ln.notes.length ? ln.notes.map((x) => `<div class="small">${badge('check')} ${esc(x)}</div>`).join('') : '';
  const skippedN = ln && ln.available && ln.skipped ? (ln.skipped.binary || 0) + (ln.skipped.large || 0) + (ln.skipped.unreadable || 0) + (ln.skipped.link || 0) : 0;
  const codebase = !ln ? '' : group('Codebase', 1, statCell('Lines in total', !ln.available
    ? `<div class="small">${badge('not available')} ${esc(ln.reason)}</div>${lnNotes}`
    : !ln.total
      ? `<div class="stat-num">0</div><div class="small muted">no code or document files are tracked (${where})</div>${lnNotes}`
      : `<div class="stat-num">${fmtNum(ln.total)}</div>
    <div class="bar thin" role="img" aria-label="${ln.code} lines of code and ${ln.docs} lines in documents"><span class="seg-done" style="width:${pctOf(ln.code, ln.total)}%"></span></div>
    <div class="small"><strong>${fmtNum(ln.code)}</strong> code <span class="muted">(${pctOf(ln.code, ln.total)} %, ${countOf(ln.codeFiles, 'file', 'files')}${ln.tests ? `; ${fmtNum(ln.tests)} of them in tests` : ''})</span></div>
    <div class="small"><strong>${fmtNum(ln.docs)}</strong> documents <span class="muted">(${pctOf(ln.docs, ln.total)} %, ${countOf(ln.docFiles, 'file', 'files')})</span></div>
    <div class="small muted">${where} · lock files, data, records and fixtures not counted${skippedN ? ` · ${fmtNum(skippedN)} link, binary, very large or unreadable file${skippedN === 1 ? '' : 's'} skipped` : ''}</div>${lnNotes}`));
  const lrow = (label, n, of, extra = '', cls = '') => `<tr class="${cls}"><td>${esc(label)}</td><td class="n">${fmtNum(n)}</td><td class="n muted">${extra}</td><td class="b"><div class="bar thin" aria-hidden="true"><span class="seg-done" style="width:${Math.min(100, pctOf(n, of))}%"></span></div></td></tr>`;
  const has = ln && ln.available && ln.total > 0;
  const nonTest = has ? ln.code - ln.tests : 0;
  const codeRows = has && Array.isArray(ln.codeBy) ? ln.codeBy.filter((g) => g.rows && g.rows.length) : [];
  const maxCode = Math.max(1, ...codeRows.flatMap((g) => g.rows.map((r) => r.code)));
  const codeBox = !has ? '' : statCell('Code without tests, by part', !codeRows.length ? '<div class="small muted">none: no code files are tracked</div>' : `<div class="stat-num">${fmtNum(nonTest)} <span class="stat-of">${Number(nonTest) === 1 ? 'line' : 'lines'}</span></div>
    <div class="small muted">plus ${countOf(ln.tests, 'line', 'lines')} of tests, shown per part in the grey column</div>
    <table class="lines-t"><thead><tr><th>Part</th><th class="n">Code</th><th class="n">Tests</th><th></th></tr></thead><tbody>${codeRows.map((g) => `${lrow(g.group, g.code, nonTest, fmtNum(g.tests), 'lines-g')}${g.rows.map((r) => lrow(r.label, r.code, maxCode, r.tests ? fmtNum(r.tests) : '—')).join('')}`).join('')}</tbody></table>
    <div class="small muted">Bars: a group against all code without tests; a part against the largest part. Generated code and migrations are listed on their own.</div>`);
  const docRows = has && Array.isArray(ln.docsBy) ? ln.docsBy : [];
  const maxDoc = Math.max(1, ...docRows.map((r) => r.lines));
  const docBox = !has ? '' : statCell('Documents, by kind', !docRows.length ? '<div class="small muted">none: no document files are tracked</div>' : `<div class="stat-num">${fmtNum(ln.docs)} <span class="stat-of">${Number(ln.docs) === 1 ? 'line' : 'lines'}</span></div>
    <div class="small muted">the grey column is the number of files</div>
    <table class="lines-t"><thead><tr><th>Kind</th><th class="n">Lines</th><th class="n">Files</th><th></th></tr></thead><tbody>${docRows.map((r) => lrow(r.label, r.lines, maxDoc, fmtNum(r.files))).join('')}</tbody></table>`);
  const byPart = has ? `<div class="strip-group strip-wide"><h4 class="strip-h">Codebase, by part</h4><div class="strip strip-2">${codeBox}${docBox}</div></div>` : '';
  // Four headed groups sit in two rows (3fr 2fr): eight boxes on one line broke numbers mid-digit.
  return `<section id="at-a-glance" class="panel"><h2>At a glance</h2><div class="week-h"><h3>Right now</h3></div><div class="strip-groups${codebase ? ' strip-groups-4' : ''}">${group('In work now', 3, `${plans}${tasks}${waiting}`)}${remaining}${allTime}${codebase}${byPart}</div>${renderStageRow(st)}${week}</section>`;
}

// One horizontal line of stage chips, every stage in order (empty stages dimmed and labelled 0). On a narrow
// screen the line scrolls sideways inside its own container; the chips never wrap.
function renderStageRow(st) {
  const by = new Map(st.byStage.map((s) => [s.stage, s.plans]));
  const list = STAGES.filter((s) => s !== 'merged').map((s) => ({ stage: s, plans: by.get(s) || [] }));
  if (by.has('other')) list.push({ stage: 'other', plans: by.get('other') });
  const items = list.map((s, i) => `${i ? '<li class="sarrow" aria-hidden="true">→</li>' : ''}<li class="schip${s.plans.length ? '' : ' schip-zero'}" title="${esc(`${s.stage}: ${s.plans.length}${s.plans.length ? ` (${s.plans.join(', ')})` : ''}`)}"><b>${esc(s.stage)} <span class="schip-n">${s.plans.length}</span></b><span class="schip-plans">${s.plans.length ? s.plans.map((x) => esc(x)).join(', ') : '—'}</span></li>`).join('');
  const parked = st.parked || [];
  const earlier = st.parkedEarlier || 0;
  const below = (cls, label, plans, words) => `<div class="stagebranch" role="group" aria-label="${esc(label)}"><span class="schip ${cls}${plans && plans.length ? '' : ' schip-zero'}" title="${esc(`${label}: ${plans ? plans.length : 'not available'}${plans && plans.length ? ` (${plans.join(', ')})` : ''}`)}"><b>${esc(label)} <span class="schip-n">${plans ? plans.length : '—'}</span></b><span class="schip-plans">${plans && plans.length ? plans.map((x) => esc(x)).join(', ') : '—'}</span></span><span class="small muted">${words}</span></div>`;
  const otherPrs = st.otherPrsWeek || 0;
  const mergedRow = below('schip-merged', 'plans merged this week', st.mergedWeek,
    st.mergedWeek ? `the code is on ${esc(MAIN_NAME)}; ${weekWords()}.${otherPrs ? ` ${otherPrs} more pull request${otherPrs === 1 ? '' : 's'} merged this week ${otherPrs === 1 ? 'was' : 'were'} not a plan merge (record corrections and housekeeping), so <a href="#weekchart">This week</a> counts ${st.mergedWeek.length + otherPrs} pull requests.` : ''}` : `${badge('not available')} the week's merges could not be read from git.`);
  const parkedRow = below('schip-parked', `${PARKED_STAGE} this week`, parked,
    `drafted this week, then set aside until their turn in the work order. Not counted in the plans or tasks above.${earlier ? ` ${earlier} set aside in earlier weeks ${earlier === 1 ? 'is' : 'are'} listed under <a href="#in-flight">In flight</a>.` : ''}`);
  const branch = mergedRow + parkedRow;
  const infoRows = STAGE_INFO.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(r.what)}</td><td>${esc(r.who)}</td><td>${esc(r.times)}</td></tr>`).join('');
  const info = `<details class="stageinfo"><summary aria-label="What happens at each stage" title="What happens at each stage"><span class="ibtn" aria-hidden="true">i</span><span class="small">what happens at each stage</span></summary><div class="tablewrap"><table class="infotable"><thead><tr><th scope="col">Stage</th><th scope="col">What happens</th><th scope="col">Who does it</th><th scope="col">How many times</th></tr></thead><tbody>${infoRows}</tbody></table></div><p class="sub">The orchestrator (the main session) writes each agent's brief, checks its result, and merges.${modelIsSet(SETTINGS.summaryModel) ? ` The plain-words summary on this page is written by a small model (${esc(scrub(SETTINGS.summaryModel))}) at most every ${esc(SETTINGS.summaryEveryMinutes)} minutes, only when the facts changed.` : ''} The stages and their descriptions come from config/settings.json.</p></details>`;
  return `<div class="week-h"><h3>By stage</h3><span class="small muted">left to right, from first draft to ready; merged and set-aside plans are in the two rows below</span></div>${info}<div class="stagerow-wrap" role="region" aria-label="Plans by stage, in order" tabindex="0"><ol class="stagerow">${items}</ol></div>${branch}`;
}

// Adds the in-flight part of "tasks completed this week" (ticked tasks of the plans in flight, leaving out any
// plan already counted as merged this week) and joins the per-day token totals onto the week's daily figures.
function finishWeek(data) {
  const w = data.week;
  if (!w || !w.available) return w;
  const merged = new Set(w.mergedPlans);
  const inflight = (data.active?.plans || []).filter((p) => p.stage !== 'merged' && p.stage !== PARKED_STAGE && !merged.has(p.plan));
  let inFlightTasks = 0; const inFlightNotCounted = [];
  for (const p of inflight) { if (p.tasks) inFlightTasks += p.tasks.done; else inFlightNotCounted.push(p.plan); }
  const tk = data.tokens;
  let tokensAll = null;
  if (tk && tk.available && w.daily && w.daily.ok && tk.week.start === localDayKey(w.start)) {
    const byDay = new Map(tk.week.days.map((d) => [d.day, d.all]));
    w.daily.tokens = w.daily.days.map((d) => (d.future ? null : (byDay.has(d.key) ? byDay.get(d.key) : 0)));
    tokensAll = tk.week.totals.all;
  }
  return { ...w, inFlightTasks, inFlightNotCounted, tasksTotal: w.mergedTasks + inFlightTasks, activeAvailable: !!data.active?.available, tokensAll };
}

function tokensCell(tk) {
  if (!tk || !tk.available) return `<div class="small">${badge('not available')} ${esc(tk ? tk.reason : 'not computed')}</div>`;
  const t = tk.week.totals;
  const pct = (x) => (t.all ? Math.round((100 * x) / t.all) : 0);
  return `<div class="stat-num" title="${esc(fmtNum(t.all))}">${esc(shortN(t.all))}</div>
    <div class="small muted">${esc(fmtNum(t.all))} in all (fresh: ${esc(shortN(t.fresh))})</div>
    <div class="small muted">today: ${esc(shortN(tk.today.all))} · main session: ${pct(tk.week.main.all)} % · agents: ${pct(tk.week.agents.all)} %</div>`;
}

function renderWeek(w, tk) {
  if (!w) return '';
  const head = `<div class="week-h"><h3>This week</h3><span class="small muted">${esc(fmtDay(w.start))} – ${esc(fmtDay(w.end))} (${weekWords()}, from 00:00, this computer's time; weekStartDay in config/settings.json)</span></div>`;
  if (!w.available) return `${head}<p class="na">${badge('not available')} ${esc(w.reason)}</p>`;
  const prs = statCell('Pull requests merged', `<div class="stat-num">${w.prsMerged}</div><div class="small muted">merged into ${esc(MAIN_NAME)}, one per pull request</div>`);
  const commits = statCell('Commits', w.commitsAll == null
    ? `<div class="small">${badge('not available')} ${esc(w.allReason)}</div><div class="small muted">on ${esc(MAIN_NAME)}: ${w.commitsMain}</div>`
    : `<div class="stat-num">${w.commitsAll}</div><div class="small muted">on all branches · on ${esc(MAIN_NAME)}: ${w.commitsMain}</div>`);
  const missing = [
    w.notCounted.length ? `plan file not found on the main checkout: ${w.notCounted.join(', ')}` : '',
    (w.inFlightNotCounted || []).length ? `not counted: ${w.inFlightNotCounted.join(', ')}` : '',
  ].filter(Boolean).join(' · ');
  const tasks = statCell('Tasks completed', `<div class="stat-num">${w.tasksTotal ?? w.mergedTasks}</div><div class="small muted">merged plans: ${w.mergedTasks} · in flight: ${w.inFlightTasks ?? 'not available'}</div>${missing ? `<div class="small muted">${esc(missing)}</div>` : ''}`);
  const ln = w.lines;
  const linesCell = statCell('Lines changed', !ln || !ln.available
    ? `<div class="small">${badge('not available')} ${esc(ln ? ln.reason : 'not computed')}</div>`
    : `<div class="stat-num" title="${esc(fmtNum(ln.total))}">${esc(shortN(ln.total))}</div><div class="small muted">added: ${esc(fmtNum(ln.added))} · removed: ${esc(fmtNum(ln.removed))}</div><div class="small muted">in ${esc(fmtNum(ln.files))} files, merged into ${esc(MAIN_NAME)}</div>`);
  const tokens = statCell('Tokens', tokensCell(tk));
  const note = `<p class="small muted">Plans merged this week: ${w.mergedPlans.length ? w.mergedPlans.map((n) => esc(n)).join(', ') : 'none'}. The in-flight part counts every ticked task of the plans in flight, including tasks ticked before this week: a plan file does not record when a task was ticked. Lines changed compares ${esc(MAIN_NAME)} at the start of the week with ${esc(MAIN_NAME)} now: every kind of file (code, tests, documents, generated files), counted once however many edits it took.</p>`;
  return `${head}<div class="strip strip-5">${prs}${commits}${tasks}${linesCell}${tokens}</div>${renderWeekChart(w, tk)}${note}`;
}

// The per-day chart: a segmented control (real buttons) picks one metric; the page script draws that series as
// one SVG line chart from the inlined data and remembers the choice per viewer. This function writes the control,
// the chart frame, the notes and the table of every series (so nothing is hidden behind the selector).
function renderWeekChart(w, tk) {
  const dd = w.daily;
  const head = '<div class="week-h"><h3>This week by day</h3></div>';
  if (!dd || !dd.ok) return `${head}<p class="na">${badge('not available')} The chart: ${esc(dd ? dd.reason : 'no daily figures were gathered')}</p>`;
  const hasTok = Array.isArray(dd.tokens);
  const cell = (v, d) => (d.future ? '—' : esc(fmtNum(v)));
  const rows = dd.days.map((d, i) => `<tr><th scope="row">${esc(d.full)}${d.isToday ? ' (today)' : ''}</th><td>${cell(dd.prs[i], d)}</td><td>${cell(dd.commits[i], d)}</td><td>${cell(dd.tasks[i], d)}</td>${hasTok ? `<td>${cell(dd.tokens[i], d)}</td>` : ''}</tr>`).join('');
  const total = `<tr class="tot"><th scope="row">Week</th><td>${esc(fmtNum(w.prsMerged))}</td><td>${esc(fmtNum(w.commitsAll))}</td><td>${esc(fmtNum(w.mergedTasks))}</td>${hasTok ? `<td>${esc(fmtNum(w.tokensAll))}</td>` : ''}</tr>`;
  return `${head}<div id="weekmetric" class="segmented" role="group" aria-label="Metric shown in the chart">
      <button type="button" data-metric="prs" aria-pressed="true">Pull requests</button><button type="button" data-metric="commits" aria-pressed="false">Commits</button><button type="button" data-metric="tasks" aria-pressed="false">Tasks</button>${hasTok ? '<button type="button" data-metric="tokens" aria-pressed="false">Tokens</button>' : ''}
    </div>
    <p id="weekchart-title" class="chart-title" aria-live="polite">Pull requests merged this week: ${esc(fmtNum(w.prsMerged))}</p>
    <div id="weekchart" class="weekchart"></div>
    <p id="weekchart-note" class="small muted" hidden>Tasks are drawn on the day their plan merged (a plan merged twice this week counts on the later day). Only merged plans are drawn: the ${esc(w.inFlightTasks ?? 0)} tasks ticked in plans still in flight have no date.</p>
    ${hasTok ? '<p id="weekchart-note-tokens" class="small muted" hidden>Tokens here are all kinds added together: input + output + cache writes + cache reads (cache reads are most of it and far cheaper). Counted from the local session logs of this project on this machine; not the provider meter.</p>' : ''}
    <p class="small muted">Days still to come are left empty. Today is shaded.</p>
    <details class="nums"><summary>Show the numbers</summary><div class="tablewrap"><table class="numtable"><thead><tr><th scope="col">Day</th><th scope="col">Pull requests merged</th><th scope="col">Commits (all branches)</th><th scope="col">Tasks completed (plans merged that day)</th>${hasTok ? '<th scope="col">Tokens (all kinds)</th>' : ''}</tr></thead><tbody>${rows}${total}</tbody></table></div></details>`;
}

// The "Tokens" panel: this week by model family and by main session / agents, from tokens.json. Three views,
// chosen with a selector: token counts, what those counts would cost at pay-per-token list prices, and by job.
const fmtMoney = (x) => (x == null || Number.isNaN(Number(x)) ? '—' : `$${Number(x).toLocaleString('en-US', Number(x) < 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`);
const fmtMoneyExact = (x) => (x == null ? '—' : `$${Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
function renderTokenCost(w) {
  const c = w.cost;
  if (!c || !c.totals) return `<p class="na">${badge('not available')} Cost: no price list was read (config/prices.json).</p>`;
  const all = c.totals.total || 0;
  const pct = (x) => (all ? Math.round((1000 * x) / all) / 10 : 0);
  const money = (x) => `<td title="${esc(fmtMoneyExact(x))}">${esc(fmtMoney(x))}</td>`;
  const bar = (x) => `<td class="barcell"><span class="tbar" role="img" aria-label="${pct(x)} % of the total cost"><span class="seg-tok" style="width:${Math.min(100, pct(x))}%"></span></span> <span class="tpct">${pct(x)} %</span></td>`;
  const row = (name, v, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${esc(name)}</th>${money(v.fresh)}${money(v.read)}${money(v.total)}${bar(v.total)}</tr>`;
  const head = '<thead><tr><th scope="col"></th><th scope="col">Fresh tokens</th><th scope="col">Cache reads</th><th scope="col">Total</th><th scope="col">Share of cost</th></tr></thead>';
  const fams = Object.entries(c.families).filter(([, v]) => v.total > 0).sort((x, y) => y[1].total - x[1].total);
  const famTable = `<table class="tok"><caption>By model family</caption>${head}<tbody>${fams.map(([k, v]) => row(k, v)).join('')}${row('All', c.totals, 'tot')}</tbody></table>`;
  const splitTable = `<table class="tok"><caption>Main session and agents</caption>${head}<tbody>${row('Main session', c.main)}${row('Agents', c.agents)}${row('All', c.totals, 'tot')}</tbody></table>`;
  const num = (x) => `<td title="${esc(fmtNum(x))}">${esc(shortN(x))}</td>`;
  const kinds = [['Cache reads', w.totals.cacheRead, c.totals.read], ['Cache writes', w.totals.cacheWrite, c.totals.write], ['Output', w.totals.output, c.totals.output], ['Input (not cached)', w.totals.input, c.totals.input]];
  const kindTable = `<table class="tok"><caption>By kind of token</caption><thead><tr><th scope="col"></th><th scope="col">Tokens</th><th scope="col">Cost</th><th scope="col">Share of cost</th></tr></thead><tbody>${kinds.map(([n, t, d]) => `<tr><th scope="row">${esc(n)}</th>${num(t)}${money(d)}${bar(d)}</tr>`).join('')}<tr class="tot"><th scope="row">All</th>${num(w.totals.all)}${money(c.totals.total)}${bar(c.totals.total)}</tr></tbody></table>`;
  const rate = (x) => `<td>$${esc(String(x))}</td>`;
  const rates = Object.entries(c.rates || {}).filter(([k]) => c.families[k] && c.families[k].total > 0);
  const rateTable = rates.length ? `<details class="nums"><summary>Show the prices used</summary><div class="tablewrap"><table class="numtable"><thead><tr><th scope="col">Priced as</th><th scope="col">Input</th><th scope="col">Output</th><th scope="col">Cache write, 5 minutes</th><th scope="col">Cache write, 1 hour</th><th scope="col">Cache read</th></tr></thead><tbody>${rates.map(([, r]) => `<tr><th scope="row">${esc(r.pricedAs)}</th>${rate(r.input)}${rate(r.output)}${rate(r.write5m)}${rate(r.write1h)}${rate(r.read)}</tr>`).join('')}</tbody></table></div><p class="small muted">US dollars per million tokens${c.asOf ? `, price list of ${esc(c.asOf)}` : ''}.</p></details>` : '';
  const unpriced = c.unpriced && c.unpriced.length ? `<p class="small muted">Not priced (no price in the list): ${esc(c.unpriced.join(', '))}.</p>` : '';
  const note = '<p class="small muted">This is what the counts would cost at the pay-per-token list prices. It is not a bill: on a subscription plan nothing is charged per token, and the usage meter of the plan may weigh the kinds differently. A cache read is the conversation so far being read again on each step; a cache write is new material, or old material written again after a pause.</p>';
  return `<p class="chart-title">This week at list prices: ${esc(fmtMoney(c.totals.total))} — cache reads ${esc(fmtMoney(c.totals.read))} (${pct(c.totals.read)} %), fresh tokens ${esc(fmtMoney(c.totals.fresh))} (${pct(c.totals.fresh)} %)</p><div class="tablewrap">${kindTable}</div><div class="tablewrap">${famTable}</div><div class="tablewrap">${splitTable}</div>${rateTable}${unpriced}${note}`;
}
function renderTokens(tk) {
  const foot = '<p class="small muted">These are counts from the local Claude Code session logs of this project on this machine; they are not the provider meter.</p>';
  if (!tk || !tk.available) return panel('tokens', 'Tokens', foot, { available: false, reason: tk ? tk.reason : 'not computed' });
  const w = tk.week; const all = w.totals.all || 0;
  const pct = (x) => (all ? Math.round((1000 * x) / all) / 10 : 0);
  const num = (x) => `<td title="${esc(fmtNum(x))}">${esc(shortN(x))}</td>`;
  const row = (name, v, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${esc(name)}</th>${num(v.fresh)}${num(v.cacheRead)}${num(v.all)}<td class="barcell"><span class="tbar" role="img" aria-label="${pct(v.all)} % of all tokens"><span class="seg-tok" style="width:${Math.min(100, pct(v.all))}%"></span></span> <span class="tpct">${pct(v.all)} %</span></td></tr>`;
  const head = '<thead><tr><th scope="col"></th><th scope="col">Fresh tokens</th><th scope="col">Cache reads</th><th scope="col">Total</th><th scope="col">Share of total</th></tr></thead>';
  const fams = Object.entries(w.families).filter(([, v]) => v.all > 0).sort((a, b) => b[1].all - a[1].all);
  const famTable = `<table class="tok"><caption>By model family</caption>${head}<tbody>${fams.map(([k, v]) => row(k, v)).join('')}${row('All', w.totals, 'tot')}</tbody></table>`;
  const splitTable = `<table class="tok"><caption>Main session and agents</caption>${head}<tbody>${row('Main session', w.main)}${row('Agents', w.agents)}${row('All', w.totals, 'tot')}</tbody></table>`;
  const sub = `This week (${esc(fmtDay(w.start))} – ${esc(fmtDay(w.end))}), counted ${tk.gen ? `at ${esc(fmtWhen(new Date(tk.gen).toISOString()))}` : 'recently'}. Fresh = input + output + cache writes; cache reads are far cheaper per token and shown apart. Short forms: K thousand, M million, B billion; the exact number shows on hover.`;
  const tabs = '<div id="tokview" class="segmented" role="group" aria-label="What the Tokens section shows"><button type="button" data-view="count" aria-pressed="true">Token counts</button><button type="button" data-view="cost" aria-pressed="false">Cost at list prices</button><button type="button" data-view="job" aria-pressed="false">By job</button></div>';
  const counts = `<div data-tokview="count"><div class="tablewrap">${famTable}</div><div class="tablewrap">${splitTable}</div></div>`;
  const cost = `<div data-tokview="cost" hidden>${renderTokenCost(w)}</div>`;
  // "By job": which job along the pipeline used how many tokens this week (tokens.mjs reads each agent log's
  // role from the small meta file the CLI keeps beside it). Listed in pipeline order, not by size.
  const jobs = Array.isArray(w.jobs) ? w.jobs : null;
  const money = (x) => (x == null ? '<td>—</td>' : `<td title="${esc(fmtMoneyExact(x))}">${esc(fmtMoney(x))}</td>`);
  const jobRow = (j, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${esc(j.name)}</th><td>${j.logs == null ? '' : esc(fmtNum(j.logs))}</td>${num(j.fresh)}${num(j.cacheRead)}${num(j.all)}<td class="barcell"><span class="tbar" role="img" aria-label="${pct(j.all)} % of all tokens"><span class="seg-tok" style="width:${Math.min(100, pct(j.all))}%"></span></span> <span class="tpct">${pct(j.all)} %</span></td>${money(j.cost ? j.cost.total : null)}</tr>`;
  const top = jobs && jobs.length ? [...jobs].sort((a, b) => b.all - a.all)[0] : null;
  const jobView = jobs && jobs.length
    ? `<p class="chart-title">This week by job: the largest is ${esc(top.name)} with ${esc(shortN(top.all))} tokens (${pct(top.all)} %)</p><div class="tablewrap"><table class="tok"><caption>By job, in the order a plan meets them</caption><thead><tr><th scope="col">Job</th><th scope="col">Sessions or agents</th><th scope="col">Fresh tokens</th><th scope="col">Cache reads</th><th scope="col">Total</th><th scope="col">Share of total</th><th scope="col">At list prices</th></tr></thead><tbody>${jobs.map((j) => jobRow(j)).join('')}${jobRow({ name: 'All', logs: jobs.reduce((n, j) => n + (j.logs || 0), 0), fresh: w.totals.fresh, cacheRead: w.totals.cacheRead, all: w.totals.all, cost: w.cost && w.cost.totals ? w.cost.totals : null }, 'tot')}</tbody></table></div><p class="small muted">Each agent is counted under the role it was started in. The design, security and other reviewers of a plan's design review are told apart by the label the orchestrator gave them; an agent with no label is under "Other agents". "Sessions or agents" is how many separate runs had tokens this week. The price column is the same list-price estimate as the cost view, not a bill.</p>`
    : `<p class="na">${badge('not available')} The per-job figures are not in tokens.json yet (they appear after the next count).</p>`;
  const job = `<div data-tokview="job" hidden>${jobView}</div>`;
  return panel('tokens', 'Tokens', `${tabs}${counts}${cost}${job}${foot}`, { sub });
}

// Tokens (all kinds) between two moments, from the week's hourly sums (an hour counts in proportion).
function tokensBetween(hours, weekStartMs, a, b) {
  let sum = 0; const H = 3600000;
  for (let i = 0; i < hours.length; i++) {
    const v = hours[i]; if (!v) continue;
    const s = weekStartMs + i * H; const lo = Math.max(s, a), hi = Math.min(s + H, b);
    if (hi > lo) sum += (v * (hi - lo)) / H;
  }
  return sum;
}

// Rough estimate of the weekly usage percentage now: the slope between the last two readings of this week
// (at least 5 points apart, both with a time) in "all tokens", applied to the tokens since the last reading.
function usageEstimate(u, tk, weekStartIso) {
  if (!u || !u.entered || !tk || !tk.available || !Array.isArray(tk.week.hours)) return null;
  const ws = Date.parse(weekStartIso);
  if (Number.isNaN(ws) || tk.week.start !== localDayKey(ws)) return null;
  const rs = (u.readings || []).filter((r) => r.enteredAt && String(r.enteredAt).includes('T') && Date.parse(r.enteredAt) >= ws);
  if (rs.length < 2) return null;
  const a = rs[rs.length - 2], b = rs[rs.length - 1];
  if (Math.abs(b.weeklyPercent - a.weeklyPercent) < 5) return null;
  const ta = Date.parse(a.enteredAt), tb = Date.parse(b.enteredAt);
  const between = tokensBetween(tk.week.hours, ws, ta, tb);
  if (!(between > 0)) return null;
  const since = tokensBetween(tk.week.hours, ws, tb, tk.gen || T0);
  const est = b.weeklyPercent + ((b.weeklyPercent - a.weeklyPercent) / between) * since;
  return Number.isFinite(est) ? Math.max(0, Math.round(est)) : null;
}

function usageLine(u, tk, weekStartIso) {
  const tokens = tk && tk.available ? ` · ${esc(shortN(tk.week.totals.all))} tokens so far` : '';
  if (!u || !u.entered) return `Usage this week: not entered${tokens}`;
  const when = u.enteredAt ? (String(u.enteredAt).includes('T') ? `${fmtDay(u.enteredAt)} ${fmtTime(u.enteredAt)}` : fmtDay(u.enteredAt)) : 'at an unknown time';
  const est = usageEstimate(u, tk, weekStartIso);
  return `Usage this week: <b>${esc(u.weeklyPercent)} %</b> (entered ${esc(when)})${tokens}${est == null ? '' : ` · <span class="est">about ${est} % now (estimated from token counts since the last reading; rough)</span>`}`;
}

function renderNeedsYou(n) {
  if (!n.available) return panel('needs-you', 'Needs you', '', n);
  if (!n.items.length) return panel('needs-you', 'Needs you', '<p class="empty">Nothing is waiting on you.</p>');
  const kindBadge = { decision: 'warn', ruling: 'warn', confirmation: 'warn', 'launch message': 'info', setting: 'info', deploy: 'idle' };
  const rows = n.items.map((x) => `<li class="need">
    <div class="need-top">${badge(x.kind, kindBadge[x.kind] || 'idle')} <span class="need-what">${esc(x.what)}</span></div>
    <div class="small">${x.since ? `Waiting ${ago(x.since, { suffix: '' })} (since ${esc(fmtWhen(x.since))})` : `<span class="muted">Not waiting yet${x.note ? '' : ' — coming soon'}</span>`}${x.blocks ? ` · <b>Holds up:</b> ${esc(x.blocks)}` : ''}</div>
    ${x.note ? `<div class="small muted">${esc(x.note)}</div>` : ''}
  </li>`).join('');
  return panel('needs-you', `Needs you (${n.items.length})`, `<ul class="needs">${rows}</ul>`, { sub: 'Oldest first. Items not waiting yet are at the end.' });
}

function renderTrack(p) {
  const idx = p.stageIndex;
  const dots = STAGES.map((s, i) => `<li class="${idx < 0 ? 'next' : i < idx ? 'past' : i === idx ? 'now' : 'next'}" title="${esc(s)}"></li>`).join('');
  const label = idx >= 0 ? `Stage ${idx + 1} of ${STAGES.length}: <b>${esc(p.stage)}</b> <span class="muted">— ${esc(STAGE_WORDS[p.stage] || '')}</span>` : `Stage: <b>${esc(p.stage || 'not set')}</b> <span class="muted">(not one of the known stages)</span>`;
  return `<ol class="track" aria-hidden="true">${dots}</ol><div class="small">${label}</div>`;
}
function renderChecks(c) {
  if (!c || !c.total) return 'no checks reported yet';
  const parts = Object.entries(c.counts).map(([k, v]) => `${v} ${k}`).join(', ');
  const k = { passed: 'ok', failed: 'bad', running: 'info', other: 'idle', none: 'idle' }[c.overall] || 'idle';
  const gates = c.gates.map((g) => `${esc(g.name)}: ${esc(g.state)}`).join(' · ');
  return `${badge(`checks ${c.overall}`, k)} ${esc(parts)}<div class="small muted">Required: ${gates}</div>`;
}
function renderPr(p) {
  const pr = p.pr;
  if (!pr) return '';
  if (pr.none) return '<div class="small muted">No pull request yet.</div>';
  if (pr.unavailable && !pr.number) return `<div class="small">${badge('not available')} Pull request: ${esc(pr.reason)}</div>`;
  if (pr.unavailable) return `<div class="small">Pull request ${link(pr.url, `#${esc(pr.number)}`)} — ${badge('not available')} ${esc(pr.reason)}</div>`;
  const st = pr.state === 'merged' ? badge('merged', 'ok') : pr.state === 'closed' ? badge('closed', 'idle') : pr.isDraft ? badge('draft', 'idle') : badge('ready', 'info');
  return `<div class="small">Pull request ${link(pr.url, `#${esc(pr.number)}`)} ${st} ${renderChecks(pr.checks)}</div>`;
}
function renderPlanCard(p) {
  const tasks = p.tasks
    ? `<div class="bar" role="img" aria-label="${p.tasks.done} of ${p.tasks.total} tasks done"><span class="seg-done" style="width:${p.tasks.total ? Math.round((100 * p.tasks.done) / p.tasks.total) : 0}%"></span></div><div class="small">${p.tasks.done} of ${p.tasks.total} tasks done</div>`
    : `<div class="small muted">Task count: not available (${esc(p.tasksNote || 'unknown')})</div>`;
  let heard = '';
  if (p.progress && p.progress.missing) heard = `<div class="small">${badge('not available')} Its progress file was not found.</div>`;
  else if (p.progress) heard = `<div class="small">Last heard ${ago(p.progress.at)} ${p.quiet ? badge('quiet', 'warn') + ' <span class="muted">over 90 min with no news; long test runs are normal</span>' : ''}</div><div class="mono">${esc(p.progress.firstLine)}</div>`;
  else heard = '<div class="small muted">No progress file is kept for this stage.</div>';
  return `<article class="card">
    <h3 class="card-title">${planChip(p.plan)} ${esc(p.title)}</h3>
    ${renderTrack(p)}
    ${tasks}
    <div class="small">${p.stageSince ? `In this stage for ${ago(p.stageSince, { suffix: '' })} (since ${esc(fmtWhen(p.stageSince))})` : '<span class="muted">Stage start not recorded</span>'}</div>
    ${p.agent ? `<div class="small"><b>Who:</b> ${esc(p.agent)}</div>` : ''}
    ${heard}
    ${renderPr(p)}
    ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}
    ${p.status ? `<div class="small muted">Plan file says: ${esc(p.status.length > 150 ? p.status.slice(0, 150) + '…' : p.status)}</div>` : ''}
  </article>`;
}
function renderInFlight(a, waves) {
  if (!a.available) return panel('in-flight', 'In flight', '', a);
  if (!a.plans.length) return panel('in-flight', 'In flight', '<p class="empty">No plan is in flight.</p>');
  const names = new Map((waves.list || []).map((w) => [w.id, w.name]));
  const order = (waves.list || []).map((w) => w.id);
  const groups = new Map();
  const onPath = a.plans.filter((p) => p.stage !== PARKED_STAGE);
  const parked = a.plans.filter((p) => p.stage === PARKED_STAGE);
  for (const p of onPath) { if (!groups.has(p.wave)) groups.set(p.wave, []); groups.get(p.wave).push(p); }
  const keys = [...groups.keys()].sort((x, y) => { const ix = order.indexOf(x), iy = order.indexOf(y); return (ix < 0 ? 999 : ix) - (iy < 0 ? 999 : iy); });
  const legend = `<p class="sub">The stages, in order: ${STAGES.map((s) => esc(s)).join(' → ')}. A filled dot is a stage passed; the large dot is the current one.</p>`;
  const body = keys.map((k) => `<h3 class="wave-h">Wave ${esc(k)}${names.has(k) ? ` · ${esc(names.get(k))}` : ''}</h3><div class="cards">${groups.get(k).map(renderPlanCard).join('')}</div>`).join('');
  const later = parked.length
    ? `<h3 class="wave-h">${esc(PARKED_STAGE.charAt(0).toUpperCase() + PARKED_STAGE.slice(1))} (${parked.length})</h3><p class="sub">Drafted, then set aside until their turn in the work order. Not counted above.</p><ul class="parked-list">${parked.map((p) => `<li><b>Plan ${esc(p.plan)}</b> <span class="muted">· wave ${esc(p.wave)}${names.has(p.wave) ? ` (${esc(names.get(p.wave))})` : ''}</span><br><span class="small">${esc(p.title || '')}</span>${p.tasks ? ` <span class="small muted">· ${p.tasks.total} tasks drafted</span>` : ''}</li>`).join('')}</ul>`
    : '';
  return panel('in-flight', `In flight (${onPath.length})`, legend + (onPath.length ? body : '<p class="empty">No plan is in flight.</p>') + later);
}

function renderDefects(d) {
  if (!d.available) return panel('defects', 'Open defects', '', d);
  if (!d.list.length) return panel('defects', 'Open defects', '<p class="empty">No defect is recorded.</p>');
  const kindB = { security: 'bad', data: 'warn', 'broken feature': 'info' };
  const stateB = { open: 'warn', 'being fixed': 'info', fixed: 'ok' };
  const fixed = (f) => Array.isArray(f) ? f.map((n) => `Plan ${esc(n)}`).join(' → ') : (typeof f === 'number' || /^\d{3}$/.test(String(f)) ? `Plan ${esc(f)}` : esc(f));
  const open = d.list.filter((x) => x.state !== 'fixed').length;
  const rows = d.list.map((x) => `<li class="defect${x.state === 'fixed' ? ' is-fixed' : ''}">
    <div>${x.kinds.map((k) => badge(k, kindB[k] || 'idle')).join(' ')} ${badge(x.state, stateB[x.state] || 'idle')}</div>
    <div class="defect-what">${esc(x.what)}</div>
    <div class="small"><b>Fixed by:</b> ${fixed(x.fixedBy)}${x.foundBy ? ` · <b>Found by:</b> ${esc(x.foundBy)}` : ''}</div>
    ${x.note ? `<div class="small muted">${esc(x.note)}</div>` : ''}
  </li>`).join('');
  return panel('defects', `Open defects (${open} not yet fixed)`, `<ul class="defects">${rows}</ul>`, { sub: 'Problems found in the product, and the plan that fixes each.' });
}

function renderRuns(r, locks) {
  let inner = '';
  if (!r.available) inner += `<p class="na">${badge('not available')} ${esc(r.reason)}</p>`;
  else {
    const line = (x) => `<li><span class="sym" aria-hidden="true">${x.done ? ({ passed: '✓', failed: '✗', cancelled: '–', skipped: '↷' }[x.result] || '•') : '●'}</span> ${badge(x.result, x.done ? ({ passed: 'ok', failed: 'bad', 'failed (too slow)': 'bad', 'failed to start': 'bad' }[x.result] || 'idle') : 'info')} <b>${esc(x.plainName)}</b> — ${x.onMain ? `on ${esc(MAIN_NAME)}` : x.plan ? `for Plan ${esc(x.plan)}` : esc(x.branch)} · ${esc(x.event)} · ${x.done ? `started ${esc(fmtWhen(x.createdAt))} (${ago(x.createdAt)})` : `${ago(x.createdAt, { prefix: 'running for ', suffix: '' })}`} · ${link(x.url, 'open')}</li>`;
    inner += `<h3>Running now</h3>${r.inProgress.length ? `<ul class="runs">${r.inProgress.map(line).join('')}</ul>` : '<p class="empty">Nothing is running on the build servers.</p>'}`;
    inner += `<h3>Last five results</h3>${r.recent.length ? `<ul class="runs">${r.recent.map(line).join('')}</ul>` : '<p class="empty">No finished run in the last 20.</p>'}`;
  }
  inner += '<h3>Heavy local test runs (this computer)</h3>';
  if (!locks.available) inner += `<p class="na">${badge('not available')} ${esc(locks.reason)}</p>`;
  else if (!locks.list.length) inner += '<p class="empty">None is running.</p>';
  else inner += `<ul class="runs">${locks.list.map((l) => `<li>${badge('in use', 'info')} <b>${esc(l.words)}</b> — held by ${l.holder ? (/^\d{3}$/.test(l.holder) ? `Plan ${esc(l.holder)}` : esc(l.holder)) : 'an unnamed run'}${l.at ? ` since ${esc(fmtWhen(l.at))} (${ago(l.at, { suffix: '' })})` : ''}</li>`).join('')}</ul>`;
  return panel('runners', 'Runners', inner, { sub: 'The build servers (GitHub runs) and the long test runs on this computer.' });
}

function renderWaves(w) {
  if (!w.available) return panel('waves', 'Waves', '', w);
  const sym = { done: '✓', inflight: '●', paused: '◐', notstarted: '○', branch: '◇', towrite: '✎', unwritten: '·' };
  const words = { done: 'done', inflight: 'in flight', paused: 'started on its branch, paused', notstarted: 'not started', branch: 'on its own branch', towrite: 'to be written', unwritten: 'not written yet' };
  const legend = `<p class="sub">${Object.keys(sym).map((k) => `<span class="chip c-${k}">${sym[k]} ${words[k]}</span>`).join(' ')}</p>`;
  const rows = w.list.map((x) => {
    const pct = (n) => (x.total ? (100 * n) / x.total : 0);
    const counts = Object.keys(sym).filter((k) => x.counts[k]).map((k) => `${x.counts[k]} ${words[k]}`).join(' · ');
    const tip = (p) => `Plan ${p.plan}: ${words[p.state]}${p.stage ? ` (stage: ${p.stage})` : ''}${p.branchTasks ? ` — ${p.branchTasks.done} of ${p.branchTasks.total} tasks ticked on its branch` : ''}${p.status ? ` — the main checkout's copy says: ${p.status}` : ''}`;
    return `<div class="wave">
      <div class="wave-name"><b>${esc(x.id)}</b> ${esc(x.name)} <span class="muted small">(${x.counts.done} of ${x.total} done)</span></div>
      <div class="bar" role="img" aria-label="${esc(counts)}"><span class="seg-done" style="width:${pct(x.counts.done)}%"></span><span class="seg-inflight" style="width:${pct(x.counts.inflight)}%"></span><span class="seg-paused" style="width:${pct(x.counts.paused)}%"></span><span class="seg-branch" style="width:${pct(x.counts.branch)}%"></span></div>
      <div class="small">${esc(counts)}</div>
      ${x.note ? `<div class="small muted">${esc(x.note)}</div>` : ''}
      <div class="chips">${x.plans.map((p) => `<span class="chip c-${p.state}" title="${esc(tip(p))}">${sym[p.state]} ${p.plan}${p.state === 'paused' && p.branchTasks ? `<span class="chip-sub"> ${p.branchTasks.done}/${p.branchTasks.total}</span>` : ''}</span>`).join('')}</div>
    </div>`;
  }).join('');
  return panel('waves', 'Waves', legend + rows, { sub: `Done = the plan file on the main checkout says DONE. In flight = listed as being worked on now (config/active.json). Started, paused = its branch worktree's copy says IN PROGRESS (numbers = tasks ticked there). On its own branch = no copy of the plan on ${esc(MAIN_NAME)} yet, but a worktree, a plans-mirror copy or a branch with its number. To be written = listed in toBeWritten. Not written yet = no file anywhere and not listed to be written. The waves come from config/waves.json.` });
}

function renderMerged(m, tp) {
  let inner = '';
  if (tp.available) {
    const max = Math.max(1, ...tp.days.map((d) => d.count));
    inner += `<h3>Plan merges per day, last 14 days — ${tp.total} in all (${(tp.total / 14).toFixed(1)} a day)</h3>
      <div class="tp" role="img" aria-label="${esc(tp.days.map((d) => `${d.label}: ${d.count}`).join(', '))}">${tp.days.map((d) => `<div class="tp-col"><span class="tp-n">${d.count}</span><span class="tp-bar" style="height:${Math.round((60 * d.count) / max)}px"></span><span class="tp-l">${esc(d.label)}</span></div>`).join('')}</div>`;
  } else inner += `<p class="na">${badge('not available')} Merges per day: ${esc(tp.reason)}</p>`;
  if (!m.available) inner += `<p class="na">${badge('not available')} ${esc(m.reason)}</p>`;
  else inner += `<h3>The last ${m.list.length} changes on ${esc(MAIN_NAME)}</h3><ul class="merged">${m.list.map((x) => `<li>
      <div class="small muted">${esc(fmtDay(x.date))} ${esc(fmtTime(x.date))} · ${x.pr ? `${link(GH_WEB ? `${GH_WEB}/pull/${x.pr}` : null, `#${esc(x.pr)}`)} · ` : ''}<span class="mono-i">${esc(x.hash)}</span> ${x.live === true ? badge('live', 'ok') : x.live === false ? badge('not yet live', 'warn') : ''}</div>
      <div>${planChip(x.plan)} <b>${esc(x.headline)}</b></div>
      ${x.detail ? `<div class="small muted">${esc(x.detail)}</div>` : ''}
    </li>`).join('')}</ul>`;
  return panel('merged', 'Merged recently', inner);
}

function renderDeploy(d, m) {
  if (!d.available) return panel('not-live', 'Not yet live', '', d);
  const since = m && m.sinceProd != null ? ` Git counts <b>${m.sinceProd}</b> change${m.sinceProd === 1 ? '' : 's'} on ${esc(MAIN_NAME)} since that build.` : '';
  const inner = `<p>Production runs the build of <b>${esc(d.deployedDate ? fmtDay(d.deployedDate) : 'unknown date')}</b>${d.commit ? ` (<span class="mono-i">${esc(d.commit)}</span>)` : ''}.${d.note ? ` ${esc(d.note)}` : ''}${since}</p>
    <h3>Merged but not yet on the live site (${d.notYetLive.length})</h3>
    ${d.notYetLive.length ? `<ul class="plain">${d.notYetLive.map((x) => `<li>${planChip(x.plan)} ${esc(x.title)}</li>`).join('')}</ul>` : '<p class="empty">Everything merged is live.</p>'}
    ${d.pausedJobs != null ? `<p>${badge(`${d.pausedJobs} scheduled jobs paused`, d.pausedJobs ? 'warn' : 'ok')} ${esc(d.pausedJobsNote || '')}</p>` : ''}
    ${d.updated ? `<p class="small muted">This panel is kept by hand; last updated ${esc(fmtWhen(d.updated))}.</p>` : ''}`;
  return panel('not-live', 'Not yet live', inner);
}

function renderRulings(r) {
  if (!r.available) return panel('decisions', 'Decisions today', '', r);
  const title = r.isToday ? `Decisions today (${r.list.length})` : `Decisions${r.day ? ` on ${fmtDay(r.day)}` : ''} (none recorded today)`;
  if (!r.list.length) return panel('decisions', 'Decisions today', '<p class="empty">No decision is recorded.</p>');
  return panel('decisions', title, `<ul class="plain">${r.list.map((x) => `<li>${x.plan != null ? planChip(x.plan) + ' ' : ''}${esc(x.text)}</li>`).join('')}</ul>`);
}

function renderLaunch(l) {
  if (!l.available) return panel('launch', 'Launch list', '', l);
  return panel('launch', 'Launch list', `<p><b>${l.done} of ${l.total} done</b></p><div class="bar" role="img" aria-label="${l.done} of ${l.total} done"><span class="seg-done" style="width:${l.total ? Math.round((100 * l.done) / l.total) : 0}%"></span></div>
    ${l.openTitles.length ? `<h3>Still to do</h3><ul class="plain">${l.openTitles.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`, { sub: `What must be done before the first real users arrive (from ${esc(l.file)} on the main checkout).` });
}

// Colour tokens: light values on bare :root; dark values under the media query (unless the
// page is forced light) and under :root[data-theme="dark"]. Component rules use tokens only.
const LIGHT_TOKENS = '--bg:#f4f6f9;--card:#fff;--fg:#1c2230;--muted:#5b6474;--line:#dde2ea;--accent:#2f5fd0;--ok:#1d7a3e;--okbg:#e2f3e8;--warn:#8a5700;--warnbg:#fcefd4;--bad:#b3261e;--badbg:#fce6e3;--info:#2f5fd0;--infobg:#e5ecfb;--idle:#5f6778;--idlebg:#eceff3;--trk:#c3cad6;--clear:transparent;--s1:#2f5fd0;--s2:#b35900;--s3:#1d7a3e;--s4:#7a3fb0;--shade:rgba(15,23,42,.22)';
const DARK_TOKENS = '--bg:#11141a;--card:#1a1f28;--fg:#e5e8ee;--muted:#9ba4b3;--line:#2b3240;--accent:#82a6ff;--ok:#72d394;--okbg:#16301f;--warn:#f0c46a;--warnbg:#3a2d10;--bad:#ff8b7d;--badbg:#3b1a16;--info:#8fb1ff;--infobg:#1b2947;--idle:#a0a8b6;--idlebg:#242a35;--trk:#3d4554;--s1:#8fb1ff;--s2:#f2a65a;--s3:#72d394;--s4:#c9a2ff;--shade:rgba(0,0,0,.65)';
const CSS = `
:root{${LIGHT_TOKENS};color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${DARK_TOKENS};color-scheme:dark}}
:root[data-theme="dark"]{${DARK_TOKENS};color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{max-width:1120px;margin:0 auto;padding-block:16px;padding-left:max(16px, env(safe-area-inset-left, 0px));padding-right:max(16px, env(safe-area-inset-right, 0px))}
a{color:var(--accent)}
.top{margin:0 0 14px}
h1{font-size:1.35rem;margin:0 0 4px}
h2{font-size:1.1rem;margin:0 0 8px}
h3{font-size:.92rem;margin:12px 0 6px}
p{margin:6px 0}
.panel{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:0 0 14px;overflow-wrap:anywhere;min-width:0}
.sub{color:var(--muted);font-size:.85rem;margin:0 0 8px}
.small{font-size:.85rem;margin:3px 0}
.muted{color:var(--muted)}
.empty{color:var(--muted);font-style:italic}
.na{color:var(--muted)}
.warnline{background:var(--warnbg);color:var(--warn);border-radius:8px;padding:6px 10px;font-size:.9rem}
.asof{display:inline-block;font-size:1.05rem;font-weight:700;background:var(--infobg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:4px 10px;margin:4px 0}
.badge{display:inline-block;padding:0 8px;border-radius:999px;font-size:.76rem;font-weight:600;line-height:1.6;border:1px solid currentColor;white-space:nowrap;vertical-align:1px}
.b-ok{color:var(--ok);background:var(--okbg)}.b-warn{color:var(--warn);background:var(--warnbg)}.b-bad{color:var(--bad);background:var(--badbg)}.b-info{color:var(--info);background:var(--infobg)}.b-idle{color:var(--idle);background:var(--idlebg)}
.pnum{display:inline-block;font-weight:700;font-size:.8rem;padding:0 6px;border-radius:6px;background:var(--idlebg);color:var(--fg);white-space:nowrap}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:12px}
.card{border:1px solid var(--line);border-radius:8px;padding:12px;min-width:0}
.cards>*,.sumgrid>*,.toprow>*,.tp>*{min-width:0}
.card-title{margin:0 0 6px;font-size:1rem}
.wave-h{margin:14px 0 8px;color:var(--muted)}
.note{margin:8px 0 4px;padding:6px 8px;border-left:3px solid var(--accent);background:var(--infobg);border-radius:0 6px 6px 0;font-size:.88rem}
.mono,.mono-i{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.78rem}
.mono{color:var(--muted);margin:3px 0}
.track{display:flex;align-items:center;justify-content:space-between;list-style:none;padding:0;margin:10px 2px 4px;position:relative}
.track::before{content:"";position:absolute;left:4px;right:4px;top:50%;height:2px;background:var(--trk);transform:translateY(-50%)}
.track li{position:relative;width:12px;height:12px;border-radius:50%;background:var(--card);border:2px solid var(--trk)}
.track li.past{background:var(--ok);border-color:var(--ok)}
.track li.now{width:20px;height:20px;background:var(--accent);border-color:var(--accent);box-shadow:0 0 0 3px var(--infobg)}
.bar{display:flex;height:9px;background:var(--idlebg);border-radius:5px;overflow:hidden;margin:6px 0 2px;border:1px solid var(--line)}
.seg-done{background:var(--ok)}.seg-inflight{background:var(--accent)}.seg-paused{background:repeating-linear-gradient(90deg,var(--info) 0 4px,var(--clear) 4px 6px)}.seg-branch{background:repeating-linear-gradient(45deg,var(--idle) 0 2px,var(--clear) 2px 5px)}
ul.needs,ul.defects,ul.runs,ul.merged,ul.plain{list-style:none;padding:0;margin:0}
ul.needs li,ul.defects li,ul.merged li{padding:8px 0;border-top:1px solid var(--line)}
ul.needs li:first-child,ul.defects li:first-child,ul.merged li:first-child{border-top:0}
ul.runs li{padding:4px 0}
ul.plain li{padding:4px 0 4px 14px;position:relative}
ul.plain li::before{content:"–";position:absolute;left:0;color:var(--muted)}
.need-what,.defect-what{font-weight:600}
.defect-what{margin:4px 0 2px}
.is-fixed{opacity:.7}
.sym{display:inline-block;width:1em;text-align:center}
.wave{padding:10px 0;border-top:1px solid var(--line)}
.wave:first-of-type{border-top:0}
.chips{margin-top:6px}
.chip{display:inline-block;font:12px/1.7 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:0 6px;border-radius:6px;border:1px solid var(--line);margin:2px 2px 0 0;white-space:nowrap}
.c-done{background:var(--okbg);color:var(--ok);border-color:var(--ok)}
.c-inflight{background:var(--infobg);color:var(--info);border-color:var(--info);font-weight:700}
.c-paused{color:var(--info);border-color:var(--info);border-style:dashed}
.chip-sub{font-size:10px;opacity:.85}
.c-notstarted{color:var(--muted)}
.c-branch{color:var(--muted);border-style:dashed;border-color:var(--idle)}
.c-unwritten{color:var(--muted);border-style:dashed;border-color:var(--idle);opacity:.75}
.c-towrite{color:var(--muted);border-style:dotted;border-color:var(--idle)}
.sumgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.sumgrid h3{margin-top:0}
.tp{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:3px;align-items:end;margin:6px 0 10px}
.tp-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.tp-n{font-size:.72rem;font-weight:700}
.tp-bar{display:block;width:70%;min-height:2px;background:var(--accent);border-radius:3px 3px 0 0}
.tp-l{font-size:.62rem;color:var(--muted);white-space:nowrap;margin-top:2px}
.toprow{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;font-size:.88rem;color:var(--muted)}
.strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.strip-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.strip-5{grid-template-columns:repeat(5,minmax(0,1fr))}
.strip-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.strip-groups{display:grid;grid-template-columns:3fr 2fr 2fr;gap:10px 16px;align-items:stretch}
.strip-groups-4{grid-template-columns:3fr 2fr}
.stat-num{overflow-wrap:normal;word-break:normal}
.strip-1{grid-template-columns:minmax(0,1fr)}
.strip-wide{grid-column:1/-1}
.lines-t{width:100%;border-collapse:collapse;font-size:.82rem;margin:6px 0 4px}
.lines-t th{font-weight:600;color:var(--muted);text-align:left;padding:2px 6px 2px 0;border-bottom:1px solid var(--line)}
.lines-t td{padding:1px 6px 1px 0;vertical-align:middle;overflow-wrap:anywhere}
.lines-t .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;overflow-wrap:normal}
.lines-t .b{width:26%;padding-right:0}.lines-t .b .bar{margin:0}
.lines-t tr.lines-g td{font-weight:700;padding-top:7px}
.lines-t tr:not(.lines-g) td:first-child{padding-left:12px}
.strip-group{min-width:0;display:flex;flex-direction:column}.strip-group>.strip{flex:1}
.strip-h{margin:0 0 6px;padding:4px 10px;font-size:.78rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);text-align:center;border:1px solid var(--line);border-radius:8px;background:var(--card)}
.week-h{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;margin:12px 0 6px}.week-h h3{margin:0}
.stat{border:1px solid var(--line);border-radius:8px;padding:10px 12px;min-width:0;background:var(--card)}
.stat-label{font-size:.8rem;font-weight:600;color:var(--muted);margin:0 0 2px}
.stat-num{font-size:1.9rem;font-weight:800;line-height:1.15;color:var(--fg)}
.stat-num a{color:var(--accent);text-decoration:none}
.stat-of{font-size:.95rem;font-weight:600;color:var(--muted)}
.bar.thin{height:6px}
.stagechips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.schip{display:inline-flex;flex-direction:column;border:1px solid var(--line);border-radius:6px;padding:2px 8px;background:var(--idlebg);color:var(--fg);min-width:0;line-height:1.3}
.schip b{font-size:.85rem;white-space:nowrap}
.schip-plans{font-size:.75rem;color:var(--muted);overflow-wrap:anywhere}
.strip>*{min-width:0}
ul.bullets{margin:0;padding-left:1.15em}
ul.bullets li{margin:0 0 5px}
.weekchart{margin:6px 0 2px;min-width:0}
.weekchart svg{display:block;width:100%;height:auto}
details.nums{margin:4px 0 8px}
details.nums summary{cursor:pointer;color:var(--accent);font-size:.85rem}
.tablewrap{overflow-x:auto;max-width:100%}
table.numtable{border-collapse:collapse;font-size:.82rem;margin-top:6px}
table.numtable th,table.numtable td{padding:3px 10px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}
table.numtable th:first-child{text-align:left}
table.numtable thead th{color:var(--muted);font-weight:600;white-space:normal;vertical-align:bottom}
table.numtable tr.tot th,table.numtable tr.tot td{font-weight:700}
.segmented{display:inline-flex;flex-wrap:wrap;max-width:100%;border:1px solid var(--line);border-radius:8px;overflow:hidden;margin:2px 0 6px;background:var(--card)}
.segmented button{font:inherit;font-size:.88rem;line-height:1.3;padding:7px 14px;margin:0;border:0;border-right:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer;min-width:0}
.segmented button:last-child{border-right:0}
.segmented button:hover{background:var(--idlebg)}
.segmented button[aria-pressed="true"]{background:var(--infobg);color:var(--fg);font-weight:700;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;box-shadow:inset 0 -3px 0 var(--accent)}
.segmented button:focus-visible{outline:2px solid var(--accent);outline-offset:-3px;position:relative;z-index:1}
.chart-title{font-weight:700;margin:2px 0 0}
.stagerow-wrap{overflow-x:auto;overflow-y:hidden;max-width:100%;margin:4px 0 2px;padding:2px 0 8px;scrollbar-width:thin;background:linear-gradient(to right,var(--card) 30%,var(--clear)),linear-gradient(to left,var(--card) 30%,var(--clear)) 100% 0,radial-gradient(farthest-side at 0 50%,var(--shade),var(--clear)),radial-gradient(farthest-side at 100% 50%,var(--shade),var(--clear)) 100% 0;background-repeat:no-repeat;background-size:36px 100%,36px 100%,12px 100%,12px 100%;background-attachment:local,local,scroll,scroll}
.stagerow-wrap:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.stagerow{display:flex;flex-wrap:nowrap;align-items:stretch;gap:4px;list-style:none;margin:0;padding:0;width:max-content}
.stagerow li{flex:0 0 auto}
.stagerow .schip{white-space:nowrap}
.stagerow .sarrow{align-self:center;color:var(--muted);font-size:.8rem;padding:0 1px}
.schip-zero{background:var(--card);border-style:dashed;color:var(--muted)}
.schip-zero b{font-weight:600;color:var(--muted)}
.schip-n{font-variant-numeric:tabular-nums}
.stagebranch{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 6px 10px}
details.stageinfo{margin:0 0 8px}
details.stageinfo summary{cursor:pointer;display:inline-flex;align-items:center;gap:6px;color:var(--accent);list-style:none}
details.stageinfo summary::-webkit-details-marker{display:none}
.ibtn{display:inline-flex;align-items:center;justify-content:center;width:1.35rem;height:1.35rem;border-radius:50%;border:1.5px solid var(--accent);font-weight:700;font-style:italic;font-family:Georgia,serif;font-size:.85rem;line-height:1}
details.stageinfo[open] .ibtn{background:var(--accent);color:var(--bg,#fff)}
details.stageinfo summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
table.infotable{border-collapse:collapse;font-size:.82rem;margin-top:8px;min-width:560px}
table.infotable th,table.infotable td{padding:5px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
table.infotable thead th{color:var(--muted);font-weight:600}
table.infotable tbody th{white-space:nowrap;font-weight:600}
.sbranch-arrow{color:var(--muted);font-size:1rem;line-height:1}
.schip-parked{border-style:dashed}
.schip-merged b{color:var(--ok,inherit)}
.parked-list{margin:4px 0 0;padding-left:18px}
.parked-list li{margin:0 0 6px}
table.tok{border-collapse:collapse;font-size:.85rem;margin:4px 0 10px;width:100%}
table.tok caption{text-align:left;font-weight:700;font-size:.9rem;padding:4px 0}
table.tok th,table.tok td{padding:4px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
table.tok th[scope="row"],table.tok thead th:first-child{text-align:left}
table.tok thead th{color:var(--muted);font-weight:600}
table.tok tr.tot th,table.tok tr.tot td{font-weight:700}
.tbar{display:inline-block;width:80px;height:7px;background:var(--idlebg);border-radius:4px;overflow:hidden;vertical-align:middle;border:1px solid var(--line)}
.tbar>span{display:block;height:100%}
.seg-tok{background:var(--s4)}
.tpct{display:inline-block;min-width:3.4em}
.est{color:var(--warn);font-weight:600}
footer{color:var(--muted);font-size:.8rem;padding:4px 2px 24px}
@media (max-width:1100px){.strip-5{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:1300px){.strip-groups,.strip-groups-4{grid-template-columns:minmax(0,1fr)}}
@media (max-width:900px){.strip,.strip-5{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:760px){.sumgrid{grid-template-columns:minmax(0,1fr)}}
@media (max-width:480px){main{padding-block:12px}.cards{grid-template-columns:minmax(0,1fr)}.panel{padding:12px}.tp-l{font-size:.55rem}h1{font-size:1.2rem}}
@media (max-width:480px){.strip,.strip-5{grid-template-columns:minmax(0,1fr)}}
`;

const PAGE_JS = `
(function(){
  function dur(ms){if(!(ms>=0))ms=0;var s=Math.floor(ms/1000);if(s<60)return s+' seconds';var m=Math.floor(s/60);if(m<60)return m+' min';var h=Math.floor(m/60);if(h<48)return h+' h '+(m%60)+' min';return Math.floor(h/24)+' days';}
  function two(n){return (n<10?'0':'')+n;}
  try{
    var ts=document.querySelectorAll('time[data-local]');
    for(var j=0;j<ts.length;j++){var d=new Date(ts[j].getAttribute('datetime'));if(isNaN(d.getTime()))continue;var hm=two(d.getHours())+':'+two(d.getMinutes());ts[j].textContent=(d.toDateString()===new Date().toDateString())?hm:(d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+' '+hm);}
  }catch(e){}
  function tick(){
    var now=Date.now();
    var els=document.querySelectorAll('[data-since]');
    for(var i=0;i<els.length;i++){var el=els[i];var t=Date.parse(el.getAttribute('data-since'));if(!isNaN(t))el.textContent=(el.getAttribute('data-prefix')||'')+dur(now-t)+(el.getAttribute('data-suffix')||'');}
    var g=document.getElementById('generated');var st=document.getElementById('stale');
    if(g&&st){var gt=Date.parse(g.getAttribute('data-since'));st.hidden=!(now-gt>10*60*1000);}
  }
  // ---- "This week by day": ONE line chart; the segmented control (#weekmetric) picks the metric.
  var SVGNS=(function(){var t=document.createElement('div');t.innerHTML='<svg></svg>';return t.firstChild.namespaceURI;})();
  var METRICS={
    prs:{name:'Pull requests merged',head:'Pull requests merged this week: ',tail:'',total:'prsMerged',n:1},
    commits:{name:'Commits',head:'Commits this week: ',tail:' (all branches)',total:'commitsAll',n:2},
    tasks:{name:'Tasks completed',head:'Tasks completed this week: ',tail:' (in plans merged that day)',total:'mergedTasks',n:3},
    tokens:{name:'Tokens',head:'Tokens this week: ',tail:' (all kinds)',total:'tokensAll',n:4,short:true}
  };
  var STORE_KEY='dashboard-week-metric';
  var metric='prs';
  try{var saved=window.localStorage.getItem(STORE_KEY);if(saved&&Object.prototype.hasOwnProperty.call(METRICS,saved))metric=saved;}catch(e){}
  function niceMax(v){if(!(v>0))return 4;var p=Math.pow(10,Math.floor(Math.log(v)/Math.LN10));var m=v/p;var n=m<=1?1:(m<=2?2:(m<=2.5?2.5:(m<=5?5:10)));var r=n*p;return r<4?Math.max(r,Math.ceil(v)):r;}
  function fmtN(n){return Number(n).toLocaleString('en-GB');}
  function fmtShort(n){n=Number(n);var a=Math.abs(n),u='',d=1;if(a>=1e9){d=1e9;u=' B';}else if(a>=1e6){d=1e6;u=' M';}else if(a>=1e3){d=1e3;u=' K';}if(!u)return String(n);var x=n/d;var s=x>=100?String(Math.round(x)):x.toFixed(1);if(s.slice(-2)==='.0')s=s.slice(0,-2);return s+u;}
  function add(parent,name,attrs,text){var e=document.createElementNS(SVGNS,name);for(var k in attrs){if(Object.prototype.hasOwnProperty.call(attrs,k))e.setAttribute(k,String(attrs[k]));}if(text!=null)e.textContent=text;parent.appendChild(e);return e;}
  function segHits(ax,ay,bx,by,r){for(var t=0;t<=24;t++){var x=ax+(bx-ax)*t/24,y=ay+(by-ay)*t/24;if(x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2)return true;}return false;}
  function placeLabel(svg,pts,j,yMin,yMax,xMin,xMax,fmt){
    var p=pts[j];var txt=(fmt||fmtN)(p.v);var w=txt.length*6.8+4;var h=12;
    var cands=[[0,-10,'middle'],[0,19,'middle'],[7,-6,'start'],[-7,-6,'end'],[7,15,'start'],[-7,15,'end'],[0,-22,'middle']];
    for(var c=0;c<cands.length;c++){
      var bx=p.x+cands[c][0],by=p.y+cands[c][1],an=cands[c][2];
      var x1=an==='middle'?bx-w/2:(an==='start'?bx:bx-w);
      var r={x1:x1-1,x2:x1+w+1,y1:by-h,y2:by+3};
      if(r.x1<xMin||r.x2>xMax||r.y1<yMin||r.y2>yMax)continue;
      var hit=false;
      if(j>0&&segHits(pts[j-1].x,pts[j-1].y,p.x,p.y,r))hit=true;
      if(j<pts.length-1&&segHits(p.x,p.y,pts[j+1].x,pts[j+1].y,r))hit=true;
      for(var q=0;q<pts.length&&!hit;q++){if(pts[q].x+4>r.x1&&pts[q].x-4<r.x2&&pts[q].y+4>r.y1&&pts[q].y-4<r.y2)hit=true;}
      if(!hit){add(svg,'text',{x:bx.toFixed(1),y:by.toFixed(1),'text-anchor':an,'font-size':11.5,'font-weight':600,'class':'vlabel',style:'fill:var(--fg)'},txt);return;}
    }
    add(svg,'text',{x:p.x.toFixed(1),y:(p.y-10).toFixed(1),'text-anchor':'middle','font-size':11.5,'font-weight':600,'class':'vlabel',style:'fill:var(--fg)'},txt);
  }
  var lastW=0,lastMetric='';
  function drawWeek(force){
    var host=document.getElementById('weekchart');
    if(!host)return;
    var D=window.DASHBOARD_DATA||{};var w=D.week||{};var dd=w.daily;
    if(!dd||!dd.ok||!dd.days)return;
    var W=Math.max(280,Math.floor(host.clientWidth||600));
    if(!force&&W===lastW&&metric===lastMetric)return;
    lastW=W;lastMetric=metric;
    if(!dd[metric])metric='prs';
    var M=METRICS[metric];var vals=dd[metric]||[];var total=w[M.total];var fmtV=M.short?fmtShort:fmtN;
    var short=W<560;
    var mL=46,mR=12,top=26,plotH=short?170:200,axisH=36;
    var H=top+plotH+axisH;
    var plotW=W-mL-mR,colW=plotW/7;
    function X(i){return mL+colW*(i+0.5);}
    var yBase=top+plotH;
    var svg=document.createElementNS(SVGNS,'svg');
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    svg.setAttribute('width','100%');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',M.name+' by day this week: '+fmtN(total)+' in all'+M.tail+'. The daily numbers for every metric are in the table below.');
    var days=dd.days;var ti=-1;var i,j;
    for(i=0;i<days.length;i++){if(days[i].isToday)ti=i;}
    if(ti>=0)add(svg,'rect',{x:(X(ti)-colW/2).toFixed(1),y:2,width:colW.toFixed(1),height:H-2,rx:4,style:'fill:var(--idlebg)'});
    var mx=0;for(j=0;j<vals.length;j++){if(vals[j]!=null&&vals[j]>mx)mx=vals[j];}
    var top2=niceMax(mx);
    add(svg,'line',{x1:mL,y1:top,x2:W-mR,y2:top,fill:'none',style:'stroke:var(--line)','stroke-dasharray':'3 4'});
    add(svg,'line',{x1:mL,y1:top+plotH/2,x2:W-mR,y2:top+plotH/2,fill:'none',style:'stroke:var(--line)','stroke-dasharray':'3 4'});
    add(svg,'line',{x1:mL,y1:yBase,x2:W-mR,y2:yBase,fill:'none',style:'stroke:var(--trk)'});
    add(svg,'text',{x:mL-7,y:top+4,'text-anchor':'end','font-size':10.5,style:'fill:var(--muted)'},fmtV(top2));
    if(top2%2===0)add(svg,'text',{x:mL-7,y:top+plotH/2+4,'text-anchor':'end','font-size':10.5,style:'fill:var(--muted)'},fmtV(top2/2));
    add(svg,'text',{x:mL-7,y:yBase+4,'text-anchor':'end','font-size':10.5,style:'fill:var(--muted)'},'0');
    var pts=[];
    for(j=0;j<vals.length;j++){if(vals[j]!=null)pts.push({x:X(j),y:yBase-(vals[j]/top2)*plotH,v:vals[j]});}
    if(pts.length>1){var dpath='';for(j=0;j<pts.length;j++){dpath+=(j?' L ':'M ')+pts[j].x.toFixed(1)+' '+pts[j].y.toFixed(1);}add(svg,'path',{d:dpath,fill:'none','class':'vline',style:'stroke:var(--s'+M.n+')','stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round'});}
    for(j=0;j<pts.length;j++){add(svg,'circle',{cx:pts[j].x.toFixed(1),cy:pts[j].y.toFixed(1),r:4,style:'fill:var(--s'+M.n+');stroke:var(--card);stroke-width:1.5'});}
    for(j=0;j<pts.length;j++){placeLabel(svg,pts,j,3,yBase-1,mL-6,W-1,fmtV);}
    var ay=yBase+18;
    for(i=0;i<days.length;i++){
      var dy=days[i];
      var t=add(svg,'text',{x:X(i).toFixed(1),y:ay,'text-anchor':'middle','font-size':11,'font-weight':dy.isToday?700:400,style:'fill:var('+(dy.future?'--muted':'--fg')+')'},short?dy.short:dy.name);
      add(t,'title',{},dy.full+(dy.isToday?' (today)':'')+(dy.future?' (still to come)':''));
      if(dy.isToday)add(svg,'text',{x:X(i).toFixed(1),y:ay+14,'text-anchor':'middle','font-size':10,'font-weight':600,style:'fill:var(--muted)'},'today');
    }
    if(mx===0)add(svg,'text',{x:(W/2).toFixed(1),y:(top+plotH/2-8).toFixed(1),'text-anchor':'middle','font-size':13,'font-weight':600,style:'fill:var(--muted)'},'No work recorded yet this week');
    while(host.firstChild)host.removeChild(host.firstChild);
    host.appendChild(svg);
  }
  function syncControls(){
    var D=window.DASHBOARD_DATA||{};var w=D.week||{};if(!(w.daily&&w.daily[metric]))metric='prs';var M=METRICS[metric];
    var g=document.getElementById('weekmetric');
    if(g){var bs=g.querySelectorAll('button[data-metric]');for(var k=0;k<bs.length;k++){bs[k].setAttribute('aria-pressed',bs[k].getAttribute('data-metric')===metric?'true':'false');}}
    var h=document.getElementById('weekchart-title');if(h&&w[M.total]!=null)h.textContent=M.head+(M.short?fmtShort:fmtN)(w[M.total])+M.tail;
    var note=document.getElementById('weekchart-note');if(note)note.hidden=metric!=='tasks';var note2=document.getElementById('weekchart-note-tokens');if(note2)note2.hidden=metric!=='tokens';
  }
  function chooseMetric(m){
    if(!Object.prototype.hasOwnProperty.call(METRICS,m))return;
    metric=m;
    try{window.localStorage.setItem(STORE_KEY,m);}catch(e){}
    syncControls();
    try{drawWeek(true);}catch(e){}
  }
  (function(){
    var g=document.getElementById('weekmetric');if(!g)return;
    g.addEventListener('click',function(ev){var b=ev.target;while(b&&b!==g&&!(b.getAttribute&&b.getAttribute('data-metric')))b=b.parentNode;if(b&&b!==g)chooseMetric(b.getAttribute('data-metric'));});
    g.addEventListener('keydown',function(ev){var step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[ev.key];if(!step)return;var bs=[].slice.call(g.querySelectorAll('button[data-metric]'));var at=bs.indexOf(document.activeElement);if(at<0)return;bs[(at+step+bs.length)%bs.length].focus();ev.preventDefault();});
  })();
  (function(){
    var g=document.getElementById('tokview');if(!g)return;
    function show(v){var bs=g.querySelectorAll('button[data-view]');for(var i=0;i<bs.length;i++)bs[i].setAttribute('aria-pressed',bs[i].getAttribute('data-view')===v?'true':'false');var ps=document.querySelectorAll('[data-tokview]');for(var j=0;j<ps.length;j++)ps[j].hidden=ps[j].getAttribute('data-tokview')!==v;try{sessionStorage.setItem('tokview',v);}catch(e){}}
    g.addEventListener('click',function(ev){var b=ev.target;while(b&&b!==g&&!(b.getAttribute&&b.getAttribute('data-view')))b=b.parentNode;if(b&&b!==g)show(b.getAttribute('data-view'));});
    g.addEventListener('keydown',function(ev){var step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[ev.key];if(!step)return;var bs=[].slice.call(g.querySelectorAll('button[data-view]'));var at=bs.indexOf(document.activeElement);if(at<0)return;bs[(at+step+bs.length)%bs.length].focus();ev.preventDefault();});
    try{var sv=sessionStorage.getItem('tokview');if(sv==='cost'||sv==='job')show(sv);}catch(e){}
  })();
  try{syncControls();drawWeek(true);}catch(e){}
  var rz=null;
  window.addEventListener('resize',function(){if(rz)clearTimeout(rz);rz=setTimeout(function(){try{drawWeek(false);}catch(e){}},150);});
  tick();setInterval(tick,5000);
})();
`;
// Only the local page links to the detailed map, and only when opened from a file.
const MAPLINK_JS = `
(function(){try{if(location.protocol==='file:'){var slot=document.getElementById('maplink');if(slot){var a=document.createElement('a');a.href='../index.html';a.textContent='Detailed map';slot.appendChild(a);}}}catch(e){}})();
`;

// One template, two wrappers: 'local' (index.html, a full page that reloads itself) and
// 'publish' (publish.html, page content only for the publishing platform: no doctype/html/
// head/body, no refresh, no local link, a prominent "as of" time).
function renderPage(data, variant = 'local') {
  const pub = variant === 'publish';
  const u = data.usage;
  const usage = usageLine(u, data.tokens, data.week && data.week.start);
  const off = Object.entries(data.sources).filter(([, v]) => !v.ok).map(([k, v]) => `${k} (${v.reason})`);
  // Inline-script safety: "<" becomes the six characters backslash-u003c (no "</script>" can
  // close the block) and the two JS line separators are escaped the same way.
  const BSL = String.fromCharCode(92);
  // The embedded facts are scrubbed again here (they come from scrubbed facts; this keeps it so by construction).
  const json = JSON.stringify(scrubDeep(data)).split("<").join(`${BSL}u003c`).split(String.fromCharCode(0x2028)).join(`${BSL}u2028`).split(String.fromCharCode(0x2029)).join(`${BSL}u2029`);
  const when = `<time data-local datetime="${esc(data.generatedAt)}">${esc(fmtTime(data.generatedAt))}</time>`;
  const header = pub
    ? `<div class="top" role="banner">
  <h1>${esc(PROJECT)} — live dashboard</h1>
  <p class="asof">As of ${when}, <span id="generated" class="ago" data-since="${esc(data.generatedAt)}" data-suffix=" ago">${esc(dur(0))} ago</span></p>
  <div class="toprow"><span>A published copy: it changes only when it is published again.</span><span>${usage}</span></div>
</div>`
    : `<div class="top" role="banner">
  <h1>${esc(PROJECT)} — live dashboard</h1>
  <div class="toprow">
    <span>Updated ${when} (local) — <span id="generated" class="ago" data-since="${esc(data.generatedAt)}" data-suffix=" ago">${esc(dur(0))} ago</span></span>
    <span>${usage}</span>
    <span id="maplink"></span>
    ${renderMapAge(data.map)}
  </div>
  <p id="stale" class="warnline" hidden>These facts are more than 10 minutes old: the collector may have stopped, or this is a published copy.</p>
</div>`;
  const footer = `<footer>
  Collected in ${(data.collectMs / 1000).toFixed(1)} s by plain code (no AI)${pub ? ` at ${esc(fmtWhen(data.generatedAt))}.` : `. The page reloads every minute; the facts are collected every ${esc(Math.round(Number(SETTINGS.collectEverySeconds) / 6) / 10)} minutes while the loop runs.`}
  ${off.length ? `<br>Not available this time: ${esc(off.join('; '))}.` : '<br>Every source answered.'}
  ${(data.warnings || []).length ? `<br>Please check: ${esc(data.warnings.join('; '))}.` : ''}
</footer>`;
  const markup = `<main>
${header}
${renderStrip(data.strip, data.week, data.tokens)}
${renderTokens(data.tokens)}
${renderSummary(data.summary, data.factsHash)}
${renderNeedsYou(data.needsYou)}
${renderInFlight(data.active, data.waves)}
${renderDefects(data.defects)}
${renderRuns(data.runs, data.locks)}
${renderWaves(data.waves)}
${renderMerged(data.merged, data.throughput)}
${data.deploy && data.deploy.absent ? '' : renderDeploy(data.deploy, data.merged)}
${renderRulings(data.rulings)}
${renderLaunch(data.launch)}
${footer}
</main>`;
  const script = `<script>
window.DASHBOARD_DATA = ${json};
${PAGE_JS}${pub || !MAP_LINK ? '' : MAPLINK_JS}</script>`;
  if (pub) {
    return `<title>${esc(PROJECT)} — live dashboard</title>
<style>${CSS}</style>
${markup}
${script}
`;
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="60">
<meta name="color-scheme" content="light dark">
<title>${esc(PROJECT)} — live dashboard</title>
<style>${CSS}</style>
</head>
<body>
${markup}
${script}
</body>
</html>
`;
}

// ---------------------------------------------------------------- main

// The detailed map (.project-map/index.html) is drawn by the project-map agent at milestones, not by this collector:
// say when it was drawn and how many merges to the default branch it has not seen.
let MAP_LINK = false;
async function collectMap() {
  const mapDir = path.join(REPO, '.project-map');
  // The "Detailed map" link is relative (../index.html), so it is offered only when this page sits in the default
  // folder beside the map.
  MAP_LINK = path.resolve(DIR) === path.resolve(mapDir, 'dashboard') && existsSync(path.join(mapDir, 'index.html'));
  try {
    const s = JSON.parse(await readFile(path.join(mapDir, 'state.json'), 'utf8'));
    const t = Date.parse(String(s.map_date || s.date || ''));
    const sha = String(s.main_sha || s.commit || '');
    let behind = null;
    if (/^[0-9a-f]{6,40}$/i.test(sha)) {
      const rl = await run('git', ['-C', REPO, 'rev-list', '--count', '--first-parent', `${sha}..${MAIN_REF}`]);
      if (rl.ok && /^\d+\s*$/.test(rl.stdout)) behind = Number(rl.stdout.trim());
    }
    return { available: !isNaN(t), drawnAt: isNaN(t) ? null : new Date(t).toISOString(), behind };
  } catch { return { available: false, drawnAt: null, behind: null }; }
}

function renderMapAge(map) {
  if (!map || !map.available) return '';
  const b = map.behind == null ? '' : map.behind === 0 ? `; up to date with ${MAIN_NAME}` : `; ${map.behind} merge${map.behind === 1 ? '' : 's'} behind ${MAIN_NAME}`;
  return `<span>Detailed map: ${ago(map.drawnAt, { prefix: 'drawn ' })}${esc(b)} (drawn by the project-map agent at milestones, not with this page)</span>`;
}


async function writeAtomic(file, content) {
  const tmp = `${file}.tmp-${process.pid}`;
  await writeFile(tmp, content, 'utf8');
  await rename(tmp, file);
}

// --init: create the config folder from config.example/ without overwriting anything. List files start empty unless
// --keep-examples is given. deploy.json and prices.json are optional and are not created: copy deploy.json by hand to
// show the "Not yet live" panel, and prices.json (with the current list prices filled in) to show token costs.
async function initConfig(configDir, keepExamples) {
  const exDir = path.join(SCRIPT_DIR, 'config.example');
  await mkdir(configDir, { recursive: true });
  const optional = new Set(['deploy.json', 'prices.json']);
  const names = (await readdir(exDir)).filter((n) => n.endsWith('.json') && !optional.has(n)).sort();
  const made = [], kept = [];
  for (const n of names) {
    const dst = path.join(configDir, n);
    if (existsSync(dst)) { kept.push(n); continue; }
    if (keepExamples) { await copyFile(path.join(exDir, n), dst); made.push(n); continue; }
    const v = JSON.parse((await readFile(path.join(exDir, n), 'utf8')).replace(/^﻿/, ''));
    await writeFile(dst, Array.isArray(v) ? '[]\n' : `${JSON.stringify(v, null, 2)}\n`, 'utf8');
    made.push(n);
  }
  console.log(`collect --init: config folder ready. Created: ${made.length ? made.join(', ') : 'none'}. Already there (left alone): ${kept.length ? kept.join(', ') : 'none'}.`);
}

function applySettings(s) {
  SETTINGS = s;
  // The page's name: projectName; else (after detectRepo) the GitHub repository's name; else "This project". The
  // folder's name is never used: it is part of a local path.
  PROJECT = modelIsSet(s.projectName) ? scrub(String(s.projectName)) : 'This project';
  WEEK_START_DAY = s.weekStartDay;
  // Every settings string that reaches the page goes through scrub() here (the renderers read these globals).
  STAGES = s.stages.map((x) => scrub(String(x.name).toLowerCase()));
  PARKED_STAGE = scrub(String(s.parkedStage.name).toLowerCase());
  STAGE_WORDS = Object.fromEntries([...s.stages, s.parkedStage].map((x) => [scrub(String(x.name).toLowerCase()), scrub(x.words || '')]));
  STAGE_INFO = [...s.stages, s.parkedStage].filter((x) => x.what || x.who || x.times).map((x) => ({ name: scrub(String(x.name).toLowerCase()), what: scrub(x.what || ''), who: scrub(x.who || ''), times: scrub(x.times || '') }));
  QUIET_STAGES = new Set((Array.isArray(s.quietStages) ? s.quietStages : []).map((x) => scrub(String(x).toLowerCase())));
  QUIET_AFTER_MIN = Number(s.quietAfterMinutes) > 0 ? Number(s.quietAfterMinutes) : 90;
  WORKFLOW_WORDS = s.workflowNames && typeof s.workflowNames === 'object' ? scrubDeep(s.workflowNames) : {};
  LOCK_WORDS = s.lockNames && typeof s.lockNames === 'object' ? scrubDeep(s.lockNames) : {};
  try { PLAN_FILE_RE = new RegExp(s.planFilePattern); } catch { PLAN_FILE_RE = /^(\d{3})_.*\.md$/; }
  IGNORE_PLAN_FILES = new Set(Array.isArray(s.ignorePlanFiles) ? s.ignorePlanFiles.map(String) : []);
  try { MERGE_PLAN_RE = s.mergePlanPattern ? new RegExp(s.mergePlanPattern) : null; } catch { MERGE_PLAN_RE = null; }
  try { MERGE_PART_RE = s.mergePartPattern ? new RegExp(s.mergePartPattern, 'i') : null; } catch { MERGE_PART_RE = null; }
}

async function main() {
  const args = parseArgs();
  const ctx = resolveContext(args);
  REPO = ctx.repo; DIR = ctx.out; CONFIG = ctx.config;
  setKnownPaths([REPO, path.dirname(REPO), DIR, CONFIG, SCRIPT_DIR, os.homedir(), os.tmpdir()]);
  if (args.flags.has('--init')) { await initConfig(CONFIG, args.flags.has('--keep-examples')); return; }
  const { settings, source } = await readSettings(CONFIG);
  applySettings(settings);
  const linesRead = await readLinesSettings(CONFIG);
  LINES = linesRead.lines;
  if (linesRead.source.startsWith('invalid')) LINES_NOTES.push(`config/lines.json is ${linesRead.source}; the defaults are used`);
  if (linesRead.invalid.length) LINES_NOTES.push(`lines settings partly invalid (config/lines.json): ${linesRead.invalid.join(', ')}; the defaults are used for them`);
  if (LINES_NOTES.length) noteSource('lines settings', false, LINES_NOTES.join('; '));
  if (source !== 'file') noteSource('settings', source === 'missing', `config/settings.json is ${source}; the defaults are used`);
  await mkdir(DIR, { recursive: true });
  await detectRepo();
  if (!modelIsSet(settings.projectName) && GH_REPO) PROJECT = scrub(GH_REPO.split('/')[1]);
  const paths = await collectPaths();
  const [needsYou, active, deploy, rulings, launch, locks, defects, usage, summary, runs, throughput, week, tokens] = await Promise.all([
    collectNeedsYou(), collectActivePlans(), collectDeploy(), collectRulings(), collectLaunch(),
    collectLocks(paths.locksDir), collectDefects(), collectUsage(), collectSummary(), collectRuns(), collectThroughput(), collectWeek(), collectTokens(),
  ]);
  const [prs, merged, waves, map] = await Promise.all([
    collectPullRequests(active.plans),
    collectMerged(deploy.available ? deploy.commit : null),
    collectWaves(active.plans),
    collectMap(),
  ]);
  for (const p of active.plans) delete p.prConfigured;
  const [history, codebase] = await Promise.all([collectHistory(waves), collectCodebase()]);
  const data = scrubDeep({
    generatedAt: new Date(T0).toISOString(),
    project: PROJECT,
    defaultBranch: MAIN_NAME,
    stages: STAGES,
    needsYou, active, defects, prs, runs, locks, waves, merged, throughput, deploy, rulings, launch, usage, week, tokens, history, codebase,
    summary,
    map,
    sources,
    warnings: [...warnings].sort(),
  });
  data.strip = computeStrip(data);
  data.week = finishWeek(data);
  data.factsHash = factsHash(data);
  data.collectMs = Date.now() - T0;
  // Final guard: every string of the finished facts once more, then the finished pages, so a field missed above
  // cannot leak a path.
  const safe = scrubDeep(data);
  if (JSON.stringify(safe) !== JSON.stringify(data)) GUARD_HITS++;
  await writeAtomic(path.join(DIR, 'data.json'), jsonText(safe, 2));
  await writeAtomic(path.join(DIR, 'index.html'), guardHtml(renderPage(safe, 'local')));
  await writeAtomic(path.join(DIR, 'publish.html'), guardHtml(renderPage(safe, 'publish')));
  const off = Object.entries(sources).filter(([, v]) => !v.ok).map(([k]) => k);
  console.log(`collect: wrote index.html, publish.html and data.json in ${Date.now() - T0} ms; not available: ${off.length ? off.join(', ') : 'none'}${GUARD_HITS ? `; the final path check removed text a field check missed (${GUARD_HITS} file${GUARD_HITS === 1 ? '' : 's'})` : ''}`);
}

main().catch((e) => {
  // Last resort: never leave the page missing; write a minimal page that says what failed.
  if (!REPO) { try { const c = resolveContext(parseArgsSafe()); setKnownPaths([c.repo, path.dirname(c.repo), c.out, c.config, SCRIPT_DIR, os.homedir(), os.tmpdir()]); } catch { /* the generic patterns still apply */ } }
  const msg = scrub(e && e.stack ? e.stack : String(e)).slice(0, 600);
  console.error(`collect: failed: ${msg}`);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="60"><title>Live dashboard</title><style>body{font:15px system-ui,sans-serif;margin:16px;background:#f4f6f9;color:#1c2230}@media (prefers-color-scheme:dark){body{background:#11141a;color:#e5e8ee}}</style></head><body><h1>Live dashboard</h1><p>The collector hit an error at ${esc(new Date().toISOString())}; the next run will try again.</p><pre style="white-space:pre-wrap">${esc(msg)}</pre></body></html>`;
  const target = DIR || resolveContext(parseArgsSafe()).out;
  mkdir(target, { recursive: true }).then(() => writeAtomic(path.join(target, 'index.html'), html)).catch(() => {}).finally(() => { process.exitCode = 1; });
});
function parseArgsSafe() { try { return parseArgs(); } catch { return { flags: new Set(), rest: [] }; } }
