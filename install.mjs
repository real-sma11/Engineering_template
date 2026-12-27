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

import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE =
  'Usage: node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>] [--show <path>] [--dry-run] [--force]';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.join(here, 'root');
const dstRoot = process.cwd();

// Every refusal is thrown before the first write and printed once, at the end of this file.
class Refusal extends Error {
  constructor(message, exit = 2) {
    super(message);
    this.exit = exit;
  }
}
const refuse = (message, exit) => {
  throw new Refusal(message, exit);
};

// ---- The command line ----

const VALUES = {
  '--only': 'needs a list of parts, for example --only claude,dashboard.',
  '--skip': 'needs a list of parts, for example --skip dashboard.',
  '--keep-authority': 'needs the folder that holds your rules documents.',
  '--show': 'needs a path.',
};
const FLAGS = new Set(['--dry-run', '--force', '--help', '-h', '--list-components']);
const parseArguments = (args) => {
  const o = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (FLAGS.has(a)) o[a] = true;
    else if (Object.hasOwn(VALUES, a)) {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('--')) refuse(`${a} ${VALUES[a]} ${USAGE}`);
      if (a in o) refuse(`${a} is given twice. ${USAGE}`);
      o[a] = value;
      i += 1;
    } else refuse(`unknown argument "${a}". ${USAGE}`);
  }
  const others = (...allowed) => Object.keys(o).some((k) => !allowed.includes(k));
  if (!o['--help'] && !o['-h']) {
    if (o['--list-components'] && others('--list-components')) refuse(`--list-components takes no other option. ${USAGE}`);
    if ('--show' in o && others('--show', '--keep-authority')) refuse(`--show takes no other option than --keep-authority. ${USAGE}`);
    if ('--only' in o && '--skip' in o) refuse(`--only and --skip cannot be combined. ${USAGE}`);
  }
  return o;
};

// ---- The parts (components.json) ----

const kitData = () => JSON.parse(readFileSync(path.join(here, 'components.json'), 'utf8'));
const inPart = (part, rel) => part.paths.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));

// The ids this run installs, in the order of components.json.
const selectParts = (parts, o) => {
  const mine = parts.filter((p) => p.installer === 'install.mjs').map((p) => p.id);
  const parse = (option) => {
    const ids = o[option].split(',').map((x) => x.trim()).filter(Boolean);
    if (ids.length === 0) refuse(`${option} ${VALUES[option]} ${USAGE}`);
    for (const id of ids) {
      if (!parts.some((p) => p.id === id)) refuse(`unknown part "${id}"; parts: ${parts.map((p) => p.id).join(', ')}`);
      if (id === 'codex') refuse('Codex is added with enable-codex.mjs; see CODEX_SETUP.md.');
    }
    return ids;
  };
  const keeps = '--keep-authority' in o;
  if ('--only' in o) {
    const only = parse('--only');
    if (keeps && only.includes('authority')) refuse('"authority" installs the kit\'s rules documents; --keep-authority keeps yours. Choose one.');
    return mine.filter((id) => only.includes(id));
  }
  const skip = '--skip' in o ? parse('--skip') : [];
  if (keeps) skip.push('authority');
  const chosen = mine.filter((id) => !skip.includes(id) && parts.find((p) => p.id === id).default);
  if (chosen.length === 0) refuse('nothing is left to install: --skip names every part.');
  return chosen;
};

// Each part a chosen part needs must be chosen or installed; a kept folder stands for the rules documents.
const checkNeeds = (parts, chosen, installed) => {
  const part = (id) => parts.find((p) => p.id === id);
  const missing = new Set();
  const visit = (id) => {
    for (const need of part(id).requires) {
      if (chosen.includes(need) || installed.has(need) || missing.has(need)) continue;
      missing.add(need);
      visit(need);
    }
  };
  chosen.forEach(visit);
  if (missing.size === 0) return;
  const first = chosen.find((id) => part(id).requires.some((need) => missing.has(need)));
  const need = part(first).requires.find((n) => missing.has(n));
  const all = parts.map((p) => p.id).filter((id) => chosen.includes(id) || missing.has(id));
  refuse(
    `"${first}" needs "${need}": add it (--only ${all.join(',')}) or ` +
      (need === 'authority' ? 'keep your own rules documents (--keep-authority <folder>).' : 'install it first.'),
  );
};

// ---- The record: the lines earlier runs left in the setup log ----

const SETUP_LOG = 'docs/gate-reports/authority-setup/setup_log.md';
const RECORD_LINE =
  /^.*installer-components: ([a-z]+(?:,[a-z]+)*)(?: authority=kept:(\S+))? installer-run: \S+ files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/;

const readProject = (rel) => {
  try {
    return readFileSync(path.join(dstRoot, ...rel.split('/')), 'utf8');
  } catch {
    return null;
  }
};

// { installed: Map(id -> the line that records it), kept: the kept folder or null }. A line without part names comes
// from a run that installed everything the kit had then. Prose that only mentions the words is not a record.
const readRecord = (parts) => {
  const record = { installed: new Map(), kept: null };
  const add = (id, line) => {
    if (!record.installed.has(id)) record.installed.set(id, line);
  };
  for (const raw of (readProject(SETUP_LOG) ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (raw.includes('installer-components:')) {
      const m = RECORD_LINE.exec(raw);
      const ids = m ? m[1].split(',') : [];
      if (!m || !ids.every((id) => parts.some((p) => p.id === id))) {
        if (!/files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/.test(raw)) continue;
        refuse(`the record line in ${SETUP_LOG} is damaged. Restore it as the installer printed it, then run again:\n  ${line}`);
      }
      ids.forEach((id) => add(id, line));
      if (m[2]) {
        if (record.kept && record.kept !== m[2]) refuse(`${SETUP_LOG} records two kept folders, ${record.kept} and ${m[2]}. Restore the record lines as the installer printed them, then run again.`);
        record.kept = m[2];
        add('authority', line);
      }
    } else if (raw.includes('installer-run:')) {
      add('authority', line);
      add('claude', line);
      if (existsSync(path.join(dstRoot, 'scripts', 'dashboard', 'collect.mjs'))) add('dashboard', line);
    }
  }
  return record;
};

// What an installed file must hold before the parts that depend on it can be added.
const missingMarkers = (part) => part.currentMarkers.filter((m) => !(readProject(m.file) ?? '').includes(m.text));

const codexActive = () => {
  const last = (readProject(SETUP_LOG) ?? '').split(/\r?\n/).filter((l) => l.startsWith('- codex-event: ')).at(-1);
  return last !== undefined && /"action":\s*"activate"/.test(last);
};

// Refuses to switch between kept and kit rules documents, and to install a recorded part again without --force.
const checkRecord = (chosen, record, keepOption, force) => {
  const own = record.installed.get('authority');
  if (record.kept && chosen.includes('authority')) {
    refuse(`this project keeps its rules documents in ${record.kept}; "authority" would install the kit's. Use --only claude,dashboard (add --force to overwrite).\n  ${own}`, 1);
  }
  if (keepOption !== undefined && own && !record.kept) {
    refuse(`the kit's rules documents are installed in this project; the installer never changes to kept documents (${keepOption}).\n  ${own}`, 1);
  }
  const again = chosen.filter((id) => record.installed.has(id));
  if (again.length > 0 && !force) {
    refuse(
      `refused. ${SETUP_LOG} records that the installer already ran:\n  ${record.installed.get(again[0])}\n` +
        `The part(s) ${again.join(', ')} are already installed. To add another part: --list-components, then --only <part>. ` +
        'To bring one file up to date: --show <path>, then merge it by hand. Only if you really mean to overwrite the installed files with the template again: add --force.',
      1,
    );
  }
};

const listParts = (parts, record) => {
  console.log('The parts of the engineering kit, and what this project has:');
  for (const p of parts) {
    console.log(`\n${p.id} - ${p.title}`);
    console.log(`  holds: ${p.holds}`);
    const needs = p.requires.map((n) => (n === 'authority' ? 'authority, or your own rules documents (--keep-authority <folder>)' : n));
    console.log(`  needs: ${needs.join(', ') || 'nothing'}`);
    const installed = p.id === 'codex' ? codexActive() : record.installed.has(p.id);
    const older = installed ? parts.filter((d) => d.requires.includes(p.id)).flatMap((d) => missingMarkers(d).map((m) => ({ ...m, by: d }))) : [];
    if (older.length === 0) console.log(`  state: ${installed ? 'installed' : 'not installed'}`);
    else {
      const files = [...new Set(older.map((m) => m.file))].join(', ');
      const guide = older.some((m) => m.by.id === 'codex') ? 'CODEX_SETUP.md' : 'AI_SETUP_GUIDE.md, "Choosing parts"';
      console.log(`  state: installed, but older than this kit: update ${files} first (install.mjs --show <file>; see ${guide})`);
      for (const m of older) console.log(`    ${m.file} lacks "${m.text}" (needed by ${m.by.title})`);
    }
    if (p.id === 'authority' && record.kept) console.log(`  folder: ${record.kept} (the owner's own documents)`);
  }
  console.log('\nTo install chosen parts: --only <part>,<part> or --skip <part>. Codex is added with enable-codex.mjs (CODEX_SETUP.md).');
};

// ---- The kit's files ----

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

const GITIGNORE_APPEND = 'gitignore.append.txt';

// Every file the kit installs: { full, source, rel, part }. root/gitignore.append.txt is never copied.
const kitFiles = (parts) =>
  walk(srcRoot)
    .filter((f) => !(f.rel.length === 1 && f.rel[0] === GITIGNORE_APPEND))
    .map((f) => {
      const source = f.rel.join('/');
      const rel = f.rel.map((seg, i) => mapSegment(seg, i === f.rel.length - 1)).join('/');
      return { full: f.full, source, rel, part: parts.find((p) => inPart(p, source))?.id };
    });

const at = (rel) => path.join(dstRoot, ...rel.split('/'));
const contentOf = (rel) => {
  try {
    return readFileSync(at(rel));
  } catch {
    return null;
  }
};

// Git in the project, without any override from the environment. Returns stdout, or null when git fails.
const git = (args, input) => {
  const env = { ...process.env };
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_PREFIX', 'GIT_NAMESPACE']) delete env[k];
  const res = spawnSync('git', ['-C', dstRoot, '--literal-pathspecs', ...args], { env, input, maxBuffer: 1 << 28, windowsHide: true });
  return res.status === 0 ? res.stdout : null;
};

// Of these files, the ones whose current text is not in the last commit: untracked, ignored, staged or changed.
const uncommitted = (files) => {
  if (files.length === 0) return [];
  const status = git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--no-renames', '--', ...files]);
  const flags = git(['ls-files', '-v', '-z', '--', ...files]);
  if (status === null || flags === null) refuse('--force needs git to check that no uncommitted text would be lost, and git could not read this project.');
  const rows = status.toString().split('\0').filter(Boolean).map((l) => l.slice(3));
  const dirty = new Set(files.filter((f) => rows.some((p) => p === f || (p.endsWith('/') && f.startsWith(p)))));
  // git status does not look at files marked assume-unchanged (a small letter) or skip-worktree (S).
  for (const line of flags.toString().split('\0').filter((l) => /^[a-zS] /.test(l))) {
    const file = line.slice(2);
    const now = git(['hash-object', '--', file]);
    const then = git(['rev-parse', `HEAD:${file}`]);
    if (now === null || then === null || !now.equals(then)) dirty.add(file);
  }
  return [...dirty].sort();
};

// ---- Writing ----

const TEMPORARY = '.engineering-template.tmp';
// One completed write of the run: `data` is a Buffer, or { copy: <file of the kit> }. With `atomic`, the text is
// written beside the target and moved into place, so a stopped run never leaves half a file.
const writeOne = (rel, data, atomic = false) => {
  const target = at(rel);
  mkdirSync(path.dirname(target), { recursive: true });
  if (!Buffer.isBuffer(data)) copyFileSync(data.copy, target);
  else if (!atomic) writeFileSync(target, data);
  else {
    const real = existsSync(target) ? realpathSync(target) : target;
    writeFileSync(real + TEMPORARY, data);
    if (real !== target || existsSync(real)) chmodSync(real + TEMPORARY, statSync(real).mode);
    renameSync(real + TEMPORARY, real);
  }
  // after-write
};

// ---- The run ----

const main = () => {
  const o = parseArguments(process.argv.slice(2));
  if (o['--help'] || o['-h']) {
    console.log(USAGE);
    return;
  }
  const dryRun = Boolean(o['--dry-run']);
  const force = Boolean(o['--force']);
  if (!existsSync(srcRoot) || !statSync(srcRoot).isDirectory()) {
    refuse(`"${srcRoot}" is missing. Run this from the project root as: node engineering_template/install.mjs`);
  }
  const { components: parts } = kitData();
  if (o['--list-components']) {
    listParts(parts, readRecord(parts));
    return;
  }
  const chosen = selectParts(parts, o);
  if (!existsSync(path.join(dstRoot, '.git'))) {
    refuse(`"${dstRoot}" is not a git repository (no .git). Run "git init" first, then run this again.`);
  }
  // Refuse to install the template onto itself.
  if (path.resolve(dstRoot) === path.resolve(srcRoot) || path.resolve(dstRoot) === path.resolve(here)) {
    refuse('run this from the project root, not from inside engineering_template/.');
  }

  const record = readRecord(parts);
  checkRecord(chosen, record, o['--keep-authority'], force);
  checkNeeds(parts, chosen, record.installed);
  // The dashboard's instructions live in the Claude Code kit's files; an older kit does not have them.
  if (chosen.includes('dashboard') && !chosen.includes('claude') && missingMarkers(parts.find((p) => p.id === 'dashboard')).length > 0) {
    refuse("the Claude Code kit's dashboard instructions are missing: update CLAUDE.md and .claude/skills/orchestrator/SKILL.md first (install.mjs --show <file>).");
  }

  const selected = '--only' in o || '--skip' in o;
  const created = [];
  const skipped = [];
  const sidecar = [];
  const overwritten = [];
  const writes = []; // { rel, data, bytes }: everything this run writes, decided before the first write

  for (const f of kitFiles(parts)) {
    if (!chosen.includes(f.part)) continue; // a part that was not chosen is never read or written
    const bytes = readFileSync(f.full);
    const add = (rel) => writes.push({ rel, data: { copy: f.full }, bytes });
    if (!existsSync(at(f.rel))) {
      add(f.rel);
      created.push({ part: f.part, text: f.rel });
    } else if (contentOf(f.rel)?.equals(bytes)) {
      skipped.push({ part: f.part, text: `${f.rel} (identical)` });
    } else if (force) {
      add(f.rel);
      overwritten.push({ part: f.part, text: f.rel });
    } else {
      const rel = `${f.rel}.new`;
      if (existsSync(at(rel)) && !contentOf(rel)?.equals(bytes)) refuse(`${rel} already exists with other content. Merge or delete it, then run again.`);
      add(rel);
      sidecar.push({ part: f.part, text: `${rel}  (existing ${f.rel} kept)` });
    }
  }
  const lost = uncommitted(overwritten.map((x) => x.text));
  if (lost.length > 0) {
    refuse(`--force would overwrite files with uncommitted changes: ${lost.join(', ')}. Commit them first, so the old text stays in git.`);
  }

  // .gitignore: append the chosen parts' lines from gitignore.append.txt that are missing; never remove or reorder.
  const gitignoreAdded = [];
  let gitignore = null;
  const appendSrc = path.join(srcRoot, GITIGNORE_APPEND);
  if (existsSync(appendSrc)) {
    const mine = new Set(parts.filter((p) => chosen.includes(p.id)).flatMap((p) => p.gitignore));
    const wanted = readFileSync(appendSrc, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && mine.has(l));
    const existing = existsSync(at('.gitignore')) ? readFileSync(at('.gitignore')) : Buffer.alloc(0);
    const have = new Set(existing.toString('utf8').split(/\r?\n/).map((l) => l.trim()));
    for (const l of wanted) if (!have.has(l)) gitignoreAdded.push(l);
    if (gitignoreAdded.length > 0) {
      const sep = existing.length === 0 || existing.at(-1) === 0x0a ? '' : '\n';
      gitignore = Buffer.concat([existing, Buffer.from(`${sep}${gitignoreAdded.join('\n')}\n`)]);
    }
  }

  // Everything has been checked; now write.
  if (!dryRun) {
    for (const w of writes) writeOne(w.rel, w.data);
    if (gitignore) writeOne('.gitignore', gitignore, true);
  }

  const label = dryRun ? 'would be ' : '';
  // With chosen parts, a list is grouped: "  [part] count", then its files.
  const list = (title, items) => {
    console.log(`${title}: ${items.length}`);
    if (!selected) for (const i of items) console.log(`  ${i.text}`);
    else {
      for (const id of parts.map((p) => p.id)) {
        const own = items.filter((i) => i.part === id);
        if (own.length > 0) console.log([`  [${id}] ${own.length}`, ...own.map((i) => `    ${i.text}`)].join('\n'));
      }
    }
  };
  console.log(`install: ${dryRun ? 'DRY RUN into' : 'installing into'} ${dstRoot}${force ? ' (--force)' : ''}`);
  list(`${label}created`, created);
  list(`${label}skipped (already exists, identical)`, skipped);
  list(`${label}written as .new (already exists, different - merge by hand)`, sidecar);
  if (force) list(`${label}overwritten`, overwritten);
  console.log(`.gitignore lines ${dryRun ? 'that would be ' : ''}appended: ${gitignoreAdded.length}`);
  for (const l of gitignoreAdded) console.log(`  ${l}`);

  // Placeholder scan over the template content that was (or would be) written.
  const tokenRe = /\{\{[A-Z][A-Z0-9_]*\}\}/g;
  const counts = new Map(); // token -> { count, files:Set }
  const templateCounts = new Map(); // the same, for files under docs/templates/
  for (const w of writes) {
    const bucket = w.rel.startsWith('docs/templates/') ? templateCounts : counts;
    if (w.bytes.includes(0)) continue; // binary
    for (const m of w.bytes.toString('utf8').matchAll(tokenRe)) {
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
    console.log(`${selected ? `installer-components: ${chosen.join(',')} ` : ''}installer-run: ${when} files-created=${created.length} written-as-new=${sidecar.length} overwritten=${overwritten.length}`);
  }
};

try {
  main();
} catch (e) {
  if (!(e instanceof Refusal)) throw e;
  console.error(`install: ${e.message}`);
  process.exitCode = e.exit;
}
