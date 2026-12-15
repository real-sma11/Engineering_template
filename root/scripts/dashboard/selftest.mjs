#!/usr/bin/env node
// selftest.mjs — proves the dashboard works in any repository. Node built-ins only; no network, no model call.
// Builds throwaway git repositories under the OS temp folder, runs the real scripts against them and checks the
// results. The gh tool and the Claude Code CLI are hidden from the scripts (DASHBOARD_GH / DASHBOARD_CLAUDE point at
// names that do not exist) and Claude Code's log folder is a temp folder (CLAUDE_CONFIG_DIR), so nothing on this
// computer is read or called.
//
// Usage: node scripts/dashboard/selftest.mjs [--keep]   (--keep leaves the temp folders for a look; their path is
// printed). Exit 0 = every check passed.

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
function node(cwd, script, ...a) {
  const r = spawnSync(process.execPath, [path.join(HERE, script), ...a], { cwd, env: ENV, encoding: 'utf8', windowsHide: true, timeout: 120000 });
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
} catch (e) {
  check('the self-test ran to the end', false, e && e.stack ? e.stack : String(e));
} finally {
  if (KEEP) console.log(`\nKept the test folders in ${ROOT}`);
  else try { rmSync(ROOT, { recursive: true, force: true }); } catch { /* best effort */ }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
