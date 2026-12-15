#!/usr/bin/env node
// run-loop.mjs — keeps the live dashboard fresh. Cross-platform; Node built-ins only.
//
// Each cycle runs, as separate Node processes with the same --repo / --out / --config:
//   tokens.mjs     every tokensEveryMinutes (default 5): token counts from the local session logs, numbers only
//   collect.mjs    every collectEverySeconds (default 120): the facts and the page, no AI
//   summarize.mjs  every summaryEveryMinutes (default 15): the plain-words summary by a small model, and only when
//                  the facts changed (otherwise it makes no call)
// (the cadences are in config/settings.json). The loop writes { pid, startedAt } to loop.pid, touches loop.heartbeat
// every few seconds and logs to loop.log in the output folder (the log is cleared when it passes 1 MB). It refuses to
// start while another loop of the same output folder is alive, and exits within a few seconds when a file named
// "stop" appears in the output folder. A loop counts as alive only when its process exists AND its heartbeat is
// younger than three collect intervals: a loop.pid left behind by a crash or a restart, whose number the system has
// since given to another process, is stale and is removed.
//
// Usage (from the repository root):
//   node scripts/dashboard/run-loop.mjs --detach   start the loop in the background and return at once
//   node scripts/dashboard/run-loop.mjs --stop     ask a running loop to stop (creates the stop file)
//   node scripts/dashboard/run-loop.mjs --status   say whether a loop is running
//   node scripts/dashboard/run-loop.mjs --once     run one cycle (tokens, collect, summarize) and exit
//   node scripts/dashboard/run-loop.mjs            run in the foreground until stopped (Ctrl+C or the stop file)

import { appendFileSync, existsSync, readFileSync, statSync, unlinkSync, writeFileSync, mkdirSync, openSync, closeSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { SCRIPT_DIR, parseArgs, passArgs, resolveContext, readSettings } from './common.mjs';

const args = parseArgs();
const ctx = resolveContext(args);
const OUT = ctx.out;
const PID_FILE = path.join(OUT, 'loop.pid');
const LOG_FILE = path.join(OUT, 'loop.log');
const STOP_FILE = path.join(OUT, 'stop');
const HEARTBEAT_FILE = path.join(OUT, 'loop.heartbeat');
const childArgs = passArgs({ repo: ctx.repo, out: ctx.out, config: ctx.config });
mkdirSync(OUT, { recursive: true });

function log(message) {
  try {
    if (existsSync(LOG_FILE) && statSync(LOG_FILE).size > 1024 * 1024) writeFileSync(LOG_FILE, `${new Date().toISOString()} log cleared (over 1 MB)\n`, 'utf8');
    appendFileSync(LOG_FILE, `${new Date().toISOString()} ${message}\n`, 'utf8');
  } catch { /* the log is best effort */ }
}

function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}
let collectEveryMs = 120000;
// { pid } of a live loop, { stale: true } for a pid file that no live loop owns, or {} when there is no pid file.
function loopState() {
  let text;
  try { text = readFileSync(PID_FILE, 'utf8').trim(); } catch { return {}; }
  let pid = NaN;
  try { const j = JSON.parse(text); pid = Number(typeof j === 'object' && j ? j.pid : j); } catch { pid = Number(text); }
  if (pid === process.pid) return {};
  let beatAge = Infinity;
  try { beatAge = Date.now() - statSync(HEARTBEAT_FILE).mtimeMs; } catch { /* no heartbeat */ }
  if (alive(pid) && beatAge <= 3 * collectEveryMs) return { pid };
  return { stale: true };
}
function removeStale() { for (const f of [PID_FILE, HEARTBEAT_FILE]) { try { unlinkSync(f); } catch { /* ignore */ } } }
function runningPid() { const s = loopState(); if (s.stale) { removeStale(); log('removed a stale loop.pid (no live loop with a fresh heartbeat)'); } return s.pid || null; }
const beat = () => { try { writeFileSync(HEARTBEAT_FILE, new Date().toISOString(), 'ascii'); } catch { /* best effort */ } };

// One step as its own process, with a time limit; its output goes to the log.
function step(script, timeoutSec) {
  return new Promise((resolve) => {
    let out = '';
    let child;
    try {
      child = spawn(process.execPath, [path.join(SCRIPT_DIR, script), ...childArgs], { cwd: ctx.repo, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { log(`${script} could not run: ${e.message}`); resolve(1); return; }
    const timer = setTimeout(() => { try { child.kill(); } catch { /* ignore */ } log(`${script} stopped: still running after ${timeoutSec} seconds`); }, timeoutSec * 1000);
    child.stdout.on('data', (b) => { out += b; });
    child.stderr.on('data', (b) => { out += b; });
    child.on('error', (e) => { clearTimeout(timer); log(`${script} could not run: ${e.message}`); resolve(1); });
    child.on('close', (code) => {
      clearTimeout(timer);
      for (const line of out.split(/\r?\n/)) if (line.trim()) log(line.trim());
      resolve(code ?? 1);
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stopRequested = () => existsSync(STOP_FILE);

async function main() {
  const { settings } = await readSettings(ctx.config);
  collectEveryMs = Math.max(30, Number(settings.collectEverySeconds) || 120) * 1000;
  const tokensEveryMs = Math.max(1, Number(settings.tokensEveryMinutes) || 5) * 60000;
  const summaryEveryMs = Math.max(1, Number(settings.summaryEveryMinutes) || 15) * 60000;

  if (args.flags.has('--status')) {
    const s = loopState();
    if (s.stale) removeStale();
    console.log(s.pid ? `run-loop: running (pid ${s.pid}); log: ${path.relative(ctx.repo, LOG_FILE)}` : s.stale ? 'run-loop: not running (stale pid file removed)' : 'run-loop: not running');
    return 0;
  }
  if (args.flags.has('--stop')) {
    const pid = runningPid();
    if (!pid) { console.log('run-loop: no loop is running'); return 0; }
    writeFileSync(STOP_FILE, 'stop\n', 'utf8');
    console.log(`run-loop: asked the loop (pid ${pid}) to stop; it exits within a few seconds`);
    return 0;
  }
  if (args.flags.has('--detach')) {
    const pid = runningPid();
    if (pid) { console.log(`run-loop: already running (pid ${pid})`); return 0; }
    const fd = openSync(LOG_FILE, 'a'); closeSync(fd);
    const child = spawn(process.execPath, [path.join(SCRIPT_DIR, 'run-loop.mjs'), ...childArgs], { cwd: ctx.repo, detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
    console.log(`run-loop: started in the background (pid ${child.pid}). Open .project-map/dashboard/index.html; stop it with: node scripts/dashboard/run-loop.mjs --stop`);
    return 0;
  }

  if (args.flags.has('--once')) {
    const codes = [await step('tokens.mjs', 600), await step('collect.mjs', 60), await step('summarize.mjs', 240)];
    const bad = codes.some((c) => c !== 0);
    console.log(`run-loop --once: tokens ${codes[0]}, collect ${codes[1]}, summarize ${codes[2]} (exit codes); details in ${path.relative(ctx.repo, LOG_FILE)}`);
    return bad ? 1 : 0;
  }

  const other = runningPid();
  if (other) { log(`not started: a loop is already running (pid ${other})`); console.log(`run-loop: already running (pid ${other})`); return 0; }
  if (stopRequested()) { try { unlinkSync(STOP_FILE); } catch { /* ignore */ } log('removed an old stop file'); }
  writeFileSync(PID_FILE, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }), 'ascii');
  beat();
  // The heartbeat goes on during long steps too (a token count can take minutes the first time).
  const beatTimer = setInterval(beat, Math.min(30000, Math.floor(collectEveryMs / 3)));
  beatTimer.unref();
  log(`started (pid ${process.pid})`);
  const cleanup = () => {
    clearInterval(beatTimer);
    try { if (Number(JSON.parse(readFileSync(PID_FILE, 'utf8')).pid) === process.pid) { unlinkSync(PID_FILE); try { unlinkSync(HEARTBEAT_FILE); } catch { /* ignore */ } } } catch { /* ignore */ }
    try { unlinkSync(STOP_FILE); } catch { /* ignore */ }
  };
  process.on('SIGINT', () => { log('stopped (Ctrl+C)'); cleanup(); process.exit(0); });
  process.on('SIGTERM', () => { log('stopped (terminated)'); cleanup(); process.exit(0); });

  let lastTokens = 0, lastSummary = 0;
  while (!stopRequested()) {
    if (Date.now() - lastTokens >= tokensEveryMs) { await step('tokens.mjs', 600); lastTokens = Date.now(); if (stopRequested()) break; }
    beat();
    await step('collect.mjs', 60);
    if (Date.now() - lastSummary >= summaryEveryMs) { if (stopRequested()) break; await step('summarize.mjs', 240); lastSummary = Date.now(); }
    const until = Date.now() + collectEveryMs;
    while (Date.now() < until && !stopRequested()) await sleep(2000);
  }
  log('stopped (stop file found)');
  cleanup();
  return 0;
}

main().then((code) => { process.exitCode = code; }, (e) => { log(`failed: ${e && e.message ? e.message : e}`); console.error(`run-loop: failed: ${e && e.message ? e.message : e}`); process.exitCode = 1; });
