#!/usr/bin/env node
// plan-lint.mjs — check plan files against the plan format.
//
// Checks every file in docs/plans/ whose name matches ^\d{3}_.+\.md$ (README.md and other files are skipped), or only
// the files named on the command line. HTML comments (<!-- ... -->, single or multi line) are removed before anything
// is read, so the instructions and examples in the plan template are not counted or mistaken for content.
// Sections beyond 8 (9 Authority Note, 10 Review history ...) are allowed; only 1 to 8 are required, in order.
//   FAIL  (a named file) the file name is not NNN_descriptive_name.md (three digits, underscore, lower snake case)
//   FAIL  first H1 is not "# Plan NNN: <title>" or NNN differs from the file number
//   FAIL  a required metadata field is missing: Status, Created, Risk class, Branch, Task ID prefix, Authority docs
//   FAIL  Status is not one of PROPOSED / IN PROGRESS / DONE / SUPERSEDED / BLOCKED
//   FAIL  sections "## 1." ... "## 8." are not all present, in order
//   FAIL  more than 20,000 words, or more than 30 task bullets ("- [ ] **" / "- [x] **")
//   FAIL  an unresolved [NEEDS CLARIFICATION: ...] marker (outside backticks and fenced code) while Status is
//         IN PROGRESS or DONE
//   FAIL  two plan files share a number
//   WARN  a [P] task without a "Disjoint writes:" / "Write set:" note (on the bullet or in the section 6 preamble)
//   WARN  a [x] task without a ✅ closing note
//   WARN  a task box in section 6 that is not written "- [ ] **" or "- [x] **": the checks above do not see that task
//   WARN  Created is not YYYY-MM-DD; Risk class does not start with Class A / B / C
//
// Usage: node scripts/eng/plan-lint.mjs [--root <project root>] [file ...]
// Output: one line per finding "FAIL|WARN <file>: <message>", then a summary line.
// Exit codes: 0 = no FAIL, 1 = at least one FAIL, 2 = usage error.
// Also exports lintPlans(root, files?) for scripts/eng/drift-check.mjs, and the readers of a plan's text for
// scripts/eng/closeout-guard.mjs.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_WORDS = 20000;
export const MAX_TASKS = 30;
export const STATUSES = ['IN PROGRESS', 'PROPOSED', 'DONE', 'SUPERSEDED', 'BLOCKED'];
export const REQUIRED_FIELDS = ['Status', 'Created', 'Risk class', 'Branch', 'Task ID prefix', 'Authority docs'];

// Blank out fenced code blocks (keeping line numbers) and report which lines are fenced.
export const maskFences = (lines) => {
  let fence = null;
  return lines.map((line) => {
    const m = /^\s*(```+|~~~+)/.exec(line);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      return '';
    }
    if (m) {
      fence = m[1];
      return '';
    }
    return line;
  });
};

const stripInlineCode = (line) => line.replace(/`+[^`]*`+/g, '');

// Remove HTML comments but keep the line breaks inside them, so reported line numbers stay right.
export const stripHtmlComments = (text) => text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''));

// A plan's lines as every reader here and in closeout-guard.mjs sees them: without comments and fenced code.
export const planLines = (rawText) => maskFences(stripHtmlComments(rawText).replace(/\r\n/g, '\n').split('\n'));

// The metadata header: bold-key lines before the first "## " heading, by lower-case key.
export const headerFields = (lines) => {
  const firstH2 = lines.findIndex((l) => /^## /.test(l));
  const fields = new Map();
  for (const l of lines.slice(0, firstH2 < 0 ? lines.length : firstH2)) {
    const m = /^\s*(?:[-*]\s+)?\*\*([^*:]+?)(?::\*\*|\*\*:)\s*(.*)$/.exec(l);
    if (m) fields.set(m[1].trim().toLowerCase(), m[2].trim());
  }
  return fields;
};

// The one of STATUSES a Status text starts with, or null.
export const statusOf = (text) => {
  const v = text.replace(/[*`]/g, '').trim().toUpperCase();
  return STATUSES.find((s) => v === s || v.startsWith(`${s} `) || v.startsWith(`${s}(`) || v.startsWith(`${s}—`) || v.startsWith(`${s}-`) || v.startsWith(`${s}:`)) ?? null;
};

// Every task box of section 6, however its bullet is written: { line, open, readable, id, body }. `readable` is the
// form the checks below count ("- [ ] **"); `id` is null for a box without an id such as ABC-001. An empty box or one with
// another mark (~ - / or a no-break space) is open; followed by "(" it is a link.
export const taskBoxes = (lines) => {
  const from = lines.findIndex((l) => /^## 6\.\s/.test(l));
  const boxes = [];
  for (let i = from + 1; from >= 0 && i < lines.length && !/^## 7\.\s/.test(lines[i]); i++) {
    const m = /^\s*(?:[-*+]|\d+[.)])\s+\[(?:([ xX])\]|[~/\u00a0-]?\](?!\())\s*(.*)$/.exec(lines[i]);
    if (m) boxes.push({ line: i + 1, open: !/[xX]/.test(m[1] ?? ''), readable: /^\s*- \[[ xX]\] \*\*/.test(lines[i]), id: /\b[A-Z][A-Z0-9]*-\d+/.exec(m[2])?.[0] ?? null, body: lines[i] });
    else if (/^#{1,6} /.test(lines[i])) boxes.push(null); // a heading ends the task before it
    else if (boxes.at(-1)) boxes.at(-1).body += `\n${lines[i]}`;
  }
  return boxes.filter(Boolean);
};

export const lintText = (relName, rawText) => {
  const text = stripHtmlComments(rawText);
  const findings = [];
  const add = (level, message) => findings.push({ level, file: relName, message });
  const base = path.basename(relName);
  const nameMatch = /^(\d{3})_([a-z0-9][a-z0-9_]*)\.md$/.exec(base);
  if (!nameMatch) add('FAIL', `file name must be NNN_descriptive_name.md (three digits, lower snake case), got "${base}"`);
  const fileNumber = nameMatch ? nameMatch[1] : null;

  const lines = planLines(rawText);

  // H1
  const h1Index = lines.findIndex((l) => /^# /.test(l));
  if (h1Index < 0) add('FAIL', 'no H1 title line (expected "# Plan NNN: <description>")');
  else {
    const h1 = /^# Plan (\d{3}): (\S.*)$/.exec(lines[h1Index]);
    if (!h1) add('FAIL', `H1 must be "# Plan NNN: <description>", got "${lines[h1Index].slice(0, 70)}"`);
    else if (fileNumber && h1[1] !== fileNumber) add('FAIL', `H1 says plan ${h1[1]} but the file number is ${fileNumber}`);
  }

  const fields = headerFields(lines);
  for (const f of REQUIRED_FIELDS) {
    if (!fields.has(f.toLowerCase())) add('FAIL', `metadata field "${f}" is missing (expected a "**${f}:** ..." line before the first section)`);
  }
  let status = null;
  if (fields.has('status')) {
    status = statusOf(fields.get('status'));
    if (!status) add('FAIL', `Status must start with one of ${STATUSES.join(' / ')}, got "${fields.get('status').slice(0, 50)}"`);
  }
  const created = fields.get('created');
  if (created !== undefined && !/^\d{4}-\d{2}-\d{2}\b/.test(created.replace(/[*`]/g, ''))) add('WARN', `Created should be YYYY-MM-DD, got "${created.slice(0, 30)}"`);
  const risk = fields.get('risk class');
  if (risk !== undefined && !/^(\*\*)?`?Class [ABC]\b/.test(risk)) add('WARN', 'Risk class should start with "Class A", "Class B" or "Class C"');

  // Sections 1..8 present, in order.
  const sectionAt = new Map();
  lines.forEach((l, i) => {
    const m = /^## (\d+)\.\s/.exec(l);
    if (m && !sectionAt.has(Number(m[1]))) sectionAt.set(Number(m[1]), i);
  });
  let lastIdx = -1;
  for (let n = 1; n <= 8; n++) {
    if (!sectionAt.has(n)) add('FAIL', `section "## ${n}. <title>" is missing`);
    else {
      if (sectionAt.get(n) < lastIdx) add('FAIL', `section ${n} appears before an earlier-numbered section (sections must be in order)`);
      lastIdx = Math.max(lastIdx, sectionAt.get(n));
    }
  }

  // Size.
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) add('FAIL', `${words} words exceeds the ${MAX_WORDS}-word limit (split the plan before review)`);

  // Tasks: a bullet plus its continuation lines up to the next bullet, heading or end.
  const tasks = [];
  lines.forEach((l, i) => {
    if (/^\s*- \[[ xX]\] \*\*/.test(l)) tasks.push({ start: i, head: l });
  });
  for (let t = 0; t < tasks.length; t++) {
    let end = t + 1 < tasks.length ? tasks[t + 1].start : lines.length;
    for (let i = tasks[t].start + 1; i < end; i++) {
      if (/^#{1,6} /.test(lines[i])) {
        end = i;
        break;
      }
    }
    tasks[t].body = lines.slice(tasks[t].start, end).join('\n');
  }
  if (tasks.length > MAX_TASKS) add('FAIL', `${tasks.length} task bullets exceeds the ${MAX_TASKS}-task limit (split the plan)`);

  const s6 = sectionAt.get(6);
  let preamble = '';
  if (s6 !== undefined) {
    const firstTask = tasks.find((t) => t.start > s6);
    preamble = lines.slice(s6, firstTask ? firstTask.start : s6 + 1).join('\n');
  }
  const disjointRe = /(disjoint writes|write set)\s*:/i;
  for (const t of tasks) {
    const id = /\*\*([^*]+)\*\*/.exec(t.head)?.[1] ?? `line ${t.start + 1}`;
    if (/\[P\]/.test(t.head) && !disjointRe.test(t.body) && !disjointRe.test(preamble)) {
      add('WARN', `task ${id} is tagged [P] but has no "Disjoint writes:" / "Write set:" note (on the bullet or in the section 6 preamble)`);
    }
    if (/^\s*- \[[xX]\]/.test(t.head) && !t.body.includes('✅')) add('WARN', `task ${id} is ticked [x] but has no "✅ Done - ..." note`);
  }

  // A box written another way is a task no check above sees.
  const unread = taskBoxes(lines).filter((b) => !b.readable).map((b) => b.line);
  if (unread.length > 0) add('WARN', `${unread.length} task boxes in section 6 cannot be read (line ${unread.slice(0, 5).join(', ')}${unread.length > 5 ? ', …' : ''}): write "- [x] **ABC-001** …"`);

  // Unresolved clarification markers.
  if (status === 'IN PROGRESS' || status === 'DONE') {
    const hits = [];
    lines.forEach((l, i) => {
      if (stripInlineCode(l).includes('[NEEDS CLARIFICATION:')) hits.push(i + 1);
    });
    // A marker may be split across lines after the opening text; the opening text is enough to detect it.
    if (hits.length > 0) add('FAIL', `unresolved [NEEDS CLARIFICATION: ...] marker at line ${hits.slice(0, 5).join(', ')} while Status is ${status} (resolve it or move the plan back to PROPOSED)`);
  }
  return findings;
};

export const lintPlans = (root, files = null) => {
  const plansDir = path.join(root, 'docs', 'plans');
  const findings = [];
  let targets;
  if (files && files.length > 0) targets = files.map((f) => path.resolve(f));
  else if (existsSync(plansDir)) {
    targets = readdirSync(plansDir)
      .filter((n) => /^\d{3}_.+\.md$/.test(n))
      .sort()
      .map((n) => path.join(plansDir, n));
  } else targets = [];
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');
  for (const f of targets) {
    if (!existsSync(f)) {
      findings.push({ level: 'FAIL', file: rel(f), message: 'file not found' });
      continue;
    }
    findings.push(...lintText(rel(f), readFileSync(f, 'utf8')));
  }
  // Duplicate numbers, across the whole plans directory.
  const byNumber = new Map();
  if (existsSync(plansDir)) {
    for (const n of readdirSync(plansDir)) {
      const m = /^(\d{3})_.+\.md$/.exec(n);
      if (m) byNumber.set(m[1], [...(byNumber.get(m[1]) ?? []), n]);
    }
  }
  const targetNames = new Set(targets.map((t) => path.basename(t)));
  for (const [num, names] of byNumber) {
    if (names.length > 1 && names.some((n) => targetNames.has(n))) {
      findings.push({ level: 'FAIL', file: `docs/plans/${num}_*`, message: `plan number ${num} is used by ${names.length} files: ${names.join(', ')}` });
    }
  }
  return { findings, fileCount: targets.length };
};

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
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) root = path.resolve(argv[++i]);
    else if (argv[i].startsWith('--')) {
      console.error(`plan-lint: unknown option "${argv[i]}". Usage: plan-lint.mjs [--root <dir>] [file ...]`);
      process.exit(2);
    } else files.push(argv[i]);
  }
  const { findings, fileCount } = lintPlans(root, files);
  for (const f of findings) console.log(`${f.level} ${f.file}: ${f.message}`);
  const fails = findings.filter((f) => f.level === 'FAIL').length;
  const warns = findings.filter((f) => f.level === 'WARN').length;
  console.log(`plan-lint: ${fileCount} file(s), ${fails} FAIL, ${warns} WARN`);
  process.exit(fails > 0 ? 1 : 0);
}
