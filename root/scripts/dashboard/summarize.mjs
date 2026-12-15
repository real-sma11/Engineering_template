#!/usr/bin/env node
// summarize.mjs — optional plain-language summary for the dashboard, by a small model.
// Runs OUTSIDE the orchestrator's session. Reads data.json; only when the facts that matter
// changed (facts-hash.mjs vs summary.hash), or the stored summary is in an older shape, it calls
// the local Claude Code CLI headlessly: print mode, the model named by summaryModel in
// config/settings.json, NO tools, no MCP servers, no customizations, no saved session, a hard spend
// cap and an output-token request, facts on stdin. Without a model id, or without the CLI, it does
// nothing and the page's summary panel says "not available" with the reason.
// The model only transforms the JSON it is handed and answers with three short bullet lists:
//   summary.json = { now: [..], next: [..], needsYou: [..], generatedAt, factsHash, model, usage }
// On any failure the old summary stays and the script exits 0. Every call appends one line to
// summary-usage.log. Node built-ins only.
//
// Usage: node scripts/dashboard/summarize.mjs [--force] [--print-facts]
//   --force        call the model even when the facts are unchanged
//   --print-facts  print the facts the model would be given, and stop (no call, nothing written)

import { readFile, writeFile, appendFile, rename } from 'node:fs/promises';
import { spawn, execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { factsHash } from './facts-hash.mjs';
import { SCRIPT_DIR, parseArgs, resolveContext, readSettings, resolveClaude, modelIsSet, passArgs } from './common.mjs';

// Set in main() from the options and config/settings.json.
const ARGS = parseArgs();
let DIR = '';
let MODEL = '';
// Hard stop: the CLI's --max-budget-usd (summaryMaxBudgetUsd). With a small model one call costs a fraction of a
// cent; the default 0.03 leaves about ten times that. CLAUDE_CODE_MAX_OUTPUT_TOKENS (summaryMaxOutputTokens) caps
// each model turn, thinking included: set it too low and the answer runs out inside the thinking and the CLI fails;
// 4000 lets thinking and answer fit in one turn while the spend cap still bounds the cost.
let MAX_BUDGET_USD = '0.03';
let MAX_OUTPUT_TOKENS = '4000';
const CALL_TIMEOUT_MS = 180000;
const MAX_BULLETS = 5;
let LOG = '';

const SYSTEM_PROMPT = [
  'You write a short status note for the owner of a software project. The owner is not an engineer.',
  'You are given a JSON snapshot of facts about the project. Use only those facts; never guess or add anything.',
  'Write three short bullet lists in plain everyday words: "now" = what is happening now; "next" = what comes next;',
  '"needsYou" = what is waiting on the owner and what each item holds up.',
  'Each list has 2 to 5 bullets. Each bullet is one fact in at most 18 words; no bullet symbols, no paragraphs.',
  'Plan numbers are fine. Avoid technical jargon. Do not mention file paths.',
  'Reply with only one JSON object and nothing else: {"now": ["...", "..."], "next": ["...", "..."], "needsYou": ["...", "..."]}',
].join(' ');

function log(line) { return appendFile(LOG, `${new Date().toISOString()}\t${line}\n`, 'utf8').catch(() => {}); }
const minutesSince = (iso) => { const t = Date.parse(iso); return Number.isNaN(t) ? null : Math.max(0, Math.round((Date.now() - t) / 60000)); };

// The compact facts handed to the model (no paths; data.json is already scrubbed by collect.mjs).
function brief(d) {
  const plans = d.active?.plans || [];
  return {
    localTimeNow: new Date().toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    stagesInOrder: d.stages,
    atAGlance: d.strip && d.strip.available ? { plansBeingWorkedOn: d.strip.plans, tasksDone: `${d.strip.done} of ${d.strip.total}`, byStage: d.strip.byStage, waitingOnOwner: d.strip.waiting } : undefined,
    inFlight: plans.map((p) => ({
      plan: p.plan, title: p.title, wave: p.wave, stage: p.stage, minutesInStage: minutesSince(p.stageSince),
      tasks: p.tasks ? `${p.tasks.done} of ${p.tasks.total} done` : null, who: p.agent, note: p.note,
      quietForOver90Minutes: p.quiet || undefined,
      pullRequest: p.pr && p.pr.number ? { number: p.pr.number, draft: p.pr.isDraft, checks: p.pr.checks?.overall } : null,
    })),
    waitingOnOwner: (d.needsYou?.items || []).map((x) => ({ what: x.what, kind: x.kind, waitingMinutes: minutesSince(x.since), holdsUp: x.blocks, note: x.note })),
    buildServersRunningNow: (d.runs?.inProgress || []).map((r) => ({ check: r.plainName, forPlan: r.plan, onMain: r.onMain })),
    buildServersLastResults: (d.runs?.recent || []).map((r) => ({ check: r.plainName, forPlan: r.plan, onMain: r.onMain, result: r.result })),
    heavyLocalTestRuns: (d.locks?.list || []).map((l) => ({ run: l.words, heldByPlan: l.holder })),
    defectsNotFixed: (d.defects?.list || []).filter((x) => x.state !== 'fixed').map((x) => ({ what: x.what, kind: x.kinds, fixedBy: x.fixedBy, state: x.state })),
    waves: (d.waves?.list || []).map((w) => ({ wave: w.id, name: w.name, total: w.total, ...w.counts })),
    mergedRecently: (d.merged?.list || []).slice(0, 8).map((m) => ({ plan: m.plan, what: m.headline, date: m.date, live: m.live })),
    notYetLive: d.deploy?.available ? { productionBuildDate: d.deploy.deployedDate, plans: d.deploy.notYetLive.map((x) => x.plan), pausedScheduledJobs: d.deploy.pausedJobs } : null,
    decisionsToday: d.rulings?.isToday ? d.rulings.list.map((r) => r.text) : [],
    launchList: d.launch?.available ? `${d.launch.done} of ${d.launch.total} done` : null,
    planMergesLast14Days: d.throughput?.total ?? null,
    // Token counts go to the model as facts but NOT into the facts hash (they change all the time).
    tokens: d.tokens && d.tokens.available ? { thisWeekAllKinds: d.tokens.week.totals.all, thisWeekFresh: d.tokens.week.totals.fresh, todayAllKinds: d.tokens.today.all, source: "counted from the local session logs; cache reads are most of all-kinds" } : null,
  };
}

function callClaude(exe, input) {
  const args = [
    '-p',
    '--model', MODEL,
    '--tools', '',
    '--strict-mcp-config',
    '--safe-mode',
    '--disable-slash-commands',
    '--no-session-persistence',
    '--permission-mode', 'dontAsk',
    '--permission-prompts', 'none',
    '--output-format', 'json',
    '--max-budget-usd', MAX_BUDGET_USD,
    '--system-prompt', SYSTEM_PROMPT,
  ];
  const shown = [exe, ...args.map((a) => (a === SYSTEM_PROMPT ? `"<system prompt, ${a.length} chars>"` : a === '' ? '""' : a))].join(' ');
  console.log(`summarize: calling (cwd = OS temp folder, env CLAUDE_CODE_MAX_OUTPUT_TOKENS=${MAX_OUTPUT_TOKENS}, facts on stdin):\n  ${shown}`);
  return new Promise((resolve) => {
    let out = '', err = '', done = false;
    let child;
    try {
      child = spawn(exe, args, {
        cwd: os.tmpdir(),
        env: { ...process.env, CLAUDE_CODE_MAX_OUTPUT_TOKENS: MAX_OUTPUT_TOKENS },
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (e) { resolve({ ok: false, reason: `could not start the CLI: ${e.message}` }); return; }
    const timer = setTimeout(() => { if (!done) { done = true; try { child.kill(); } catch { /* ignore */ } resolve({ ok: false, reason: `no answer within ${CALL_TIMEOUT_MS / 1000} s` }); } }, CALL_TIMEOUT_MS);
    child.stdout.on('data', (b) => { out += b; });
    child.stderr.on('data', (b) => { err += b; });
    child.on('error', (e) => { if (!done) { done = true; clearTimeout(timer); resolve({ ok: false, reason: `the CLI failed to start: ${e.message}` }); } });
    child.on('close', (code) => {
      if (done) return; done = true; clearTimeout(timer);
      resolve({ ok: code === 0, code, stdout: out, stderr: err, reason: code === 0 ? '' : `the CLI exited with code ${code}: ${(err || out).trim().split(/\r?\n/).slice(-3).join(' | ').slice(0, 300)}` });
    });
    child.stdin.on('error', () => { /* reported via close */ });
    child.stdin.end(`Project status facts (JSON):\n${input}\n`);
  });
}

// One bullet list: accepts an array of strings, or a single string (one bullet).
function toBullets(v) {
  const arr = Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
  return arr
    .map((x) => String(x ?? '').replace(/\s+/g, ' ').replace(/^[-*•]\s*/, '').trim().slice(0, 220))
    .filter(Boolean)
    .slice(0, MAX_BULLETS);
}

function parseResult(stdout) {
  let env;
  try { env = JSON.parse(stdout.trim()); } catch {
    const i = stdout.lastIndexOf('{"type":"result"');
    if (i < 0) return { ok: false, reason: 'the CLI output was not JSON' };
    try { env = JSON.parse(stdout.slice(i).trim()); } catch { return { ok: false, reason: 'the CLI output was not JSON' }; }
  }
  const u = env.usage || {};
  const usage = {
    input: u.input_tokens ?? null, output: u.output_tokens ?? null,
    cacheRead: u.cache_read_input_tokens ?? null, cacheWrite: u.cache_creation_input_tokens ?? null,
    costUsd: env.total_cost_usd ?? null, ms: env.duration_ms ?? null, turns: env.num_turns ?? null,
    models: env.modelUsage ? Object.keys(env.modelUsage) : null,
  };
  usage.subtype = env.subtype || null;
  if (env.is_error || (env.subtype && env.subtype !== 'success')) return { ok: false, usage, reason: `the CLI reported an error (${env.subtype || 'error'}): ${String(env.result || '').slice(0, 200)}` };
  const text = String(env.result || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return { ok: false, usage, reason: 'the model did not answer with a JSON object' };
  let j;
  try { j = JSON.parse(text.slice(a, b + 1)); } catch { return { ok: false, usage, reason: 'the model answer was not valid JSON' }; }
  const res = { now: toBullets(j.now), next: toBullets(j.next), needsYou: toBullets(j.needsYou ?? j.you) };
  if ([res.now, res.next, res.needsYou].filter((l) => l.length).length < 2) return { ok: false, usage, reason: 'the model answer was missing lists' };
  return { ok: true, usage, summary: res };
}

function usageText(u) {
  if (!u) return 'tokens not reported';
  return `input=${u.input ?? '?'} output=${u.output ?? '?'} cache_read=${u.cacheRead ?? '?'} cache_write=${u.cacheWrite ?? '?'} cost_usd=${u.costUsd ?? '?'} turns=${u.turns ?? '?'} ms=${u.ms ?? '?'}${u.models ? ` models=${u.models.join(',')}` : ''}${u.subtype ? ` result=${u.subtype}` : ''}`;
}

async function main() {
  const ctx = resolveContext(ARGS);
  DIR = ctx.out; LOG = path.join(DIR, 'summary-usage.log');
  const { settings } = await readSettings(ctx.config);
  MODEL = settings.summaryModel;
  if (Number(settings.summaryMaxBudgetUsd) > 0) MAX_BUDGET_USD = String(Number(settings.summaryMaxBudgetUsd));
  if (Number(settings.summaryMaxOutputTokens) > 0) MAX_OUTPUT_TOKENS = String(Math.round(Number(settings.summaryMaxOutputTokens)));
  let data;
  try { data = JSON.parse(await readFile(path.join(DIR, 'data.json'), 'utf8')); }
  catch { console.log('summarize: data.json is missing or unreadable; run collect.mjs first. Nothing done.'); return; }
  if (ARGS.flags.has('--print-facts')) { console.log(JSON.stringify(brief(data), null, 2)); return; }
  const hash = factsHash(data);
  let old = null, oldShape = true;
  try { old = (await readFile(path.join(DIR, 'summary.hash'), 'utf8')).trim(); } catch { /* none yet */ }
  try { const s = JSON.parse(await readFile(path.join(DIR, 'summary.json'), 'utf8')); oldShape = !Array.isArray(s.now); } catch { /* none yet */ }
  if (old === hash && !oldShape && !ARGS.flags.has('--force')) { console.log(`summarize: the facts that matter are unchanged (hash ${hash}); no call made.`); return; }
  if (!modelIsSet(MODEL)) { console.log('summarize: no summary model is set (summaryModel in config/settings.json); nothing done.'); return; }
  const exe = resolveClaude();
  if (!exe) { console.log('summarize: the Claude Code CLI was not found on PATH; the old summary stays.'); await log('status=skipped\treason=cli-not-found'); return; }
  const input = JSON.stringify(brief(data));
  const r = await callClaude(exe, input);
  if (!r.ok) {
    const parsed = r.stdout ? parseResult(r.stdout) : null;
    console.log(`summarize: the call failed (${r.reason}); the old summary stays. ${parsed?.usage ? usageText(parsed.usage) : ''}`);
    await log(`status=failed\tmodel=${MODEL}\t${parsed?.usage ? usageText(parsed.usage).replace(/ /g, '\t') : 'tokens=unknown'}\treason=${r.reason.replace(/\s+/g, ' ').slice(0, 200)}`);
    return;
  }
  const p = parseResult(r.stdout);
  console.log(`summarize: usage: ${usageText(p.usage)}`);
  if (!p.ok) {
    console.log(`summarize: ${p.reason}; the old summary stays.`);
    await log(`status=failed\tmodel=${MODEL}\t${usageText(p.usage).replace(/ /g, '\t')}\treason=${p.reason}`);
    return;
  }
  const out = { now: p.summary.now, next: p.summary.next, needsYou: p.summary.needsYou, generatedAt: new Date().toISOString(), factsHash: hash, model: MODEL, usage: p.usage, inputChars: input.length };
  const tmp = path.join(DIR, `summary.json.tmp-${process.pid}`);
  await writeFile(tmp, JSON.stringify(out, null, 2), 'utf8');
  await rename(tmp, path.join(DIR, 'summary.json'));
  const htmp = path.join(DIR, `summary.hash.tmp-${process.pid}`);
  await writeFile(htmp, `${hash}\n`, 'utf8');
  await rename(htmp, path.join(DIR, 'summary.hash'));
  await log(`status=ok\tmodel=${MODEL}\t${usageText(p.usage).replace(/ /g, '\t')}\tinput_chars=${input.length}\tshape=bullets`);
  console.log(`summarize: wrote summary.json (hash ${hash}; ${out.now.length} + ${out.next.length} + ${out.needsYou.length} bullets).`);
  // Refresh the page at once so the new summary shows without waiting for the loop.
  await new Promise((res) => execFile(process.execPath, [path.join(SCRIPT_DIR, 'collect.mjs'), ...passArgs({ repo: ctx.repo, out: ctx.out, config: ctx.config })], { cwd: ctx.repo, windowsHide: true, timeout: 60000 }, () => res()));
}

main().catch(async (e) => {
  console.log(`summarize: unexpected error (${e && e.message ? e.message : e}); the old summary stays.`);
  await log(`status=failed\treason=unexpected:${String(e && e.message ? e.message : e).slice(0, 200)}`);
}).finally(() => { process.exitCode = 0; });
