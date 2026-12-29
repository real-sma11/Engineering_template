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
// Parts (components.json): the rules documents, the Claude Code kit and the live dashboard are installed by default; Codex
//   is added with enable-codex.mjs.
//   --list-components          what each part holds and needs, and whether this project has it, lacks it, or has an older
//                              copy that must be brought up to date before a part that depends on it is added
//   --only a,b | --skip a,b    installs chosen parts; a part whose needs are neither chosen nor installed is refused
//   --keep-authority <folder>  the owner's own rules documents stay in that folder, byte for byte. Its authority_map.json
//                              says what each one is and what the owner approved (AI_SETUP_GUIDE.md, "Choosing parts"). The
//                              kit's text files then name those documents, and the kit adds only the empty lists its rules
//                              need. Nothing in the folder is ever overwritten, with --force neither
//   --show <path>              prints one file exactly as it would be written, and writes nothing
//   --update                   brings an installed project to this kit's last commit and never overwrites the project's own
//                              changes (update.mjs). --from <commit> names the version to compare with when the command
//                              asks for it; --dry-run prints the same list and writes nothing
//
// Everything is checked before the first write: a refused run changes nothing, and a stopped run is finished by running
// the same command again. Only the one file it was writing when it stopped can be cut short. If the run was creating it,
// its whole text then comes as ".new"; a ".new" or an overwritten file is named in a refusal: delete or restore it first.
// The added lists are never cut short, nor is .gitignore, unless it has a second name on the disk (then it is written in
// place, as it always was).
//
// Record each run. A real run prints one line, last, exactly:
//   installer-run: <UTC date and time, e.g. 2026-01-31T09:15:00Z> files-created=<n> written-as-new=<n> overwritten=<n>
// and with chosen parts or a kept folder the same line behind its parts:
//   installer-components: <part>,<part> [authority=kept:<folder>] installer-run: ...
// It also writes, as its last file, docs/gate-reports/authority-setup/kit_record.json: the kit commit of each part and a
// digest of each kit file as installed. It is committed with the project; --update and the drift check read it.
// The line is recorded in docs/gate-reports/authority-setup/setup_log.md, on its own or inside an Events entry such as
// "- <date> phase 5: installer-run: ...". A part that file records is REFUSED on a later run (exit 1), dry runs included,
// because a second run after the documents were filled writes a ".new" copy of every filled file. --force overrides the
// refusal and overwrites changed files; it refuses, before any write, when one of them is untracked or has uncommitted
// changes, so the old text stays in git. It never switches between kept and kit rules documents. With --force, chosen
// parts or a kept folder, a link that leads a write outside the project or into the kept folder is refused too.
//
// Usage (from the project's root, which must be a git repository):
//   node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>]
//                                         [--show <path>] [--dry-run] [--force] [--update [--from <commit>]]
//
// Exit codes: 0 = done (or dry run done), 1 = refused: the setup log records these parts or another choice of rules
// documents, 2 = usage error or precondition not met (no root/ folder, not a git repo, a part that lacks what it needs, a
// kept folder or map that cannot be used, text that would be lost).

import { isUtf8 } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE =
  'Usage: node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>] [--show <path>] [--dry-run] [--force] [--update [--from <commit>]]';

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
  '--from': 'needs a commit of the kit.',
};
const FLAGS = new Set(['--dry-run', '--force', '--help', '-h', '--list-components', '--update']);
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
    if (o['--update'] && others('--update', '--from', '--dry-run')) refuse(`--update takes no other option than --from and --dry-run. ${USAGE}`);
    if ('--from' in o && !o['--update']) refuse(`--from works only with --update. ${USAGE}`);
    if (o['--list-components'] && others('--list-components')) refuse(`--list-components takes no other option. ${USAGE}`);
    if ('--show' in o && others('--show', '--keep-authority')) refuse(`--show takes no other option than --keep-authority. ${USAGE}`);
    if ('--only' in o && '--skip' in o) refuse(`--only and --skip cannot be combined. ${USAGE}`);
  }
  return o;
};

// ---- The parts (components.json) ----

const kitData = () => JSON.parse(readFileSync(path.join(here, 'components.json'), 'utf8'));
const under = (paths, rel) => paths.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));
const inPart = (part, rel) => under(part.paths, rel);
// The part of an installed path, also of a path that only an earlier kit had.
const partOf = (parts, rel) => parts.find((p) => under(p.paths.map(installedPath), rel))?.id;
// The setup fills these files inside the kit folder, before the installation: their text there is the owner's.
const filledInKit = (kit, rel) => partOf(kit.components, rel) === 'authority' || kit.records.includes(rel) || kit.filledInKit.includes(rel);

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
// `read` gives the text of a path of the project, or null: today's file, or for --update that of the last commit.
const readRecord = (parts, read = readProject) => {
  const record = { installed: new Map(), kept: null };
  const add = (id, line) => {
    if (!record.installed.has(id)) record.installed.set(id, line);
  };
  for (const raw of (read(SETUP_LOG) ?? '').split(/\r?\n/)) {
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
        if (!safeRel(dstRoot, m[2])) refuse(`unsafe path ${JSON.stringify(m[2])} (the record line in ${SETUP_LOG})`);
        if (record.kept && record.kept !== m[2]) refuse(`${SETUP_LOG} records two kept folders, ${record.kept} and ${m[2]}. Restore the record lines as the installer printed them, then run again.`);
        record.kept = m[2];
        add('authority', line);
      }
    } else if (raw.includes('installer-run:')) {
      add('authority', line);
      add('claude', line);
      if (read('scripts/dashboard/collect.mjs') !== null) add('dashboard', line);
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
  if (record.kept && keepOption !== undefined) {
    const full = path.resolve(dstRoot, keepOption);
    const same = existsSync(full) && existsSync(at(record.kept)) && realpathSync.native(full) === realpathSync.native(at(record.kept));
    if (!same) refuse(`this project keeps its rules documents in ${record.kept}; the installer never changes to another folder (${keepOption}).\n  ${own}`, 1);
  }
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
        'To bring the project up to this kit: --update. Only if you really mean to overwrite the installed files with the template again: add --force.',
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

const installedPath = (source) => source.split('/').map((seg, i, all) => mapSegment(seg, i === all.length - 1)).join('/');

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
      return { full: f.full, source, rel: installedPath(source), part: parts.find((p) => inPart(p, source))?.id };
    });

const at = (rel) => path.join(dstRoot, ...rel.split('/'));
// Something has this name, a broken link included.
const present = (p) => {
  try {
    return Boolean(lstatSync(p));
  } catch {
    return false;
  }
};
const contentOf = (rel) => {
  try {
    return readFileSync(at(rel));
  } catch {
    return null;
  }
};

// The environment without git's overrides; what the caller adds comes after. GIT_OPTIONAL_LOCKS=0: a look with git status
// does not write the index.
const GIT_OVERRIDES = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_PREFIX', 'GIT_NAMESPACE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_LITERAL_PATHSPECS', 'GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS'];
const cleanEnv = (extra = {}) => {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
  for (const k of GIT_OVERRIDES) delete env[k];
  return { ...env, ...extra };
};
// Git in the project, without any override from the environment. git() returns stdout, or null when git fails.
const runGit = (args, dir = dstRoot, { env, input } = {}) =>
  spawnSync('git', ['-C', dir, ...args], { env: cleanEnv(env), input, maxBuffer: 1 << 28, windowsHide: true });
const git = (args, dir, more) => {
  const res = runGit(['--literal-pathspecs', ...args], dir, more);
  return res.status === 0 ? res.stdout : null;
};
const gitIgnores = (rel) => {
  const { status } = runGit(['check-ignore', '-q', '--', rel]);
  if (status !== 0 && status !== 1) refuse(`git could not say whether it ignores ${rel}.`);
  return status === 0;
};

// Of these files of a repository, the ones whose current text is not in its last commit: untracked, ignored, staged or
// changed. A file of a repository inside this one (a submodule) is looked up there.
const uncommitted = (files, repository = dstRoot, option = '--force') => {
  if (files.length === 0) return [];
  const status = git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--no-renames', '--ignore-submodules=none', '--', ...files], repository);
  const flags = git(['ls-files', '-v', '-z', '--', ...files], repository);
  if (status === null || flags === null) refuse(`${option} needs git to check that no uncommitted text would be lost, and git could not read this project.`);
  const changed = new Set(status.toString().split('\0').filter(Boolean).map((l) => l.slice(3)));
  const tracked = new Map(flags.toString().split('\0').filter(Boolean).map((l) => [l.slice(2), l[0]]));
  return files.filter((file) => {
    if (!tracked.has(file)) {
      const full = path.join(repository, ...file.split('/'));
      const top = git(['rev-parse', '--show-toplevel'], path.dirname(full))?.toString().replace(/\r?\n$/, '');
      if (!top || !insideOf(realpathSync.native(repository), realpathSync.native(top))) return true;
      const inner = realpathSync.native(top);
      return uncommitted([slashed(path.relative(inner, realpathSync.native(full)))], inner).length > 0;
    }
    if (changed.has(file)) return true;
    // git status does not look at files marked assume-unchanged (a small letter) or skip-worktree (S).
    if (!/[a-zS]/.test(tracked.get(file))) return false;
    const now = git(['hash-object', '--', file], repository);
    const then = git(['rev-parse', `HEAD:${file}`], repository);
    return now === null || then === null || !now.equals(then);
  });
};

// What this run will write, decided before the first write: the real path of each file and its bytes, and each folder.
const planned = { files: new Map(), folders: new Set() };
// How a path is looked up there: where the system takes "a.md" and "A.md" for one file, so does this run.
const key = (p) => (p !== null && (process.platform === 'win32' || process.platform === 'darwin') ? p.toLowerCase() : p);

// The real path of a folder that this run makes first, or null: name by name, so that ".." leaves a real folder.
const made = (folder) => {
  let p = path.parse(folder).root;
  for (const name of folder.slice(p.length).split(path.sep === '\\' ? /[\\/]/ : '/')) {
    if (name === '' || name === '.') continue;
    p = path.join(p, name);
    if (name === '..' || planned.folders.has(key(p))) continue;
    try {
      p = realpathSync.native(p);
    } catch {
      return null;
    }
  }
  // Windows takes ".." out of the text before it follows a link in front of it. Where that gives another folder, refuse.
  const plain = path.normalize(folder).replace(/[\\/]+$/, '');
  if (path.sep === '\\' && /[\\/]\.\.(?:[\\/]|$)/.test(folder) && key(plain) !== key(p)) return null;
  return planned.folders.has(key(p)) ? p : null;
};

// The file or folder that a path of the project really names, every link followed the way the system follows it, also when
// the last link leads to something that does not exist yet; null when the system could not follow it either. The checks
// and the write both use this one answer. `asFolder`: the path names a folder, so the text of a link to it may end in "/".
const follow = (rel, asFolder = false) => {
  let p = at(rel);
  const missing = [];
  for (let links = 0; ; ) {
    try {
      const real = path.join(realpathSync.native(p), ...missing);
      return real.includes('\uFFFD') && !p.includes('\uFFFD') ? null : real; // a name that is not UTF-8
    } catch {
      // nothing there yet, or a broken link
    }
    if (!present(p)) {
      missing.unshift(path.basename(p));
      p = path.dirname(p);
      continue;
    }
    links += 1;
    let to = '';
    try {
      to = readlinkSync(p);
    } catch {
      return null; // no link: a folder that cannot be read
    }
    if (path.sep === '\\' && to.includes('/')) return null; // Windows takes "/" in a stored text for part of a name
    if (missing.length > 0 || asFolder) to = to.replace(path.sep === '\\' ? /[\\/]+$/ : /\/+$/, '');
    const name = path.basename(to);
    if (links > 40 || to.endsWith('/') || to.endsWith(path.sep) || name === '.' || name === '..' || name === '') return null;
    // Not path.resolve: it would take ".." out of the text before the link in front of it is followed.
    const folder = path.isAbsolute(to) ? path.dirname(to) : `${realpathSync.native(path.dirname(p))}${path.sep}${path.dirname(to)}`;
    try {
      const real = realpathSync.native(folder);
      if (!statSync(real).isDirectory()) return null;
      p = path.join(real, name);
    } catch {
      const coming = made(folder);
      if (coming === null) return null;
      p = path.join(coming, name);
    }
  }
};
const cannotFollow = (rel) => refuse(`${rel} is a link that cannot be followed. Remove or repair it, then run again.`);
const landing = (rel) => follow(rel) ?? cannotFollow(rel);

// Refuses a write that cannot succeed because something else stands on its path.
const checkWay = (rel) => {
  const names = rel.split('/');
  for (let n = 1; n <= names.length; n++) {
    const part = names.slice(0, n).join('/');
    const last = n === names.length;
    let found = null;
    try {
      found = statSync(at(part), { throwIfNoEntry: false });
    } catch (e) {
      if (!lstatSync(at(part)).isSymbolicLink()) throw e;
      cannotFollow(part); // for example a link that leads back to itself
    }
    if (!found) {
      if (!present(at(part))) return;
      // A broken link. As the file itself it is written through, unless something stands there that the system does not
      // reach that way (a text that ends in "/", for example). As a folder it must lead to one this run makes.
      if (last && present(landing(part))) cannotFollow(part);
      if (!last && !planned.folders.has(key(follow(part, true)))) refuse(`${part} is a link to something that does not exist. Remove the link, then run again.`);
      return;
    }
    if (found.isDirectory() === last) {
      refuse(`${part} is a ${last ? 'folder' : 'file'}, and the kit needs a ${last ? 'file' : 'folder'} there. Move or rename it, then run again.`);
    }
  }
};

// ---- The kit record: which kit each part came from, and the text of each kit file as installed ----

const KIT_RECORD = 'docs/gate-reports/authority-setup/kit_record.json';
const KIT_SOURCES = ['root', 'keep_authority', 'install.mjs', 'components.json'];

// What git says about the kit folder: { head: its commit, or null when it has no history of its own (a zip download, also
// one inside the project's repository), changed: kit files that differ from it, stray(source): git does not track this }.
const kitState = (kit) => {
  const none = { head: null, changed: [], stray: () => false };
  const line = (...args) => git(['rev-parse', ...args], here)?.toString().replace(/\r?\n$/, '');
  const top = line('--show-toplevel');
  if (!top || key(realpathSync.native(top)) !== key(realpathSync.native(here))) return none;
  const head = line('--verify', 'HEAD^{commit}');
  const status = git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--no-renames', '--', ...KIT_SOURCES], here);
  if (!/^[0-9a-f]{40}$/.test(head ?? '') || status === null) return none;
  const lines = status.toString().split('\0').filter(Boolean);
  const strays = lines.filter((l) => /^(?:\?\?|!!)/.test(l)).map((l) => l.slice(3));
  const changed = lines.filter((l) => !/^(?:\?\?|!!)/.test(l)).map((l) => l.slice(3));
  return {
    head,
    changed: changed.filter((p) => !p.startsWith('root/') || !filledInKit(kit, installedPath(p.slice(5)))),
    stray: (source) => under(strays, `root/${source}`),
  };
};

// The record's text, always in the same order, and what it holds: { parts, files }.
const recordText = (kit, { parts, files }) =>
  `${JSON.stringify({ schema: 1, parts: Object.fromEntries(kit.components.filter((p) => p.id in parts).map((p) => [p.id, parts[p.id]])), files: Object.fromEntries(Object.keys(files).sort().map((p) => [p, files[p]])) }, null, 2)}\n`;
// A commit from the record reaches git, and a path is joined to the project, so each value is checked first
// (scripts/eng/drift-check.mjs carries the same rules).
const parseRecord = (bytes, kit) => {
  const wrong = (reason) => refuse(`${KIT_RECORD} is damaged: ${reason}. Restore it from git, then run again.`);
  let r;
  try {
    r = parseJson(bytes);
  } catch (e) {
    wrong(`it is not valid JSON: ${e.message}`);
  }
  if (!isObject(r) || r.schema !== 1 || !isObject(r.parts) || !isObject(r.files)) wrong('it must be an object with "schema": 1, "parts" and "files"');
  for (const [id, commit] of Object.entries(r.parts)) {
    if (!kit.components.some((p) => p.id === id && p.installer === 'install.mjs')) wrong(`unknown part ${JSON.stringify(id)}`);
    if (commit !== null && !(typeof commit === 'string' && /^[0-9a-f]{40}$/.test(commit))) wrong(`the commit of "${id}" is ${JSON.stringify(commit)}, not 40 hexadecimal characters or null`);
  }
  for (const [p, sum] of Object.entries(r.files)) {
    if (!p.split('/').every(safeName)) wrong(`unsafe path ${JSON.stringify(p)}`);
    if (sum !== null && !(typeof sum === 'string' && /^[0-9a-f]{64}$/.test(sum))) wrong(`the digest of ${p} is not 64 hexadecimal characters or null`);
    if (sum === null && p.endsWith('.mjs')) wrong(`the digest of ${p} is null`);
  }
  return { parts: r.parts, files: r.files };
};

// ---- The owner's own rules documents: the folder and its map ----

const MAP = 'authority_map.json';

// The rule for every stored path (scripts/eng/drift-check.mjs and .claude/hooks/session-start.mjs carry the same one):
// no empty, "." , ".." or ".git" name, no \, : or control character, no dot or space at the end of a name, no link.
const safeName = (name) => Boolean(name) && !/^(?:\.{1,2}|\.git)$/i.test(name) && !/[\\:\0-\x1f\x7f]|[. ]$/.test(name);
const safeRel = (root, rel) => {
  if (typeof rel !== 'string') return false;
  let p = root;
  for (const name of rel.split('/')) {
    if (!safeName(name)) return false;
    p = path.join(p, name);
    try {
      if (lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink()) return false;
    } catch {
      // a file stands where a folder is named: nothing there to follow
    }
  }
  return true;
};

// SHA-256 with CRLF read as LF, so that a checkout with other line endings has the same digest; a file with a NUL
// byte is not text and is hashed as it is.
const foldLines = (bytes) => (bytes.includes(0) ? bytes : Buffer.from(bytes.toString('latin1').replaceAll('\r\n', '\n'), 'latin1'));
const digest = (bytes) => createHash('sha256').update(foldLines(bytes)).digest('hex');

const slashed = (p) => p.split(path.sep).join('/');
const insideOf = (root, target) => {
  const rel = path.relative(root, target);
  return rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel) ? null : rel;
};

// The folder given on the command line, as it is spelled on disk, relative to the project and with "/".
const keptFolder = (value, parts, files) => {
  if (path.sep === '/' && value.includes('\\')) refuse(`unsafe path ${JSON.stringify(value)} (the kept folder)`);
  const outside =
    'The rules documents must be inside the project folder, so that the checks, CI and every agent can read them. ' +
    'Copy or move them into the project (for example docs/rules/) and run again.';
  const root = realpathSync.native(dstRoot);
  const full = path.resolve(dstRoot, value);
  // The part of the given path below the project: the outermost folder on it that is the project under any spelling
  // (letter case, a Windows 8.3 name, a link to a folder above the project).
  let given = null;
  for (let p = full; ; p = path.dirname(p)) {
    if (existsSync(p) && realpathSync.native(p) === root) given = path.relative(p, full);
    if (p === path.dirname(p)) break;
  }
  if (given === null) refuse(outside);
  if (!existsSync(full) || !statSync(full).isDirectory()) refuse(`"${value}" is not a folder in this project. Name the folder that holds your rules documents.`);
  let p = dstRoot;
  for (const name of given.split(path.sep).filter(Boolean)) {
    p = path.join(p, name);
    if (lstatSync(p).isSymbolicLink()) refuse(`"${value}" is a link or lies behind one. Name the folder itself.`);
  }
  const real = insideOf(root, realpathSync.native(full));
  if (real === null) refuse(outside);
  const folder = slashed(real);

  const apart = 'keep the rules documents in their own folder (for example docs/rules) and run again.';
  if (folder === '') refuse(`The project folder is also where the kit writes all its files; ${apart}`);
  if (!safeRel(root, folder)) refuse(`unsafe path ${JSON.stringify(folder)} (the kept folder)`);
  // Compared without letter case: on Windows and macOS two spellings are one folder.
  const low = (x) => x.toLowerCase();
  const overlaps = (other) => low(folder) === low(other) || low(folder).startsWith(`${low(other)}/`) || low(other).startsWith(`${low(folder)}/`);
  const kitHere = insideOf(root, realpathSync.native(here));
  if (overlaps('engineering_template') || (kitHere && overlaps(slashed(kitHere)))) refuse(`${folder} holds the kit itself; ${apart}`);
  const others = parts.filter((x) => x.id !== 'authority');
  const taken = [...others.flatMap((x) => x.writesFolders), path.posix.dirname(SETUP_LOG), ...files.filter((f) => f.part !== 'authority').map((f) => f.rel)].find(overlaps);
  if (taken) refuse(`${folder} is also where the kit writes ${low(folder) === 'docs' ? 'its plans and records' : taken}; ${apart}`);
  if (!folder.split('/').every((name) => /^[A-Za-z0-9_-](?:[A-Za-z0-9._-]*[A-Za-z0-9_-])?$/.test(name))) {
    refuse(`the folder name "${folder}" is not allowed: use only ASCII letters, digits, ".", "_" and "-", and no "." at the start or end of a name. Rename the folder, then run again.`);
  }
  if (gitIgnores(folder)) {
    refuse(`git ignores ${folder}, so its documents would never reach the repository. Remove that ignore rule, then run again.`);
  }
  return folder;
};

const filled = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const parseJson = (bytes) => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));

// Checks the folder's map and documents (the plan's section 4.4) and returns what the installation needs:
// { folder, documents (in the approved order, { path, role }), byRole, adds (the files the kit adds, { rel, bytes }) }.
// `approved` false, for --show: everything but the approval's words and digests, which --show helps to write.
// `recorded` true: the kept folder is on record, so its added files may have been filled by a ruling since.
const readKept = (folder, keep, { approved, recorded }) => {
  const file = `${folder}/${MAP}`;
  const wrong = (text) => refuse(`${file}: ${text}.`);
  const bytes = safeRel(dstRoot, file) ? contentOf(file) : null;
  if (bytes === null) refuse(`${file} does not exist. Write it with the owner first (AI_SETUP_GUIDE.md, phase 3).`);
  if (gitIgnores(file)) wrong('git ignores it, so it would never reach the repository. Remove that ignore rule, then run again');
  let map;
  try {
    map = parseJson(bytes);
  } catch (e) {
    wrong(`it is not valid JSON: ${e.message}`);
  }
  if (!isObject(map) || map.schema !== 1 || typeof map.folder !== 'string' || !Array.isArray(map.order) || !Array.isArray(map.documents) || !Array.isArray(map.approvals)) {
    wrong('it must be an object with "schema": 1, "folder", "order", "documents" and "approvals"');
  }
  if (!safeRel(dstRoot, map.folder)) wrong(`unsafe path ${JSON.stringify(map.folder)} ("folder")`);
  if (map.folder !== folder) wrong(`its folder is "${map.folder}", but it is in ${folder}`);

  const signed = (a) => isObject(a) && filled(a.by) && typeof a.on === 'string' && /^\d{4}-\d\d-\d\d$/.test(a.on);
  if (approved && !(map.approvals.length > 0 && map.approvals.every((a) => signed(a) && filled(a.words) && isObject(a.documents)))) {
    wrong('"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents"');
  }
  if (!signed(map.approvals[0])) wrong('"approvals" must start with who approves and when: "on" (YYYY-MM-DD) and "by"');

  // The list: every name, role and mark.
  const byRole = new Map();
  const seen = new Set();
  for (const [i, d] of map.documents.entries()) {
    if (!isObject(d) || typeof d.path !== 'string' || typeof d.role !== 'string') wrong(`document ${i + 1} needs a "path" and a "role"`);
    if (!safeRel(dstRoot, `${folder}/${d.path}`)) wrong(`unsafe path ${JSON.stringify(d.path)} ("documents")`);
    if (/[`|"<>*?]/.test(d.path) || (d.role !== 'other' && /(?:^|\/)\./.test(d.path))) {
      wrong(`the document name ${JSON.stringify(d.path)} is not allowed: no \`, |, ", <, >, *, ? and no dot at the start of the name of a document with a role. Rename the file, then run again`);
    }
    if (d.path === MAP) wrong(`${MAP} does not list itself`);
    if (seen.has(d.path)) wrong(`${d.path} is listed twice`);
    seen.add(d.path);
    if (!Object.hasOwn(keep.roles, d.role)) wrong(`${d.path} has the unknown role "${d.role}"`);
    const add = keep.adds.find((a) => a.role === d.role);
    if (d.added_by_kit) {
      if (!add) wrong(`${d.path} is marked "added_by_kit", but the kit adds no document with the role ${d.role}`);
      if (d.path !== add.path) wrong(`${d.path} is marked "added_by_kit", but the kit adds the role ${d.role} as ${add.path}`);
    }
    if (d.role === 'other' || d.role === 'constitution') continue;
    if (byRole.has(d.role)) wrong(`${byRole.get(d.role)} and ${d.path} both have the role ${d.role}: give one of them the role "other"`);
    byRole.set(d.role, d.path);
  }
  const laws = map.documents.filter((d) => d.role === 'constitution');
  if (laws.length !== 1) wrong(`exactly one document needs the role constitution, found ${laws.length}`);
  byRole.set('constitution', laws[0].path);

  // The files the kit adds: one per role the owner has no document for, at a fixed name.
  const adds = [];
  const wouldBe = new Map(); // path in the folder -> the bytes the kit adds there
  for (const a of keep.adds) {
    const d = map.documents.find((x) => x.role === a.role);
    if (d && !d.added_by_kit) continue;
    const text = readFileSync(path.join(here, ...a.source.split('/')), 'utf8');
    const own = Buffer.from(text.replace('"{{APPROVED_BY}}"', () => JSON.stringify(map.approvals[0].by)).replace('"{{APPROVED_ON}}"', () => JSON.stringify(map.approvals[0].on)));
    const rel = `${folder}/${a.path}`;
    const now = contentOf(rel);
    if (now !== null || existsSync(at(rel))) {
      if (!recorded && !now?.equals(own)) {
        refuse(
          `${rel} already exists, and the kit adds its own empty list there. Move or rename your file under your own ruling and list it as "other", ` +
            `or, if it has the kit's shape, give it the role ${a.role} without "added_by_kit".`,
        );
      }
    } else adds.push({ rel, bytes: own });
    if (!d) wrong(`no document has the role ${a.role}: list ${a.path} with "added_by_kit": true, and the kit adds it empty`);
    wouldBe.set(a.path, own);
  }

  // The order names every document once.
  for (const p of map.order) if (!seen.has(p)) wrong(`"order" names ${p}, which is not a listed document`);
  for (const p of seen) if (map.order.filter((x) => x === p).length !== 1) wrong(`"order" must name every document exactly once; ${p} is missing or repeated`);

  // The list equals what the folder holds: also a broken link, and a name that is not UTF-8 (it holds \uFFFD here).
  const tracked = git(['ls-files', '-z', '--', folder]);
  const others = git(['ls-files', '-z', '--others', '--exclude-standard', '--', folder]);
  if (tracked === null || others === null) refuse(`git could not list ${folder}.`);
  const temporary = new Set(keep.adds.map((a) => a.path + TEMPORARY));
  const held = new Set(
    `${tracked}${others}`.split('\0').filter((p) => p && (present(at(p)) || p.includes('\uFFFD'))).map((p) => p.slice(folder.length + 1)).filter((p) => p !== MAP && !temporary.has(p)),
  );
  for (const d of map.documents) {
    if (held.has(d.path)) continue;
    const there = existsSync(at(`${folder}/${d.path}`));
    if (there || (d.added_by_kit && gitIgnores(`${folder}/${d.path}`))) wrong(`${d.path} is listed but git ignores it`);
    if (!d.added_by_kit) wrong(`${d.path} is listed but does not exist`);
  }
  for (const p of held) if (!seen.has(p)) wrong(`${p} is in the folder but not listed. Give it a role, or list it as "other"`);

  // Every text is one an agent can read, has the shape the checks need, and is the text the owner approved.
  const newest = map.approvals.at(-1);
  for (const d of map.documents) {
    const now = contentOf(`${folder}/${d.path}`) ?? wouldBe.get(d.path);
    if (now === undefined) wrong(`${d.path} cannot be read`);
    if (d.role !== 'other' && !(keep.textExtensions.includes(path.extname(d.path).toLowerCase()) && !now.includes(0) && isUtf8(now))) {
      wrong(`${d.path} is not a text file an agent can read (role ${d.role}). Ask the owner for a text or Markdown version, or list it as "other"`);
    }
    const eol = now.includes(0) ? 'raw' : 'lf';
    if (d.eol !== eol) wrong(`${d.path} must have "eol": "${eol}"`);
    if (d.role === 'invariant_registry') {
      let list = null;
      try {
        list = parseJson(now);
      } catch {
        list = null;
      }
      if (!isObject(list) || !Array.isArray(list.invariants) || !['registry_version', 'status', 'approved_by', 'approved_on'].every((k) => filled(list[k]))) {
        wrong(
          `${d.path} has the role invariant_registry but not the shape the checks read ("invariants" as a list, "registry_version", "status", "approved_by", "approved_on"). ` +
            'List it as "other", and the kit adds an empty one',
        );
      }
    } else if (d.role !== 'other' && /\.json$/i.test(d.path)) {
      try {
        parseJson(now);
      } catch (e) {
        wrong(`${d.path} is not valid JSON: ${e.message}`);
      }
    }
    if (!approved) continue;
    if (!Object.hasOwn(newest.documents, d.path)) wrong(`${d.path} has no digest in the newest approval`);
    if (newest.documents[d.path] !== digest(now)) wrong(`${d.path} differs from the newest approval. The owner approves the exact text: record its digest with their words`);
  }
  const role = new Map(map.documents.map((d) => [d.path, d.role]));
  return { folder, byRole, adds, documents: map.order.map((p) => ({ path: p, role: role.get(p) })), added: wouldBe };
};

// ---- Naming the owner's documents in the kit's text files (components.json, "rewrite") ----

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\<>/-]/g, '\\$&');
const joined = (v) => (Array.isArray(v) ? v.join('\n') : v);

// Returns (source, bytes) => bytes for the kept documents. Programs (.mjs) read the folder from the settings instead.
const makeRewriter = (rewrite, roles, kept) => {
  const pathOf = (role) => `${kept.folder}/${kept.byRole.get(role)}`;
  const fill = (text, values = {}) =>
    joined(text).replace(/\{(folder|path:([a-z_]+)|[a-z]+)\}/g, (all, key, role) => {
      if (key === 'folder') return kept.folder;
      if (role) return pathOf(role);
      return Object.hasOwn(values, key) ? String(values[key]) : all;
    });
  const block = (b) => {
    const rows = kept.documents.filter((d) => !b.roles || b.roles.includes(d.role));
    return [
      ...rows.map((d, i) => fill(b.each, { ...roles[d.role], n: i + 1, path: `${kept.folder}/${d.path}` })),
      ...(b.after ? [fill(b.after, { n: rows.length + 1 })] : []),
    ].join('\n');
  };
  // One pass, longest name first, only where the name starts and ends a path. What a rule wrote is not read again.
  const start = '(?<![A-Za-z0-9._/-])';
  const rules = [
    ...rewrite.paths.filter((p) => kept.byRole.has(p.role)).map((p) => ({ from: p.from, end: '(?![A-Za-z0-9_-]|\\.[A-Za-z0-9])', to: pathOf(p.role) })),
    ...rewrite.folders.map((f) => ({ from: f.from, end: f.from.endsWith('/') ? '' : '(?=/|[^A-Za-z0-9._-]|$)', to: fill(f.to) })),
  ].sort((a, b) => b.from.length - a.from.length);
  const anyRule = new RegExp(rules.map((x) => `${start}(${escapeRe(x.from)})${x.end}`).join('|'), 'g');

  return (source, bytes) => {
    if (!/\.(md|json|ya?ml)$/.test(source)) return bytes;
    const original = bytes.toString('utf8');
    let text = original.replaceAll('\r\n', '\n');
    const done = []; // text a rule wrote, held apart from the path rules below
    const replace = (entry, value) => {
      const find = joined(entry.find);
      const from = text.indexOf(find);
      if (from < 0 || text.indexOf(find, from + 1) >= 0) throw new Error(`components.json: this text must stand once in root/${source}: ${find}`);
      done.push(value);
      text = `${text.slice(0, from)}\uE000${done.length - 1}\uE001${text.slice(from + find.length)}`;
    };
    for (const b of rewrite.blocks) if (b.file === source) replace(b, block(b));
    for (const a of rewrite.absent) if (a.file === source && !kept.byRole.has(a.role)) replace(a, fill(a.replace));
    for (const e of rewrite.references) if (e.file === source && kept.byRole.has(e.role)) replace(e, fill(e.replace));
    if (rewrite.setting.file === source) replace(rewrite.setting, fill(rewrite.setting.replace));
    text = text.replace(anyRule, (...m) => rules[m.slice(1, rules.length + 1).findIndex((x) => x !== undefined)].to);
    text = text.replace(/\uE000(\d+)\uE001/g, (_, i) => done[Number(i)]);
    return Buffer.from(original.includes('\r\n') ? text.replaceAll('\n', '\r\n') : text);
  };
};

// Prints exactly the bytes the installer writes at an installed path. Works before and after the installation.
const show = (rel, files, kept, rewritten) => {
  const f = files.find((x) => x.rel === rel);
  if (kept && (!f || f.part === 'authority')) {
    const name = rel.startsWith(`${kept.folder}/`) ? rel.slice(kept.folder.length + 1) : null;
    if (kept.added.has(name)) return kept.added.get(name);
    if (name === MAP || kept.documents.some((d) => d.path === name)) refuse(`${rel} is the owner's own document; the kit never writes it.`);
    if (f) refuse(`this project keeps its rules documents in ${kept.folder}; the kit's ${rel} is not installed.`);
  }
  if (!f) refuse(`--show needs the exact path of a file the kit installs, for example CLAUDE.md; ${JSON.stringify(rel)} is not one.`);
  return rewritten(f);
};

// ---- Writing ----

const TEMPORARY = '.engineering-template.tmp';
// One completed write of the run: `data` is a Buffer, or { copy: <file of the kit> }. A target that is a second name of
// another file on the disk (a hard link) becomes a file of its own; the other one keeps its text. With `atomic`, the text
// is written beside the target and moved into place, so a stopped run never leaves half a file; with `inPlace` too, a
// target with a second name, or that is no ordinary file, is written as it stands, and its other name shows the same text.
const writeOne = (rel, data, { atomic = false, inPlace = false, like = rel } = {}) => {
  const target = landing(rel);
  mkdirSync(path.dirname(target), { recursive: true });
  const there = statSync(target, { throwIfNoEntry: false });
  if (atomic && !(inPlace && there && (there.nlink > 1 || !there.isFile()))) {
    writeFileSync(target + TEMPORARY, data);
    const model = there ?? statSync(at(like), { throwIfNoEntry: false }); // a ".new" is moved over the file it is like
    if (model) chmodSync(target + TEMPORARY, model.mode);
    renameSync(target + TEMPORARY, target);
  } else {
    if (there?.nlink > 1 && !inPlace) unlinkSync(target);
    if (Buffer.isBuffer(data)) writeFileSync(target, data);
    else copyFileSync(data.copy, target);
  }
  // after-write
};

// ---- The run ----

const main = async () => {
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
  if (o['--update']) {
    const { update } = await import('./update.mjs');
    update(o, {
      here, dstRoot, kitData, refuse, git, runGit, cleanEnv, uncommitted, checkWay, safeRel, safeName, foldLines, digest, writeOne, contentOf, present, at, key, insideOf, slashed, walk,
      readRecord, codexActive, partOf, filledInKit, kitState, parseRecord, recordText, KIT_RECORD, KIT_SOURCES, SETUP_LOG, TEMPORARY,
    });
    return;
  }
  const kit = kitData();
  const parts = kit.components;
  if (o['--list-components']) {
    listParts(parts, readRecord(parts));
    return;
  }
  const showing = '--show' in o;
  const chosen = showing ? [] : selectParts(parts, o);
  if (!existsSync(path.join(dstRoot, '.git'))) {
    refuse(`"${dstRoot}" is not a git repository (no .git). Run "git init" first, then run this again.`);
  }
  // Refuse to install the template onto itself.
  if (path.resolve(dstRoot) === path.resolve(srcRoot) || path.resolve(dstRoot) === path.resolve(here)) {
    refuse('run this from the project root, not from inside engineering_template/.');
  }

  const record = readRecord(parts);
  if (!showing) checkRecord(chosen, record, o['--keep-authority'], force);
  const files = kitFiles(parts);
  const keepValue = showing ? (o['--keep-authority'] ?? record.kept) : (record.kept ?? o['--keep-authority']);
  const kept =
    keepValue === undefined || keepValue === null
      ? null
      : readKept(keptFolder(keepValue, parts, files), kit.keepAuthority, { approved: !showing, recorded: record.kept !== null });
  const rewrite = kept ? makeRewriter(kit.rewrite, kit.keepAuthority.roles, kept) : (_, bytes) => bytes;
  const rewritten = (f) => rewrite(f.source, readFileSync(f.full));
  if (showing) {
    process.stdout.write(show(o['--show'], files, kept, rewritten));
    return;
  }
  checkNeeds(parts, chosen, new Set([...record.installed.keys(), ...(kept ? ['authority'] : [])]));
  // The dashboard's instructions live in the Claude Code kit's files; an older kit does not have them.
  if (chosen.includes('dashboard') && !chosen.includes('claude') && missingMarkers(parts.find((p) => p.id === 'dashboard')).length > 0) {
    refuse("the Claude Code kit's dashboard instructions are missing: update CLAUDE.md and .claude/skills/orchestrator/SKILL.md first (install.mjs --show <file>).");
  }

  const selected = '--only' in o || '--skip' in o || kept !== null;
  const created = [];
  const skipped = [];
  const sidecar = [];
  const overwritten = [];
  const writes = []; // { rel, data, bytes }: everything this run writes, decided before the first write

  const plan = (rel, bytes) => {
    checkWay(rel);
    const real = landing(rel);
    for (let p = real; p !== path.dirname(p); p = path.dirname(p)) {
      if (p === real ? planned.folders.has(key(p)) : planned.files.has(key(p))) {
        refuse(`${rel} cannot be written: a link makes one name both a file and a folder of the kit. Remove the link, then run again.`);
      }
      if (p !== real) planned.folders.add(key(p));
    }
    planned.files.set(key(real), bytes);
  };
  // What a path holds when its turn comes: two names may lead to one file.
  const textAt = (rel) => planned.files.get(key(follow(rel))) ?? contentOf(rel);
  const taken = (rel) => existsSync(at(rel)) || planned.files.has(key(follow(rel))) || planned.folders.has(key(follow(rel, true)));

  // First the lists the owner lacks. An added file is only ever created, never replaced.
  for (const a of kept?.adds ?? []) {
    plan(a.rel, a.bytes);
    writes.push({ rel: a.rel, data: a.bytes, bytes: a.bytes, atomic: true });
    created.push({ part: 'authority', text: a.rel });
  }
  for (const f of files) {
    if (!chosen.includes(f.part)) continue; // a part that was not chosen is never read or written
    const bytes = rewritten(f);
    const add = (rel) => {
      plan(rel, bytes);
      writes.push({ rel, data: kept ? bytes : { copy: f.full }, bytes });
    };
    if (!taken(f.rel)) {
      add(f.rel);
      created.push({ part: f.part, text: f.rel });
    } else if (textAt(f.rel)?.equals(bytes)) {
      skipped.push({ part: f.part, text: `${f.rel} (identical)` });
    } else if (force) {
      add(f.rel);
      overwritten.push({ part: f.part, text: f.rel });
    } else {
      const rel = `${f.rel}.new`;
      if (taken(rel) && !textAt(rel)?.equals(bytes)) refuse(`${rel} already exists with other content. Merge or delete it, then run again.`);
      add(rel);
      sidecar.push({ part: f.part, text: `${rel}  (existing ${f.rel} kept)` });
    }
  }
  // .gitignore: append the chosen parts' lines from gitignore.append.txt that are missing; never remove or reorder.
  const gitignoreAdded = [];
  let gitignore = null;
  const appendSrc = path.join(srcRoot, GITIGNORE_APPEND);
  if (existsSync(appendSrc)) {
    const mine = new Set(parts.filter((p) => chosen.includes(p.id)).flatMap((p) => p.gitignore));
    const wanted = readFileSync(appendSrc, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && mine.has(l));
    if (wanted.length > 0) checkWay('.gitignore');
    const existing = (wanted.length > 0 && textAt('.gitignore')) || Buffer.alloc(0);
    const have = new Set(existing.toString('utf8').split(/\r?\n/).map((l) => l.trim()));
    for (const l of wanted) if (!have.has(l)) gitignoreAdded.push(l);
    if (gitignoreAdded.length > 0) {
      const sep = existing.length === 0 || existing.at(-1) === 0x0a ? '' : '\n';
      gitignore = Buffer.concat([existing, Buffer.from(`${sep}${gitignoreAdded.join('\n')}\n`)]);
      plan('.gitignore', gitignore);
    }
  }

  // The record: the chosen parts are new in it, the others stay as they are.
  const recorded = contentOf(KIT_RECORD);
  const old = recorded === null ? { parts: {}, files: {} } : parseRecord(recorded, kit);
  const state = kitState(kit);
  const commit = state.changed.length > 0 ? null : state.head;
  const now = recordText(kit, {
    parts: { ...old.parts, ...Object.fromEntries(chosen.map((id) => [id, commit])) },
    files: {
      ...Object.fromEntries(Object.entries(old.files).filter(([p]) => !chosen.includes(partOf(parts, p)))),
      ...Object.fromEntries(files.filter((f) => chosen.includes(f.part) && !state.stray(f.source)).map((f) => [f.rel, filledInKit(kit, f.rel) ? null : digest(rewritten(f))])),
    },
  });
  const crlf = readFileSync(path.join(here, 'components.json')).includes('\r\n'); // as the files copied beside it
  const kitRecord = Buffer.from(crlf ? now.replaceAll('\n', '\r\n') : now);
  plan(KIT_RECORD, kitRecord);

  // Every write lands inside the project and outside the kept folder. A default installation without --force creates files
  // and adds .gitignore lines, and keeps following the owner's links as it always did.
  const root = realpathSync.native(dstRoot);
  const lands = new Map(); // path of the kit -> where its text really goes, relative to the project
  for (const w of [...writes, ...(gitignore ? [{ rel: '.gitignore', bytes: gitignore, atomic: true }] : []), { rel: KIT_RECORD, bytes: kitRecord, atomic: true }]) {
    const full = landing(w.rel);
    if (force || selected) {
      const real = insideOf(root, full);
      if (real === null) refuse(`${w.rel} would be written outside the project, because a link is on its path. Remove the link, then run again.`);
      lands.set(w.rel, slashed(real));
      if (kept && slashed(real).startsWith(`${kept.folder}/`) && !kept.adds.some((a) => a.rel === w.rel)) {
        refuse(`${w.rel} would be written into ${kept.folder}, where the rules documents stay as they are, because a link is on its path. Remove the link, then run again.`);
      }
    }
    // Only what a stopped run left there, the start of the same text, is written over.
    const temporary = full + TEMPORARY;
    const alsoPlanned = planned.files.has(key(temporary));
    if (w.atomic && (alsoPlanned || present(temporary))) {
      const there = lstatSync(temporary, { throwIfNoEntry: false });
      if (alsoPlanned || !there.isFile() || there.nlink > 1 || there.size > w.bytes.length || !readFileSync(temporary).equals(w.bytes.subarray(0, there.size))) {
        refuse(`${slashed(path.relative(root, temporary))} is in the way: the installer writes ${w.rel} under that name first. Move or delete it, then run again.`);
      }
    }
  }
  const lost = new Set(uncommitted([...new Set(overwritten.filter((x) => existsSync(at(x.text))).map((x) => lands.get(x.text)))]));
  if (lost.size > 0) {
    const files = overwritten.map((x) => x.text).filter((rel) => lost.has(lands.get(rel))).sort();
    refuse(`--force would overwrite files with uncommitted changes: ${files.join(', ')}. Commit them first, so the old text stays in git.`);
  }

  // Everything has been checked; now write.
  if (!dryRun) {
    for (const w of writes) writeOne(w.rel, w.data, { atomic: w.atomic });
    if (gitignore) writeOne('.gitignore', gitignore, { atomic: true, inPlace: !selected });
    writeOne(KIT_RECORD, kitRecord, { atomic: true }); // last: a stopped run leaves no record of what it did not write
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
  console.log(`install: ${dryRun ? 'would write' : 'wrote'} the kit record ${KIT_RECORD}`);
  if (!dryRun) {
    const when = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    console.log('install: record this exact line in docs/gate-reports/authority-setup/setup_log.md (it stops a second run):');
    console.log(`${selected ? `installer-components: ${chosen.join(',')} ${kept ? `authority=kept:${kept.folder} ` : ''}` : ''}installer-run: ${when} files-created=${created.length} written-as-new=${sidecar.length} overwritten=${overwritten.length}`);
  }
};

try {
  await main();
} catch (e) {
  if (!(e instanceof Refusal)) throw e;
  console.error(`install: ${e.message}`);
  process.exitCode = e.exit;
}
