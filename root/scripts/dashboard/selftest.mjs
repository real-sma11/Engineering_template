#!/usr/bin/env node
// selftest.mjs — proves the dashboard works in any repository. Node built-ins only; no network, no model call.
// Builds throwaway git repositories under the OS temp folder, runs the real scripts against them and checks the
// results. The gh tool and the Claude Code CLI are hidden from the scripts (DASHBOARD_GH / DASHBOARD_CLAUDE point at
// names that do not exist) and Claude Code's log folder is a temp folder (CLAUDE_CONFIG_DIR), so nothing on this
// computer is read or called.
//
// Usage: node scripts/dashboard/selftest.mjs [--keep]   (--keep leaves the temp folders for a look; their path is
// printed). Exit 0 = every check passed.

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync, readdirSync, copyFileSync, utimesSync, statSync, symlinkSync } from 'node:fs';
import { spawnSync, execFileSync, spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KEEP = process.argv.includes('--keep');
const ROOT = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'dash-selftest-')));
const CLAUDE_HOME = path.join(ROOT, 'claude-home');
mkdirSync(path.join(CLAUDE_HOME, 'projects'), { recursive: true });
const ENV = {
  ...process.env,
  DASHBOARD_GH: 'dashboard-selftest-no-gh-tool',
  DASHBOARD_CLAUDE: path.join(ROOT, 'no-claude-cli-here'),
  CLAUDE_CONFIG_DIR: CLAUDE_HOME,
  GIT_AUTHOR_NAME: 'selftest', GIT_AUTHOR_EMAIL: 'selftest', GIT_COMMITTER_NAME: 'selftest', GIT_COMMITTER_EMAIL: 'selftest',
};

let passed = 0, failed = 0;
function check(name, ok, detail = '') {
  if (ok) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail}` : ''}`); }
}
function git(cwd, ...a) { return execFileSync('git', a, { cwd, env: ENV, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
function node(cwd, script, ...a) { return nodeIn(HERE, cwd, {}, script, ...a); }
function nodeIn(dir, cwd, env, script, ...a) {
  const r = spawnSync(process.execPath, [path.join(dir, script), ...a], { cwd, env: { ...ENV, ...env }, encoding: 'utf8', windowsHide: true, timeout: 120000 });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}
function newRepo(name) {
  const dir = path.join(ROOT, name);
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  git(dir, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  return path.resolve(git(dir, 'rev-parse', '--show-toplevel'));
}
function write(repo, rel, text) { const f = path.join(repo, rel); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, text, 'utf8'); }
const out = (repo) => path.join(repo, '.project-map', 'dashboard');
const readData = (repo) => JSON.parse(readFileSync(path.join(out(repo), 'data.json'), 'utf8'));
const readHtml = (repo) => readFileSync(path.join(out(repo), 'index.html'), 'utf8');
const threeFiles = (repo) => ['index.html', 'publish.html', 'data.json'].every((n) => existsSync(path.join(out(repo), n)));
// Every form an absolute path of the repo could take in JSON text.
function pathForms(p) {
  const fwd = p.replace(/\\/g, '/');
  return [...new Set([p, fwd, p.replace(/\\/g, '\\\\'), JSON.stringify(p).slice(1, -1), p.toLowerCase(), fwd.toLowerCase()])];
}
function plan(num, slug, status, ticked, open, extra = '') {
  const tasks = [...Array(ticked)].map((_, i) => `- [x] **T-${num}${i}** — done task.`).concat([...Array(open)].map((_, i) => `- [ ] **T-${num}${ticked + i}** — open task.`));
  return `# Plan ${num}: ${slug}\n\n**Status:** ${status}\n**Created:** 2026-01-01\n\n---\n\n## 1. Why This Plan Exists\n\nText.\n\n## 6. Tasks\n\n${tasks.join('\n')}\n${extra}\n## 7. Testing\n\n- [ ] not a task: outside section 6\n`;
}

// The numbers of one "At a glance" group as the page shows them: [[n], [done, total], ...] per stat cell.
function groupNumbers(html, title) {
  const at = html.indexOf(`<h4 class="strip-h">${title}</h4>`);
  if (at < 0) return null;
  const rest = html.slice(at + 10);
  const end = rest.search(/<h4 class="strip-h">|class="stagerow|<\/section>/);
  const part = end < 0 ? rest : rest.slice(0, end);
  const num = (x) => Number(String(x).replace(/[^\d]/g, ''));
  return [...part.matchAll(/<div class="stat-num">(?:<a[^>]*>)?([\d,]+)(?:<\/a>)?(?: <span class="stat-of">of ([\d,]+)<\/span>)?/g)].map((m) => (m[2] == null ? [num(m[1])] : [num(m[1]), num(m[2])]));
}
// The page without the inline data block (whose JSON is escaped separately).
const pageText = (html) => html.replace(/<script>\s*window\.DASHBOARD_DATA[\s\S]*?<\/script>/, '');
const dataBlock = (html) => (html.match(/window\.DASHBOARD_DATA = ([\s\S]*?);\n/) || [])[1] || '';
function copyScripts(to) {
  mkdirSync(path.join(to, 'config.example'), { recursive: true });
  for (const n of readdirSync(HERE)) if (n.endsWith('.mjs') || n === 'README.md') copyFileSync(path.join(HERE, n), path.join(to, n));
  for (const n of readdirSync(path.join(HERE, 'config.example'))) copyFileSync(path.join(HERE, 'config.example', n), path.join(to, 'config.example', n));
}

try {
  // ------------------------------------------------------------ 1. an empty new repository
  console.log('\n1. An empty new repository: no plans, no gh, no config, no commits');
  const r1 = newRepo('empty');
  let r = node(r1, 'collect.mjs');
  check('1a collect with no config exits 0', r.code === 0, r.out);
  check('1a it writes index.html, publish.html and data.json', threeFiles(r1));
  r = node(r1, 'collect.mjs', '--init');
  check('1b --init exits 0 and creates the config folder', r.code === 0 && existsSync(path.join(out(r1), 'config', 'settings.json')) && existsSync(path.join(out(r1), 'config', 'waves.json')), r.out);
  check('1b --init leaves the optional deploy.json and prices.json out', !existsSync(path.join(out(r1), 'config', 'deploy.json')) && !existsSync(path.join(out(r1), 'config', 'prices.json')));
  check('1b --init starts list files empty', readFileSync(path.join(out(r1), 'config', 'active.json'), 'utf8').trim() === '[]');
  r = node(r1, 'collect.mjs', '--init');
  check('1b a second --init overwrites nothing', /Created: none/.test(r.out), r.out);
  r = node(r1, 'collect.mjs');
  check('1c collect after --init exits 0', r.code === 0, r.out);
  check('1c it writes the three files', threeFiles(r1));
  {
    const d = readData(r1), html = readHtml(r1);
    const off = Object.entries(d.sources).filter(([, v]) => !v.ok);
    check('1c every unavailable source carries a reason', off.length > 0 && off.every(([, v]) => typeof v.reason === 'string' && v.reason.length > 5), JSON.stringify(off));
    const panels = [['pull requests', d.prs], ['build runs', d.runs], ['merged list', d.merged], ['this week', d.week], ['waves', d.waves], ['summary', d.summary], ['tokens', d.tokens], ['launch list', d.launch]];
    for (const [name, p] of panels) check(`1c ${name}: "not available" with a reason`, p && p.available === false && typeof p.reason === 'string' && p.reason.length > 5, JSON.stringify(p && { available: p.available, reason: p.reason }));
    check('1c the page shows each reason', panels.every(([, p]) => html.includes(String(p.reason).replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))));
    check('1c no GitHub remote is named as the reason', /no origin remote/.test(d.prs.reason), d.prs.reason);
    check('1c no commits is named as the reason', /no commits/.test(d.merged.reason), d.merged.reason);
    check('1c the summary says no model is set', /no summary model/.test(d.summary.reason), d.summary.reason);
    check('1c the page has no "undefined" or "NaN"', !/\bundefined\b|\bNaN\b/.test(html.replace(/<script>[\s\S]*<\/script>/, '')));
    check('1c "At a glance" is there with its "In work now" group', /At a glance/.test(html) && /In work now/.test(html));
  }

  // ------------------------------------------------------------ 2. a repository with plans
  console.log('\n2. A repository with numbered and older plans, waves and a card');
  const r2 = newRepo('withplans');
  git(r2, 'remote', 'add', 'origin', 'https://github.com/example/example.git');
  write(r2, 'docs/plans/README.md', '# Plans\n\n- [ ] not a plan: README.md is ignored\n');
  write(r2, 'docs/plans/old_plan_one.md', '# An older plan\n\n- [x] one\n- [x] two\n- [ ] three\n');
  write(r2, 'docs/plans/old_plan_two.md', '# Another older plan, no checklist\n');
  write(r2, 'docs/operations/things_to_do_at_launch.md', '# Launch\n\n<!--\n- [ ] **An example entry inside a comment** — not counted\n-->\n- [x] **Done thing** — x\n- [ ] **Open thing one** — y\n- [ ] **Open thing two** — z\n');
  git(r2, 'add', '-A'); git(r2, 'commit', '-q', '-m', 'Initial records');
  write(r2, 'docs/plans/001_first.md', plan('001', 'first', 'DONE (2026-01-05)', 3, 1));
  git(r2, 'add', '-A'); git(r2, 'commit', '-q', '-m', 'ABC-001: first plan (#1)');
  write(r2, 'docs/plans/002_second.md', plan('002', 'second', 'IN PROGRESS', 2, 3, '<!--\n- [ ] an example inside a comment is not a task\n-->\n'));
  write(r2, 'docs/plans/003_third.md', plan('003', 'third', 'PROPOSED', 0, 4));
  write(r2, 'docs/plans/004_fourth.md', plan('004', 'fourth', 'SUPERSEDED by Plan 003', 1, 1));
  git(r2, 'add', '-A'); git(r2, 'commit', '-q', '-m', 'Draft three plans');
  r = node(r2, 'collect.mjs', '--init');
  const cfg = path.join(out(r2), 'config');
  const hourAgo = new Date(Date.now() - 3600000).toISOString();
  writeFileSync(path.join(cfg, 'waves.json'), JSON.stringify([{ id: '1', name: 'First wave', plans: [1, 2, 3] }]));
  writeFileSync(path.join(cfg, 'active.json'), JSON.stringify([{ plan: 2, title: 'Second', wave: '1', stage: 'building', stageSince: hourAgo }]));
  writeFileSync(path.join(cfg, 'human.json'), JSON.stringify([{ what: 'Pick a colour', kind: 'decision', since: hourAgo, blocks: 'Plan 2' }, { what: 'Approve the launch text', kind: 'decision' }]));
  r = node(r2, 'collect.mjs');
  check('2 collect exits 0', r.code === 0, r.out);
  check('2 the final path check found nothing to remove on a clean page', !/final path check/.test(r.out), r.out);
  {
    const d = readData(r2), s = d.strip, pg = s.programme, h = d.history;
    // In work now: plan 2 only (building); its section 6 has 2 ticked of 5 (the commented example is not counted).
    check('2 In work now: 1 plan being worked on', s.plans === 1, JSON.stringify(s.plans));
    check('2 In work now: tasks done 2 of 5', s.done === 2 && s.total === 5, `${s.done} of ${s.total}`);
    check('2 In work now: waiting on you 2 (1 now, 1 coming up)', s.waiting === 2 && s.waitingNow === 1 && s.comingUp === 1, JSON.stringify([s.waiting, s.waitingNow, s.comingUp]));
    // Remaining (the wave: plans 1, 2, 3): plan 1 DONE counts its 3 ticked tasks only (3 of 3); plan 2 2 of 5;
    // plan 3 0 of 4. Plans 1 of 3; tasks 5 of 12.
    check('2 Remaining: plans completed 1 of 3', pg.plansDone === 1 && pg.plansTotal === 3, `${pg.plansDone} of ${pg.plansTotal}`);
    check('2 Remaining: tasks completed 5 of 12 (a finished plan counts its ticked tasks only)', pg.tasksDone === 5 && pg.tasksTotal === 12, `${pg.tasksDone} of ${pg.tasksTotal}`);
    // All time: plans 1, 2, 3 + the two older unnumbered plans (each completed, every checklist line counted: 3 + 0);
    // plan 4 is superseded and left out; README.md is not a plan. Plans 3 of 5; tasks 8 of 15.
    check('2 All time: plans completed 3 of 5', h.plansDone === 3 && h.plansTotal === 5, `${h.plansDone} of ${h.plansTotal}`);
    check('2 All time: tasks completed 8 of 15', h.tasksDone === 8 && h.tasksTotal === 15, `${h.tasksDone} of ${h.tasksTotal}`);
    check('2 All time: 1 superseded plan left out, 2 older plans counted with 3 checklist lines', h.superseded === 1 && h.legacyCounted === 2 && h.legacyTasks === 3, JSON.stringify(h));
    check('2 stage row: building = plan 2', JSON.stringify(s.byStage) === JSON.stringify([{ stage: 'building', plans: [2] }]), JSON.stringify(s.byStage));
    check('2 this week: 1 pull request merged; plan 1 merged with 3 tasks (found from the plan file it touched)', d.week.available && d.week.prsMerged === 1 && JSON.stringify(d.week.mergedPlans) === '[1]' && d.week.mergedTasks === 3, JSON.stringify({ prs: d.week.prsMerged, plans: d.week.mergedPlans, tasks: d.week.mergedTasks, reason: d.week.reason }));
    check('2 the merged list names plan 1 on its merge', d.merged.available && d.merged.list.some((x) => x.plan === 1 && x.pr === 1), JSON.stringify(d.merged.list));
    check('2 launch list: 1 of 3 done (the commented example is not counted)', d.launch.available && d.launch.done === 1 && d.launch.total === 3);
    check('2 pull requests: "not available" because gh is missing', d.prs.available === false && /gh tool was not found/.test(d.prs.reason), d.prs.reason);
    check('2 the plan card reads its tasks from the main checkout', d.active.plans[0].tasks && d.active.plans[0].tasks.done === 2 && d.active.plans[0].tasks.total === 5);
    const html = readHtml(r2);
    check('2 the page shows the three "At a glance" groups', ['In work now', 'Remaining', 'All time, history included'].every((t) => html.includes(t)));
    // The same numbers as the built page shows them (not only data.json).
    const g1 = groupNumbers(html, 'In work now'), g2 = groupNumbers(html, 'Remaining'), g3 = groupNumbers(html, 'All time, history included');
    check('2 page, In work now: 1 plan · 2 of 5 tasks · 2 waiting', JSON.stringify(g1) === '[[1],[2,5],[2]]', JSON.stringify(g1));
    check('2 page, Remaining: 1 of 3 plans · 5 of 12 tasks', JSON.stringify(g2) === '[[1,3],[5,12]]', JSON.stringify(g2));
    check('2 page, All time: 3 of 5 plans · 8 of 15 tasks', JSON.stringify(g3) === '[[3,5],[8,15]]', JSON.stringify(g3));
  }

  // ------------------------------------------------------------ 3. no absolute path leaks
  console.log('\n3. data.json and the pages hold no absolute path of the test repositories');
  for (const repo of [r1, r2]) {
    const texts = ['data.json', 'index.html', 'publish.html'].map((n) => readFileSync(path.join(out(repo), n), 'utf8'));
    const forms = [...pathForms(repo), ...pathForms(ROOT)];
    const hit = forms.find((f) => texts.some((t) => t.includes(f)));
    check(`3 no absolute path in the output of ${path.basename(repo)}`, !hit, hit ? `found: ${hit}` : '');
  }

  // ------------------------------------------------------------ 4. the phone copy
  console.log('\n4. wrap-publish.mjs');
  r = node(r2, 'wrap-publish.mjs');
  const phone = existsSync(path.join(out(r2), 'phone.html')) ? readFileSync(path.join(out(r2), 'phone.html'), 'utf8') : '';
  check('4 wrap-publish exits 0', r.code === 0, r.out);
  check('4 the wrapped page is a full page with the page body inside', /^<!DOCTYPE html>/.test(phone) && phone.includes('<main>') && phone.includes('At a glance') && phone.includes('window.DASHBOARD_DATA') && /<\/body><\/html>\s*$/.test(phone));

  // ------------------------------------------------------------ 5. one loop cycle, with token logs
  console.log('\n5. run-loop.mjs --once (tokens, collect, summarize), with fixture session logs');
  const slug = (p) => p.replace(/[^A-Za-z0-9]/g, '-');
  const now = new Date().toISOString();
  const usage = (id, i, o, cw, cr) => JSON.stringify({ timestamp: now, message: { id, model: 'claude-test-sonnet', usage: { input_tokens: i, output_tokens: o, cache_creation_input_tokens: cw, cache_read_input_tokens: cr } } });
  const projects = path.join(CLAUDE_HOME, 'projects');
  // The repository's own folder: message m1 streamed twice (counted once, at its largest), m2 once.
  write(projects, `${slug(r2)}/session-a.jsonl`, `${usage('m1', 10, 5, 0, 0)}\n${usage('m1', 10, 20, 0, 0)}\n${usage('m2', 1, 2, 3, 4)}\n{"type":"user","message":{"content":"text that is never read"}}\n`);
  // A plan worktree's folder ("<repo>-wt002" beside the repo) is counted; a look-alike folder is not.
  write(projects, `${slug(path.join(path.dirname(r2), `${path.basename(r2)}-wt002`))}/session-b.jsonl`, `${usage('m3', 100, 0, 0, 0)}\n`);
  write(projects, `${slug(r2)}X/session-c.jsonl`, `${usage('m4', 5000, 0, 0, 0)}\n`);
  r = node(r2, 'run-loop.mjs', '--once');
  check('5 run-loop --once exits 0', r.code === 0, r.out);
  const loopLog = existsSync(path.join(out(r2), 'loop.log')) ? readFileSync(path.join(out(r2), 'loop.log'), 'utf8') : '';
  check('5 the cycle ran tokens, collect and summarize', /tokens: /.test(loopLog) && /collect: wrote/.test(loopLog) && /summarize: /.test(loopLog), loopLog);
  check('5 --once leaves no loop.pid behind', !existsSync(path.join(out(r2), 'loop.pid')));
  {
    const t = JSON.parse(readFileSync(path.join(out(r2), 'tokens.json'), 'utf8'));
    // m1: 10 + 20; m2: 1 + 2 + 3 + 4; m3: 100. All kinds: 30 + 10 + 100 = 140. The look-alike folder (5000) is not read.
    check('5 tokens: this week = 140 (streamed message once, worktree folder in, look-alike folder out)', t.week && t.week.totals.all === 140, JSON.stringify(t.week ? t.week.totals : t));
    const tj = readFileSync(path.join(out(r2), 'tokens.json'), 'utf8');
    check('5 tokens.json holds numbers only (no message text, no session file names)', !/never read|session-a|session-b/.test(tj));
    const d = readData(r2);
    check('5 the page now has the token counts', d.tokens.available === true && d.tokens.week.totals.all === 140);
    check('5 the summary panel says why there is no summary', d.summary.available === false && /no summary model/.test(d.summary.reason), JSON.stringify(d.summary));
  }
  r = node(r2, 'run-loop.mjs', '--status');
  check('5 --status says not running', r.code === 0 && /not running/.test(r.out), r.out);
  // ------------------------------------------------------------ 6. odd paths, path leaks, escaping, the summary
  console.log('\n6. A repository in a folder with spaces and ( ) [ ] $ +: no path fragment leaks; text is escaped');
  const parent6 = path.join(ROOT, 'A dir (x+y) [z]$1');
  mkdirSync(parent6, { recursive: true });
  const r6 = (() => { const d = path.join(parent6, 'repo one'); mkdirSync(d); git(d, 'init', '-q'); git(d, 'symbolic-ref', 'HEAD', 'refs/heads/main'); return path.resolve(git(d, 'rev-parse', '--show-toplevel')); })();
  const dash6 = path.join(r6, 'scripts', 'dashboard');
  copyScripts(dash6);
  git(r6, 'remote', 'add', 'origin', 'https://github.com/example/example.git');
  const XS = '<script>alert(1)</script>', XI = '"><img src=x onerror=alert(2)>';
  write(r6, 'docs/plans/001_first.md', plan('001', 'first', 'IN PROGRESS', 1, 2));
  git(r6, 'add', 'docs'); git(r6, 'commit', '-q', '-m', `ABC-001: ${XS} ${XI} (#7)`);
  // A stand-in for the gh tool: DASHBOARD_GH is node, and "pr" / "run" are the scripts it then runs.
  write(r6, 'pr', `const a=process.argv.slice(2);if(a[0]==='list'){console.log(JSON.stringify([{number:9,title:${JSON.stringify(XS)},isDraft:true,headRefName:'plan/001_x',updatedAt:new Date().toISOString()}]))}else{console.log(JSON.stringify({number:9,state:'OPEN',isDraft:true,url:'javascript:alert(3)',statusCheckRollup:[]}))}`);
  write(r6, 'run', `console.log(JSON.stringify([{databaseId:1,name:${JSON.stringify(XI)},status:'completed',conclusion:'failure',headBranch:'x',event:'push',url:'javascript:alert(4)',createdAt:new Date().toISOString()}]))`);
  nodeIn(dash6, r6, {}, 'collect.mjs', '--init');
  const cfg6 = path.join(out(r6), 'config');
  const now6 = new Date().toISOString();
  const fileUrl = `file:///${encodeURI(r6.replace(/\\/g, '/').replace(/^\//, ''))}/notes.md`;
  writeFileSync(path.join(cfg6, 'settings.json'), JSON.stringify({ projectName: 'Leak test', summaryModel: 'small-test-model' }));
  writeFileSync(path.join(cfg6, 'waves.json'), JSON.stringify([{ id: '1', name: XS, plans: [1] }]));
  writeFileSync(path.join(cfg6, 'active.json'), JSON.stringify([{ plan: 1, title: XS + XI, wave: '1', stage: 'building', stageSince: now6, branch: 'plan/001_x',
    note: `see ${r6}\\notes.md and /home/john doe/secret and C:\\Users\\Jane Q\\x and ${fileUrl} done` }]));
  writeFileSync(path.join(cfg6, 'human.json'), JSON.stringify([{ what: XS, kind: XI, since: now6, note: `file at ${r6}/.env.local` }]));
  writeFileSync(path.join(cfg6, 'rulings.json'), JSON.stringify([{ date: now6.slice(0, 10), what: XI, said: XS }]));
  // A summary written for older facts: the page says a new one comes, and shows the bullets.
  writeFileSync(path.join(out(r6), 'summary.json'), JSON.stringify({ now: ['Plan 1 is being built'], next: ['Review'], needsYou: ['Nothing'], factsHash: 'older', model: 'small-test-model', generatedAt: now6 }));
  r = nodeIn(dash6, r6, { DASHBOARD_GH: process.execPath }, 'collect.mjs');
  check('6 collect exits 0', r.code === 0, r.out);
  const facts6 = nodeIn(dash6, r6, {}, 'summarize.mjs', '--print-facts');
  check('6 summarize --print-facts prints the facts it would send (no call)', facts6.code === 0 && /^\{/.test(facts6.out.trim()), facts6.out.slice(0, 300));
  {
    const needles = ['repo one', 'repo%20one', 'A dir', 'A%20dir', '(x+y)', 'john doe', 'doe/secret', 'Jane Q', 'Q\\x', 'notes.md', '.env.local', path.basename(ROOT), ...pathForms(os.homedir())];
    const outs = { 'data.json': readFileSync(path.join(out(r6), 'data.json'), 'utf8'), 'index.html': readHtml(r6), 'publish.html': readFileSync(path.join(out(r6), 'publish.html'), 'utf8'), 'summarize facts': facts6.out };
    for (const [n, t] of Object.entries(outs)) { const hit = needles.filter((x) => t.includes(x)); check(`6 no fragment of a local path in ${n}`, !hit.length, `found: ${hit.join(' | ')}`); }
    for (const n of ['index.html', 'publish.html']) {
      const t = n === 'index.html' ? readHtml(r6) : readFileSync(path.join(out(r6), n), 'utf8');
      const p = pageText(t);
      check(`6 ${n}: no raw <script> or <img> from the data`, !/<script>alert|<img src=x/.test(p), (p.match(/.{0,40}(<script>alert|<img src=x).{0,40}/) || [''])[0]);
      check(`6 ${n}: no javascript: link`, !/href="javascript:/i.test(t));
      check(`6 ${n}: the inline data cannot close its script block`, !/<\/script/i.test(dataBlock(t)));
      check(`6 ${n}: no unfilled \${...} in the page`, !/\$\{/.test(t), (t.match(/.{0,40}\$\{.{0,40}/) || [''])[0]);
      check(`6 ${n}: the summary is shown, marked as written for older facts`, p.includes('Plan 1 is being built') && /The facts have changed since it was written/.test(p) && /within 15 minutes/.test(p));
    }
  }
  // A forced fatal error (plansDir is not a text): exit 1, a minimal page, and no path in the message.
  writeFileSync(path.join(cfg6, 'settings.json'), JSON.stringify({ projectName: 'Leak test', plansDir: 5 }));
  r = nodeIn(dash6, r6, {}, 'collect.mjs');
  {
    const page = readHtml(r6);
    const needles = ['repo one', 'repo%20one', 'A dir', 'A%20dir', '(x+y)', '%5Bz%5D', path.basename(ROOT)];
    const hit = needles.filter((x) => r.out.includes(x) || page.includes(x));
    check('6 a fatal error exits 1 and writes a page saying what failed', r.code === 1 && /hit an error/.test(page), r.out.slice(0, 300));
    check('6 the fatal message (console and page) holds no fragment of the path', !hit.length, `found: ${hit.join(' | ')}\n      ${r.out.slice(0, 400)}`);
  }

  // ------------------------------------------------------------ 7. two files with one number; plans with no file
  console.log('\n7. Two plan files with one number, a plan only on a branch, plans with no file');
  const r7 = newRepo('twins');
  write(r7, 'docs/plans/005_twin_a.md', plan('005', 'twin a', 'PROPOSED', 0, 2));
  write(r7, 'docs/plans/005_twin_b.md', plan('005', 'twin b', 'DONE', 5, 0));
  git(r7, 'add', '-A'); git(r7, 'commit', '-q', '-m', 'Plans');
  git(r7, 'branch', 'plan/007_on_a_branch');
  node(r7, 'collect.mjs', '--init');
  // Plan 7 lives only on its branch; plan 8 has no file anywhere; plan 9 is listed to be written.
  writeFileSync(path.join(out(r7), 'config', 'waves.json'), JSON.stringify([{ id: '1', name: 'w', plans: [5, 7, 8, 9], toBeWritten: [9] }]));
  r = node(r7, 'collect.mjs');
  check('7 collect exits 0', r.code === 0, r.out);
  {
    const d = readData(r7), pg = d.strip.programme, h = d.history, html = readHtml(r7);
    const states = Object.fromEntries(d.waves.list[0].plans.map((p) => [p.plan, p.state]));
    const p5 = d.waves.list[0].plans.find((p) => p.plan === 5);
    check('7 plan 5: DONE from 005_twin_b.md, tasks 5 of 5 from the same file', states[5] === 'done' && p5.tasks && p5.tasks.done === 5 && p5.tasks.total === 5, JSON.stringify(p5));
    check('7 states: 7 on its own branch, 8 not written yet, 9 to be written', states[7] === 'branch' && states[8] === 'unwritten' && states[9] === 'towrite', JSON.stringify(states));
    // Remaining = every plan of the wave: 5 done (5 of 5 tasks), 7, 8, 9 with no tasks. Plans 1 of 4; tasks 5 of 5.
    check('7 Remaining: plans 1 of 4, tasks 5 of 5', pg.plansDone === 1 && pg.plansTotal === 4 && pg.tasksDone === 5 && pg.tasksTotal === 5, JSON.stringify(pg));
    // All time = plan documents: 5, 7 (its branch), 9 (listed to be written); 8 has no document and is left out.
    check('7 All time: plans 1 of 3, tasks 5 of 5 (plan 8 left out)', h.plansDone === 1 && h.plansTotal === 3 && h.tasksDone === 5 && h.tasksTotal === 5, JSON.stringify(h));
    check('7 a warning names the duplicate plan number', Array.isArray(d.warnings) && d.warnings.some((w) => /005/.test(w) && /005_twin_a\.md/.test(w) && /005_twin_b\.md/.test(w)), JSON.stringify(d.warnings));
    check('7 with no projectName and no GitHub remote the page is "This project", never the folder name', /<title>This project — live dashboard<\/title>/.test(html) && !html.includes('twins') && !JSON.stringify(d).includes('twins'), (html.match(/<title>[^<]*/) || [''])[0]);
    check('7 the page shows the warning and "not written yet"', /more than one file/.test(html) && /not written yet/.test(html));
    check('7 page, Remaining: 1 of 4 · 5 of 5; All time: 1 of 3 · 5 of 5', JSON.stringify(groupNumbers(html, 'Remaining')) === '[[1,4],[5,5]]' && JSON.stringify(groupNumbers(html, 'All time, history included')) === '[[1,3],[5,5]]', JSON.stringify([groupNumbers(html, 'Remaining'), groupNumbers(html, 'All time, history included')]));
  }
  // ------------------------------------------------------------ 8. folder names of several words, a home folder with
  // spaces, stage names holding a path, prose that must survive
  console.log('\n8. Paths with several spaced words, in notes, stage names, progress files and commit subjects');
  {
    const HOME8 = path.join(ROOT, 'Home Dir (J+K)', 'John Smith');
    const OTHER = path.join(ROOT, 'other place (q)', 'cfg dir');
    const PARENT = path.join(ROOT, 'Proj Area [z]$1+');
    for (const d of [HOME8, OTHER, PARENT]) mkdirSync(d, { recursive: true });
    const env8 = { USERPROFILE: HOME8, HOME: HOME8 };
    const r8 = (() => { const d = path.join(PARENT, 'repo one'); mkdirSync(d); git(d, 'init', '-q'); git(d, 'symbolic-ref', 'HEAD', 'refs/heads/main'); return path.resolve(git(d, 'rev-parse', '--show-toplevel')); })();
    const dash8 = path.join(r8, 'scripts', 'dashboard');
    copyScripts(dash8);
    git(r8, 'remote', 'add', 'origin', 'https://github.com/home/data.git');   // addresses holding /home/ and /data/
    write(r8, 'docs/plans/001_a.md', plan('001', 'a', 'IN PROGRESS', 1, 1));
    git(r8, 'add', 'docs'); git(r8, 'commit', '-q', '-m', `ABC-001: fix ${r8}\\sub dir\\f.md and https://example.com/app/z (#3)`);
    nodeIn(dash8, r8, env8, 'collect.mjs', '--init');
    const cfg8 = path.join(out(r8), 'config');
    const fwd = (p) => p.replace(/\\/g, '/');
    const now8 = new Date().toISOString();
    const notes = {
      gitQuoted: "fatal: detected dubious ownership in repository at 'E:/Shared Drive/Team Q Stuff/proj'",
      threeWords: 'C:\\Users\\Mary Ann Lee\\Documents\\x.md and more',
      projectFiles: 'see E:\\My Project Files\\notes.md and more',
      linuxThree: '/home/jane q doe/x and more',
      knownOld: `see ${r8} (old)\\x.md and ${r8}-wt001\\y.md and ${r8}2\\z.md and more`,
      knownSub: `see ${fwd(r8)}/a b c/x.md and more`,
      repoUpper: `see ${r8.toUpperCase()}\\X.md and more`,
      jsonEscaped: `cfg {"p":"${r8.replace(/\\/g, '\\\\')}\\\\n.md"} and more`,
      pct20: `see ${encodeURI(fwd(r8))}/n.md and ${pathToFileURL(path.join(r8, 'n.md')).href} and more`,
      homeSpace: `key in ${HOME8}\\.env.local and ${fwd(HOME8)}/Docs Two/x.md and ~/secret dir/x and more`,
      unknownSpaced: `see ${OTHER}\\file.txt and more`,
      unc: 'share \\\\server01\\Team Share\\Some Folder\\x.docx and more',
      linux: 'logs at /home/jane doe/proj x/log.txt and /Users/Ann Lee/a b/c and more',
      endOfNote: `the final item is ${OTHER}\\End Folder\\last file`,
      twoPaths: `copy ${OTHER}\\a b\\x to D:\\c d\\y then continue`,
      lists: 'paths: C:\\a, C:\\b; done',
      sentence: 'see D:\\x\\y. Next sentence here.',
      ghStart: 'https://github.com/o/r/pull/12 needs a look, logs in E:\\Users\\Ann Lee\\Secret Stuff\\x.log and more',
      oneDrive: `see ${HOME8}\\OneDrive - Acme, Inc\\Clients\\Big Deal.xlsx and more`,
      commaName: '/home/u/Smith, John/x and more',
      bang: 'E:\\Stuff\\Hello World! Again\\x and more',
      initials: 'E:\\Users\\J. R. Smith\\x.md and more',
      prose: 'Prose: and/or, 1/2, docs/plans, 2026/01/02, https://github.com/x/y, https://example.com/app/z?q=1, ratio 3:1 at 10:30, Note: done. a /tmp b, visit https://example.com/C:/x or s3://bucket/k.',
    };
    writeFileSync(path.join(cfg8, 'human.json'), JSON.stringify(Object.entries(notes).map(([k, v]) => ({ what: k, kind: 'decision', since: now8, note: v }))));
    writeFileSync(path.join(OTHER, 'progress.md'), `Working in ${OTHER}\\deep dir\\x and ${r8}\\y\n`);
    const stageWithPath = `building at ${OTHER}\\st`;
    writeFileSync(path.join(cfg8, 'active.json'), JSON.stringify([{ plan: 1, title: 'one', wave: '1', stage: stageWithPath, stageSince: now8, branch: 'plan/001_x', note: 'https://github.com/example/example/tree/main/data/home/x then C:\\Users\\Ann Lee\\Secret Stuff\\y.md and more', progressFile: path.join(OTHER, 'progress.md') }]));
    writeFileSync(path.join(cfg8, 'settings.json'), JSON.stringify({ projectName: 'Paths', summaryModel: `model in ${OTHER}\\m`, defaultBranch: 'main',
      stages: [{ name: stageWithPath, what: `runs in ${OTHER}\\w x` }, 'verifying', 'merged'], parkedStage: { name: `parked in ${OTHER}\\p q` },
      workflowNames: { CI: `checks in ${OTHER}\\c` }, requiredChecks: [`gate at ${OTHER}\\g`] }));
    writeFileSync(path.join(cfg8, 'waves.json'), JSON.stringify([{ id: '1', name: `wave in ${OTHER}\\v w`, plans: [1], note: notes.endOfNote }]));
    writeFileSync(path.join(cfg8, 'rulings.json'), JSON.stringify([{ date: now8.slice(0, 10), text: notes.threeWords }]));
    writeFileSync(path.join(cfg8, 'defects.json'), JSON.stringify([{ what: notes.linux, foundBy: notes.unc, note: notes.projectFiles }]));
    writeFileSync(path.join(cfg8, 'deploy.json'), JSON.stringify({ production: { commit: 'abc', note: notes.homeSpace }, notYetLive: [{ plan: 1, title: notes.knownSub }], pausedJobsNote: notes.unknownSpaced }));
    // A stand-in gh (as in scenario 6) whose addresses hold /data/ and /home/: they must survive and stay links.
    const PR8 = 'https://github.com/home/data/pull/12', RUN8 = 'https://github.com/home/data/actions/runs/7';
    write(r8, 'pr', `const a=process.argv.slice(2);if(a[0]==='list'){console.log(JSON.stringify([{number:12,title:'t',isDraft:true,headRefName:'plan/001_x',url:'${PR8}',updatedAt:new Date().toISOString()}]))}else{console.log(JSON.stringify({number:12,state:'OPEN',isDraft:true,url:'${PR8}',statusCheckRollup:[]}))}`);
    write(r8, 'run', `console.log(JSON.stringify([{databaseId:7,name:'CI',status:'completed',conclusion:'success',headBranch:'plan/001_x',event:'push',url:'${RUN8}',createdAt:new Date().toISOString()}]))`);
    env8.DASHBOARD_GH = process.execPath;
    r = nodeIn(dash8, r8, env8, 'collect.mjs');
    check('8 collect exits 0', r.code === 0, r.out);
    check('8 every field was scrubbed by its own check (the final path check found nothing left)', !/final path check/.test(r.out), r.out);
    nodeIn(dash8, r8, env8, 'wrap-publish.mjs');
    const facts8 = nodeIn(dash8, r8, env8, 'summarize.mjs', '--print-facts');
    const outs = { 'data.json': readFileSync(path.join(out(r8), 'data.json'), 'utf8'), 'index.html': readHtml(r8), 'publish.html': readFileSync(path.join(out(r8), 'publish.html'), 'utf8'), 'phone.html': readFileSync(path.join(out(r8), 'phone.html'), 'utf8'), 'summarize facts': facts8.out };
    const needles = ['repo one', 'REPO ONE', 'repo%20one', 'Proj Area', 'proj area', 'PROJ AREA', 'Proj%20Area', '[z]$1', 'John Smith', 'John%20Smith', 'Home Dir', 'other place', 'cfg dir', 'cfg%20dir', '(old)', 'wt001',
      'Team Share', 'Some Folder', 'Shared Drive', 'Team Q', 'Q Stuff', 'Mary Ann', 'Ann Lee', 'Lee\\Documents', 'My Project', 'Project Files', 'jane q', 'q doe', 'jane doe', 'doe/', 'proj x', 'a b/c', 'a b c', 'b c/x',
      'End Folder', 'last file', 'Secret Stuff', 'Inc\\Clients', 'Big Deal', 'Smith, John', 'John/x', 'Again\\', 'R. Smith', 'J. R.', 'deep dir', 'sub dir', 'Docs Two', 'secret dir', '.env.local', 'notes.md', 'n.md', 'x.docx', 'c d', 'w x', 'p q', 'v w', path.basename(ROOT), ...pathForms(HOME8)];
    for (const [n, t] of Object.entries(outs)) { const hit = needles.filter((x) => t.includes(x)); check(`8 no fragment of a local path in ${n}`, !hit.length, `found: ${hit.join(' | ')}`); }
    const d8 = JSON.parse(outs['data.json']);
    const after = Object.fromEntries(d8.needsYou.items.map((x) => [x.what, x.note]));
    check('8 prose survives: "done" after a list of paths', /; done$/.test(after.lists), after.lists);
    check('8 prose survives: the sentence after a path', /\. Next sentence here\.$/.test(after.sentence), after.sentence);
    check('8 prose survives: URLs, ratios, times and slashes in words are left alone', after.prose === notes.prose, after.prose);
    check('8 the stage holding a path is still matched to its card (scrubbed the same way)', d8.strip.byStage.length === 1 && d8.strip.byStage[0].plans[0] === 1 && !/other place/.test(d8.strip.byStage[0].stage), JSON.stringify(d8.strip.byStage));
    // A scrubbed page is unchanged by a second scrub (the final guard changes nothing on a clean page).
    check('8 a note that starts with a GitHub address keeps the address and loses the path', after.ghStart === 'https://github.com/o/r/pull/12 needs a look, logs in (a local path)', after.ghStart);
    const card8 = d8.active.plans.find((a) => a.plan === 1) || {};
    check('8 an active note that starts with a GitHub address (with /data/home/ in it) keeps it and loses the path', card8.note === 'https://github.com/example/example/tree/main/data/home/x then (a local path)', card8.note);
    for (const [k, v] of Object.entries({ oneDrive: 'see (a local path)', commaName: '(a local path)', bang: '(a local path)', initials: '(a local path)' })) check(`8 a folder name with punctuation is removed whole (${k})`, after[k] === v, after[k]);
    const html8 = outs['index.html'];
    check('8 the pull-request and run addresses survive and are still links', html8.includes(`href="${PR8}"`) && html8.includes(`href="${RUN8}"`) && outs['data.json'].includes(RUN8), [PR8, RUN8].map((u) => html8.includes(`href="${u}"`)).join(' '));
    check('8 the plain-text views of the notes show "(a local path)"', after.threeWords.includes('(a local path)') && after.endOfNote.includes('(a local path)'));
  }

  // ------------------------------------------------------------ 9. the loop: one at a time, stop, stale pid files
  console.log('\n9. run-loop.mjs: one loop at a time, --stop, a stale pid file, a pid file taken over');
  {
    const r9 = newRepo('loop');
    node(r9, 'collect.mjs', '--init');
    const pidFile = path.join(out(r9), 'loop.pid');
    const procs = [];
    const startLoop = () => { const c = spawn(process.execPath, [path.join(HERE, 'run-loop.mjs')], { cwd: r9, env: ENV, stdio: 'ignore', windowsHide: true }); c.exitedAt = null; c.on('exit', () => { c.exitedAt = Date.now(); }); procs.push(c); return c; };
    const wait = async (cond, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (cond()) return true; await new Promise((res) => setTimeout(res, 250)); } return cond(); };
    // A second foreground loop must refuse at once; if it does not, it is stopped after 20 s (and the check fails).
    const loopOnce = (cwd) => { const x = spawnSync(process.execPath, [path.join(HERE, 'run-loop.mjs')], { cwd, env: ENV, encoding: 'utf8', windowsHide: true, timeout: 20000 }); return { code: x.status, out: `${x.stdout || ''}${x.stderr || ''}${x.error ? ' (still running after 20 s: stopped)' : ''}` }; };
    const pidIn = () => { try { const j = JSON.parse(readFileSync(pidFile, 'utf8')); return Number(j.pid); } catch { try { return Number(readFileSync(pidFile, 'utf8')); } catch { return null; } } };
    try {
      const A = startLoop();
      check('9 a loop starts and names itself in loop.pid', await wait(() => pidIn() === A.pid, 20000), String(pidIn()));
      r = loopOnce(r9);
      check('9 a second loop is refused while the first runs', r.code === 0 && /already running/.test(r.out), r.out);
      const old = new Date(Date.now() - 3 * 3600000);
      // Old file times on loop.pid and on a heartbeat file (which an earlier version of the loop relied on).
      const beat9 = path.join(out(r9), 'loop.heartbeat');
      writeFileSync(beat9, 'x');
      for (const f of [pidFile, beat9]) utimesSync(f, old, old);
      const data9 = path.join(out(r9), 'data.json');
      await wait(() => existsSync(data9), 30000);
      if (existsSync(data9)) utimesSync(data9, old, old);
      r = node(r9, 'run-loop.mjs', '--status');
      check('9 --status shows the page age and says the page is stale when it is old (no takeover)', /page updated \d+ min ago; the page is stale: if this is after a reboot, delete .*loop\.pid and run --detach/.test(r.out) && pidIn() === A.pid, r.out);
      check('9 after the computer slept (old file times) the live loop is still "running"', /run-loop: running \(pid /.test(r.out), r.out);
      r = loopOnce(r9);
      check('9 ... and no second loop starts', /already running/.test(r.out) && A.exitedAt == null, r.out);
      // loop.pid rewritten to name another process: the loop that is no longer named exits by itself.
      writeFileSync(pidFile, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
      check('9 a loop whose loop.pid now names another process exits by itself', await wait(() => A.exitedAt != null, 15000));
      check('9 ... and leaves the pid file it does not own alone', pidIn() === process.pid);
      // A pid file naming a process that has ended is stale.
      const gone = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))'], { encoding: 'utf8' });
      writeFileSync(pidFile, JSON.stringify({ pid: Number(gone.stdout), startedAt: new Date().toISOString() }));
      r = node(r9, 'run-loop.mjs', '--status');
      check('9 a pid file naming an ended process: --status says stale and removes it', /not running \(stale pid file removed\)/.test(r.out) && !existsSync(pidFile), r.out);
      writeFileSync(pidFile, JSON.stringify({ pid: Number(gone.stdout), startedAt: new Date().toISOString() }));
      r = node(r9, 'run-loop.mjs', '--stop');
      check('9 --stop with a stale pid file cleans it up and says so', /stale pid file removed/.test(r.out) && !existsSync(pidFile), r.out);
      writeFileSync(pidFile, JSON.stringify({ pid: Number(gone.stdout), startedAt: new Date().toISOString() }));
      const C = startLoop();
      check('9 with a stale pid file a new loop starts', await wait(() => pidIn() === C.pid, 20000), String(pidIn()));
      r = node(r9, 'run-loop.mjs', '--stop');
      check('9 --stop: the loop exits within a few seconds and leaves no pid or stop file', await wait(() => C.exitedAt != null, 15000) && !existsSync(pidFile) && !existsSync(path.join(out(r9), 'stop')), r.out);
      check('9 no loop process is left', procs.every((p) => p.exitedAt != null));
      rmSync(beat9, { force: true });
    } finally {
      for (const p of procs) if (p.exitedAt == null) { try { p.kill(); } catch { /* ignore */ } }
    }
  }
  // ------------------------------------------------------------ 10. the codebase: lines by part and by kind
  console.log('\n10. Codebase: lines in total, code by part (tests in their own column), documents by kind, the cache');
  {
    const r10 = newRepo('codebase');
    const lines = (n, word = 'line') => [...Array(n)].map((_, i) => `${word} ${i}`).join('\n') + '\n';
    const files = {
      'apps/web/src/a.ts': 10, 'apps/web/src/a.test.ts': 4, 'apps/mobile/b.tsx': 5,
      'packages/core/generated/types.ts': 7, 'packages/core/src/x.ts': 3,
      'db/migrations/001_init.sql': 6,
      'scripts/build.mjs': 8, 'scripts/__tests__/build.test.mjs': 2,
      'e2e/journey.spec.ts': 3, 'setup.sh': 2, 'tools/rule/x.py': 4,
      'docs/plans/001_x.md': 5, 'docs/guides/g.md': 6, 'docs/top.md': 2, 'README.md': 3,
      '.claude/skills/s.md': 4, 'AGENTS.md': 1, 'packages/core/README.md': 2, 'docs/special/s.md': 3,
      // not counted: a lock file, data, a binary file and a "code" file that holds binary bytes
      'pnpm-lock.yaml': 100, 'data/records.json': 50,
    };
    for (const [f, n] of Object.entries(files)) write(r10, f, lines(n));
    writeFileSync(path.join(r10, 'image.png'), Buffer.from([137, 80, 78, 71, 0, 0, 10, 10]));
    writeFileSync(path.join(r10, 'packages/core/src/blob.ts'), Buffer.from([0, 1, 2, 10, 10, 10]));
    git(r10, 'add', '-A'); git(r10, 'commit', '-q', '-m', 'Layout');
    r = node(r10, 'collect.mjs', '--init');
    const cfg10 = path.join(out(r10), 'config');
    check('10 --init copies lines.json', existsSync(path.join(cfg10, 'lines.json')));
    writeFileSync(path.join(cfg10, 'lines.json'), JSON.stringify({
      codeRules: [{ prefix: 'tools/', group: 'Tooling', label: 'Build tools <b>x</b> C:\\Users\\Ann Lee\\Secret Stuff\\x' }],
      docRules: [{ prefix: 'docs/special/', label: 'Special <i>notes</i>' }],
    }));
    r = node(r10, 'collect.mjs');
    check('10 collect exits 0', r.code === 0, r.out);
    let d10 = readData(r10);
    const cb = d10.codebase || {};
    check('10 totals: 54 code lines (9 of them tests), 26 document lines, 80 in all; 11 code and 8 document files',
      cb.available && cb.code === 54 && cb.tests === 9 && cb.docs === 26 && cb.total === 80 && cb.codeFiles === 11 && cb.docFiles === 8,
      JSON.stringify({ code: cb.code, tests: cb.tests, docs: cb.docs, total: cb.total, codeFiles: cb.codeFiles, docFiles: cb.docFiles }));
    const rowsOf = (g) => ((cb.codeBy || []).find((x) => x.group === g) || { rows: [] }).rows.map((x) => `${x.label}:${x.code}/${x.tests}`).join(' ');
    check('10 a rule wins over the defaults (tools/ -> its own group, first)', (cb.codeBy || [])[0] && cb.codeBy[0].group === 'Tooling' && cb.codeBy[0].code === 4, JSON.stringify((cb.codeBy || []).map((g) => g.group)));
    check('10 workspace folders: one row per child (Apps: web 10 code + 4 tests, mobile 5)', rowsOf('Apps') === 'web:10/4 mobile:5/0', rowsOf('Apps'));
    check('10 generated code is its own group, outside the package', rowsOf('Generated code') === 'packages/core/generated:7/0' && rowsOf('Packages') === 'core:3/0', `${rowsOf('Generated code')} | ${rowsOf('Packages')}`);
    check('10 migrations are their own row', rowsOf('Migrations') === 'db/migrations:6/0', rowsOf('Migrations'));
    check('10 everything else: one row per top-level folder, root files together, tests in their column', rowsOf('Other code') === 'scripts:8/2 Root files:2/0 e2e:0/3', rowsOf('Other code'));
    const docs10 = (cb.docsBy || []).map((x) => `${x.label}:${x.lines}/${x.files}`).join(' ');
    check('10 documents by kind (a doc rule wins; docs/ children named after the folder)', docs10 === 'guides:6/1 Agent instructions:5/2 Plans:5/1 Root documents:3/1 Special <i>notes</i>:3/1 Notes beside the code:2/1 Top of docs:2/1', docs10);
    const html10 = readHtml(r10);
    check('10 the page shows the Codebase group and the by-part group', html10.includes('<h4 class="strip-h">Codebase</h4>') && html10.includes('<h4 class="strip-h">Codebase, by part</h4>') && html10.includes('strip-groups strip-groups-4'));
    check('10 "Lines in total" shows 80, with 54 code and 26 documents', /Lines in total<\/div><div class="stat-num">80<\/div>/.test(html10) && /<strong>54<\/strong> code/.test(html10) && /<strong>26<\/strong> documents/.test(html10));
    check('10 the box says the count is of the files as on disk at the first count after the commit', /as on disk at the first count after commit/.test(html10), (html10.match(/tracked files[^<]{0,200}/) || [''])[0]);
    check('10 labels are escaped and scrubbed (no markup, no path)', html10.includes('Build tools &lt;b&gt;x&lt;/b&gt; (a local path)') && html10.includes('Special &lt;i&gt;notes&lt;/i&gt;') && !html10.includes('Secret Stuff') && !JSON.stringify(d10).includes('Secret Stuff') && !html10.includes('<b>x</b>'));
    check('10 no NaN on the page', !/NaN/.test(pageText(html10)));
    // The cache: same commit and version -> the cached numbers are used; another version -> counted again.
    const cacheFile = path.join(out(r10), 'lines.cache.json');
    check('10 the count is cached in lines.cache.json (output folder, gitignored)', existsSync(cacheFile));
    const c = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
    writeFileSync(cacheFile, JSON.stringify({ ...c, total: 999999 }));
    node(r10, 'collect.mjs');
    check('10 cache hit: the same commit reuses the cached count', (readData(r10).codebase || {}).total === 999999, JSON.stringify(readData(r10).codebase));
    writeFileSync(cacheFile, JSON.stringify({ ...c, total: 999999, v: -1 }));
    node(r10, 'collect.mjs');
    check('10 cache miss on another version number: counted again', (readData(r10).codebase || {}).total === 80, JSON.stringify(readData(r10).codebase));
    write(r10, 'apps/web/src/new.ts', lines(20));
    git(r10, 'add', '-A'); git(r10, 'commit', '-q', '-m', 'More code');
    node(r10, 'collect.mjs');
    check('10 cache miss on a new commit: counted again', (readData(r10).codebase || {}).total === 100, JSON.stringify(readData(r10).codebase));

    // The cap: at most maxRows rows per box; the rest summed into "Other".
    const r10b = newRepo('codebase-cap');
    [['a', 9], ['b', 8], ['c', 7], ['d', 3], ['e', 2], ['f', 1]].forEach(([dname, n]) => { write(r10b, `${dname}/x.js`, lines(n)); write(r10b, `docs/${dname}/n.md`, lines(n)); });
    git(r10b, 'add', '-A'); git(r10b, 'commit', '-q', '-m', 'Many parts');
    node(r10b, 'collect.mjs', '--init');
    writeFileSync(path.join(out(r10b), 'config', 'lines.json'), JSON.stringify({ maxRows: 3 }));
    node(r10b, 'collect.mjs');
    const cbb = readData(r10b).codebase || { codeBy: [], docsBy: [] };
    const capCode = cbb.codeBy.map((g) => g.rows.map((x) => `${x.label}:${x.code}`).join(' ')).join(' | ');
    check('10 the cap: the 3 largest code rows, the rest in "Other (3 parts)"', capCode === 'a:9 b:8 c:7 Other (3 parts):6', capCode);
    const capDocs = cbb.docsBy.map((x) => `${x.label}:${x.lines}/${x.files}`).join(' ');
    check('10 the cap: the 3 largest document kinds, the rest in "Other (3 kinds)"', capDocs === 'a:9/1 b:8/1 c:7/1 Other (3 kinds):6/3', capDocs);

    // No code and no documents (only data): the boxes say so, no NaN, no empty table.
    const r10c = newRepo('codebase-data-only');
    write(r10c, 'data.json', '{}\n');
    git(r10c, 'add', '-A'); git(r10c, 'commit', '-q', '-m', 'Data only');
    node(r10c, 'collect.mjs', '--init');
    r = node(r10c, 'collect.mjs');
    const h10c = readHtml(r10c);
    check('10 a repository with no code and no documents: 0 lines, "none" shown, no NaN, no empty table', r.code === 0 && (readData(r10c).codebase || {}).total === 0 && /no code or document files are tracked/.test(h10c) && !/NaN/.test(pageText(h10c)) && !/<tbody><\/tbody>/.test(h10c), r.out);
  }

  // ------------------------------------------------------------ 11. a plan merged in several pull requests
  console.log('\n11. A plan merged in two pull requests counts once, and only when its plan file says DONE');
  {
    const r11 = newRepo('multi-pr');
    write(r11, 'docs/plans/005_split.md', plan('005', 'split', 'IN PROGRESS', 1, 1));
    write(r11, 'docs/plans/006_tooling.md', plan('006', 'tooling', 'IN PROGRESS', 1, 2));
    git(r11, 'add', '-A'); git(r11, 'commit', '-q', '-m', 'Plans');
    write(r11, 'a.js', '1\n'); git(r11, 'add', '-A'); git(r11, 'commit', '-q', '-m', 'ABC-005 (1 of 2): first half (#10)');
    write(r11, 'b.js', '1\n'); git(r11, 'add', '-A'); git(r11, 'commit', '-q', '-m', 'ABC-006 (tooling): a part of a plan still in work (#11)');
    write(r11, 'docs/plans/005_split.md', plan('005', 'split', 'DONE (2026-01-09)', 2, 0));
    git(r11, 'add', '-A'); git(r11, 'commit', '-q', '-m', 'ABC-005 (2 of 2): second half (#12)');
    node(r11, 'collect.mjs', '--init');
    writeFileSync(path.join(out(r11), 'config', 'settings.json'), JSON.stringify({ mergePlanPattern: '^ABC-(\\d{3})\\b' }));
    node(r11, 'collect.mjs');
    const w11 = readData(r11).week;
    check('11 with a title pattern: plan 5 (two parts, DONE) counts once; plan 6 (a part, not DONE) does not', w11.available && JSON.stringify(w11.mergedPlans) === '[5]' && w11.mergedTasks === 2 && w11.prsMerged === 3, JSON.stringify({ plans: w11.mergedPlans, tasks: w11.mergedTasks, prs: w11.prsMerged }));
    // Without a title pattern the plans come from the plan files the merges touched; the same rule applies to parts.
    const r11b = newRepo('multi-pr-files');
    write(r11b, 'docs/plans/007_a.md', plan('007', 'a', 'IN PROGRESS', 1, 1));
    write(r11b, 'docs/plans/008_b.md', plan('008', 'b', 'IN PROGRESS', 0, 2));
    git(r11b, 'add', '-A'); git(r11b, 'commit', '-q', '-m', 'Plans');
    write(r11b, 'docs/plans/007_a.md', plan('007', 'a', 'IN PROGRESS', 2, 1));
    git(r11b, 'add', '-A'); git(r11b, 'commit', '-q', '-m', 'Feature a, part 1 of 2 (1 of 2) (#20)');
    write(r11b, 'docs/plans/008_b.md', plan('008', 'b', 'IN PROGRESS', 1, 1));
    git(r11b, 'add', '-A'); git(r11b, 'commit', '-q', '-m', 'Feature b groundwork (1 of 3) (#21)');
    write(r11b, 'docs/plans/007_a.md', plan('007', 'a', 'DONE (2026-01-09)', 3, 0));
    git(r11b, 'add', '-A'); git(r11b, 'commit', '-q', '-m', 'Feature a (2 of 2) (#22)');
    node(r11b, 'collect.mjs', '--init');
    node(r11b, 'collect.mjs');
    const w11b = readData(r11b).week;
    check('11 from the plan files touched: plan 7 (two parts, DONE) counts once; plan 8 (a part, not DONE) does not', w11b.available && JSON.stringify(w11b.mergedPlans) === '[7]' && w11b.mergedTasks === 3, JSON.stringify({ plans: w11b.mergedPlans, tasks: w11b.mergedTasks }));
  }
  // ------------------------------------------------------------ 12. the codebase count: links, hostile settings, part markers
  console.log('\n12. Codebase: links are never followed, hostile or wrong-typed settings, the part-marker pattern');
  {
    const L12 = (n) => [...Array(n)].map((_, i) => `l${i}`).join('\n') + '\n';
    const r12 = newRepo('links');
    write(r12, 'a.js', L12(3)); write(r12, 'README.md', L12(2));
    const outside = path.join(ROOT, 'outside-12');
    mkdirSync(path.join(outside, 'dir'), { recursive: true });
    writeFileSync(path.join(outside, 'secret.md'), L12(777));
    writeFileSync(path.join(outside, 'dir', 'inner.md'), L12(555));
    git(r12, 'add', '-A');
    const blob = (text) => execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: r12, env: ENV, input: text, encoding: 'utf8' }).trim();
    // (a) an index entry with the symlink mode whose file on disk is a plain copy (a checkout without symlink support)
    git(r12, 'update-index', '--add', '--cacheinfo', `120000,${blob(outside)},link-by-mode.md`);
    writeFileSync(path.join(r12, 'link-by-mode.md'), L12(777));
    // (b) a tracked file inside a folder that is a link (junction on Windows) to a folder outside the repository
    let dirLink = true;
    try { symlinkSync(path.join(outside, 'dir'), path.join(r12, 'linkdir'), 'junction'); } catch { dirLink = false; }
    git(r12, 'update-index', '--add', '--cacheinfo', `100644,${blob(L12(555))},linkdir/inner.md`);
    // (c) an index entry with the plain-file mode whose path on disk is a symlink (needs symlink rights on Windows)
    let fileLink = true;
    try { symlinkSync(path.join(outside, 'secret.md'), path.join(r12, 'disk-link.md'), 'file'); } catch { fileLink = false; }
    git(r12, 'update-index', '--add', '--cacheinfo', `100644,${blob(L12(777))},disk-link.md`);
    git(r12, 'commit', '-q', '-m', 'Links');
    node(r12, 'collect.mjs', '--init');
    r = node(r12, 'collect.mjs');
    const c12 = readData(r12).codebase || {};
    check('12 a link is never read: only the 3 code and 2 document lines inside the repository are counted', c12.available && c12.code === 3 && c12.docs === 2 && c12.total === 5, JSON.stringify({ code: c12.code, docs: c12.docs, total: c12.total, skipped: c12.skipped }));
    check(`12 the skipped links are counted (${1 + (dirLink ? 1 : 0) + (fileLink ? 1 : 0)} of them)`, c12.skipped && c12.skipped.link === 1 + (dirLink ? 1 : 0) + (fileLink ? 1 : 0), JSON.stringify(c12.skipped));
    check('12 the outside files\' line counts never appear', !/\b(777|555)\b/.test(JSON.stringify(c12)), JSON.stringify(c12.docsBy));
    if (!dirLink) console.log('      (no folder link could be made here: the linked-folder case was not exercised)');
    if (!fileLink) console.log('      (no file symlink could be made here, e.g. Windows without symlink rights: the on-disk symlink case was not exercised)');

    // A hostile pattern: tested once before use, replaced by the default, the page still renders in time.
    const r12b = newRepo('hostile');
    write(r12b, `${'a'.repeat(32)}!.js`, L12(1)); write(r12b, 'b.test.js', L12(2));
    git(r12b, 'add', '-A'); git(r12b, 'commit', '-q', '-m', 'x');
    node(r12b, 'collect.mjs', '--init');
    writeFileSync(path.join(out(r12b), 'config', 'lines.json'), JSON.stringify({ testPattern: '^(a+)+$', generatedPattern: '(' }));
    const t12 = Date.now();
    r = node(r12b, 'collect.mjs');
    const ms12 = Date.now() - t12;
    const c12b = readData(r12b).codebase || {};
    check('12 a catastrophic testPattern does not stop the page: collect exits 0 well inside the budget', r.code === 0 && ms12 < 30000, `${ms12} ms; ${r.out}`);
    check('12 ... the slow and the invalid pattern are replaced by the defaults (the test file still counts as a test)', c12b.available && c12b.tests === 2 && c12b.code === 3, JSON.stringify({ tests: c12b.tests, code: c12b.code }));
    const h12b = readHtml(r12b);
    check('12 ... and the page says which patterns were replaced', /testPattern[^<]*too slow/.test(h12b) && /generatedPattern[^<]*not a valid pattern/.test(h12b), (h12b.match(/lines\.json[^<]{0,200}/g) || []).join(' | '));
    // The time budget: a count that takes longer stops, the boxes say so, the rest of the page renders.
    writeFileSync(path.join(out(r12b), 'config', 'lines.json'), JSON.stringify({ countBudgetSeconds: 0.000001 }));
    rmSync(path.join(out(r12b), 'lines.cache.json'), { force: true });
    r = node(r12b, 'collect.mjs');
    const c12c = readData(r12b).codebase || {};
    const h12c = readHtml(r12b);
    check('12 over the time budget: not available, "counting took too long", the rest of the page renders', r.code === 0 && c12c.available === false && /counting took too long/.test(c12c.reason || '') && h12c.includes('<h4 class="strip-h">In work now</h4>') && !existsSync(path.join(out(r12b), 'lines.cache.json')), JSON.stringify(c12c));
    // A pattern that passes the samples but is catastrophic on a real tracked name: tried on every name in the worker,
    // stopped, replaced by the default; the page is written within seconds.
    const r12k = newRepo('hostile-real-name');
    write(r12k, `${'k'.repeat(35)}!.js`, L12(1)); write(r12k, 'b.test.js', L12(2)); write(r12k, 'one.md', L12(1));
    git(r12k, 'add', '-A'); git(r12k, 'commit', '-q', '-m', 'x');
    node(r12k, 'collect.mjs', '--init');
    writeFileSync(path.join(out(r12k), 'config', 'lines.json'), JSON.stringify({ testPattern: '^(k+)+$' }));
    const t12k = Date.now();
    const x12k = spawnSync(process.execPath, [path.join(HERE, 'collect.mjs')], { cwd: r12k, env: ENV, encoding: 'utf8', windowsHide: true, timeout: 40000 });
    const ms12k = Date.now() - t12k;
    const c12k = existsSync(path.join(out(r12k), 'data.json')) ? (readData(r12k).codebase || {}) : {};
    const h12k = existsSync(path.join(out(r12k), 'index.html')) ? readHtml(r12k) : '';
    check('12 a pattern slow only on a real tracked name: collect finishes in seconds and exits 0', x12k.status === 0 && ms12k < 20000, `${ms12k} ms, status ${x12k.status}`);
    check('12 ... the default pattern is used (the test file still counts as a test), the page says so and is written', c12k.available && c12k.tests === 2 && /testPattern[^<]*too slow/.test(h12k) && h12k.includes('<h4 class="strip-h">In work now</h4>'), JSON.stringify({ tests: c12k.tests, notes: c12k.notes }));
    check('12 one file is "1 file", not "1 files"', /\b1 file\b/.test(h12k) && !/\b1 files\b/.test(h12k), (h12k.match(/\(\d+ %, [^)]*\)/g) || []).join(' | '));
    // Wrong-typed values: the default for that key, and a note naming the key.
    writeFileSync(path.join(out(r12b), 'config', 'lines.json'), JSON.stringify({ generatedPattern: { a: 1 }, codeExtensions: 'ts', maxRows: 'x', codeRules: 'x' }));
    r = node(r12b, 'collect.mjs');
    const c12d = readData(r12b).codebase || {};
    const h12d = readHtml(r12b);
    check('12 wrong-typed lines.json values: defaults used (the .js files still count)', c12d.available && c12d.code === 3, JSON.stringify({ code: c12d.code }));
    check('12 ... and the page names each wrong key', /lines settings partly invalid[^<]*codeExtensions[^<]*generatedPattern[^<]*maxRows/.test(h12d) && /codeRules/.test(h12d), (h12d.match(/lines settings[^<]{0,200}/) || [''])[0]);

    // Rule labels holding paths and markup: absent from the cache file, data.json and both pages.
    const r12f = newRepo('label-privacy');
    write(r12f, 'tools/x.py', L12(4)); write(r12f, 'docs/adr/a.md', L12(2));
    git(r12f, 'add', '-A'); git(r12f, 'commit', '-q', '-m', 'x');
    node(r12f, 'collect.mjs', '--init');
    writeFileSync(path.join(out(r12f), 'config', 'lines.json'), JSON.stringify({
      codeRules: [{ prefix: 'tools/', group: '<script>alert(1)</script> /home/ann lee/Private Folder/x', label: 'C:\\Users\\Ann Lee\\Secret Stuff\\x' }],
      docRules: [{ prefix: 'docs/adr/', label: '\\\\server\\share\\Board Minutes\\x' }] }));
    node(r12f, 'collect.mjs');
    for (const f of ['lines.cache.json', 'data.json', 'index.html', 'publish.html']) {
      const t = readFileSync(path.join(out(r12f), f), 'utf8');
      const hit = ['Ann Lee', 'Secret Stuff', 'Private Folder', 'Board Minutes', 'ann lee', '<script>alert'].filter((x) => t.includes(x));
      check(`12 rule labels with paths and markup: nothing of them in ${f}`, !hit.length, hit.join(' | '));
    }

    // The part-marker pattern: a digit before the bracket, so a Conventional Commit scope is not a part.
    const { DEFAULT_SETTINGS } = await import(pathToFileURL(path.join(HERE, 'common.mjs')).href);
    const partRe = new RegExp(DEFAULT_SETTINGS.mergePartPattern, 'i');
    const isPart = ['ABC-012 (tooling): x (#1)', 'ABC-012 (2 of 2): x (#2)', 'Feature (1 of 3) (#3)', 'Feature (part 2 of 3) (#4)', 'Plan 12 (tooling): x (#5)'];
    const notPart = ['feat(api): plan 012 first step (#31)', 'docs(readme): tidy (#32)', 'fix(core)!: y (#33)', 'Plan 011 first step (#30)', 'chore(deps-v2): bump (#34)', 'v2 (beta): notes (#35)', 'release 1.2 (rc): x (#36)'];
    check('12 the default part marker matches parts', isPart.every((x) => partRe.test(x)), isPart.filter((x) => !partRe.test(x)).join(' | '));
    check('12 ... and not Conventional Commit scopes', notPart.every((x) => !partRe.test(x)), notPart.filter((x) => partRe.test(x)).join(' | '));
    const r12e = newRepo('conventional');
    write(r12e, 'docs/plans/011_a.md', plan('011', 'a', 'IN PROGRESS', 0, 3)); write(r12e, 'docs/plans/012_b.md', plan('012', 'b', 'IN PROGRESS', 0, 3));
    git(r12e, 'add', '-A'); git(r12e, 'commit', '-q', '-m', 'Plans');
    write(r12e, 'docs/plans/011_a.md', plan('011', 'a', 'IN PROGRESS', 2, 1)); git(r12e, 'add', '-A'); git(r12e, 'commit', '-q', '-m', 'Plan 011 first step (#30)');
    write(r12e, 'docs/plans/012_b.md', plan('012', 'b', 'IN PROGRESS', 2, 1)); git(r12e, 'add', '-A'); git(r12e, 'commit', '-q', '-m', 'feat(api): plan 012 first step (#31)');
    node(r12e, 'collect.mjs', '--init');
    node(r12e, 'collect.mjs');
    const w12 = readData(r12e).week;
    check('12 a Conventional Commit merge keeps its plan (both plans merged this week)', JSON.stringify([...w12.mergedPlans].sort()) === '[11,12]', JSON.stringify(w12.mergedPlans));
  }
} catch (e) {
  check('the self-test ran to the end', false, e && e.stack ? e.stack : String(e));
} finally {
  if (KEEP) console.log(`\nKept the test folders in ${ROOT}`);
  else try { rmSync(ROOT, { recursive: true, force: true }); } catch { /* best effort */ }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
