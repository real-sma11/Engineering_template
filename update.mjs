// update.mjs — bring an installed project to this kit's last commit and never overwrite the project's own changes.
//
// install.mjs imports this file only for --update and passes its helpers, so the rules for links, git and writing stay in
// one place. It runs from the kit folder and is never installed.
//
//   old text   the kit version the project has: recorded in kit_record.json, found by the digests there, given with
//              --from, or worked out by comparison (then the output says so and lists every line that still differs)
//   new text   the last commit of this kit folder. Its files, which the setup fills in place, are never read
//   project    its last commit, never what an earlier run left: so the same command always plans the same bytes, and a
//              stopped run is finished by running it again
//
// Each version's text comes from that version's own installer, run in an empty repository in a temporary folder. A file the
// project never touched is replaced; one that both sides changed is merged by git merge-file; what git cannot merge, or
// what is no valid file afterwards, goes to "<name>.new" and the project's file stays. Rules documents and records are only
// named. Nothing is deleted and nothing is committed. Everything is checked before the first write; the record is written
// last. The plan is docs/plans/006_update_command.md.

import { isUtf8 } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// ---- Text and lines ----

const TOKEN = /\{\{[A-Z][A-Z0-9_]*\}\}/g; // the literal {{PLACEHOLDER}} is the convention's name, and nothing to fill
const SETUP_BLOCK = /<!--\s*SETUP:[\s\S]*?-->/g;
const FILLED_BLOCK = /<!--\s*(?:SETUP:|(?:OPTIONAL\.\s*)?FILL\b)[\s\S]*?-->/g; // the setup takes these out
const LISTED = 20; // lines printed for one file that still differs

const linesOf = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);
// The lines of a that b lacks, each counted as often as it stands there.
const minus = (a, b) => {
  const left = new Map();
  for (const l of b) left.set(l, (left.get(l) ?? 0) + 1);
  return a.filter((l) => {
    const n = left.get(l) ?? 0;
    if (n > 0) left.set(l, n - 1);
    return n === 0;
  });
};
const cameIn = (now, before) => {
  const n = minus(linesOf(now.toString()), linesOf(before.toString())).length;
  return `${n} line${n === 1 ? '' : 's'} came in`;
};
// A line of the kit as a pattern in which each {{TOKEN}} stands for any text, or null for a line without a token.
const pattern = (line) => {
  const parts = line.split(TOKEN);
  return parts.length > 1 ? new RegExp(`^${parts.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`) : null;
};
// A conflict without its middle part, the old text: that is nobody's text now.
const withoutBefore = (text) => text.replace(/^\|{7} kit before\n[\s\S]*?^={7}$/gm, '');

// What still differs from the kit's text: lines of it that are missing, and lines only an earlier kit had.
const stillDiffers = (have, now, earlier) => {
  const mine = linesOf(withoutBefore(have));
  const lines = (text) => linesOf(text.replace(FILLED_BLOCK, ''));
  const wanted = lines(now);
  const patterns = wanted.map(pattern).filter(Boolean);
  const missing = minus(wanted.filter((l) => !pattern(l) || !mine.some((m) => pattern(l).test(m))), mine);
  const known = new Set(wanted);
  const old = new Set(earlier.flatMap(lines).filter((l) => !known.has(l)));
  // A line that is little more than a token would match any text.
  const oldPatterns = [...old].filter((l) => /[A-Za-z]{3}/.test(l.replace(TOKEN, ''))).map(pattern).filter(Boolean);
  const older = mine.filter((l) => !known.has(l) && (old.has(l) || (oldPatterns.some((p) => p.test(l)) && !patterns.some((p) => p.test(l)))));
  return [...missing.map((l) => `missing: ${l}`), ...older.map((l) => `only in an earlier kit: ${l}`)];
};

// The first key that stands twice in one object of a JSON text that parses, or null: the parser keeps only the last one.
const repeatedKey = (text) => {
  const open = [];
  for (const [part, name] of text.matchAll(/("(?:[^"\\]|\\.)*")\s*:|"(?:[^"\\]|\\.)*"|[{}]/g)) {
    if (part === '{') open.push(new Set());
    else if (part === '}') open.pop();
    else if (name !== undefined) {
      const key = JSON.parse(name);
      if (open.at(-1).has(key)) return key;
      open.at(-1).add(key);
    }
  }
  return null;
};
const lineEnding = (bytes) => {
  const text = bytes.toString('latin1');
  const crlf = text.split('\r\n').length - 1;
  if (crlf === 0) return 'lf';
  return crlf === text.split('\n').length - 1 ? 'crlf' : 'mixed';
};

export const update = (options, helpers) => {
  const { here, dstRoot, kitData, refuse, git, runGit, cleanEnv, uncommitted, checkWay, safeRel, safeName, foldLines, digest, writeOne, contentOf, present, at, key, insideOf, slashed } = helpers;
  const { readRecord, codexActive, partOf, filledInKit, kitState, parseRecord, recordText, KIT_RECORD, KIT_SOURCES, SETUP_LOG, TEMPORARY } = helpers;

  const lineOf = (args, dir) => git(['rev-parse', ...args], dir)?.toString().replace(/\r?\n$/, '') ?? null;
  const isCommit = (v) => /^[0-9a-f]{40}$/.test(v ?? '');
  const real = (p) => realpathSync.native(p);

  // ---- The project's last commit ----

  const top = lineOf(['--show-toplevel']);
  if (!top || key(real(top)) !== key(real(dstRoot)) || insideOf(real(here), real(dstRoot)) !== null || !lineOf(['--verify', 'HEAD^{commit}'])) {
    refuse('--update runs from the top folder of a project that has at least one commit.');
  }
  const tree = new Map(); // path -> { mode, id }
  for (const row of (git(['ls-tree', '-r', '-z', '--full-tree', 'HEAD']) ?? refuse('git could not read the last commit of this project.')).toString().split('\0').filter(Boolean)) {
    const tab = row.indexOf('\t');
    const [mode, , id] = row.slice(0, tab).split(' ');
    tree.set(row.slice(tab + 1), { mode, id });
  }
  const loaded = new Map(); // path -> its bytes in the last commit, or null
  const load = (paths) => {
    const wanted = [...new Set(paths)].filter((p) => !loaded.has(p));
    const files = wanted.filter((p) => tree.get(p)?.mode.startsWith('100'));
    for (const p of wanted) loaded.set(p, null);
    if (files.length === 0) return;
    const out = git(['cat-file', '--batch'], dstRoot, { input: files.map((p) => `${tree.get(p).id}\n`).join('') }) ?? refuse('git could not read the last commit of this project.');
    let i = 0;
    for (const p of files) {
      const start = out.indexOf('\n', i) + 1;
      const size = Number(out.subarray(i, start).toString().trim().split(' ')[2]);
      if (!Number.isInteger(size)) refuse(`git could not read ${p} of the last commit.`);
      loaded.set(p, out.subarray(start, start + size));
      i = start + size + 1;
    }
  };
  const committed = (p) => {
    load([p]);
    return loaded.get(p);
  };

  const submodules = [...tree].filter(([, e]) => e.mode === '160000').map(([p]) => p);
  load([SETUP_LOG, KIT_RECORD, '.gitignore', 'scripts/dashboard/collect.mjs']);
  const working = kitData();
  const log = readRecord(working.components, (rel) => committed(rel)?.toString() ?? null);
  if (log.installed.size === 0) refuse(`${SETUP_LOG} records no installation, so there is nothing to update.`);
  const { kept } = log;
  const state = kitState(working);
  if (!state.head) refuse("--update needs the kit's history. Run it from a fresh git clone of the kit.");
  if (lineOf(['--is-shallow-repository'], here) !== 'false') refuse("--update needs the kit's whole history. Run it from a fresh git clone of the kit without --depth.");
  const recordBytes = committed(KIT_RECORD);
  const record = recordBytes ? parseRecord(recordBytes, working) : null;

  const inHistory = (commit) => runGit(['merge-base', '--is-ancestor', commit, state.head], here).status === 0;
  let from = null;
  if ('--from' in options) {
    from = lineOf(['--verify', '--end-of-options', `${options['--from']}^{commit}`], here)?.split('\n').at(-1);
    if (!isCommit(from) || !inHistory(from)) refuse(`--from ${JSON.stringify(options['--from'])} is not a commit this kit version was built from.`);
  }

  let tmp;
  try {
    tmp = mkdtempSync(path.join(os.tmpdir(), 'engineering-kit-update-'));
  } catch (e) {
    refuse(`the temporary folder ${os.tmpdir()} cannot be used: ${e.message}`);
  }
  // However the program ends: done, refused, failed or stopped with process.exit.
  process.once('exit', () => {
    try {
      rmSync(tmp, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    } catch (e) {
      console.error(`update: the temporary folder ${tmp} could not be removed (${e.code}); delete it.`);
    }
  });
  run();

  function run() {
    // The user's own git settings, such as a global ignore file, have no say in the temporary repositories.
    writeFileSync(path.join(tmp, 'no-settings'), '');
    const quiet = { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: path.join(tmp, 'no-settings'), XDG_CONFIG_HOME: tmp, GIT_CONFIG_PARAMETERS: undefined, GIT_CONFIG_COUNT: undefined };
    const repository = (name, ...args) => {
      const dir = path.join(tmp, name);
      mkdirSync(dir);
      const res = runGit(['init', '-q', '--template=', ...args], dir, { env: quiet });
      if (res.status !== 0) refuse(`git could not make a temporary repository: ${res.stderr}`);
      return dir;
    };

    // ---- The kit's text at a commit: what its own installer writes ----

    // The kit at a commit, under a separate index, so that the kit folder and its index stay as they are.
    const gitDir = lineOf(['--absolute-git-dir'], here);
    const unpack = (commit, name) => {
      const dir = path.join(tmp, name);
      mkdirSync(dir);
      const kitGit = (args, input) => {
        const settings = ['core.autocrlf=false', 'core.eol=lf', 'core.longpaths=true', 'core.fsmonitor=false', 'core.splitIndex=false', `core.hooksPath=${slashed(path.join(tmp, 'no-hooks'))}`].flatMap((s) => ['-c', s]);
        const res = runGit([...settings, `--git-dir=${gitDir}`, `--work-tree=${dir}`, ...args], dir, { env: { GIT_INDEX_FILE: `${dir}.index` }, input });
        if (res.status !== 0) refuse(`git could not unpack the kit at ${commit}: ${res.stderr}`);
        return res.stdout;
      };
      kitGit(['read-tree', commit]);
      kitGit(['checkout-index', '-z', '--stdin'], kitGit(['ls-files', '-z', '--', ...KIT_SOURCES]));
      return dir;
    };
    const newKit = unpack(state.head, 'new');
    const kit = JSON.parse(readFileSync(path.join(newKit, 'components.json'), 'utf8'));
    const ids = kit.components.map((p) => p.id).filter((id) => log.installed.has(id) && !(kept && id === 'authority'));

    const keptFiles = kept ? [...tree.keys()].filter((p) => p.startsWith(`${kept}/`) && tree.get(p).mode.startsWith('100') && p.split('/').every(safeName)) : [];
    const put = (dir, rel, bytes) => {
      const full = path.join(dir, ...rel.split('/'));
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, bytes);
    };
    load(keptFiles);
    const texts = new Map(); // commit -> { files: Map(installed path -> bytes, CRLF read as LF), ignore: lines } or { refused }
    const render = (commit) => {
      const n = texts.size;
      const from = commit === state.head ? newKit : unpack(commit, `k${n}`);
      const dir = repository(`p${n}`);
      if (kept) {
        for (const p of keptFiles) put(dir, p, committed(p));
        put(dir, SETUP_LOG, `installer-components: authority authority=kept:${kept} installer-run: 2026-01-01T00:00:00Z files-created=0 written-as-new=0 overwritten=0\n`);
      }
      const res = spawnSync(process.execPath, [path.join(from, 'install.mjs'), ...(kept ? ['--only', ids.join(',')] : [])], { cwd: dir, env: cleanEnv(quiet), encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true });
      if (res.status !== 0) return { refused: `the kit at ${commit} cannot be installed here: ${(res.stderr || String(res.error)).replace(/^install: /, '').trim()}` };
      const files = new Map();
      for (const { full, rel: names } of helpers.walk(dir)) {
        const rel = names.join('/');
        if (names[0] === '.git' || rel === KIT_RECORD || rel === SETUP_LOG || (kept && rel.startsWith(`${kept}/`))) continue;
        files.set(rel, foldLines(readFileSync(full)));
      }
      const ignore = (files.get('.gitignore') ?? '').toString().split('\n').map((l) => l.trim()).filter(Boolean);
      files.delete('.gitignore');
      return { files, ignore };
    };
    const tryText = (commit) => {
      if (!texts.has(commit)) texts.set(commit, render(commit));
      return texts.get(commit);
    };
    const textOf = (commit) => {
      const text = tryText(commit);
      return text.refused ? refuse(text.refused) : text;
    };
    const now = textOf(state.head);

    // ---- The class of a path, and what the project has there ----

    const isLaw = (rel) => partOf(kit.components, rel) === 'authority';
    const classOf = (rel) => (isLaw(rel) ? 'law' : kit.records.includes(rel) ? 'record' : 'kit');
    // A file of an earlier kit that no part names any more was one of the Claude Code kit's.
    const inParts = (parts) => (rel) => parts.includes(partOf(kit.components, rel) ?? 'claude');
    const mine = (rel) => {
      const bytes = committed(rel);
      return bytes && foldLines(bytes);
    };
    const linked = (rel) => !safeRel(dstRoot, rel) || tree.get(rel)?.mode === '120000';

    // ---- Which old text ----

    const lines = []; // the output, printed once everything is checked
    let listed = null;
    // The kit's versions, oldest first. One whose installer cannot run here, with these kept documents, is left out.
    const candidates = () => {
      if (listed) return listed;
      const all = (git(['log', '--first-parent', '--reverse', '--format=%H', state.head, '--', ...KIT_SOURCES], here) ?? refuse("git could not read the kit's history.")).toString().split(/\r?\n/).filter(isCommit);
      const able = kept ? all.filter((c) => git(['cat-file', '-e', `${c}:components.json`], here) !== null) : all;
      const not = able.filter((c) => tryText(c).refused);
      listed = able.filter((c) => !not.includes(c));
      if (listed.length === 0) refuse(tryText(not.at(-1) ?? state.head).refused ?? "the kit's history holds no version to compare with.");
      if (not.length > 0) lines.push(`not compared, because it cannot be installed here: ${not.join(', ')}`);
      load(listed.flatMap((c) => [...textOf(c).files.keys()]).filter((rel) => classOf(rel) === 'kit'));
      return listed;
    };
    // The versions of these parts with the number of lines in which the project differs, the nearest first.
    const nearest = (belongs) => {
      const all = [...new Set(candidates().flatMap((c) => [...textOf(c).files.keys()]))].filter((rel) => belongs(rel) && classOf(rel) === 'kit');
      const theirs = new Map(all.map((rel) => [rel, linesOf((mine(rel) ?? '').toString())]));
      const sum = (c) => all.reduce((n, rel) => {
        const text = linesOf((textOf(c).files.get(rel) ?? '').toString());
        return n + minus(text, theirs.get(rel)).length + minus(theirs.get(rel), text).length;
      }, 0);
      return candidates().map((commit) => ({ commit, sum: sum(commit) })).sort((a, b) => a.sum - b.sum); // stable: the older on a tie
    };
    const byDigests = (belongs) => {
      const sums = Object.entries(record?.files ?? {}).filter(([rel, sum]) => sum !== null && belongs(rel) && candidates().some((c) => textOf(c).files.has(rel)));
      const has = (c, [rel, sum]) => textOf(c).files.has(rel) && digest(textOf(c).files.get(rel)) === sum;
      return sums.length > 0 ? candidates().find((c) => sums.every((s) => has(c, s))) : undefined;
    };
    // { commit, guess, said } for parts that share one version.
    const versionOf = (belongs, recorded) => {
      if (recorded && inHistory(recorded)) {
        const { files: theirs } = textOf(recorded);
        const other = Object.entries(record.files).find(([rel, sum]) => sum !== null && belongs(rel) && !(theirs.has(rel) && digest(theirs.get(rel)) === sum));
        // With a kept folder the text also follows the owner's map, which may have changed since: then no version fits.
        if (other && (!kept || byDigests(belongs))) refuse(`${KIT_RECORD} is damaged: the digest of ${other[0]} is not that of kit ${recorded}. Restore it from git, then run again.`);
        return { commit: recorded, said: `recorded: ${recorded}` };
      }
      const found = byDigests(belongs);
      if (found) return { commit: found, said: `${recorded ? `kit ${recorded} is not in this kit's history; ` : ''}found by its digests: ${found}` };
      if (from) return { commit: from, guess: true, said: `given with --from: ${from}` };
      const [best, next] = nearest(belongs);
      if (recorded) {
        refuse(
          `the project has kit ${recorded}, which this kit folder does not contain, and no version here has the same text. Run --update from a fresh git clone of the kit. ` +
            `If this is one, name the version to compare with; the nearest is --from ${best.commit}.`,
        );
      }
      return { commit: best.commit, guess: true, said: `worked out by comparison: ${best.commit} (${best.sum} lines differ${next ? `; the next is ${next.commit} with ${next.sum}` : ''})` };
    };
    // One commit is one version, and so is one line of the setup log: one line came from one kit.
    const groups = [...Map.groupBy(ids, (id) => record?.parts[id] ?? log.installed.get(id)).values()].map((parts) => {
      const belongs = inParts(parts);
      const version = versionOf(belongs, record?.parts[parts[0]] ?? null);
      lines.push(`${parts.join(', ')}: ${version.said}`);
      return { parts, belongs, ...version, text: textOf(version.commit) };
    });
    const left = Object.keys(record?.parts ?? {}).filter((id) => !ids.includes(id));
    if (left.length > 0) lines.push(`no longer in the project, or not in the setup log, so not updated: ${left.join(', ')}`);
    if (from && !groups.some((g) => g.guess)) lines.push('--from was not needed: the version is known');

    // ---- The plan, from the project's last commit ----

    const planned = []; // { rel, text, form: the path whose line endings it gets }
    const did = { replaced: [], merged: [], sidecar: [], created: [], deleted: [], gone: [], law: [], record: [], ignore: [], fill: [], differs: [] };
    const files = {}; // the new record's digests
    const usesCrlf = (rel) => committed(rel) !== null && lineEnding(committed(rel)) === 'crlf';
    const write = (rel, text, original = rel) => {
      planned.push({ rel, form: original, text: usesCrlf(original) ? Buffer.from(text.toString('latin1').replaceAll('\n', '\r\n'), 'latin1') : text });
      // What the setup would fill, if the project's file did not have it.
      if (rel.startsWith('docs/templates/') || original.endsWith('.mjs') || rel === '.gitignore' || rel === KIT_RECORD) return;
      const before = (mine(original) ?? '').toString();
      const after = withoutBefore(text.toString());
      const fresh = [...after.matchAll(TOKEN), ...(original === 'CLAUDE.md' ? after.matchAll(SETUP_BLOCK) : [])].map((m) => m[0]).filter((x) => x !== '{{PLACEHOLDER}}' && !before.includes(x));
      for (const x of new Set(fresh)) did.fill.push(`${x.split('\n')[0]} in ${rel}`);
    };
    const beside = (rel, text, reason) => {
      write(`${rel}.new`, text, rel);
      did.sidecar.push(`${rel}.new: ${reason}`);
    };

    // The merge of a file that both sides changed: { text, reason } with a reason when it goes to ".new".
    const merge = (rel, project, before, after) => {
      const bytes = committed(rel);
      const cannot = (why) => ({ text: after, reason: `cannot be merged (${why}); this is the kit's text` });
      if ([bytes, before, after].some((b) => b.includes(0))) return cannot('a NUL byte');
      if (![bytes, before, after].every(isUtf8)) return cannot('not UTF-8');
      if (lineEnding(bytes) === 'mixed') return cannot('mixed line endings');
      const names = ['merge-project', 'merge-before', 'merge-now'];
      [project, before, after].forEach((b, i) => writeFileSync(path.join(tmp, names[i]), b));
      const res = runGit(['merge-file', '-p', '--diff3', '-L', 'this project', '-L', 'kit before', '-L', 'kit now', ...names], tmp, { env: quiet });
      if (res.status === null || res.status > 127) return cannot('git reported an error');
      const text = res.stdout;
      if (res.status > 0) return { text, reason: 'a conflict, marked in the text' };
      if (/\.ya?ml$/.test(rel)) return { text, reason: 'changed on both sides; a .yml file is never merged unseen' };
      if (rel.endsWith('.json')) {
        try {
          JSON.parse(text.toString().replace(/^\uFEFF/, ''));
        } catch {
          return { text, reason: 'the merged text does not parse' };
        }
        const twice = repeatedKey(text.toString());
        if (twice !== null) return { text, reason: `the merged text names the key ${JSON.stringify(twice)} twice` };
      }
      if (rel.endsWith('.mjs')) {
        const program = path.join(tmp, 'merge-check.mjs');
        writeFileSync(program, text);
        if (spawnSync(process.execPath, ['--check', program], { windowsHide: true }).status !== 0) return { text, reason: 'the merged text does not parse' };
      }
      return { text };
    };

    const decide = (rel, before, after, group) => {
      const same = (a, b) => Boolean(a && b && a.equals(b));
      if (classOf(rel) === 'law') {
        if (after) files[rel] = null;
        if (!same(before, after)) did.law.push(before ? (after ? rel : `${rel}: no longer in the kit`) : `${rel}: new in the kit`);
        return;
      }
      const project = mine(rel);
      if (classOf(rel) === 'record') {
        if (after) files[rel] = null;
        if (same(before, after)) return;
        if (!before && !project && !linked(rel)) {
          write(rel, after);
          did.created.push(rel);
        } else if (project && !same(project, after)) did.record.push(after ? rel : `${rel}: no longer in the kit`);
        return;
      }
      if (!after) {
        if (project) did.gone.push(rel);
        else if (before) did.deleted.push(`${rel}: no longer in the kit; if a created file is its new name, decide whether the project wants it`);
        return;
      }
      const sum = filledInKit(kit, rel) ? null : digest(after);
      if (linked(rel)) {
        if (!same(before, after)) refuse(`${rel} is a link or lies behind one; --update writes only real files of the project.`);
        files[rel] = sum;
        return;
      }
      if (before && !project) {
        did.deleted.push(rel);
        return;
      }
      files[rel] = sum;
      let result = project;
      if (!project) {
        write(rel, after);
        did.created.push(rel);
        return; // the project does not have it yet: nothing to compare
      }
      if (!before) {
        if (!same(project, after)) beside(rel, (result = after), 'the project has its own file there');
      } else if (same(before, after) || same(project, after)) {
        // nothing to do
      } else if (same(project, before)) {
        write(rel, (result = after));
        did.replaced.push(`${rel} (${group.guess ? `equal to kit ${group.commit}` : 'the project never changed it'}), ${cameIn(after, project)}`);
      } else {
        const { text, reason } = merge(rel, project, before, after);
        result = text;
        if (reason) beside(rel, text, reason);
        else if (!same(text, project)) {
          write(rel, text);
          did.merged.push(`${rel}, ${cameIn(text, project)}`);
        }
      }
      if (!group.guess) return;
      const found = stillDiffers(result.toString(), after.toString(), candidates().map((c) => (textOf(c).files.get(rel) ?? '').toString()));
      if (found.length > 0) did.differs.push([rel, ...found.slice(0, LISTED).map((l) => `  ${l}`), ...(found.length > LISTED ? [`  and ${found.length - LISTED} more`] : [])].join('\n  '));
    };
    const work = groups.flatMap((group) => {
      const own = [...new Set([...group.text.files.keys(), ...now.files.keys()])].filter(group.belongs);
      return own.map((rel) => ({ rel, before: group.text.files.get(rel), after: now.files.get(rel), group }));
    });
    work.sort((a, b) => (a.rel < b.rel ? -1 : 1));
    const inSubmodule = work.find((w) => classOf(w.rel) !== 'law' && submodules.some((s) => w.rel === s || w.rel.startsWith(`${s}/`)));
    if (inSubmodule) refuse(`${inSubmodule.rel} belongs to a submodule; --update writes only files of the project's own repository.`);
    load(work.map((w) => w.rel));
    for (const w of work) decide(w.rel, w.before, w.after, w.group);

    // .gitignore: a line that is new in the kit is added; one the project removed stays removed.
    const ignored = mine('.gitignore') ?? Buffer.alloc(0);
    const have = new Set(ignored.toString().split('\n').map((l) => l.trim()));
    const listing = (id) => kit.components.find((p) => p.id === id).gitignore;
    did.ignore = now.ignore.filter((l) => {
      const owners = groups.filter((g) => g.parts.some((id) => listing(id).includes(l)));
      return owners.length > 0 && !have.has(l) && !owners.some((g) => g.text.ignore.includes(l));
    });
    if (did.ignore.length > 0) {
      if (linked('.gitignore')) refuse('.gitignore is a link or lies behind one; --update writes only real files of the project.');
      const start = committed('.gitignore') !== null && lineEnding(committed('.gitignore')) === 'mixed' ? committed('.gitignore') : ignored;
      const gap = start.length === 0 || start.at(-1) === 0x0a ? '' : '\n';
      write('.gitignore', Buffer.concat([start, Buffer.from(`${gap}${did.ignore.join('\n')}\n`)]));
    }

    const newRecord = Buffer.from(recordText(kit, { parts: Object.fromEntries(ids.map((id) => [id, state.head])), files }));
    const onlyRecord = planned.length === 0;
    if (!recordBytes || !foldLines(recordBytes).equals(newRecord)) write(KIT_RECORD, newRecord);

    // Each text as git would check it out at its path, so that the project's settings and attributes decide its line endings.
    if (planned.length > 0) {
      const store = repository('store', `--object-format=${lineOf(['--show-object-format']) ?? 'sha1'}`);
      planned.forEach((w, i) => writeFileSync(path.join(store, `t${i}`), w.text));
      const objects = runGit(['hash-object', '-w', '--no-filters', '--stdin-paths'], store, { env: quiet, input: planned.map((_, i) => `t${i}\n`).join('') }).stdout.toString().trim().split(/\r?\n/);
      const mark = randomBytes(16).toString('hex'); // the size git prints here is that of the text before the conversion
      const res = runGit(['cat-file', `--batch=${mark}`, '--filters'], dstRoot, {
        env: { GIT_ALTERNATE_OBJECT_DIRECTORIES: path.join(store, '.git', 'objects') },
        input: planned.map((w, i) => `${objects[i]} ${w.form}\n`).join(''),
      });
      let i = 0;
      planned.forEach((w, n) => {
        const head = `${mark}\n`;
        const end = n === planned.length - 1 ? res.stdout.length - 1 : res.stdout.indexOf(`\n${head}`, i);
        if (res.status !== 0 || end < 0 || res.stdout.subarray(i, i + head.length).toString() !== head) refuse(`git could not prepare ${w.rel}: ${res.stderr}`);
        w.bytes = res.stdout.subarray(i + head.length, end);
        i = end + 1;
      });
    }

    // ---- The checks before the first write ----

    for (const w of planned) {
      if (linked(w.rel)) refuse(`${w.rel} is a link or lies behind one; --update writes only real files of the project.`);
      checkWay(w.rel);
      w.holds = Boolean(contentOf(w.rel)?.equals(w.bytes));
      if (w.rel.endsWith('.new') && present(at(w.rel)) && !w.holds) refuse(`${w.rel} already exists with other content. Merge or delete it, then run again.`);
    }
    if (planned.length > 0) {
      const res = runGit(['check-ignore', '-z', '--stdin'], dstRoot, { input: planned.map((w) => `${w.rel}\0`).join('') });
      if (res.status !== 0 && res.status !== 1) refuse(`git could not say which files it ignores: ${res.stderr}`);
      const [first] = res.stdout.toString().split('\0');
      if (first) refuse(`git ignores ${first}, so the update could not be reviewed or committed. Change that ignore rule, then run again.`);
    }
    // The start of a planned text under its temporary name was left by a stopped run, and is written over.
    const leftBehind = new Set();
    for (const w of planned) {
      const name = w.rel + TEMPORARY;
      const there = lstatSync(at(name), { throwIfNoEntry: false });
      if (!there) continue;
      if (!there.isFile() || there.nlink > 1 || !w.bytes.subarray(0, there.size).equals(contentOf(name))) refuse(`${name} is in the way: the update writes ${w.rel} under that name first. Move or delete it, then run again.`);
      leftBehind.add(name);
    }

    // The working tree equals the last commit, but for what a stopped run of this same plan has written.
    const done = new Set(planned.filter((w) => w.holds).map((w) => w.rel));
    const status = git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--ignore-submodules=none']) ?? refuse('git could not say what is uncommitted.');
    const kitFolder = insideOf(real(dstRoot), real(here));
    const apart = ['engineering_template', ...(kitFolder ? [slashed(kitFolder)] : [])].map((p) => `${key(p)}/`);
    const shown = new Set(
      status.toString().split('\0').filter(Boolean).map((l) => l.slice(3)).filter((p) => !done.has(p) && !leftBehind.has(p) && !apart.some((dir) => `${key(p)}/`.startsWith(dir))),
    );
    const problems = new Map([...shown].map((p) => [p, p]));
    // git status does not show an edit to a file marked skip-worktree or assume-unchanged, nor an ignored file.
    const reads = [...new Set([...work.map((w) => w.rel).filter((rel) => classOf(rel) !== 'law'), ...keptFiles, ...planned.map((w) => w.rel), '.gitignore', KIT_RECORD, SETUP_LOG])].filter((rel) => !done.has(rel) && !shown.has(rel) && !linked(rel));
    const folders = new Set([...tree.keys()].flatMap((p) => p.split('/').slice(0, -1).map((_, i, names) => names.slice(0, i + 1).join('/'))));
    for (const rel of reads) if (!tree.has(rel) && !folders.has(rel) && present(at(rel))) problems.set(rel, `${rel} (ignored by git)`);
    for (const rel of uncommitted(reads.filter((rel) => tree.has(rel)), dstRoot, '--update')) problems.set(rel, present(at(rel)) ? `${rel} (git status does not show it: marked skip-worktree or assume-unchanged)` : `${rel} (in the last commit, but not on disk: never commit that. End a sparse checkout with git sparse-checkout disable)`);
    if (problems.size > 0) {
      const names = [...problems.keys()].sort().map((p) => problems.get(p));
      refuse(`commit or remove these changes first: ${names.slice(0, 10).join(', ')}${names.length > 10 ? ` and ${names.length - 10} more` : ''}.`);
    }

    // ---- The output, then the writes ----

    const dryRun = Boolean(options['--dry-run']);
    const list = (title, entries) => {
      if (entries.length > 0) lines.push(`${title}: ${entries.length}`, ...entries.map((e) => `  ${e}`));
    };
    list('replaced', did.replaced);
    list('merged', did.merged);
    list('written as .new', did.sidecar);
    list('created', did.created);
    list('deleted by the project, left out', did.deleted);
    list('no longer in the kit, not deleted', did.gone);
    list('rules documents the kit changed, never written', did.law);
    list('records the kit changed, never written', did.record);
    list('.gitignore lines added', did.ignore);
    list('to fill', did.fill);
    list('the old version is a guess; this text still differs from this kit', did.differs);
    if (did.sidecar.length > 0) lines.push('next: settle each .new for the reason beside it (scripts/eng/drift-check.mjs.new first), then move it over the original');
    if (did.replaced.length + did.merged.length > 0) lines.push('next: read the git diff of each replaced and merged file; take out again what the project had removed on purpose and the kit moved');
    if (groups.some((g) => g.guess)) lines.push('next: take out again what the project had removed on purpose, and take over each line that still differs or note why not');
    if (did.fill.length > 0) lines.push('next: fill what is listed under "to fill"');
    if (did.law.length > 0) lines.push('next: ask the owner about each rules document; no agent changes one');
    if (did.record.length > 0) lines.push('next: take over a changed heading or rule of a record, and keep every entry');
    // The form of a ".new" is the file it will replace: once it is moved there, git status would hide that change too.
    const writes = [...new Set(planned.map((w) => w.form))].filter((rel) => tree.has(rel));
    const marked = writes.length === 0 ? [] : (git(['ls-files', '-v', '-z', '--', ...writes]) ?? refuse('git could not say which files it hides.')).toString().split('\0').filter(Boolean);
    for (const [mark, has] of [['skip-worktree', /^S/i], ['assume-unchanged', /^[a-z]/]]) {
      const hidden = marked.filter((l) => has.test(l)).map((l) => l.slice(2));
      if (hidden.length > 0) lines.push(`next: git status hides the change in files marked ${mark}. Show it: git update-index --no-${mark} -- ${hidden.join(' ')}`);
    }
    if (!onlyRecord && codexActive()) lines.push("next: after the commit, bring the Codex copies along with this kit folder's enable-codex.mjs --upgrade --dry-run, then --upgrade --apply");

    if (state.changed.length > 0) console.log(`update: changed in the kit folder and never used: ${state.changed.join(', ')}`);
    console.log(`update: ${dryRun ? 'DRY RUN for' : 'updating'} ${dstRoot} to the kit at ${state.head}`);
    console.log(lines.join('\n'));
    const open = planned.filter((w) => !w.holds);
    if (open.length === 0) {
      console.log('update: nothing to do: every file and the kit record already hold what they should');
      return;
    }
    if (onlyRecord) console.log(`update: only the record differs: ${KIT_RECORD}`);
    if (dryRun) {
      console.log('update: dry run: nothing was written');
      return;
    }
    for (const w of open) { // the record is the last one
      try {
        writeOne(w.rel, w.bytes, { atomic: true, like: w.form });
      } catch (e) {
        refuse(`the update stopped at ${w.rel}: ${e.message}. Put that right, then run the same command again: it finishes the rest.`);
      }
    }
    console.log(`update: ${open.length} file(s) written, the kit record included; nothing was committed`);
  }
};
