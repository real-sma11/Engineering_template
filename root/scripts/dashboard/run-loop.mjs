#!/usr/bin/env node
// run-loop.mjs — keeps the live dashboard fresh. Cross-platform; Node built-ins only.
//
// Each cycle runs, as separate Node processes with the same --repo / --out / --config:
//   tokens.mjs     every tokensEveryMinutes (default 5): token counts from the local session logs, numbers only
//   collect.mjs    every collectEverySeconds (default 120): the facts and the page, no AI
//   summarize.mjs  every summaryEveryMinutes (default 15): the plain-words summary by a small model, and only when
//                  the facts changed (otherwise it makes no call)
// (the cadences are in config/settings.json). The loop writes { pid, startedAt } to loop.pid and logs to loop.log in
// the output folder (the log is cleared when it passes 1 MB).
//
// One loop at a time, on the safe side:
// - A loop.pid counts as a running loop while a process with that number exists. It is stale (and removed by
//   --status, --stop, --detach or a new loop) only when no such process exists. A sleeping computer never makes a
//   live loop look stale, so a second loop is never started beside it.
// - Each loop checks every second or so that loop.pid still names it, and exits by itself when it does not (or when
//   the file "stop" appears). It removes loop.pid and the stop file on exit only when loop.pid names it.
// - Node cannot tell, without extra tools, whether a process number was given to another program after a restart.
//   If --status keeps saying "running" for a loop that cannot be running (for example just after a reboot), delete
//   .project-map/dashboard/loop.pid, then --detach: no loop then names it, and a new one starts (a loop that was in
//   fact running exits at its next check, as loop.pid no longer names it).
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
// The process number loop.pid names (null when there is no readable pid file).
function pidInFile() {
  let text;
  try { text = readFileSync(PID_FILE, 'utf8').trim(); } catch { return null; }
  try { const j = JSON.parse(text); const n = Number(typeof j === 'object' && j ? j.pid : j); return Number.isInteger(n) ? n : NaN; } catch { const n = Number(text); return Number.isInteger(n) ? n : NaN; }
}
// { pid } of a live loop, { stale: true } for a pid file whose process no longer exists, or {} when there is none.
function loopState() {
  const pid = pidInFile();
  if (pid === null) return {};
  if (pid === process.pid) return {};
  return alive(pid) ? { pid } : { stale: true };
}
function removeStale() { try { unlinkSync(PID_FILE); } catch { /* ignore */ } }
function runningPid() { const s = loopState(); if (s.stale) { removeStale(); log('removed a stale loop.pid (its process no longer exists)'); } return s.pid || null; }
const ownsPidFile = () => pidInFile() === process.pid;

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
  const collectEveryMs = Math.max(30, Number(settings.collectEverySeconds) || 120) * 1000;
  const tokensEveryMs = Math.max(1, Number(settings.tokensEveryMinutes) || 5) * 60000;
  const summaryEveryMs = Math.max(1, Number(settings.summaryEveryMinutes) || 15) * 60000;

  if (args.flags.has('--status')) {
    const s = loopState();
    if (s.stale) removeStale();
    let line = s.pid ? `run-loop: running (pid ${s.pid}); log: ${path.relative(ctx.repo, LOG_FILE)}` : s.stale ? 'run-loop: not running (stale pid file removed)' : 'run-loop: not running';
    if (s.pid) {
      // The page's age tells a live loop from a process number reused after a reboot (no automatic takeover).
      let age = null;
      try { age = Date.now() - statSync(path.join(OUT, 'data.json')).mtimeMs; } catch { /* no page yet */ }
      line += age === null ? '; no page written yet' : `; page updated ${Math.round(age / 60000)} min ago`;
      if (age !== null && age > 3 * collectEveryMs) line += '; the page is stale: if this is after a reboot, delete .project-map/dashboard/loop.pid and run --detach';
    }
    console.log(line);
    return 0;
  }
  if (args.flags.has('--stop')) {
    const s = loopState();
    if (s.stale) { removeStale(); console.log('run-loop: no loop is running (stale pid file removed)'); return 0; }
    const pid = s.pid;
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
  log(`started (pid ${process.pid})`);
  // Only the loop that loop.pid names removes loop.pid and the stop file.
  const cleanup = () => {
    if (!ownsPidFile()) return;
    try { unlinkSync(STOP_FILE); } catch { /* ignore */ }
    try { unlinkSync(PID_FILE); } catch { /* ignore */ }
  };
  let why = '';
  const mustEnd = () => {
    if (stopRequested()) { why = 'stop file found'; return true; }
    if (!ownsPidFile()) { why = 'loop.pid no longer names this loop'; return true; }
    return false;
  };
  process.on('SIGINT', () => { log('stopped (Ctrl+C)'); cleanup(); process.exit(0); });
  process.on('SIGTERM', () => { log('stopped (terminated)'); cleanup(); process.exit(0); });

  let lastTokens = 0, lastSummary = 0;
  while (!mustEnd()) {
    if (Date.now() - lastTokens >= tokensEveryMs) { await step('tokens.mjs', 600); lastTokens = Date.now(); if (mustEnd()) break; }
    await step('collect.mjs', 60);
    if (mustEnd()) break;
    if (Date.now() - lastSummary >= summaryEveryMs) { await step('summarize.mjs', 240); lastSummary = Date.now(); }
    const until = Date.now() + collectEveryMs;
    while (Date.now() < until && !mustEnd()) await sleep(1000);
  }
  log(`stopped (${why || 'stop file found'})`);
  cleanup();
  return 0;
}

main().then((code) => { process.exitCode = code; }, (e) => { log(`failed: ${e && e.message ? e.message : e}`); console.error(`run-loop: failed: ${e && e.message ? e.message : e}`); process.exitCode = 1; });
