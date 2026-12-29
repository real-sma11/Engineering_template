#!/usr/bin/env node
// approve-change.mjs — the owner looks at a prepared change of the guard's own files or the authority docs, and makes
// exactly that change. The owner types both lines in the chat, with "!" in front; the AI may not run this file
// (guard-bash.mjs refuses it). It is no hook, and no setting names it.
//
//   ! node <project>/.claude/hooks/approve-change.mjs           shows what lies prepared in .proposed/, and a code
//   ! node <project>/.claude/hooks/approve-change.mjs <code>    makes the change, if the code still fits
//
// .proposed/ holds each file under its own path, with dot-claude/ and dot-codex/ for .claude/ and .codex/. The code is
// made of the project's path and, for each file, its path, its bytes of today, its new bytes and the bytes of the
// <file>.new that will be removed. So it fits only what was shown. A set with one unfit file is refused whole. Links are
// never followed. Nothing is deleted but the prepared files and a <file>.new beside a file that was written. After a
// change of a script in .claude/hooks/ the guard has to pass its own test, or the whole set is put back.
//
// A backstop, not a lock: a program that writes the files itself, or that works out a code, gets past it.
// Exit codes: 0 = shown or changed, 1 = refused or stopped; the text says what was changed.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const LIMIT = 20000; // characters of a look; Claude Code cuts a longer output off, at about 30,000
const LETTERS = 'bcdfghjkmnpqrtvw'; // no digits (PowerShell reads 123e45 as a number), no vowels (no word is a code)

class Refusal extends Error {}
const refuse = (text) => {
  throw new Refusal(text);
};
const slashed = (p) => (path.sep === '\\' ? p.replaceAll('\\', '/') : p);
const exists = (p) => fs.lstatSync(p, { throwIfNoEntry: false }) !== undefined;
const isLink = (p) => !!fs.lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink(); // a junction too
const sha = (bytes) => (bytes === null ? 'none' : crypto.createHash('sha256').update(bytes).digest('hex'));

// Every character that a screen does not show, or shows as a plain space, as <U+202E>. Only tab and space stay.
const sign = (c) => `<U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}>`;
const visible = (text) =>
  text.replace(/[\p{C}\p{Zl}\p{Zp}\p{Zs}\p{Default_Ignorable_Code_Point}\u2800]/gu, (c) => (c === ' ' || c === '\t' ? c : sign(c)));
// A line of the difference. At the end of a changed line tab and space are shown too.
const visibleLine = (raw) => {
  const line = visible(raw);
  const end = /^[-+]/.test(line) ? line.trimEnd().length : line.length;
  return line.slice(0, end) + [...line.slice(end)].map(sign).join('');
};

// The text of a file with its byte order mark, or null when it is not UTF-8 text.
const textOf = (bytes) => {
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    return text.includes('\0') ? null : text;
  } catch {
    return null;
  }
};
// The line ending of a text: '\r\n' or '\n' when it has only that one, else null.
const endingOf = (text) => {
  const all = new Set(text.match(/\r?\n/g));
  return all.size === 1 ? [...all][0] : null;
};

// The path of this script as Bash, zsh, Git Bash and PowerShell all read it. PowerShell takes curly quotes for quotes.
const quoted = (p) => {
  if (/^[\w./:~+@-]+$/.test(p)) return p;
  if (visible(p) !== p || p.includes('\t')) return null;
  if (!/["“”„$`\\]/.test(p)) return `"${p}"`;
  return /['‘’‚‛]/.test(p) ? null : `'${p}'`;
};

// The files below a folder, each as its path from there. A link is listed and never entered.
const filesIn = (dir, from = '') =>
  fs.readdirSync(path.join(dir, from)).flatMap((name) => {
    const rel = from + name;
    return fs.lstatSync(path.join(dir, rel)).isDirectory() ? filesIn(dir, `${rel}/`) : [rel];
  });
const throughLink = (dir, rel) => {
  const parts = rel.split('/');
  return parts.some((_, i) => isLink(path.join(dir, ...parts.slice(0, i + 1))));
};
// The name the disk has for a path: X.md is x.md on Windows and macOS when that file exists.
const onDisk = (p) => (exists(p) ? fs.realpathSync.native(p) : path.join(onDisk(path.dirname(p)), path.basename(p)));

// The lines of the difference between today's file and the new bytes, or null. The new bytes go to git as they are, and
// no setting, attribute or variable of the user may convert the file of today or leave lines out.
const difference = (file, next) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)));
  const args = ['-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', '-c', 'core.attributesFile=/dev/null', 'diff', '-U3',
    '--no-index', '--text', '--no-color', '--no-ext-diff', '--no-textconv', '--', file ?? '/dev/null', '-'];
  const out = spawnSync('git', args, {
    input: next, encoding: 'utf8', cwd: path.parse(import.meta.dirname).root, env: { ...env, GIT_ATTR_NOSYSTEM: '1' }, windowsHide: true, maxBuffer: 2 ** 28,
  });
  const at = out.stdout?.search(/^@@ /m) ?? -1;
  return out.status === 1 && at >= 0 ? out.stdout.slice(at).replace(/\n$/, '').split('\n') : null;
};

// One prepared file: { rel, from, to, now, next, group, lines }, or { rel, why } when it is unfit.
const examine = (root, top, name, groupOf) => {
  let rel = name.replace(/^dot-(claude|codex)(?=\/)/, '.$1');
  const from = path.join(top, name);
  if (throughLink(top, name) || throughLink(root, rel)) return { rel, why: 'it goes through a link' };
  const to = onDisk(path.join(root, rel));
  rel = slashed(path.relative(root, to));
  const group = groupOf(to);
  if (!group) return { rel, why: 'it is not a protected file' };
  if (exists(to) && !fs.statSync(to).isFile()) return { rel, why: 'a folder has this name' };
  const now = exists(to) ? fs.readFileSync(to) : null;
  const today = now === null ? '' : textOf(now);
  let text = textOf(fs.readFileSync(from));
  if (text === null || today === null) return { rel, why: 'it is not UTF-8 text' };
  const ending = endingOf(today);
  if (ending) text = text.replace(/\r?\n/g, ending);
  const next = Buffer.from(text);
  const file = { rel, from, to, now, next, group, lines: [] };
  if (now?.equals(next)) return file; // nothing to change: no lines
  if (/\.json$/i.test(rel)) {
    try {
      JSON.parse(text);
    } catch {
      return { rel, why: 'it is not valid JSON' };
    }
  }
  if (/\.mjs$/i.test(rel) && spawnSync(process.execPath, ['--check', '--input-type=module', '-'], { input: next, windowsHide: true }).status !== 0)
    return { rel, why: 'Node cannot read it' };
  const lines = difference(now && to, next);
  if (!lines) return { rel, why: 'the difference could not be shown' };
  // where the whole file has CRLF, a line's own CR is no change; before "\ No newline" the CR belongs to the text
  file.lines = lines.map((line, i) => visibleLine(ending === '\r\n' && !lines[i + 1]?.startsWith('\\') ? line.replace(/\r$/, '') : line));
  return file;
};

// The project this script lies in, never the folder it is started from. A worktree has its own copy.
const projectRoot = () => {
  const root = fs.realpathSync.native(path.resolve(import.meta.dirname, '../..'));
  if (!exists(path.join(root, '.git')) || fs.realpathSync.native(path.join(root, '.claude/hooks')) !== fs.realpathSync.native(import.meta.dirname))
    refuse('This script does not lie in the .claude/hooks of a project.');
  return root;
};

const loadGuard = async (root) => {
  // Codex does not pass the settings on, so the folder of kept authority docs is read here. Settings that do not parse
  // must not stop their own repair.
  delete process.env.ENG_AUTHORITY_DIR;
  try {
    const kept = JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8')).env?.ENG_AUTHORITY_DIR;
    if (typeof kept === 'string') process.env.ENG_AUTHORITY_DIR = kept;
  } catch {
    // go on without it
  }
  const guard = await import('./guard-bash.mjs').catch(() => null);
  if (typeof guard?.ownFiles !== 'function') refuse('The guard itself does not load. Repair .claude/hooks/guard-bash.mjs by hand first.');
  return guard;
};

// What the owner sees, with the second line at its end.
const lookText = (root, files, code) => {
  const script = quoted(slashed(path.join(root, '.claude/hooks/approve-change.mjs')));
  if (!script) refuse('The path of this project holds signs that no typed line can carry in every shell.');
  return [
    `approve-change: nothing is changed yet. Project: ${visible(slashed(root))}`,
    '(Codex: press Ctrl+T to read all of it.)',
    ...files.flatMap((f) => ['', `## ${visible(f.rel)}${f.now ? '' : ' (new file)'} - ${f.group === 'law' ? 'authority doc' : "guard's own file"}`, ...f.lines]),
    '',
    `Files: ${files.map((f) => visible(f.rel)).join(', ')}`,
    ...files.filter((f) => f.old).map((f) => `Also removed: ${visible(f.rel)}.new`),
    'Only if this is what you want, type this line:',
    '',
    `! node ${script} ${code}`,
  ].join('\n');
};

// Does the guard on the disk start and pass its own test? A guard that does not load could not be repaired in this way.
const guardWorks = () => {
  const guard = path.join(import.meta.dirname, 'guard-bash.mjs');
  const out = spawnSync(process.execPath, [guard, '--self-test'], { encoding: 'utf8', timeout: 60000, windowsHide: true, maxBuffer: 2 ** 28 });
  return out.status === 0 && out.stdout.includes('guard-bash self-test:');
};

// Every new text is written beside its file first, then all are renamed. `same` are prepared files equal to today's.
const apply = (top, files, same) => {
  const beside = (f) => `${f.to}.approve-tmp`;
  const place = (f, bytes) => {
    fs.rmSync(beside(f), { force: true });
    fs.writeFileSync(beside(f), bytes, { flag: 'wx' });
    if (f.now) fs.chmodSync(beside(f), fs.statSync(f.to).mode);
  };
  const changed = [];
  const names = (list) => list.map((f) => visible(f.rel)).join(', ') || 'nothing';
  try {
    for (const f of files) {
      fs.mkdirSync(path.dirname(f.to), { recursive: true });
      place(f, f.next);
    }
    for (const f of files) {
      fs.renameSync(beside(f), f.to);
      changed.push(f);
    }
    if (files.some((f) => /^\.claude\/hooks\/[^/]+\.mjs$/i.test(f.rel)) && !guardWorks()) {
      for (const f of files) {
        if (f.now) {
          place(f, f.now);
          fs.renameSync(beside(f), f.to);
        } else fs.rmSync(f.to);
        changed.shift();
      }
      refuse('After the change the guard did not pass its own test, so the old files were put back. The change may be the reason, or the guard may have failed before. What was prepared is still in .proposed. If the change is right, make it in the default mode (Codex: by hand, with the clients closed).');
    }
    for (const f of files) if (f.old) fs.rmSync(`${f.to}.new`);
    for (const f of [...files, ...same]) {
      fs.rmSync(f.from);
      for (let dir = path.dirname(f.from); dir.startsWith(top) && !fs.readdirSync(dir).length; dir = path.dirname(dir)) fs.rmdirSync(dir);
    }
  } catch (e) {
    if (e instanceof Refusal) throw e;
    const rest = files.filter((f) => !changed.includes(f));
    for (const f of files) {
      try {
        fs.rmSync(beside(f), { force: true });
      } catch {
        // the next run removes it
      }
    }
    console.log(`approve-change: stopped (${e.code ?? e.name}).\nChanged: ${names(changed)}\nNot changed: ${names(rest)}\nType the first line again to see what is left.`);
    process.exitCode = 1;
    return;
  }
  console.log(`approve-change: changed ${names(files)}`);
  if (files.some((f) => f.rel.startsWith('.codex/'))) console.log('Codex asks you to review the hooks in its next session. The guard does not run there until you trust them.');
};

const main = async () => {
  const [typed, ...more] = process.argv.slice(2);
  if (more.length || (typed !== undefined && !new RegExp(`^[${LETTERS}]{6}$`).test(typed))) refuse('Type the line without anything after it, or with the code of six letters.');
  const root = projectRoot();
  const guard = await loadGuard(root);
  const top = path.join(root, '.proposed');
  if (isLink(top)) refuse('.proposed is a link.');
  const ctx = guard.realCtx(root, root);
  const groupOf = (file) => guard.ownFiles('Edit', { file_path: file }, ctx)[0]?.group;
  const all = (exists(top) ? filesIn(top) : []).map((name) => examine(root, top, name, groupOf));
  for (const [i, f] of all.entries()) if (!f.why && all.findIndex((x) => x.rel === f.rel) < i) f.why = 'it is prepared twice';
  const unfit = all.filter((f) => f.why);
  if (unfit.length) refuse(`This set is not ready:\n${unfit.map((f) => `- ${visible(f.rel)}: ${f.why}`).join('\n')}`);
  const files = all.filter((f) => f.lines.length).sort((a, b) => (a.rel < b.rel ? -1 : 1));
  if (!files.length) refuse('Nothing in .proposed differs from the files of today.');
  // the bytes of the <file>.new that will be removed, or null
  for (const f of files) {
    const old = `${f.to}.new`;
    f.old = fs.lstatSync(old, { throwIfNoEntry: false })?.isFile() && !files.some((x) => x.to === old) ? fs.readFileSync(old) : null;
  }
  const code = sha(JSON.stringify([root, ...files.map((f) => [f.rel, sha(f.now), sha(f.next), sha(f.old)])])).slice(0, 6).replace(/./g, (digit) => LETTERS[parseInt(digit, 16)]);
  const text = lookText(root, files, code);
  if (text.length > LIMIT) refuse('This is too long to show whole. Make the change smaller, or make it in the default mode (Codex: by hand, with the clients closed).');
  if (typed === undefined) console.log(text);
  else if (typed !== code) refuse('This code does not fit what is prepared now. Look again.');
  else apply(top, files, all.filter((f) => !f.lines.length));
};

// The exit code is set and the process ends by itself, so an output on a pipe is never cut off.
main().catch((e) => {
  console.log(`approve-change: nothing was changed. ${e instanceof Refusal ? e.message : `Error ${e.code ?? e.name}.`}`);
  process.exitCode = 1;
});
