#!/usr/bin/env node
// tokens.mjs — adds up the token usage NUMBERS that the LOCAL Claude Code session logs of this project
// already hold. Zero model cost. Node built-ins only. It reads numbers only: it never copies, stores or prints what was
// said in a session, and it uses no key or credential.
//
// Where the logs are: Claude Code keeps one folder per project under ~/.claude/projects/ (or
// $CLAUDE_CONFIG_DIR/projects/), named after the project's path with every character that is not a letter or digit
// turned into "-". This script reads the folder of this repository and the folders of its plan worktrees (named by
// worktreePattern in config/settings.json, "{repo}-wt{plan}" by default). config/paths.json may override both:
// transcriptsRoot (the projects folder) and projectPrefix (then every folder whose name starts with it is read).
// Reads only *.jsonl files there, including the subagents/ trees. Never follows a symbolic link and never reads a file whose real path is outside the
// root. From each line that carries message.usage it keeps four numbers (input, output, cache creation,
// cache read), the model family and the local day/hour of the line's timestamp. It NEVER copies, stores or
// prints message content; tokens.json holds aggregates only (no session ids, no file names).
//
// "By job": beside each agent log the CLI keeps a small <name>.meta.json (the agent type, the short label it was
// launched with, the workflow phase). From it this script takes ONE of the fixed job names in JOBS below and
// nothing else; the label itself is never stored or printed. A main-session log is the orchestrator's (its
// small-model lines are the helper's: the dashboard summary, titles).
//
// A message streamed over several lines (same message id) is counted once, with the largest usage seen.
// tokens.cache.json keeps, per file, its size, modified time, the byte offset already read, a hash of its
// first bytes and its per-day partial sums, so a later run reads only new bytes. A file that shrank or whose
// first bytes changed is read again from zero. `node tokens.mjs --rebuild` ignores the cache.

import { readFile, writeFile, rename, readdir, stat, open, realpath, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { parseArgs, resolveContext, readSettings, claudeSlug, weekStart } from './common.mjs';

const T0 = Date.now();
// The week starts on weekStartDay (config/settings.json) at 00:00, this computer's time; collect.mjs reads the same
// setting. Set in main() with the folders.
let WEEK_START_DAY = 1;
let DIR = '';
let CONFIG = '';
let CACHE_FILE = '';
let OUT_FILE = '';
const CACHE_VERSION = 2;                // 2: six numbers per line (adds the 5-minute / 1-hour split of cache writes)
const NV = 6;                           // input, output, cache write, cache read, cache write 5 min, cache write 1 hour
const HEAD_BYTES = 512;
const CHUNK = 4 * 1024 * 1024;
const WINDOW = 32;                      // recent message ids kept per file (duplicates sit on neighbouring lines)
const WINDOW_KEEP_MS = 2 * 86400000;    // keep the window only for files changed in the last two days
const HOURS_KEEP_MS = 9 * 86400000;     // hourly sums kept for the last nine days (enough for the current week)
const MARK = Buffer.from('"usage":{');
const FAMILIES = ['Fable', 'Opus', 'Sonnet', 'Haiku', 'other'];
const ARGS = parseArgs();
const REBUILD = ARGS.flags.has('--rebuild');
// Jobs along the pipeline, in the order a plan meets them. Change JOB_VERSION when the mapping below changes:
// every log's job is then worked out again from its meta file (the logs themselves are not read again).
const JOB_VERSION = 1;
const JOBS = [
  ['orchestrator', 'Orchestrator (main session)'],
  ['helper', 'Small helper model (titles; the dashboard summary runs outside the project)'],
  ['planner', 'Plan author'],
  ['design-lens', 'Design review: design reviewer'],
  ['security-lens', 'Design review: security, authority and tests reviewer'],
  ['other-lens', 'Design review: other reviewers'],
  ['builder-strong', 'Builder (integrator)'],
  ['builder-cheap', 'Builder (implementer)'],
  ['fixer', 'Fixer (after a review)'],
  ['verifier', 'Pre-merge verifier'],
  ['reviewer-other', 'Reviewer: other checks'],
  ['mechanic', 'Mechanic (fixed commands)'],
  ['project-map', 'Project map'],
  ['other', 'Other agents (research, unlabelled steps)'],
];
function jobFromMeta(meta) {
  const t = String(meta.agentType || ''); const d = String(meta.description || '').toLowerCase(); const ph = String(meta.workflowPhase || '').toLowerCase();
  if (t === 'planner') return 'planner';
  if (t === 'design-reviewer') return 'design-lens';
  if (t === 'reviewer') {
    if (/design review|design-review|\blens\b|review round|round \d/.test(d)) return /secur|authority/.test(d) ? 'security-lens' : 'other-lens';
    if (/verif|pre-merge|fix-check|fix check|re-check|recheck/.test(d)) return 'verifier';
    return 'reviewer-other';
  }
  if (t === 'integrator') return 'builder-strong';
  if (t === 'implementer') return 'builder-cheap';
  if (t === 'fixer') return 'fixer';
  if (t === 'mechanic') return 'mechanic';
  if (t === 'project-map') return 'project-map';
  if (t === 'workflow-subagent' && /impl|build/.test(ph)) return 'builder-strong';
  return 'other';
}
// The job of one log. null = an agent log whose meta file is not there (yet): asked again on the next run
// while the log is recent, counted under "other" meanwhile.
async function jobOfFile(f) {
  if (f.kind === 'main') return 'orchestrator';
  try { const meta = JSON.parse(await readFile(f.abs.replace(/\.jsonl$/, '.meta.json'), 'utf8')); return meta && typeof meta === 'object' ? jobFromMeta(meta) : null; } catch { return null; }
}
async function ensureJob(rec, f, st) {
  if (rec.job) return;
  const j = await jobOfFile(f);
  if (j) rec.job = j; else if (T0 - st.mtimeMs > WINDOW_KEEP_MS) rec.job = 'other';
}

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const hourKey = (t) => { const d = new Date(t); return `${dayKey(t)}T${pad(d.getHours())}`; };
const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
function familyOf(model) {
  const m = String(model || '').toLowerCase();
  if (m.includes('fable')) return 'Fable';
  if (m.includes('opus')) return 'Opus';
  if (m.includes('sonnet')) return 'Sonnet';
  if (m.includes('haiku')) return 'Haiku';
  return 'other';
}

async function readJson(file, fallback) { try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; } }
async function writeAtomic(file, text) { const tmp = `${file}.tmp-${process.pid}`; await writeFile(tmp, text, 'utf8'); await rename(tmp, file); }

// Which folders under the projects folder belong to this repository: its own slug, and the slugs of its plan
// worktrees by the configured pattern. With projectPrefix set, every folder whose name starts with it.
function logFolderMatcher(repo, pattern, prefix) {
  if (prefix) return (name) => name.startsWith(String(prefix));
  const own = claudeSlug(path.resolve(repo));
  let wt = null;
  if (pattern && String(pattern).includes('{plan}')) {
    const MARK = 'PLANNUMBERMARK7Q';
    const p = String(pattern).replace(/\{repo\}/g, path.basename(repo)).replace(/\{plan\}/g, MARK);
    const slug = claudeSlug(path.join(path.dirname(path.resolve(repo)), p));
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    wt = new RegExp(`^${slug.split(MARK).map(esc).join('\\d{3}')}$`);
  }
  return (name) => name === own || (wt ? wt.test(name) : false);
}

async function listLogs(root, matchName) {
  let realRoot;
  try { realRoot = await realpath(root); } catch { return { files: [], error: "Claude Code's projects folder was not found (transcriptsRoot in config/paths.json overrides it)" }; }
  const inside = (p) => p === realRoot || p.startsWith(realRoot + path.sep);
  const out = [];
  async function walk(dir, rel, inAgents) {
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.isSymbolicLink() || e.name.startsWith('.env')) continue;
      const p = path.join(dir, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(p, r, inAgents || e.name === 'subagents');
      else if (e.isFile() && e.name.endsWith('.jsonl')) {
        let real;
        try { real = await realpath(p); } catch { continue; }
        if (!inside(real)) continue;
        out.push({ abs: real, rel: r, kind: inAgents ? 'agents' : 'main' });
      }
    }
  }
  let tops;
  try { tops = await readdir(realRoot, { withFileTypes: true }); } catch { return { files: [], error: "Claude Code's projects folder was not found (transcriptsRoot in config/paths.json overrides it)" }; }
  for (const e of tops) {
    if (!e.isDirectory() || e.isSymbolicLink() || !matchName(e.name)) continue;
    await walk(path.join(realRoot, e.name), e.name, false);
  }
  return { files: out };
}

async function headHash(abs, len) {
  const fh = await open(abs, 'r');
  try { const b = Buffer.alloc(len); const { bytesRead } = await fh.read(b, 0, len, 0); return createHash('sha256').update(b.subarray(0, bytesRead)).digest('hex').slice(0, 16); }
  finally { await fh.close(); }
}

function freshRecord(kind) { return { kind, size: 0, mtimeMs: 0, offset: 0, headLen: 0, headHash: '', days: {}, hours: {}, win: [], ids: [] }; }

// Message ids already counted in ANY file (a resumed or forked session copies earlier messages into a new
// log, and counting them again would count the same tokens twice). Each file keeps the ids it counted, so a
// file read again from zero first gives its ids back.
const counted = new Set();
let skippedCopies = 0;

// Adds one usage line to a file record; returns the message id.
function addUsage(rec, winMap, j) {
  const m = j.message; const u = m && m.usage;
  if (!u || typeof u !== 'object') return null;
  const t = Date.parse(j.timestamp);
  if (Number.isNaN(t)) { rec.noTime = (rec.noTime || 0) + 1; return null; }
  const cc = u.cache_creation && typeof u.cache_creation === 'object' ? u.cache_creation : {};
  const v = [num(u.input_tokens), num(u.output_tokens), num(u.cache_creation_input_tokens), num(u.cache_read_input_tokens), num(cc.ephemeral_5m_input_tokens), num(cc.ephemeral_1h_input_tokens)];
  let day = dayKey(t), hour = hourKey(t), fam = familyOf(m.model);
  let delta = v;
  const id = typeof m.id === 'string' ? m.id : null;
  if (id) {
    const w = winMap.get(id);
    if (w) {
      const nv = w.v.map((x, k) => Math.max(x, v[k]));
      delta = nv.map((x, k) => x - w.v[k]);
      w.v = nv; day = w.day; hour = w.hour; fam = w.fam;
      if (!delta.some((x) => x)) return id;
    } else {
      if (counted.has(id)) { skippedCopies++; return id; }
      counted.add(id); rec.ids.push(id);
      winMap.set(id, { v: v.slice(), day, hour, fam });
      if (winMap.size > WINDOW) winMap.delete(winMap.keys().next().value);
    }
  }
  const dd = rec.days[day] || (rec.days[day] = {});
  const f = dd[fam] || (dd[fam] = new Array(NV).fill(0));
  for (let k = 0; k < NV; k++) f[k] += delta[k];
  if (T0 - t < HOURS_KEEP_MS) rec.hours[hour] = (rec.hours[hour] || 0) + delta[0] + delta[1] + delta[2] + delta[3];
  return id;
}

// Streams a file from `start`; returns the byte offset after the last complete line and the bytes read.
async function readNewBytes(abs, start, rec, winMap, onId) {
  const fh = await open(abs, 'r');
  let pos = start, consumed = start, bytesRead = 0, carry = null;
  try {
    for (;;) {
      const chunk = Buffer.allocUnsafe(CHUNK);
      const r = await fh.read(chunk, 0, CHUNK, pos);
      if (!r.bytesRead) break;
      pos += r.bytesRead; bytesRead += r.bytesRead;
      const data = carry && carry.length ? Buffer.concat([carry, chunk.subarray(0, r.bytesRead)]) : chunk.subarray(0, r.bytesRead);
      let s = 0, nl, mark = data.indexOf(MARK, 0);
      while ((nl = data.indexOf(10, s)) !== -1) {
        if (mark !== -1 && mark < s) mark = data.indexOf(MARK, s);
        if (mark !== -1 && mark < nl) {
          let j = null;
          try { j = JSON.parse(data.toString('utf8', s, nl)); } catch { j = null; }
          if (j) { const id = addUsage(rec, winMap, j); if (id && onId) onId(id); }
        }
        consumed += nl - s + 1;
        s = nl + 1;
      }
      carry = data.subarray(s);
    }
  } finally { await fh.close(); }
  return { consumed, bytesRead };
}

const KEYS = ['input', 'output', 'cacheWrite', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
function zero() { return Object.fromEntries(KEYS.map((k) => [k, 0])); }
function addArr(o, a) { KEYS.forEach((k, i) => { o[k] += a[i] || 0; }); }
function addObj(o, b) { for (const k of KEYS) o[k] += b[k] || 0; }

// Dollars at the list prices in config/prices.json (per million tokens). A cache write whose log line did not
// say which lifetime it had is priced at the 5-minute rate. Returns null for a family with no price.
const cents = (x) => Math.round(x * 100) / 100;
function costOf(o, p) {
  if (!p) return null;
  const other = Math.max(0, o.cacheWrite - o.cacheWrite5m - o.cacheWrite1h);
  const c = { input: (o.input * p.input) / 1e6, output: (o.output * p.output) / 1e6, write: ((o.cacheWrite5m + other) * p.write5m + o.cacheWrite1h * p.write1h) / 1e6, read: (o.cacheRead * p.read) / 1e6 };
  return c;
}
function costZero() { return { input: 0, output: 0, write: 0, read: 0 }; }
function costAdd(a, b) { for (const k of ['input', 'output', 'write', 'read']) a[k] += b[k]; }
function costFinish(c) { const fresh = c.input + c.output + c.write; return { input: cents(c.input), output: cents(c.output), write: cents(c.write), read: cents(c.read), fresh: cents(fresh), total: cents(fresh + c.read) }; }
function finish(o) { return { ...o, fresh: o.input + o.output + o.cacheWrite, all: o.input + o.output + o.cacheWrite + o.cacheRead }; }

async function main() {
  const ctx = resolveContext(ARGS);
  DIR = ctx.out; CONFIG = ctx.config;
  CACHE_FILE = path.join(DIR, 'tokens.cache.json'); OUT_FILE = path.join(DIR, 'tokens.json');
  await mkdir(DIR, { recursive: true });
  const { settings } = await readSettings(CONFIG);
  WEEK_START_DAY = settings.weekStartDay;
  const cfg = await readJson(path.join(CONFIG, 'paths.json'), {}) || {};
  const root = cfg.transcriptsRoot ? path.resolve(ctx.repo, String(cfg.transcriptsRoot)) : path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');
  const matchName = logFolderMatcher(ctx.repo, settings.worktreePattern, cfg.projectPrefix);
  const fail = async (why) => { console.log(`tokens: ${why}; nothing counted.`); await writeAtomic(OUT_FILE, JSON.stringify({ v: 2, gen: T0, error: why })); };
  const cacheIn = REBUILD ? null : await readJson(CACHE_FILE, null);
  let cache = cacheIn && cacheIn.v === CACHE_VERSION ? cacheIn : { v: CACHE_VERSION, files: {} };
  const listed = await listLogs(root, matchName);
  if (listed.error) { await fail(listed.error); return; }
  if (!listed.files.length) { await fail('no session log of this project was found (Claude Code has not been run in this folder yet)'); return; }
  // A log that disappeared may have owned messages other logs skipped as copies: start again from zero.
  const present = new Set(listed.files.map((f) => f.rel));
  let rebuilt = REBUILD || !(cacheIn && cacheIn.v === CACHE_VERSION);
  if (Object.keys(cache.files).some((k) => !present.has(k))) { cache = { v: CACHE_VERSION, files: {} }; rebuilt = true; }
  for (const rec of Object.values(cache.files)) for (const id of rec.ids || []) counted.add(id);
  if (cache.jv !== JOB_VERSION) { for (const rec of Object.values(cache.files)) delete rec.job; cache.jv = JOB_VERSION; }

  let bytesRead = 0, filesRead = 0, reread = 0, unchanged = 0;
  const seen = new Set();
  for (let fi = 0; fi < listed.files.length; fi++) {
    const f = listed.files[fi];
    seen.add(f.rel);
    let st;
    try { st = await stat(f.abs); } catch { continue; }
    let rec = cache.files[f.rel];
    if (rec && rec.kind === f.kind) await ensureJob(rec, f, st);
    if (rec && rec.size === st.size && rec.mtimeMs === st.mtimeMs && rec.kind === f.kind) { unchanged++; continue; }
    let start = 0;
    if (rec && rec.kind === f.kind && st.size >= rec.offset && rec.headLen > 0) {
      const h = await headHash(f.abs, rec.headLen);
      bytesRead += rec.headLen;
      if (h === rec.headHash) start = rec.offset;
    }
    if (start === 0) { if (rec) { reread++; for (const id of rec.ids || []) counted.delete(id); } rec = freshRecord(f.kind); }
    if (!rec.ids) rec.ids = [];
    await ensureJob(rec, f, st);
    const winMap = new Map((rec.win || []).map((w) => [w[0], { v: w.slice(1, 1 + NV), day: w[1 + NV], hour: w[2 + NV], fam: w[3 + NV] }]));
    const r = await readNewBytes(f.abs, start, rec, winMap, null);
    bytesRead += r.bytesRead; filesRead++;
    rec.offset = r.consumed; rec.size = st.size; rec.mtimeMs = st.mtimeMs;
    const hl = Math.min(HEAD_BYTES, rec.offset || st.size);
    if (hl > 0 && hl !== rec.headLen) { rec.headLen = hl; rec.headHash = await headHash(f.abs, hl); }
    rec.win = T0 - st.mtimeMs < WINDOW_KEEP_MS ? [...winMap.entries()].map(([id, w]) => [id, ...w.v, w.day, w.hour, w.fam]) : [];
    for (const h of Object.keys(rec.hours)) { const t = Date.parse(`${h}:00:00`); if (Number.isNaN(t) || T0 - t > HOURS_KEEP_MS) delete rec.hours[h]; }
    cache.files[f.rel] = rec;
  }
  for (const k of Object.keys(cache.files)) if (!seen.has(k)) delete cache.files[k];

  // ---- aggregate
  const start = weekStart(T0, WEEK_START_DAY);
  const weekDays = [];
  for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); weekDays.push({ key: dayKey(d), future: d.getTime() > T0 }); }
  const last14 = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(T0); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); last14.push(dayKey(d)); }
  const wanted = new Set([...last14, ...weekDays.map((d) => d.key)]);
  const byDay = new Map();
  const famZero = () => Object.fromEntries(FAMILIES.map((x) => [x, zero()]));
  const blank = () => ({ t: zero(), main: zero(), agents: zero(), fam: famZero(), kf: { main: famZero(), agents: famZero() } });
  const hours = new Array(168).fill(0);
  // This week by job: per job the family sums (for the cost) and how many logs had tokens this week.
  const weekKeys = new Set(weekDays.map((d) => d.key));
  const jobAgg = new Map(JOBS.map(([id]) => [id, { fam: famZero(), logs: 0 }]));
  for (const rec of Object.values(cache.files)) {
    const usedJobs = new Set();
    for (const [day, fams] of Object.entries(rec.days)) {
      if (!wanted.has(day)) continue;
      const b = byDay.get(day) || byDay.set(day, blank()).get(day);
      for (const [fam, a] of Object.entries(fams)) {
        const fk = FAMILIES.includes(fam) ? fam : 'other'; addArr(b.t, a); addArr(b[rec.kind], a); addArr(b.fam[fk], a); addArr(b.kf[rec.kind][fk], a);
        if (weekKeys.has(day)) {
          const jid = rec.kind === 'main' ? (fk === 'Haiku' ? 'helper' : 'orchestrator') : (jobAgg.has(rec.job) ? rec.job : 'other');
          addArr(jobAgg.get(jid).fam[fk], a);
          if (a.some((x) => x)) usedJobs.add(jid);
        }
      }
    }
    for (const jid of usedJobs) jobAgg.get(jid).logs++;
    for (const [h, n] of Object.entries(rec.hours)) {
      const t = Date.parse(`${h}:00:00`);
      const idx = Math.floor((t - start.getTime()) / 3600000);
      if (idx >= 0 && idx < 168) hours[idx] += n;
    }
  }
  const dayOut = (day) => {
    const b = byDay.get(day) || blank();
    return { day, ...finish(b.t), main: finish(b.main), agents: finish(b.agents), families: Object.fromEntries(FAMILIES.map((x) => [x, finish(b.fam[x])])) };
  };
  const weekTotals = blank();
  for (const d of weekDays) { const b = byDay.get(d.key); if (!b) continue; addObj(weekTotals.t, b.t); addObj(weekTotals.main, b.main); addObj(weekTotals.agents, b.agents); for (const x of FAMILIES) { addObj(weekTotals.fam[x], b.fam[x]); addObj(weekTotals.kf.main[x], b.kf.main[x]); addObj(weekTotals.kf.agents[x], b.kf.agents[x]); } }

  // ---- cost at list prices (config/prices.json); numbers only
  const prices = await readJson(path.join(CONFIG, 'prices.json'), null);
  const pf = prices && prices.families ? prices.families : null;
  const costBlock = (b) => {
    if (!pf) return null;
    const fam = {}; const tot = costZero(); const kinds = { main: costZero(), agents: costZero() }; const unpriced = [];
    for (const x of FAMILIES) {
      const o = b.fam[x]; const any = KEYS.some((k) => o[k] > 0);
      const c = costOf(o, pf[x]);
      if (!c) { if (any) unpriced.push(x); continue; }
      if (any) fam[x] = costFinish(c);
      costAdd(tot, c);
      for (const kind of ['main', 'agents']) costAdd(kinds[kind], costOf(b.kf[kind][x], pf[x]));
    }
    return { asOf: prices.asOf || null, families: fam, main: costFinish(kinds.main), agents: costFinish(kinds.agents), totals: costFinish(tot), unpriced, rates: Object.fromEntries(Object.entries(fam).map(([x]) => [x, pf[x]])) };
  };
  const jobsOut = JOBS.map(([id, name]) => {
    const g = jobAgg.get(id); const t = zero(); const c = costZero(); let priced = !!pf;
    for (const x of FAMILIES) { addObj(t, g.fam[x]); if (pf) { const cx = costOf(g.fam[x], pf[x]); if (cx) costAdd(c, cx); else if (KEYS.some((k) => g.fam[x][k] > 0)) priced = false; } }
    return { id, name, logs: g.logs, ...finish(t), cost: pf ? costFinish(c) : null, costComplete: priced };
  }).filter((j) => j.all > 0);
  const nowHour = Math.floor((T0 - start.getTime()) / 3600000);
  const out = {
    v: 2,
    gen: T0,
    days: last14.map(dayOut),
    week: {
      start: weekDays[0].key, end: weekDays[6].key,
      totals: finish(weekTotals.t), main: finish(weekTotals.main), agents: finish(weekTotals.agents),
      families: Object.fromEntries(FAMILIES.map((x) => [x, finish(weekTotals.fam[x])])),
      cost: costBlock(weekTotals),
      jobs: jobsOut,
      days: weekDays.map((d) => (d.future ? { day: d.key, all: null, fresh: null } : (() => { const o = dayOut(d.key); return { day: d.key, all: o.all, fresh: o.fresh }; })())),
      hours: hours.map((n, i) => (i > nowHour ? null : n)),
    },
    today: { ...dayOut(dayKey(T0)), cost: (() => { const c = costBlock(byDay.get(dayKey(T0)) || blank()); return c ? c.totals : null; })() },
    stats: { files: listed.files.length, filesRead, unchanged, reread, bytesRead, copies: skippedCopies, rebuilt, ms: Date.now() - T0 },
  };
  await writeAtomic(OUT_FILE, JSON.stringify(out));
  await writeAtomic(CACHE_FILE, JSON.stringify(cache));
  console.log(`tokens: ${listed.files.length} logs; read ${filesRead} (${bytesRead} bytes = ${(bytesRead / 1048576).toFixed(1)} MB; ${reread} read again from zero${rebuilt ? '; full rebuild' : ''}), ${unchanged} unchanged; copied messages skipped this run: ${skippedCopies}; ${Date.now() - T0} ms`);
}

main().catch((e) => { console.log(`tokens: failed (${e && e.message ? e.message : e}); the previous tokens.json stays.`); }).finally(() => { process.exitCode = 0; });
