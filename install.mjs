#!/usr/bin/env node
// install.mjs — copy the engineering template into a new project.
//
// What it does
//   Copies everything under engineering_template/root/ into the project root (the current directory), renaming:
//     dot-claude/ -> .claude/      dot-github/ -> .github/      (any path segment "dot-X" becomes ".X")
//     CLAUDE.template.md -> CLAUDE.md          *.template.json -> *.json
//   It NEVER overwrites an existing file: when the target exists with different content it writes "<name>.new"
//   beside it and lists it, so a person or the AI can merge by hand. An existing file with identical content is
//   skipped. With --force it overwrites instead.
//   root/gitignore.append.txt is not copied: each of its lines that the project's .gitignore lacks is appended to
//   .gitignore (the file is created if absent; existing lines are never removed or reordered; --dry-run only reports).
//   It then prints a summary and the {{PLACEHOLDER}} tokens still present in the files it wrote, with counts; tokens
//   under docs/templates/ are listed separately (filled each time a template is used — leave them).
//   It does NOT touch ~/.claude (memory and global skills are copied by the AI following the setup guide).
//
// Run it ONCE. After a successful real run it prints one line, exactly:
//   installer-run: <UTC date and time, e.g. 2026-01-31T09:15:00Z> files-created=<n> written-as-new=<n> overwritten=<n>
// which is recorded in docs/gate-reports/authority-setup/setup_log.md. When that file exists and holds a line that
// contains "installer-run:" anywhere (on its own, or inside a setup-log Events entry such as "- <date> phase 5: installer-run: ..."),
// install.mjs REFUSES to run again (exit 1), dry runs included, because a second run after the documents were filled
// writes a ".new" copy of every filled file. --force overrides the refusal (and then overwrites changed files).
//
// Usage (from the new project's root, which must be a git repository):
//   node engineering_template/install.mjs [--dry-run] [--force]
//
// Exit codes: 0 = done (or dry run done), 1 = refused: the setup log records an earlier run (use --force only if you
// mean it), 2 = usage error or precondition not met (no root/ folder, not a git repo).

import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const known = new Set(['--dry-run', '--force', '--help', '-h']);
for (const a of args) {
  if (!known.has(a)) {
    console.error(`install: unknown argument "${a}". Usage: node engineering_template/install.mjs [--dry-run] [--force]`);
    process.exit(2);
  }
}
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node engineering_template/install.mjs [--dry-run] [--force]');
  process.exit(0);
}
const dryRun = args.includes('--dry-run');
const force = args.includes('--force');

const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.join(here, 'root');
const dstRoot = process.cwd();

if (!existsSync(srcRoot) || !statSync(srcRoot).isDirectory()) {
  console.error(`install: "${srcRoot}" is missing. Run this from the project root as: node engineering_template/install.mjs`);
  process.exit(2);
}
if (!existsSync(path.join(dstRoot, '.git'))) {
  console.error(`install: "${dstRoot}" is not a git repository (no .git). Run "git init" first, then run this again.`);
  process.exit(2);
}

// Refuse to install the template onto itself.
if (path.resolve(dstRoot) === path.resolve(srcRoot) || path.resolve(dstRoot) === path.resolve(here)) {
  console.error('install: run this from the project root, not from inside engineering_template/.');
  process.exit(2);
}

// A forced base reinstall over even a partial release could silently bypass
// its pin. Keep this check standalone so the stock installer needs only root/.
function hybridTrace() {
  const stat = (name) => lstatSync(path.join(dstRoot, name), { throwIfNoEntry: false });
  for (const dir of ['.engineering', '.claude', '.claude/hooks', '.codex']) {
    const entry = stat(dir);
    if (entry && !entry.isDirectory()) return true;
  }
  for (const name of ['runtime.mjs', 'runtime.json', 'runtime-lock.json']) {
    if (stat('.engineering/' + name)) return true;
  }
  for (const name of ['.claude/hooks/guard-bash.mjs', '.claude/hooks/session-start.mjs',
                      '.codex/guard.mjs', '.codex/session.mjs']) {
    const entry = stat(name);
    if (entry && (!entry.isFile() || entry.nlink !== 1 ||
        readFileSync(path.join(dstRoot, name)).includes('// engineering-hybrid-v1'))) return true;
  }
  return false;
}
try {
  if (hybridTrace()) {
    console.error('install: hybrid runtime or unsafe hook path detected. Stop and review the installation, even with --force.');
    process.exit(1);
  }
} catch {
  console.error('install: cannot safely check for a hybrid runtime. Inspect the project before continuing.');
  process.exit(1);
}

// Refuse a second run once the setup log records the first one.
const setupLog = path.join(dstRoot, 'docs', 'gate-reports', 'authority-setup', 'setup_log.md');
if (!force && existsSync(setupLog)) {
  let logged = null;
  try {
    logged = readFileSync(setupLog, 'utf8').split(/\r?\n/).find((l) => /installer-run:/.test(l)) ?? null;
  } catch {
    logged = null;
  }
  if (logged) {
    console.error(
      'install: refused. docs/gate-reports/authority-setup/setup_log.md records that the installer already ran:\n' +
        `  ${logged.trim()}\n` +
        'A second run would write a ".new" copy beside every file filled since then. Do not re-run it. To copy one\n' +
        'missing file, copy it by hand from engineering_template/root/ (dot-claude -> .claude, dot-github -> .github).\n' +
        'Only if you really mean to overwrite the installed files with the template again: add --force.',
    );
    process.exit(1);
  }
}

const mapSegment = (seg, isLast) => {
  if (seg.startsWith('dot-') && seg.length > 4) return `.${seg.slice(4)}`;
  if (isLast) {
    if (seg === 'CLAUDE.template.md') return 'CLAUDE.md';
    if (seg.endsWith('.template.json')) return `${seg.slice(0, -'.template.json'.length)}.json`;
  }
  return seg;
};

const walk = (dir, rel = []) => {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, [...rel, name]));
    else out.push({ full, rel: [...rel, name] });
  }
  return out;
};

const created = [];
const skipped = [];
const sidecar = [];
const overwritten = [];
const written = []; // files whose content came from the template, for the placeholder scan

const sameContent = (a, b) => {
  try {
    return readFileSync(a).equals(readFileSync(b));
  } catch {
    return false;
  }
};

const GITIGNORE_APPEND = 'gitignore.append.txt';

for (const f of walk(srcRoot)) {
  if (f.rel.length === 1 && f.rel[0] === GITIGNORE_APPEND) continue; // handled below, never copied
  const mapped = f.rel.map((seg, i) => mapSegment(seg, i === f.rel.length - 1));
  const relOut = mapped.join('/');
  const target = path.join(dstRoot, ...mapped);
  const put = (dest) => {
    if (dryRun) return;
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(f.full, dest);
  };
  if (!existsSync(target)) {
    put(target);
    created.push(relOut);
    written.push({ rel: relOut, src: f.full });
  } else if (sameContent(f.full, target)) {
    skipped.push(`${relOut} (identical)`);
  } else if (force) {
    put(target);
    overwritten.push(relOut);
    written.push({ rel: relOut, src: f.full });
  } else {
    put(`${target}.new`);
    sidecar.push(`${relOut}.new  (existing ${relOut} kept)`);
    written.push({ rel: `${relOut}.new`, src: f.full });
  }
}

// .gitignore: append the lines from gitignore.append.txt that are missing; never remove or reorder.
const gitignoreAdded = [];
const appendSrc = path.join(srcRoot, GITIGNORE_APPEND);
if (existsSync(appendSrc)) {
  const wanted = readFileSync(appendSrc, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const giPath = path.join(dstRoot, '.gitignore');
  const existing = existsSync(giPath) ? readFileSync(giPath, 'utf8') : '';
  const have = new Set(existing.split(/\r?\n/).map((l) => l.trim()));
  for (const l of wanted) if (!have.has(l)) gitignoreAdded.push(l);
  if (gitignoreAdded.length > 0 && !dryRun) {
    const sep = existing === '' || existing.endsWith('\n') ? '' : '\n';
    writeFileSync(giPath, `${existing}${sep}${gitignoreAdded.join('\n')}\n`);
  }
}

const label = dryRun ? 'would be ' : '';
const list = (title, items) => {
  console.log(`${title}: ${items.length}`);
  for (const i of items) console.log(`  ${i}`);
};
console.log(`install: ${dryRun ? 'DRY RUN into' : 'installing into'} ${dstRoot}${force ? ' (--force)' : ''}`);
list(`${label}created`, created);
list(`${label}skipped (already exists, identical)`, skipped);
list(`${label}written as .new (already exists, different - merge by hand)`, sidecar);
if (force) list(`${label}overwritten`, overwritten);
list(`.gitignore lines ${dryRun ? 'that would be ' : ''}appended`, gitignoreAdded);

// Placeholder scan over the template content that was (or would be) written.
const tokenRe = /\{\{[A-Z][A-Z0-9_]*\}\}/g;
const counts = new Map(); // token -> { count, files:Set }
const templateCounts = new Map(); // the same, for files under docs/templates/
for (const w of written) {
  const bucket = w.rel.startsWith('docs/templates/') ? templateCounts : counts;
  let text;
  try {
    const buf = readFileSync(w.src);
    if (buf.includes(0)) continue; // binary
    text = buf.toString('utf8');
  } catch {
    continue;
  }
  for (const m of text.matchAll(tokenRe)) {
    const e = bucket.get(m[0]) ?? { count: 0, files: new Set() };
    e.count += 1;
    e.files.add(w.rel);
    bucket.set(m[0], e);
  }
}
console.log(`placeholders still present in the files ${dryRun ? 'that would be ' : ''}written: ${counts.size} distinct`);
for (const [tok, e] of [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  console.log(`  ${tok}  x${e.count} in ${e.files.size} file(s)`);
}
console.log(`placeholders under docs/templates/: ${templateCounts.size} distinct (filled each time a template is used — leave them)`);
for (const [tok, e] of [...templateCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  console.log(`  ${tok}  x${e.count} in ${e.files.size} file(s)`);
}
console.log(
  `install: ${created.length} created, ${skipped.length} skipped-existing, ${sidecar.length} written-as-.new` +
    (force ? `, ${overwritten.length} overwritten` : '') +
    `, ${gitignoreAdded.length} .gitignore line(s) ${dryRun ? 'to append' : 'appended'}` +
    (dryRun ? ' (dry run: nothing was written)' : ''),
);
if (sidecar.length > 0) console.log('install: merge each .new file into its original, then delete the .new file.');
if (!dryRun) {
  const when = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  console.log('install: record this exact line in docs/gate-reports/authority-setup/setup_log.md (it stops a second run):');
  console.log(`installer-run: ${when} files-created=${created.length} written-as-new=${sidecar.length} overwritten=${overwritten.length}`);
}
process.exit(0);
