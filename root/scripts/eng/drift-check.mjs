#!/usr/bin/env node
// drift-check.mjs — a small, pluggable "documents agree with code" check.
//
// Built-in checks (each is one entry of the CHECKS array below; add your own entries to the array):
//   plan-lint            runs scripts/eng/plan-lint.mjs over docs/plans
//   authority-json       every docs/authority/**/*.json parses
//   kit-files            only when the setup log records an installation or docs/gate-reports/authority-setup/kit_record.json
//                        exists. FAIL: the record is missing or damaged; "<path>.new" stands beside a file of the kit; a
//                        file of the kit has a line that starts with a conflict mark (seven <, | or > and a space).
//                        WARN, with --strict too: a program (.mjs) of the kit is missing or differs from the kit's text
//   leaked-keys          no text in one of nine well-known key formats (GitHub, AWS key ID, Stripe, Slack, Google, npm,
//                        OpenAI, Anthropic, private keys) in a file git tracks or in an earlier commit of this branch.
//                        Not seen: any other format, a password, AWS's secret key, untracked files, commit messages, and
//                        what the default branch already held. FAIL: a hit, named by file, line, kind, four characters
//                        and a fingerprint, never printed; a tracked file cannot be read; git cannot list the
//                        files; scripts/eng/allowed_keys.json is damaged. That list holds what the owner allowed: [ { "file", "kind", "fingerprint", "reason",
//                        "words", "on" } ], one text in one file per entry. WARN: an entry the default branch does not
//                        have in the same words, or that cannot be compared; the default branch (ENG_DEFAULT_BRANCH in
//                        .claude/settings.json, else main) cannot be read, so earlier commits were not checked; tracked
//                        files that are not in the working folder. Runs read-only git commands
//   authority-map        only when the owner keeps their own rules documents: ENG_AUTHORITY_DIR is set in
//                        .claude/settings.json ("env"), or the setup log records a kept folder; a project without
//                        either never sees this check. <folder>/authority_map.json lists the documents, their roles and
//                        order, and the owner's approvals with a digest per document. FAIL: the setting, the map's
//                        folder and the record disagree or are not a safe path; a document is unlisted, missing or
//                        ignored by git; no single constitution, or an order that leaves a document out; an invariant
//                        registry of another shape; a document that differs from the newest approval; an approval or
//                        record line of the default branch that was changed or removed; CLAUDE.md, .claude/ (not the
//                        hooks), docs/templates/ or docs/INDEX.md still naming the kit's docs/authority; a document
//                        docs/INDEX.md does not list. WARN: an approval the default branch does not have yet; no
//                        default branch to compare with. It runs read-only git commands (ls-files, rev-parse, show).
//                        With a kept folder, authority-json reads the documents with a role and the lists the kit
//                        added, registry-signoff only those lists, invariants the document with that role,
//                        placeholders skips the folder, and index-paths also checks paths that start with it
//   invariants           every "(invariant: <ID>)" or "(invariant_registry: <ID>)" cited in source comments names an
//                        id in docs/authority/invariant_registry.json; every entry with status "active" (entries
//                        marked "_example": true are skipped) has at least one enforcement surface whose file exists
//                        and contains its match text, and at least one test listed (a listed test file that does not
//                        exist is a WARN)
//   registry-signoff     every registry JSON under docs/authority has registry_version, status (draft | signed_off),
//                        approved_by, approved_on; a signed_off registry holds no "_example" entry and no string value
//                        containing the word EXAMPLE (case-sensitive, whole word: "EXAMPLE —" matches, "EXAMPLES" and
//                        "example" do not), found by walking the whole JSON recursively and skipping every key that
//                        starts with "_" and every entry marked "_example" (reported on its own) — FAIL; a draft
//                        registry that still holds either gets a WARN
//   placeholders         no {{PLACEHOLDER}} token left in CLAUDE.md or in any text file (.md .json .yml .yaml .txt
//                        .toml) under .claude/, .github/ or docs/ — except docs/templates/ (filled each time a template
//                        is used), docs/gate-reports/authority-setup/ (the setup records name the tokens they filled)
//                        and anything under an engineering_template/ folder; no unfilled section left in
//                        docs/authority/**/*.md — a comment starting "<!-- FILL" or "<!-- OPTIONAL. FILL" (an optional
//                        section is either written or replaced by "Not applicable — <reason>" before sign-off); no "<!-- SETUP:" block left in CLAUDE.md  (WARN; FAIL with --strict).
//                        The literal {{PLACEHOLDER}} (the convention's name) is ignored.
//   index-paths          every path under docs/ named in backticks in docs/INDEX.md exists
//   ci-gate              .github/workflows/ci.yml: every job is in the "CI gate" job's needs and the gate tests its
//                        result (needs.<job>.result, directly or through an env variable, in a line that is not a
//                        comment or an echo), the gate has if: always(); a step still running a setup placeholder
//                        ("… yet — plan 001 adds it") is a WARN while no plan in docs/plans is DONE (with --strict
//                        too: plan 001 replaces it) and a FAIL once one is; another workflow whose "on:" triggers
//                        include pull_request is a WARN; no ci.yml is a WARN
//   db-setup-mirror      the consolidated database setup script mirrors the migrations. Paths come from
//                        .claude/settings.json "env": ENG_DB_MIGRATIONS_DIR and ENG_DB_SETUP_SCRIPT (the word "none"
//                        for a project with no SQL database; unset or a {{TOKEN}} is a WARN, FAIL with --strict).
//                        The .sql files under the migrations folder are read in name order (numbers compared as
//                        numbers; a migration tool's undo files and undo parts are left out) and the setup script on
//                        its own; each gives the final set of tables (with their columns), indexes, views, functions
//                        and procedures (by name and number of arguments), triggers, row-level-security switches and
//                        policies, by the rules of the SQL reader below (names as PostgreSQL reads them; create, drop,
//                        rename and CASCADE followed in order). Not seen: an object made by EXECUTE of a string, and
//                        an unnamed index. FAIL: an object the migrations leave in
//                        place is missing from the setup script; an object a migration removed is still in it; the
//                        setup script's header (its first 40 lines) lacks "Mirrors migrations: <N>", or N is not
//                        the number of migration files, or its "last: <file name>" is not the last one. WARN: an
//                        object only the setup script creates (no migration ever did); a statement that would fail
//                        when the script runs a second time (a create, ADD COLUMN or ADD CONSTRAINT with no guard
//                        whose object is still there at the end of the first run and that nothing before it drops;
//                        statements inside DO blocks are left out) — CI applies the script twice, which is the proof
//   db-rls-coverage      with ENG_DB_REQUIRE_RLS "yes" in .claude/settings.json ("env"): every table the migrations
//                        leave in place has row-level security enabled by a migration, and every table only the setup
//                        script creates has it there (a table whose migration enables it but whose setup script does
//                        not is db-setup-mirror's FAIL). "no": nothing checked. Unset or a {{TOKEN}}: WARN (FAIL
//                        with --strict). Skipped when both database paths are "none"
//
// Usage: node scripts/eng/drift-check.mjs [--strict] [--root <project root>] [--quiet] [--only <check>]
//   --only    run this one check; a check that does not apply here says so and passes, an unknown name is exit 2
//   --strict  leftover placeholders become FAIL (use once project setup is finished)
//   --quiet   print only WARN / FAIL lines and the summary
// Output: one line per check ("PASS|WARN|FAIL <name>"), indented finding lines, then
//   "drift-check: PASS n / WARN n / FAIL n" (counts are per check).
// Exit codes: 0 = no check failed, 1 = at least one FAIL, 2 = usage error.
//
// Registry shape read by the invariants check:
//   { "invariants": [ { "id", "status": planned|active|deprecated, "_example"?, "enforcement_surfaces": [ { "file", "kind", "match" } ], "tests": [ "path[#name]" ] } ] }
//
// To add a check: push { name, description, run(ctx) } onto CHECKS; run returns an array of
// { level: 'FAIL' | 'WARN', message } (an empty array means PASS). ctx = { root, strict, read(rel), exists(rel), walk(dir, filter) }.

import { execFileSync } from 'node:child_process';
import {createHash} from 'node:crypto';
import { lstatSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintPlans, stripHtmlComments } from './plan-lint.mjs';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', 'coverage', '.turbo', '.venv', 'venv', '__pycache__', 'target', 'vendor', '.cache']);
const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.py', '.go', '.rs', '.java', '.kt', '.rb', '.php', '.cs', '.swift', '.sql', '.sh', '.c', '.h', '.cpp', '.hpp', '.yml', '.yaml', '.toml']);
// Directories whose contents are documentation or tooling, not product source: citations there are examples.
const NON_SOURCE_TOP = new Set(['docs', '.claude', '.github', 'engineering_template']);

const walk = (dir, accept = () => true, rel = '') => {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = path.join(dir, name);
    const r = rel ? `${rel}/${name}` : name;
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) out.push(...walk(full, accept, r));
    else if (accept(r, name)) out.push(r);
  }
  return out;
};

const TOKEN_RE = /\{\{[A-Z][A-Z0-9_]*\}\}/g;

// ---- A small SQL reader for the db-setup-mirror and db-rls-coverage checks. It follows create / drop / rename /
// alter statements in order and keeps the final set of objects. It reads text, not a parse tree.
//   Names follow PostgreSQL: an unquoted name is folded to lower case, a "quoted" one keeps its case, and the default
//   schema (public; dbo or main elsewhere) is left out, so orders, public.orders and "orders" are one table while
//   audit.orders is another. Functions and procedures are told apart by name and number of arguments.
//   Comments (nested ones too) and quoted strings are ignored, and so is a function's body (it runs later, not now);
//   a DO block's body runs now, so it is read.
//   A migration tool's undo part is not read: a file named *.down.sql or U<version>__*.sql (Flyway), and the rest of
//   a file after a "-- +goose Down", "-- +migrate Down" or "-- migrate:down" line.
//   Dropping a table drops its indexes, triggers and policies; dropping a column drops every index that names it
//   (in its columns, INCLUDE or WHERE); CASCADE also drops the views that read what it drops (named after FROM or
//   JOIN, or called as a function), and the triggers that run a dropped function; DROP SCHEMA … CASCADE drops what
//   the schema holds. RENAME TO and SET SCHEMA are followed for tables (their indexes move with them), views and
//   functions.
//   Not seen: an object made by EXECUTE of a string, and an unnamed index.
const SQL_ID = String.raw`(?:"[^"]+"|\x60[^\x60]+\x60|\[[^\]]+\]|[A-Za-z_][\w$]*)`;
const SQL_NAME = String.raw`${SQL_ID}(?:\s*\.\s*${SQL_ID})*`;
const SQL_ARGS = String.raw`\((?:[^()]|\([^()]*\))*\)`;
const DEFAULT_SCHEMAS = new Set(['public', 'dbo', 'main']);
const PAIR = '\u0001'; // joins a table and the name of one of its triggers or policies in a key
const idPart = (p) => (p.startsWith('"') ? p.slice(1, -1) : p.replace(/^[\x60[]|[\x60\]]$/g, '').toLowerCase());
const sqlKey = (raw) => {
  const parts = (raw.match(new RegExp(SQL_ID, 'g')) ?? [raw]).map(idPart).slice(-2);
  if (parts.length === 2 && DEFAULT_SCHEMAS.has(parts[0])) parts.shift();
  return parts.join('.');
};
const schemaOf = (key) => (key.includes('.') ? key.slice(0, key.lastIndexOf('.') + 1) : '');
const baseOf = (key) => key.slice(key.lastIndexOf('.') + 1);
const fnName = (key) => key.slice(0, key.lastIndexOf('/'));
const showPart = (p) => (/^[a-z_][a-z0-9_$]*$/.test(p) ? p : `"${p}"`);
const showName = (key) => (key.includes('.') ? `${showPart(key.slice(0, key.lastIndexOf('.')))}.${showPart(baseOf(key))}` : showPart(key));
const showKey = (kind, key) => {
  if (kind === 'trigger' || kind === 'policy') {
    const [table, name] = key.split(PAIR);
    return `${showPart(name)} on ${showName(table)}`;
  }
  if (kind === 'function') {
    const n = key.slice(key.lastIndexOf('/') + 1);
    return `${showName(fnName(key))} (${n} argument${n === '1' ? '' : 's'})`;
  }
  return showName(key);
};
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The text the statement reader sees, and where the DO block bodies sit in it.
const cleanSql = (raw) => {
  let out = '';
  const doRanges = [];
  const n = raw.length;
  let i = 0;
  while (i < n) {
    const ch = raw[i];
    if (ch === '-' && raw[i + 1] === '-') {
      const e = raw.indexOf('\n', i);
      i = e < 0 ? n : e;
      out += ' ';
      continue;
    }
    if (ch === '/' && raw[i + 1] === '*') {
      let depth = 1;
      let j = i + 2;
      while (j < n && depth > 0) {
        if (raw[j] === '/' && raw[j + 1] === '*') {
          depth++;
          j += 2;
        } else if (raw[j] === '*' && raw[j + 1] === '/') {
          depth--;
          j += 2;
        } else j++;
      }
      i = j;
      out += ' ';
      continue;
    }
    if (ch === "'") {
      const escapes = /[eE]/.test(raw[i - 1] ?? '') && !/[\w$]/.test(raw[i - 2] ?? '');
      let j = i + 1;
      while (j < n) {
        if (escapes && raw[j] === '\\') j += 2;
        else if (raw[j] === "'" && raw[j + 1] === "'") j += 2;
        else if (raw[j] === "'") break;
        else j++;
      }
      out += "''";
      i = j + 1;
      continue;
    }
    if (ch === '"') {
      const e = raw.indexOf('"', i + 1);
      const j = e < 0 ? n : e + 1;
      out += raw.slice(i, j);
      i = j;
      continue;
    }
    if (ch === '$' && !/[\w$]/.test(raw[i - 1] ?? '')) {
      const m = /^\$(?:[A-Za-z_]\w*)?\$/.exec(raw.slice(i, i + 64));
      if (m) {
        const tag = m[0];
        const e = raw.indexOf(tag, i + tag.length);
        const bodyEnd = e < 0 ? n : e;
        if (/\bdo(?:\s+language\s+\w+)?\s*$/i.test(out.slice(-40))) {
          const start = out.length;
          out += ` ${cleanSql(raw.slice(i + tag.length, bodyEnd)).text} `;
          doRanges.push([start, out.length]);
        } else out += ' ';
        i = e < 0 ? n : e + tag.length;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return { text: out, doRanges };
};
// A migration tool's undo files, and the line that starts the undo part of a file that holds both.
const UNDO_FILE = /(?:^|\/)(?:[^/]*\.down\.sql|U\d+(?:[._]\d+)*__[^/]*\.sql)$/i;
const UNDO_LINE = /^[ \t]*--[ \t]*(?:\+goose[ \t]+down|\+migrate[ \t]+down|migrate:down)\b/im;
// The marker counts only as a line of its own: not inside a block comment, quoted text or a dollar-quoted body, which
// are blanked (same length, line breaks kept) before the search.
const doPart = (raw) => {
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  const n = raw.length;
  let masked = '';
  let i = 0;
  while (i < n) {
    let j = i + 1;
    if (raw[i] === '-' && raw[i + 1] === '-') {
      const e = raw.indexOf('\n', i);
      j = e < 0 ? n : e;
      masked += raw.slice(i, j);
      i = j;
      continue;
    }
    if (raw[i] === '/' && raw[i + 1] === '*') {
      let depth = 1;
      j = i + 2;
      while (j < n && depth > 0) {
        if (raw[j] === '/' && raw[j + 1] === '*') {
          depth++;
          j += 2;
        } else if (raw[j] === '*' && raw[j + 1] === '/') {
          depth--;
          j += 2;
        } else j++;
      }
    } else if (raw[i] === "'") {
      while (j < n && !(raw[j] === "'" && raw[j + 1] !== "'")) j += raw[j] === "'" ? 2 : 1;
      j = Math.min(j + 1, n);
    } else if (raw[i] === '$' && !/[\w$]/.test(raw[i - 1] ?? '')) {
      const tag = /^\$(?:[A-Za-z_]\w*)?\$/.exec(raw.slice(i, i + 64))?.[0];
      if (tag) {
        const e = raw.indexOf(tag, i + tag.length);
        j = e < 0 ? n : e + tag.length;
      }
    }
    masked += j === i + 1 ? raw[i] : blank(raw.slice(i, j));
    i = j;
  }
  const m = UNDO_LINE.exec(masked);
  return m ? raw.slice(0, m.index) : raw;
};
const splitTop = (body) => {
  const items = [];
  let depth = 0;
  let cur = '';
  for (const ch of body) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      items.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) items.push(cur);
  return items;
};
const parenBody = (t, open) => {
  let depth = 0;
  for (let i = open; i < t.length; i++) {
    if (t[i] === '(') depth++;
    else if (t[i] === ')' && --depth === 0) return t.slice(open + 1, i);
  }
  return t.slice(open + 1);
};
// The column an item of a table's column list defines, or null for a table constraint or an index line. key, index,
// fulltext and spatial start an index line (MySQL) only when a parenthesis or an index name follows; a type name with
// a size, such as varchar(10), makes them a column. A "quoted" name is always a column.
const SIZED_TYPES = new Set(['varchar', 'char', 'character', 'nchar', 'nvarchar', 'varbinary', 'binary', 'numeric', 'decimal', 'dec', 'bit', 'varbit', 'float', 'double', 'timestamp', 'timestamptz', 'time', 'timetz', 'interval', 'int', 'integer', 'tinyint', 'smallint', 'mediumint', 'bigint', 'enum', 'set', 'vector', 'geometry', 'geography', 'datetime', 'text', 'blob']);
const columnOf = (item) => {
  const s = item.trim();
  const w = s.match(new RegExp(`^${SQL_ID}`));
  if (!w) return null;
  if (/^["\x60[]/.test(w[0])) return w[0];
  const lw = w[0].toLowerCase();
  if (['constraint', 'primary', 'unique', 'foreign', 'check', 'exclude', 'like'].includes(lw)) return null;
  if (lw === 'period' && /^period\s+for\b/i.test(s)) return null;
  if (['key', 'index', 'fulltext', 'spatial'].includes(lw)) {
    const rest = s.slice(w[0].length).trim();
    if (rest.startsWith('(')) return null;
    const nx = new RegExp(`^(${SQL_ID})\\s*(\\()?`).exec(rest);
    if (nx && ['fulltext', 'spatial'].includes(lw) && /^(key|index)$/i.test(nx[1])) return null;
    if (nx && nx[2] && !SIZED_TYPES.has(nx[1].toLowerCase())) return null;
  }
  return w[0];
};
const idsIn = (text) => new Set((text.match(new RegExp(SQL_ID, 'g')) ?? []).map(idPart));
// What a view depends on: the tables and views named after FROM or JOIN (each item of a FROM list), the functions it
// calls, and every name in it (to match a dropped column). A subquery's own FROM is found by the same search.
const CLAUSE_WORDS = new Set(['where', 'group', 'order', 'having', 'limit', 'offset', 'union', 'intersect', 'except', 'window', 'join', 'on', 'using', 'left', 'right', 'inner', 'outer', 'full', 'cross', 'natural', 'lateral', 'as', 'select', 'with', 'returning', 'fetch', 'for', 'tablesample', 'only']);
const viewDeps = (def) => {
  const refs = new Set();
  const nameAt = new RegExp(`^\\s*(?:only\\s+)?(${SQL_NAME})`, 'i');
  const aliasAt = new RegExp(`^\\s*(?:as\\s+)?(${SQL_ID})`, 'i');
  for (const m of def.matchAll(/\b(from|join)\b/gi)) {
    let at = m.index + m[0].length;
    for (;;) {
      const nm = nameAt.exec(def.slice(at));
      if (!nm || /^\s*\(/.test(def.slice(at + nm[0].length)) || CLAUSE_WORDS.has(nm[1].toLowerCase())) break;
      refs.add(sqlKey(nm[1]));
      at += nm[0].length;
      if (m[1].toLowerCase() !== 'from') break;
      const alias = aliasAt.exec(def.slice(at));
      if (alias && !CLAUSE_WORDS.has(alias[1].toLowerCase())) at += alias[0].length;
      const comma = /^\s*,/.exec(def.slice(at));
      if (!comma) break;
      at += comma[0].length;
    }
  }
  const fns = new Set([...def.matchAll(new RegExp(String.raw`(${SQL_NAME})\s*\(`, 'g'))].map((x) => sqlKey(x[1])));
  return { refs, fns, ids: idsIn(def) };
};
// The key an object gets from RENAME TO <name> (same schema) or SET SCHEMA <schema> (same name).
const movedKey = (from, renameTo, setSchema) => {
  if (renameTo) return schemaOf(from) + idPart(renameTo);
  const s = idPart(setSchema);
  return (DEFAULT_SCHEMAS.has(s) ? '' : `${s}.`) + baseOf(from);
};
const argCount = (list) => splitTop(list).filter((a) => a.trim() !== '' && !/^\s*out\s/i.test(a)).length;
// The objects a DROP statement names, each with its argument list when one is written.
const dropTargets = (list) => {
  const out = [];
  for (const m of list.matchAll(new RegExp(String.raw`(${SQL_NAME})\s*(${SQL_ARGS})?`, 'g'))) {
    const k = sqlKey(m[1]);
    if (!['if', 'exists', 'cascade', 'restrict', 'concurrently'].includes(k)) out.push([k, m[2]]);
  }
  return out;
};
const sqlState = () => ({ tables: new Map(), index: new Map(), view: new Map(), function: new Map(), trigger: new Map(), policy: new Map(), rls: new Set(), origin: new Map() });
const SQL_KINDS = ['index', 'view', 'function', 'trigger', 'policy'];
const TABLE_RE = String.raw`\bcreate\s+(?:or\s+replace\s+)?(?:(?:global|local)\s+)?(?:(temp|temporary)\s+)?(?:unlogged\s+)?table\s+(if\s+not\s+exists\s+)?(${SQL_NAME})\s*(\()?`;
const INDEX_RE = String.raw`\bcreate\s+(?:unique\s+)?index\s+(?:concurrently\s+)?(if\s+not\s+exists\s+)?(${SQL_NAME})\s+on\s+(?:only\s+)?(${SQL_NAME})`;
const VIEW_RE = String.raw`\bcreate\s+(or\s+replace\s+)?(?:temp(?:orary)?\s+)?(?:recursive\s+)?(?:materialized\s+)?view\s+(if\s+not\s+exists\s+)?(${SQL_NAME})`;
const FUNCTION_RE = String.raw`\bcreate\s+(or\s+replace\s+)?(?:function|procedure)\s+(${SQL_NAME})\s*\(`;
const ON_TABLE_RE = (word) => String.raw`\bcreate\s+(or\s+replace\s+)?(?:constraint\s+)?${word}\s+(${SQL_ID})\s+[^;]*?\bon\s+(${SQL_NAME})`;
const OTHER_RE = String.raw`\bcreate\s+(type|domain|sequence|schema|extension)\s+(if\s+not\s+exists\s+)?(${SQL_NAME})`;
// Reads one file into the state st. Returns its log: each create (kind, key, table, guarded = written to be safe to
// run again, inDo, position, text) and each object a drop statement names, for the run-twice hints.
const applySql = (st, raw, file) => {
  const { text: t, doRanges } = cleanSql(raw);
  const events = [];
  const log = { creates: [], drops: [] };
  const inDo = (at) => doRanges.some(([a, b]) => at >= a && at < b);
  const on = (re, fn) => {
    for (const m of t.matchAll(new RegExp(re, 'gi'))) events.push({ at: m.index, run: () => fn(m) });
  };
  const end = (from) => {
    const e = t.indexOf(';', from);
    return e < 0 ? t.length : e;
  };
  const mark = (kind, key) => {
    if (!st.origin.has(`${kind}:${key}`)) st.origin.set(`${kind}:${key}`, file);
  };
  const created = (kind, key, at, text, guarded, table) => log.creates.push({ kind, key, table, guarded, at, inDo: inDo(at), text });
  const dropped = (kind, key, at) => log.drops.push({ kind, key, at });
  // under CASCADE, the views that read a dropped table or view (or call a dropped function) go with it, and so do the
  // views that read those
  const cascade = (name, isFunction = false) => {
    for (const [k, v] of [...st.view]) {
      if (st.view.has(k) && k !== name && (isFunction ? v.fns : v.refs).has(name)) {
        st.view.delete(k);
        cascade(k);
      }
    }
  };
  const dropTable = (n, withCascade) => {
    st.tables.delete(n);
    st.rls.delete(n);
    for (const [k, v] of [...st.index]) if (v.table === n) st.index.delete(k);
    for (const kind of ['trigger', 'policy']) for (const k of [...st[kind].keys()]) if (k.startsWith(`${n}${PAIR}`)) st[kind].delete(k);
    if (withCascade) cascade(n);
  };
  const renameTable = (from, to) => {
    if (st.tables.has(from)) {
      const cols = st.tables.get(from);
      st.tables.set(to, cols);
      st.tables.delete(from);
      for (const c of cols) if (st.origin.has(`column:${from}.${c}`)) mark('column', `${to}.${c}`);
    }
    if (st.rls.delete(from)) st.rls.add(to);
    for (const v of st.index.values()) if (v.table === from) v.table = to;
    if (schemaOf(from) !== schemaOf(to)) {
      // an index lives in its table's schema and moves with it
      for (const [k, v] of [...st.index]) {
        const nk = schemaOf(to) + baseOf(k);
        if (v.table === to && nk !== k) {
          st.index.delete(k);
          st.index.set(nk, v);
          mark('index', nk);
        }
      }
    }
    for (const kind of ['trigger', 'policy']) {
      for (const [k, v] of [...st[kind]]) {
        if (k.startsWith(`${from}${PAIR}`)) {
          st[kind].delete(k);
          st[kind].set(`${to}${PAIR}${k.slice(from.length + 1)}`, v);
        }
      }
    }
    for (const v of st.view.values()) if (v.refs.delete(from)) v.refs.add(to);
    mark('table', to);
  };
  const dropSchema = (s) => {
    const inS = (key) => (DEFAULT_SCHEMAS.has(s) ? !key.includes('.') : key.startsWith(`${s}.`));
    for (const k of [...st.tables.keys()]) if (inS(k)) dropTable(k, true);
    for (const kind of ['index', 'view']) for (const k of [...st[kind].keys()]) if (inS(k)) st[kind].delete(k);
    for (const k of [...st.function.keys()]) if (inS(fnName(k))) st.function.delete(k);
  };
  on(TABLE_RE, (m) => {
    if (m[1]) return; // a temporary table is not part of the schema
    const key = sqlKey(m[3]);
    created('table', key, m.index, m[0], Boolean(m[2]));
    if (m[2] && st.tables.has(key)) return; // IF NOT EXISTS on an existing table changes nothing
    const cols = new Set();
    if (m[4]) {
      for (const item of splitTop(parenBody(t, m.index + m[0].length - 1))) {
        const c = columnOf(item);
        if (c) {
          cols.add(idPart(c));
          mark('column', `${key}.${idPart(c)}`);
        }
      }
    }
    st.tables.set(key, cols);
    mark('table', key);
  });
  on(String.raw`\bdrop\s+table\s+(?:if\s+exists\s+)?([^;]+)`, (m) => {
    const withCascade = /\bcascade\b/i.test(m[1]);
    for (const [n] of dropTargets(m[1])) {
      dropTable(n, withCascade);
      dropped('table', n, m.index);
    }
  });
  on(String.raw`\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(${SQL_NAME})\s+([^;]*)`, (m) => {
    const key = sqlKey(m[1]);
    const acts = m[2].trim();
    const ren = new RegExp(String.raw`^rename\s+to\s+(${SQL_NAME})`, 'i').exec(acts);
    if (ren) {
      const raw = ren[1];
      const to = new RegExp(`^${SQL_ID}$`).test(raw.trim()) ? schemaOf(key) + idPart(raw.trim()) : sqlKey(raw);
      if (to !== key) renameTable(key, to);
      return;
    }
    const setSchema = new RegExp(String.raw`^set\s+schema\s+(${SQL_ID})`, 'i').exec(acts);
    if (setSchema) {
      const s = idPart(setSchema[1]);
      const to = (DEFAULT_SCHEMAS.has(s) ? '' : `${s}.`) + baseOf(key);
      if (to !== key) renameTable(key, to);
      return;
    }
    if (/\benable\s+row\s+level\s+security\b/i.test(acts)) {
      st.rls.add(key);
      mark('rls', key);
    }
    if (/\bdisable\s+row\s+level\s+security\b/i.test(acts)) st.rls.delete(key);
    const cols = st.tables.get(key);
    for (const part of splitTop(acts)) {
      const p = part.trim();
      const add = /^add\s+(column\s+)?(if\s+not\s+exists\s+)?([\s\S]*)$/i.exec(p);
      if (add) {
        const c = add[1] ? (add[3].match(new RegExp(`^${SQL_ID}`)) ?? [])[0] : columnOf(add[3]);
        if (c) {
          const ck = idPart(c);
          created('column', `${key}.${ck}`, m.index, `ALTER TABLE ${showName(key)} ADD COLUMN ${showPart(ck)}`, Boolean(add[2]), key);
          if (cols) {
            cols.add(ck);
            mark('column', `${key}.${ck}`);
          }
          continue;
        }
        const con = new RegExp(String.raw`^add\s+constraint\s+(${SQL_ID})`, 'i').exec(p);
        if (con) created('constraint', `${key}${PAIR}${idPart(con[1])}`, m.index, `ALTER TABLE ${showName(key)} ADD CONSTRAINT ${showPart(idPart(con[1]))}`, false, key);
        continue;
      }
      const drop = new RegExp(String.raw`^drop\s+(column\s+)?(?:if\s+exists\s+)?(${SQL_ID})`, 'i').exec(p);
      if (drop) {
        if (!drop[1] && !/^["\x60[]/.test(drop[2]) && /^(constraint|index|key|primary|foreign|check|partition|period|system|default|not|identity|expression)$/i.test(drop[2])) {
          const dc = new RegExp(String.raw`^drop\s+constraint\s+(?:if\s+exists\s+)?(${SQL_ID})`, 'i').exec(p);
          if (dc) dropped('constraint', `${key}${PAIR}${idPart(dc[1])}`, m.index);
          continue;
        }
        const c = idPart(drop[2]);
        if (cols) cols.delete(c);
        for (const [k, v] of [...st.index]) if (v.table === key && v.ids.has(c)) st.index.delete(k);
        if (/\bcascade\b/i.test(p)) {
          for (const [k, v] of [...st.view]) {
            if (st.view.has(k) && v.refs.has(key) && v.ids.has(c)) {
              st.view.delete(k);
              cascade(k);
            }
          }
        }
        continue;
      }
      if (/^rename\s+(constraint|index|key)\b/i.test(p)) continue;
      const rn = new RegExp(String.raw`^rename\s+(?:column\s+)?(${SQL_ID})\s+to\s+(${SQL_ID})`, 'i').exec(p) ?? new RegExp(String.raw`^change\s+(?:column\s+)?(${SQL_ID})\s+(${SQL_ID})`, 'i').exec(p);
      if (rn) {
        const [from, to] = [idPart(rn[1]), idPart(rn[2])];
        if (cols && cols.delete(from)) {
          cols.add(to);
          mark('column', `${key}.${to}`);
        }
        for (const v of st.index.values()) if (v.table === key && v.ids.delete(from)) v.ids.add(to);
      }
    }
  });
  on(INDEX_RE, (m) => {
    const table = sqlKey(m[3]);
    const k = schemaOf(table) + baseOf(sqlKey(m[2]));
    const from = m.index + m[0].length;
    st.index.set(k, { table, ids: idsIn(t.slice(from, end(from))) });
    mark('index', k);
    created('index', k, m.index, m[0], Boolean(m[1]), table);
  });
  on(String.raw`\bdrop\s+index\s+(?:concurrently\s+)?(?:if\s+exists\s+)?([^;]+)`, (m) => {
    for (const [n] of dropTargets(m[1].split(/\s+on\s+/i)[0])) {
      st.index.delete(n);
      dropped('index', n, m.index);
    }
  });
  on(String.raw`\balter\s+index\s+(?:if\s+exists\s+)?(${SQL_NAME})\s+rename\s+to\s+(${SQL_ID})`, (m) => {
    const from = sqlKey(m[1]);
    const to = schemaOf(from) + idPart(m[2]);
    if (from !== to && st.index.has(from)) {
      st.index.set(to, st.index.get(from));
      st.index.delete(from);
      mark('index', to);
    }
  });
  on(VIEW_RE, (m) => {
    const k = sqlKey(m[3]);
    const from = m.index + m[0].length;
    st.view.set(k, viewDeps(t.slice(from, end(from))));
    mark('view', k);
    created('view', k, m.index, m[0], Boolean(m[1] || m[2]));
  });
  on(String.raw`\bdrop\s+(?:materialized\s+)?view\s+(?:if\s+exists\s+)?([^;]+)`, (m) => {
    const withCascade = /\bcascade\b/i.test(m[1]);
    for (const [n] of dropTargets(m[1])) {
      st.view.delete(n);
      dropped('view', n, m.index);
      if (withCascade) cascade(n);
    }
  });
  on(String.raw`\balter\s+(?:materialized\s+)?view\s+(?:if\s+exists\s+)?(${SQL_NAME})\s+(?:rename\s+to\s+(${SQL_ID})|set\s+schema\s+(${SQL_ID}))`, (m) => {
    const from = sqlKey(m[1]);
    const to = movedKey(from, m[2], m[3]);
    if (from !== to && st.view.has(from)) {
      st.view.set(to, st.view.get(from));
      st.view.delete(from);
      for (const v of st.view.values()) if (v.refs.delete(from)) v.refs.add(to);
      mark('view', to);
    }
  });
  on(FUNCTION_RE, (m) => {
    const k = `${sqlKey(m[2])}/${argCount(parenBody(t, m.index + m[0].length - 1))}`;
    st.function.set(k, true);
    mark('function', k);
    created('function', k, m.index, m[0], Boolean(m[1]));
  });
  on(String.raw`\bdrop\s+(?:function|procedure|routine)\s+(?:if\s+exists\s+)?([^;]+)`, (m) => {
    const withCascade = /\bcascade\b/i.test(m[1]);
    for (const [n, args] of dropTargets(m[1])) {
      const key = args === undefined ? `${n}/*` : `${n}/${argCount(args.slice(1, -1))}`;
      for (const k of [...st.function.keys()]) if (k === key || (args === undefined && fnName(k) === n)) st.function.delete(k);
      dropped('function', key, m.index);
      if (withCascade) {
        for (const [k, v] of [...st.trigger]) if (v.fn === n) st.trigger.delete(k);
        cascade(n, true);
      }
    }
  });
  on(String.raw`\balter\s+(?:function|procedure|routine)\s+(${SQL_NAME})\s*(${SQL_ARGS})?\s+(?:rename\s+to\s+(${SQL_ID})|set\s+schema\s+(${SQL_ID}))`, (m) => {
    const from = sqlKey(m[1]);
    const to = movedKey(from, m[3], m[4]);
    const which = m[2] ? [`${from}/${argCount(m[2].slice(1, -1))}`] : [...st.function.keys()].filter((k) => fnName(k) === from);
    for (const k of which) {
      if (from !== to && st.function.delete(k)) {
        const nk = `${to}/${k.slice(k.lastIndexOf('/') + 1)}`;
        st.function.set(nk, true);
        mark('function', nk);
      }
    }
    if (from !== to) {
      for (const v of st.trigger.values()) if (v.fn === from) v.fn = to;
      for (const v of st.view.values()) if (v.fns.delete(from)) v.fns.add(to);
    }
  });
  // triggers and policies are named per table
  for (const word of ['trigger', 'policy']) {
    on(ON_TABLE_RE(word), (m) => {
      const table = sqlKey(m[3]);
      const k = `${table}${PAIR}${idPart(m[2])}`;
      const from = m.index + m[0].length;
      const fn = word === 'trigger' ? new RegExp(String.raw`\bexecute\s+(?:function|procedure)\s+(${SQL_NAME})`, 'i').exec(t.slice(from, end(from))) : null;
      st[word].set(k, { fn: fn ? sqlKey(fn[1]) : null });
      mark(word, k);
      created(word, k, m.index, m[0], Boolean(m[1]), table);
    });
    on(String.raw`\bdrop\s+${word}\s+(?:if\s+exists\s+)?(${SQL_ID})\s+on\s+(${SQL_NAME})`, (m) => {
      const k = `${sqlKey(m[2])}${PAIR}${idPart(m[1])}`;
      st[word].delete(k);
      dropped(word, k, m.index);
    });
    on(String.raw`\balter\s+${word}\s+(${SQL_ID})\s+on\s+(${SQL_NAME})\s+rename\s+to\s+(${SQL_ID})`, (m) => {
      const table = sqlKey(m[2]);
      const from = `${table}${PAIR}${idPart(m[1])}`;
      const to = `${table}${PAIR}${idPart(m[3])}`;
      if (from !== to && st[word].has(from)) {
        st[word].set(to, st[word].get(from));
        st[word].delete(from);
        mark(word, to);
      }
    });
  }
  // types, domains, sequences, schemas and extensions: followed only for the run-twice hints
  on(OTHER_RE, (m) => created(m[1].toLowerCase(), sqlKey(m[3]), m.index, m[0], Boolean(m[2])));
  on(String.raw`\bdrop\s+(type|domain|sequence|schema|extension)\s+(?:if\s+exists\s+)?([^;]+)`, (m) => {
    const kind = m[1].toLowerCase();
    for (const [n] of dropTargets(m[2])) {
      dropped(kind, n, m.index);
      if (kind === 'schema' && /\bcascade\b/i.test(m[2])) dropSchema(n);
    }
  });
  events.sort((a, b) => a.at - b.at);
  for (const e of events) e.run();
  return log;
};
// The database settings in .claude/settings.json ("env"), read as a file so the check works in CI too.
const dbSettings = (ctx) => {
  if (!ctx.exists('.claude/settings.json')) return {};
  try {
    return JSON.parse(ctx.read('.claude/settings.json').replace(/^﻿/, '')).env ?? {};
  } catch (e) {
    return { error: { level: 'FAIL', message: `.claude/settings.json is not valid JSON: ${e.message}` } };
  }
};
const unsetSetting = (v) => typeof v !== 'string' || v.trim() === '' || /\{\{[A-Z][A-Z0-9_]*\}\}/.test(v);
const isNone = (v) => typeof v === 'string' && v.trim().toLowerCase() === 'none';
// The migrations and the setup script, each read to its final state once per run (two checks use them). Undo files
// are not migrations: they are neither read nor counted.
const dbSchemaCache = new WeakMap();
const dbSchema = (ctx, mig, setup) => {
  if (dbSchemaCache.has(ctx)) return dbSchemaCache.get(ctx);
  const files = !isNone(mig) && ctx.exists(mig)
    ? ctx.walk(mig, (r) => r.toLowerCase().endsWith('.sql') && !UNDO_FILE.test(r)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    : [];
  const migState = sqlState();
  for (const f of files) applySql(migState, doPart(ctx.read(`${mig}/${f}`)), f);
  const hasSetup = !isNone(setup) && ctx.exists(setup);
  const setupRaw = hasSetup ? ctx.read(setup) : '';
  const setupState = sqlState();
  const setupLog = hasSetup ? applySql(setupState, setupRaw, setup) : { creates: [], drops: [] };
  const result = { files, migState, hasSetup, setupRaw, setupState, setupLog };
  dbSchemaCache.set(ctx, result);
  return result;
};
// Create statements that fail when the setup script runs a second time: the object is still there at the end of the
// first run (finalState) and no statement before it drops it (or its table). Statements inside a DO block are left
// out: such blocks normally test before they create.
const idempotencyHints = (log, finalState) => {
  const droppedBefore = (kind, key, at) => log.drops.some((d) => d.at < at && d.kind === kind && (d.key === key || (kind === 'function' && d.key === `${fnName(key)}/*`)));
  const present = (c) => {
    if (c.kind === 'table') return finalState.tables.has(c.key);
    if (c.kind === 'column') return finalState.tables.get(c.table)?.has(c.key.slice(c.table.length + 1)) ?? false;
    if (SQL_KINDS.includes(c.kind)) return finalState[c.kind].has(c.key);
    return true; // a constraint, type, domain, sequence, schema or extension is not followed to the end: assume kept
  };
  const out = [];
  for (const c of log.creates) {
    if (c.guarded || c.inDo || !present(c)) continue;
    if (droppedBefore(c.kind, c.key, c.at) || (c.table !== undefined && droppedBefore('table', c.table, c.at))) continue;
    out.push(c.text.replace(/\s+/g, ' ').trim().slice(0, 60));
  }
  return out;
};

// ---- Rules documents the owner keeps (ENG_AUTHORITY_DIR). The kit's own folder is docs/authority.

const KIT_AUTHORITY = 'docs/authority';
const AUTHORITY_MAP = 'authority_map.json';
const SETUP_LOG = 'docs/gate-reports/authority-setup/setup_log.md';
const KEPT_RECORD = /^.*installer-components: [a-z]+(?:,[a-z]+)* authority=kept:(\S+) installer-run: \S+ files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/;
const AUTHORITY_ROLES = new Set(['constitution', 'architecture', 'build_sequence', 'glossary', 'invariant_registry', 'invariant_schema', 'error_codes', 'bounds', 'variable_sources', 'other']);

// The rule for every stored path (install.mjs and .claude/hooks/session-start.mjs carry the same one): no empty, ".",
// ".." or ".git" name, no \, : or control character, no dot or space at the end of a name, no link. Returns null when
// the path is safe, else "name" or "link".
const safeName = (name) => Boolean(name) && !/^(?:\.{1,2}|\.git)$/i.test(name) && !/[\\:\0-\x1f\x7f]|[. ]$/.test(name);
const unsafePart = (root, rel) => {
  if (typeof rel !== 'string') return 'name';
  let p = root;
  for (const name of rel.split('/')) {
    if (!safeName(name)) return 'name';
    p = path.join(p, name);
    try {
      if (lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink()) return 'link';
    } catch {
      // a file stands where a folder is named: nothing there to follow
    }
  }
  return null;
};
const safeRel = (root, rel) => unsafePart(root, rel) === null;
// Something has this name, a broken link included.
const present = (p) => {
  try {
    return Boolean(lstatSync(p));
  } catch {
    return false;
  }
};
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// SHA-256 with CRLF read as LF, so that a checkout with other line endings has the same digest; a file with a NUL byte
// is hashed as it is.
const textDigest = (bytes) => {
  const text = bytes.includes(0) ? bytes : Buffer.from(bytes.toString('latin1').replaceAll('\r\n', '\n'), 'latin1');
  return createHash('sha256').update(text).digest('hex');
};

// Read-only git in the project, without overrides from the environment; null when git fails.
const gitBytes = (root, args, input) => {
  const env = { ...process.env };
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_PREFIX', 'GIT_NAMESPACE', 'GIT_LITERAL_PATHSPECS', 'GIT_GLOB_PATHSPECS', 'GIT_NOGLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS']) delete env[k];
  try {
    return execFileSync('git', ['-C', root, ...args], { env, input: input ?? '', stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 1 << 28, timeout: 30000, windowsHide: true });
  } catch {
    return null;
  }
};
const gitRead = (root, ...args) => gitBytes(root, args)?.toString() ?? null;

// Null in a project with the kit's own rules documents. Otherwise what is stored about the kept ones, unchecked but
// for the path rule: { set, setting, recorded, folder, map, error, documents }. `folder` is null when no stored value
// is safe; `documents` holds only entries with a safe path, so every reader may join them to the folder.
const keptCache = new WeakMap();
const keptAuthority = (ctx) => {
  if (keptCache.has(ctx)) return keptCache.get(ctx);
  const env = dbSettings(ctx);
  const set = isRecord(env) && Object.hasOwn(env, 'ENG_AUTHORITY_DIR');
  const setting = set ? env.ENG_AUTHORITY_DIR : undefined;
  const recorded = (ctx.exists(SETUP_LOG) ? ctx.read(SETUP_LOG).split(/\r?\n/) : []).map((l) => KEPT_RECORD.exec(l)?.[1]).filter((f) => f !== undefined);
  let kept = null;
  if (set || recorded.length > 0) {
    const folder = [setting, ...recorded].find((f) => safeRel(ctx.root, f)) ?? null;
    kept = { set, setting, recorded, folder, map: null, error: null, documents: [] };
    const file = `${folder}/${AUTHORITY_MAP}`;
    if (folder === null) kept.error = null;
    else if (!safeRel(ctx.root, file) || !ctx.exists(file)) kept.error = `${file} does not exist`;
    else {
      try {
        const map = JSON.parse(ctx.read(file).replace(/^\uFEFF/, ''));
        if (isRecord(map) && map.schema === 1 && [map.order, map.documents, map.approvals].every(Array.isArray)) kept.map = map;
        else kept.error = `${file} must be an object with "schema": 1, "folder", "order", "documents" and "approvals"`;
      } catch (e) {
        kept.error = `${file} is not valid JSON: ${e.message}`;
      }
    }
    kept.documents = (kept.map?.documents ?? []).filter((d) => isRecord(d) && typeof d.path === 'string' && safeRel(ctx.root, `${folder}/${d.path}`));
  }
  keptCache.set(ctx, kept);
  return kept;
};
// The JSON files the authority checks read: all of the kit's, or of the kept ones those that `pick` selects.
const authorityJson = (ctx, pick) => {
  const kept = keptAuthority(ctx);
  if (!kept) return ctx.walk(KIT_AUTHORITY, (r) => r.endsWith('.json')).map((r) => `${KIT_AUTHORITY}/${r}`);
  return kept.documents.filter((d) => /\.json$/i.test(d.path) && pick(d)).map((d) => `${kept.folder}/${d.path}`).filter((f) => ctx.exists(f));
};
const sameEntry = (a, b) => {
  const plain = (v) => (Array.isArray(v) ? v.map(plain) : isRecord(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, plain(v[k])])) : v);
  return JSON.stringify(plain(a)) === JSON.stringify(plain(b));
};

function authorityMap(ctx) {
  const kept = keptAuthority(ctx);
  const { root } = ctx;
  const { folder, map } = kept;
  const out = [];
  const fail = (message) => out.push({ level: 'FAIL', message });
  const warn = (message) => out.push({ level: 'WARN', message });

  // The setting, the record and the map name one safe folder.
  if (kept.set && !safeRel(root, kept.setting)) fail('ENG_AUTHORITY_DIR in .claude/settings.json is not a safe path inside the project');
  for (const f of new Set(kept.recorded)) {
    if (!safeRel(root, f)) fail('the kept folder in the setup log is not a safe path inside the project');
    else if (!kept.set) fail(`the setup log records the kept folder ${f}, but ENG_AUTHORITY_DIR is not set in .claude/settings.json`);
    else if (safeRel(root, kept.setting) && kept.setting !== f) fail(`ENG_AUTHORITY_DIR is ${kept.setting}, but the setup log records the kept folder ${f}`);
  }
  if (kept.error) fail(kept.error);
  if (!map) return out;
  if (!safeRel(root, map.folder)) fail('the folder in the map is not a safe path inside the project');
  else if (map.folder !== folder) fail(`${kept.set ? 'ENG_AUTHORITY_DIR' : 'the kept folder'} is ${folder}, but the map in that folder names ${map.folder}`);

  // The list of documents equals the folder.
  const seen = new Set();
  const roles = new Map();
  map.documents.forEach((d, i) => {
    if (!kept.documents.includes(d)) return fail(`document ${i + 1} in the map has no safe path inside the folder`);
    if (seen.has(d.path)) fail(`${folder}/${d.path} is in the map twice`);
    seen.add(d.path);
    if (!AUTHORITY_ROLES.has(d.role)) return fail(`${folder}/${d.path} has a role the kit does not know`);
    if (d.role !== 'other') roles.set(d.role, (roles.get(d.role) ?? 0) + 1);
    return undefined;
  });
  if ((roles.get('constitution') ?? 0) !== 1) fail(`the map needs exactly one document with the role constitution, and has ${roles.get('constitution') ?? 0}`);
  for (const [role, n] of roles) if (role !== 'constitution' && n > 1) fail(`the map has ${n} documents with the role ${role}: only one may have it, the others are "other"`);
  for (const p of seen) if (map.order.filter((x) => x === p).length !== 1) fail(`the order in the map must name every document exactly once: ${p} is missing or repeated`);
  if (map.order.some((p) => !seen.has(p))) fail('the order in the map names something that is not a document of the map');
  const listing = [gitRead(root, '--literal-pathspecs', 'ls-files', '-z', '--', folder), gitRead(root, '--literal-pathspecs', 'ls-files', '-z', '--others', '--exclude-standard', '--', folder)];
  if (listing.includes(null)) fail(`git could not list ${folder}, so the map was not compared with it`);
  else {
    // A broken link is held too, and so is a name that is not UTF-8 (it holds \uFFFD here).
    const held = new Set(listing.join('').split('\0').filter((p) => p && (present(path.join(root, p)) || p.includes('\uFFFD'))).map((p) => p.slice(folder.length + 1)));
    for (const p of [...seen, AUTHORITY_MAP]) {
      if (held.has(p)) continue;
      fail(`${folder}/${p} is in the map but ${ctx.exists(`${folder}/${p}`) ? 'git ignores it' : 'does not exist'}`);
    }
    for (const p of [...held].sort()) if (!seen.has(p) && p !== AUTHORITY_MAP) fail(`${folder}/${p} is in the folder but not in the map`);
  }

  // Every document is the text the owner approved last.
  const complete = (a) => isRecord(a) && ['on', 'by', 'words'].every((k) => typeof a[k] === 'string' && a[k].trim()) && isRecord(a.documents);
  const bad = map.approvals.findIndex((a) => !complete(a));
  if (map.approvals.length === 0) fail('the map holds no approval by the owner');
  else if (bad >= 0) fail(`approval ${bad + 1} in the map must hold "on", "by", "words" and "documents"`);
  const newest = map.approvals.at(-1);
  for (const d of kept.documents) {
    const rel = `${folder}/${d.path}`;
    if (!ctx.exists(rel)) continue; // reported above
    const bytes = readFileSync(path.join(root, rel));
    const eol = bytes.includes(0) ? 'raw' : 'lf';
    if (d.eol !== eol) fail(`${rel} must have "eol": "${eol}" in the map`);
    if (d.role === 'invariant_registry') {
      let list = null;
      try {
        list = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
      } catch {
        list = null; // authority-json names the error
      }
      if (!isRecord(list) || !Array.isArray(list.invariants) || !['registry_version', 'status', 'approved_by', 'approved_on'].every((k) => typeof list[k] === 'string' && list[k].trim())) {
        fail(`${rel} has the role invariant_registry but not the shape the checks read ("invariants" as a list, "registry_version", "status", "approved_by", "approved_on")`);
      }
    }
    if (!complete(newest)) continue;
    if (!Object.hasOwn(newest.documents, d.path)) fail(`${rel} has no digest in the newest approval (${newest.on})`);
    else if (newest.documents[d.path] !== textDigest(bytes)) {
      fail(`${rel} differs from the newest approval (${newest.on}). It changes only by an owner ruling: add an "approvals" entry with the owner's words and the new digests`);
    }
  }

  // What the default branch already holds is never rewritten: earlier approvals, and the record of the kept folder.
  const branch = dbSettings(ctx).ENG_DEFAULT_BRANCH;
  const name = unsetSetting(branch) ? 'the default branch' : branch;
  const ref = unsetSetting(branch) ? undefined : [`refs/heads/${branch}`, `refs/remotes/origin/${branch}`].find((x) => gitRead(root, 'rev-parse', '--verify', '--quiet', `${x}^{commit}`) !== null);
  if (!ref) warn(`${name} could not be read here (no such branch, or a shallow clone), so earlier approvals were not compared with it`);
  else {
    let before = [];
    try {
      before = JSON.parse((gitRead(root, 'show', `${ref}:./${folder}/${AUTHORITY_MAP}`) ?? '{}').replace(/^\uFEFF/, '')).approvals ?? [];
    } catch {
      warn(`the map on ${name} is not valid JSON, so earlier approvals were not compared with it`);
    }
    if (!Array.isArray(before)) before = [];
    const show = (a, i) => `approval ${i + 1} (${a?.on}, ${a?.by})`;
    before.forEach((a, i) => {
      if (!sameEntry(a, map.approvals[i])) fail(`${show(a, i)} differs from the copy on ${name}: an approval is never edited or removed`);
    });
    map.approvals.forEach((a, i) => {
      if (i >= before.length) warn(`${show(a, i)} is not on ${name} yet: check its words against the owner's ruling`);
    });
    const now = new Set((ctx.exists(SETUP_LOG) ? ctx.read(SETUP_LOG) : '').split(/\r?\n/).map((l) => l.trim()));
    for (const l of (gitRead(root, 'show', `${ref}:./${SETUP_LOG}`) ?? '').split(/\r?\n/)) {
      if (KEPT_RECORD.test(l) && !now.has(l.trim())) fail(`the setup log no longer holds the record line that ${name} has: ${l.trim()}`);
    }
  }

  // The kit's files name the kept folder, not the kit's own.
  const inside = (p) => p === folder || p.startsWith(`${folder}/`);
  const textFile = /\.(md|json|ya?ml|txt|toml)$/;
  const files = [
    ...(ctx.exists('CLAUDE.md') ? ['CLAUDE.md'] : []),
    ...ctx.walk('.claude', (r) => textFile.test(r) && !r.startsWith('hooks/')).map((r) => `.claude/${r}`),
    ...ctx.walk('docs/templates', (r) => textFile.test(r)).map((r) => `docs/templates/${r}`),
    ...(ctx.exists('docs/INDEX.md') ? ['docs/INDEX.md'] : []),
  ];
  const named = /(?<![A-Za-z0-9._/-])docs\/authority(?=\/|[^A-Za-z0-9._-]|$)[^\s`"'()<>|,;]*/g;
  for (const file of files) {
    ctx.read(file).split(/\r?\n/).forEach((line, i) => {
      const found = [...line.matchAll(named)].map((m) => m[0].replace(/[.:]+$/, '')).filter((p) => !inside(p));
      if (file === 'docs/INDEX.md') found.push(...[...line.matchAll(/`(authority\/[^`]*)`/g)].map((m) => m[1]).filter((p) => !inside(`docs/${p}`)));
      if (found.length > 0) fail(`${file}:${i + 1} names ${found[0]}, which is not in ${folder}`);
    });
  }
  if (!ctx.exists('docs/INDEX.md')) fail('docs/INDEX.md does not exist, so nothing lists the documents of the map');
  else {
    const index = ctx.read('docs/INDEX.md');
    for (const p of seen) if (!index.includes(`\`${folder}/${p}\``)) fail(`docs/INDEX.md does not list ${folder}/${p}`);
  }
  return out;
}

// The Codex installer's recovery journal lives in the Git directory of the worktree (.git, or the directory a linked
// worktree's .git file names). Read as data; no Git command runs.
function codexJournal(root) {
  const dotGit=path.join(root,'.git');
  const st=lstatSync(dotGit,{throwIfNoEntry:false});
  let gitDir=null;
  if(st?.isDirectory())gitDir=dotGit;
  else if(st?.isFile()){
    const m=/^gitdir: (.+)$/m.exec(readFileSync(dotGit,'utf8'));
    if(m)gitDir=path.resolve(root,m[1].trim());
  }
  return gitDir&&existsSync(path.join(gitDir,'engineering-codex-journal'))?'engineering-codex-journal':null;
}
// Published copies of .claude/skills files under .agents/skills (what the Codex layer writes). A skill of another tool
// under .agents/skills that mirrors no .claude/skills path is not a copy.
function mirroredSkillCopies(root) {
  const out=[];
  const visit=(rel)=>{
    const dir=path.join(root,'.claude/skills',rel);
    for(const d of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      const p=rel?rel+'/'+d.name:d.name;
      if(d.isDirectory())visit(p);
      else if(d.isFile()&&lstatSync(path.join(root,'.agents/skills',p),{throwIfNoEntry:false}))out.push('.agents/skills/'+p);
    }
  };
  if(lstatSync(path.join(root,'.agents/skills'),{throwIfNoEntry:false})&&existsSync(path.join(root,'.claude/skills')))visit('');
  return out;
}
// A project that has never had the Codex layer (no .codex, no activation record, no journal, no skill copy) does not
// run the check at all, so its drift output is what it was before the check existed.
const codexTrace=(ctx)=>ctx.exists('.codex')||codexJournal(ctx.root)!==null||mirroredSkillCopies(ctx.root).length>0||
  (ctx.exists('docs/gate-reports/authority-setup/setup_log.md')&&ctx.read('docs/gate-reports/authority-setup/setup_log.md').includes('codex-event:'));

// Validate the opt-in payload as data. Never import code from .codex during a drift check.
function codexIntegrity(ctx) {
  const log='docs/gate-reports/authority-setup/setup_log.md';
  const inv='.codex/inventory.json';
  const prefix='.agents/skills/';
  const marker='- codex-event: ';
  const assert=(ok,message)=>{if(!ok)throw Error(message)};
  function file(p){
    const bad=unsafePart(ctx.root,p);
    assert(bad!=='name','Invalid inventory path');
    assert(bad!=='link','Linked path '+p);
    return path.join(ctx.root,p);
  }
  function files(dir){
    const d=file(dir);
    if(!existsSync(d))return [];
    return readdirSync(d).sort().flatMap(name=>{
      const p=dir+'/'+name;
      return statSync(file(p)).isDirectory()?files(p):[p];
    });
  }
  const events=ctx.exists(log)?ctx.read(log).split(/\r?\n/).filter(l=>l.includes('codex-event:')).map(l=>{
    assert(l.startsWith(marker),'Malformed activation record');
    const e=JSON.parse(l.slice(marker.length));
    assert(e.schema===1&&['activate','deactivate'].includes(e.action)&&Array.isArray(e.paths)&&
      e.paths.every(p=>p.startsWith('.codex/'))&&typeof e.version==='string','Bad activation fields');
    return e;
  }):[];
  const last=events.at(-1);
  const recover='; inspect it, then run node <kit>/enable-codex.mjs --recover --dry-run and --recover --apply from this worktree';
  assert(!codexJournal(ctx.root),'Interrupted Codex activation, upgrade or removal: a recovery journal is present in the Git directory'+recover);
  if(!last){
    const copies=mirroredSkillCopies(ctx.root);
    assert(!copies.length,'Codex skill copies without an activation record ('+copies.slice(0,3).join(', ')+(copies.length>3?', ...':'')+'): a half-done activation'+recover+', or remove the copies');
  }
  if(last?.action!=='activate'){
    assert(!ctx.exists(inv),'Orphaned Codex inventory');
    if(ctx.exists('.codex/config.toml'))assert(!ctx.read('.codex/config.toml').includes('# engineering-template:codex'),'Orphaned configuration');
    if(ctx.exists('.codex/hooks.json'))assert(!/\.codex.{0,12}(?:guard|session)\.mjs/.test(ctx.read('.codex/hooks.json')),'Orphaned hook');
    for(const p of last?.paths||[]){
      if(!Object.hasOwn(last.adopted||{},p))assert(!existsSync(file(p)),'Residual managed path '+p);
    }
    if(last)for(const p of files('.claude/skills'))assert(!existsSync(file(prefix+p.slice('.claude/skills/'.length))),'Residual skill '+p);
    return [];
  }
  const manifest=JSON.parse(readFileSync(file(inv),'utf8'));
  assert(manifest.schema===1&&manifest.version===last.version,'Activation version mismatch');
  const names=Object.keys(manifest.files);
  assert(JSON.stringify(names.filter(p=>p.startsWith('.codex/')).sort())===JSON.stringify(last.paths),'Changed managed paths');
  const expected=files('.claude/skills').map(p=>prefix+p.slice('.claude/skills/'.length)).sort();
  assert(expected.length>=16&&JSON.stringify(expected)===JSON.stringify(names.filter(p=>p.startsWith(prefix)).sort()),'Skill inventory mismatch');
  assert(JSON.stringify(expected)===JSON.stringify(files('.agents/skills').sort()),'Unexpected or missing published skill');
  for(const p of names){
    assert((p.startsWith('.codex/')||p.startsWith(prefix))&&p!==inv,'Unexpected path '+p);
    const data=readFileSync(file(p));
    const {binary,sha256}=manifest.files[p];
    const text=data.toString();
    const adoptedHint=Object.hasOwn(manifest.adopted||{},p)?'. An adopted shared file: review the whole file, then rerun enable-codex.mjs --dry-run and --apply with --adopt='+p+':'+createHash('sha256').update(data).digest('hex'):'';
    assert(createHash('sha256').update(binary?data:text.replaceAll('\r\n','\n')).digest('hex')===sha256,'Digest mismatch '+p+adoptedHint);
    if(p.startsWith(prefix))assert(data.equals(readFileSync(file('.claude/skills/'+p.slice(prefix.length)))),'Refresh skill copy '+p);
    if(!binary&&/\.(md|json|toml|txt|ya?ml)$/.test(p))assert(![...text.matchAll(TOKEN_RE)].some(m=>m[0]!=='{{PLACEHOLDER}}'),'Unfilled token '+p);
  }
  return [];
}

// The files the kit installed: kit_record.json holds the kit commit of each part and a digest of each file as installed.
// install.mjs writes it and carries the same rules for what it may hold.
const KIT_RECORD = 'docs/gate-reports/authority-setup/kit_record.json';
const INSTALLED = /installer-run: \S+ files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/;
const KIT_PARTS = new Set(['authority', 'claude', 'dashboard']);
const hasKitFiles = (ctx) => ctx.exists(KIT_RECORD) || (ctx.exists(SETUP_LOG) && ctx.read(SETUP_LOG).split(/\r?\n/).some((l) => INSTALLED.test(l)));
// Why the record cannot be used, or null.
const kitRecordFault = (r) => {
  if (!isRecord(r) || r.schema !== 1 || !isRecord(r.parts) || !isRecord(r.files)) return 'it must be an object with "schema": 1, "parts" and "files"';
  for (const [id, commit] of Object.entries(r.parts)) {
    if (!KIT_PARTS.has(id)) return `unknown part ${JSON.stringify(id)}`;
    if (commit !== null && !(typeof commit === 'string' && /^[0-9a-f]{40}$/.test(commit))) return `the commit of "${id}" is ${JSON.stringify(commit)}, not 40 hexadecimal characters or null`;
  }
  for (const [p, sum] of Object.entries(r.files)) {
    if (!p.split('/').every(safeName)) return `unsafe path ${JSON.stringify(p)}`;
    if (sum !== null && !(typeof sum === 'string' && /^[0-9a-f]{64}$/.test(sum))) return `the digest of ${p} is not 64 hexadecimal characters or null`;
    if (sum === null && p.endsWith('.mjs')) return `the digest of ${p} is null`;
  }
  return null;
};
function kitFiles(ctx) {
  const fail = (message) => ({ level: 'FAIL', message });
  if (!ctx.exists(KIT_RECORD)) return [fail('this project has no kit record. Run install.mjs --update; if the record was deleted, restore it from git')];
  let record;
  try {
    record = JSON.parse(ctx.read(KIT_RECORD).replace(/^\uFEFF/, ''));
  } catch (e) {
    return [fail(`${KIT_RECORD} is damaged: it is not valid JSON: ${e.message}`)];
  }
  const fault = kitRecordFault(record);
  if (fault) return [fail(`${KIT_RECORD} is damaged: ${fault}`)];
  const out = [];
  for (const [p, sum] of Object.entries(record.files)) {
    if (present(path.join(ctx.root, `${p}.new`))) out.push(fail(`${p}.new waits beside ${p}: merge it, then delete it`));
    let bytes = null;
    try {
      bytes = readFileSync(path.join(ctx.root, p));
    } catch {
      // deleted by the project
    }
    const lines = bytes && !bytes.includes(0) ? bytes.toString('utf8').split('\n') : [];
    const n = lines.findIndex((l) => /^(?:<{7}|\|{7}|>{7}) /.test(l));
    if (n >= 0) out.push(fail(`${p} has a conflict mark in line ${n + 1}: "${lines[n].slice(0, 7)}"`));
    // The setup fills the text files and never changes a program, so a difference there is a decision or an accident.
    if (p.endsWith('.mjs') && !(bytes && textDigest(bytes) === sum)) {
      out.push({ level: 'WARN', message: `${p} ${bytes ? "differs from the kit's text" : 'is missing'}. Allowed: the plan that changed it says why, and an update merges it` });
    }
  }
  return out;
}

// ---- Keys that leaked into a file or into an earlier commit of this branch (plan 009 of the kit, §4.9). Each format
// has a fixed start; anything else (a password, a connection string, AWS's secret key) is not seen.
const ALLOWED_KEYS = 'scripts/eng/allowed_keys.json';
const KEY_KINDS = [
  ['github', String.raw`gh[opusr]_[A-Za-z0-9]{36}|ghs_\d+_eyJ[\w.-]{40}|github_pat_\w{50}`],
  // A key ID has 20 characters, no more. AWS's own example ends in EXAMPLE, which isPlaceholder drops.
  ['aws', String.raw`A(?:K|S)IA[A-Z0-9]{16}(?![A-Za-z0-9])`],
  ['stripe', String.raw`(?:sk|rk|sk_org)_live_[A-Za-z0-9]{16}`],
  ['slack', String.raw`(?:xox[bpe]-|xoxe\.xox[bp]-|(?:xoxe\.)?xapp-|xwfp-)\d[\w-]{16}`],
  ['google', String.raw`AIza[\w-]{35}`],
  ['npm', String.raw`npm_[A-Za-z0-9]{36}`],
  ['openai', String.raw`sk-(?:(?:proj|svcacct|admin)-[\w-]{20}|[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20})`],
  ['anthropic', String.raw`sk-ant-[\w-]{20}`],
  ['private-key', String.raw`-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----(?=[^{};]{0,200}?[A-Za-z0-9+/]{40})`],
];
const KEY_RE = new RegExp(KEY_KINDS.map(([, p]) => `(${p})`).join('|'), 'g');
const KEY_START = /^(?:gh[opusr]_(?:\d+_)?|github_pat_|(?:sk|rk|sk_org)_live_|AIza|npm_|sk-(?:proj|svcacct|admin|ant)-|sk-)/;
// A letter or digit directly before the start means another word, unless it ends an escape (\n, \x3d, \u003d, %3D, a
// colour code). Tested on the match, because inside the expression it is 25 times slower.
const KEY_ESCAPE = /(?:\\(?:[nrt0]|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4})|%[0-9a-fA-F]{2}|\[[0-9;]{0,20}m)$/;
const KEY_ADVICE = {
  google: 'If it is a web key made to be public (Firebase), restrict it and list it as allowed; otherwise revoke it first',
  'private-key': 'If it is a certificate made only for tests, list it as allowed; otherwise revoke it first',
};
const wholeKey = (kind, text, from, to) => {
  if (kind !== 'private-key') return text.slice(from, to) + /^[\w-]*/.exec(text.slice(to, to + 2000))[0];
  // Up to its END line; without one, the key text that follows.
  const part = text.slice(from, from + 20000);
  const end = part.indexOf('-----END');
  if (end >= 0 && part.lastIndexOf('-----BEGIN', end) === 0) return part.slice(0, end);
  return /^-----[^-]+-----[^]*?[A-Za-z0-9+/]{40}(?:[A-Za-z0-9+/=]|\s|\\[nr])*/.exec(part)[0];
};
const isPlaceholder = (kind, key) => {
  if (kind === 'private-key') {
    // The key text may stand behind the END line of an empty example: then there is no key here.
    const body = /[A-Za-z0-9+/]{40,}/.exec(key.replace(/^-----[^-]+-----/, ''))?.[0];
    return !body || /([A-Za-z0-9+/])\1{39}/.test(body);
  }
  if (/([A-Za-z0-9])\1{7}|your|example|placeholder|replace|dummy|fake|abcdefghij/i.test(key)) return true;
  if (kind === 'aws') return /0123456789|1234567890|([A-Z0-9]{4})\1/.test(key); // capitals only
  // Some old Slack keys have no capital: the last part must be long instead.
  if (kind === 'slack') return key.split('-').filter((p) => /[^_]/.test(p)).at(-1).length < 16;
  const rest = key.replace(KEY_START, '');
  if (kind === 'openai' && rest.length < 40 && !/\d/.test(rest)) return true; // a class or a text name (sk-admin-…); a real key is longer
  return !(/[A-Z]/.test(rest) && /[a-z]/.test(rest));
};
const findKeys = (bytes) => {
  const marked = (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff);
  const text = marked ? bytes.toString('latin1').replaceAll('\0', '') : bytes.toString('latin1');
  const found = [];
  let line = 1;
  let counted = 0;
  KEY_RE.lastIndex = 0;
  for (let m; (m = KEY_RE.exec(text)); ) {
    const kind = KEY_KINDS[m.slice(1).findIndex((x) => x !== undefined)][0];
    const before = text.slice(Math.max(0, m.index - 22), m.index);
    const key = wholeKey(kind, text, m.index, KEY_RE.lastIndex);
    if ((kind !== 'private-key' && /[A-Za-z0-9]$/.test(before) && !KEY_ESCAPE.test(before)) || isPlaceholder(kind, key)) {
      KEY_RE.lastIndex = m.index + 1;
      continue;
    }
    for (let i; (i = text.indexOf('\n', counted)) >= 0 && i < m.index; counted = i + 1) line++;
    found.push({ kind, line, start: key.slice(0, 4), fingerprint: createHash('sha256').update(key.replace(/\s/g, '')).digest('hex').slice(0, 16) });
    KEY_RE.lastIndex = m.index + key.length;
  }
  return found;
};
// The entries of the allow list, or what is wrong with it. The parser's own message would repeat the file's text.
const allowedKeys = (text) => {
  let list;
  try {
    list = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return { fault: 'is not valid JSON', list: [] };
  }
  if (!Array.isArray(list)) return { fault: 'must be a list', list: [] };
  for (const [i, e] of list.entries()) {
    const field = ['file', 'kind', 'fingerprint', 'reason', 'words', 'on'].find((k) => typeof e?.[k] !== 'string' || !e[k].trim());
    if (field) return { fault: `entry ${i + 1} needs a text in "${field}"`, list: [] };
  }
  return { fault: null, list };
};
const MAX_KEY_FILE = 100_000_000; // GitHub refuses larger files too
function leakedKeys(ctx) {
  const { root } = ctx;
  const tracked = gitBytes(root, ['ls-files', '-z']);
  if (tracked === null) return [{ level: 'FAIL', message: 'git cannot list the files here (no git repository, or git is missing): nothing was checked' }];
  const out = [];
  const warn = (message) => out.push({ level: 'WARN', message });
  const hits = new Map(); // by file
  const seen = new Set();
  const note = (file, keys, blob) => {
    for (const k of keys) {
      const id = `${file}\0${k.fingerprint}`;
      if (blob && seen.has(id)) continue;
      seen.add(id);
      if (!hits.has(file)) hits.set(file, []);
      hits.get(file).push({ ...k, blob });
    }
  };
  let absent = 0;
  for (const file of new Set(tracked.toString().split('\0').filter(Boolean))) {
    const at = path.join(root, file);
    let bytes = null;
    try {
      const st = lstatSync(at);
      if (st.isFile() && st.size <= MAX_KEY_FILE) bytes = readFileSync(at);
    } catch (e) {
      // ENOTDIR: a file stands where the folder was. Anything else is named, and the other files are still checked.
      if (e.code === 'ENOENT' || e.code === 'ENOTDIR') absent++;
      else out.push({ level: 'FAIL', message: `${file} could not be read (${e.code ?? e.name})` });
    }
    if (bytes) note(file, findKeys(bytes));
  }
  if (absent > 0) warn(`${absent} tracked file(s) are not in the working folder (deleted, or a sparse checkout) and were not checked`);

  // A key added in one commit and removed in the next stays on GitHub with the pull request.
  const setting = dbSettings(ctx).ENG_DEFAULT_BRANCH;
  const branch = unsetSetting(setting) ? 'main' : setting.trim();
  const base = [`refs/remotes/origin/${branch}`, `refs/heads/${branch}`].find((x) => gitRead(root, 'rev-parse', '--verify', '--quiet', `${x}^{commit}`) !== null);
  if (gitRead(root, 'rev-parse', '--verify', '--quiet', 'HEAD^{commit}') !== null) {
    if (!base) warn(`${branch} could not be read here (no such branch, or a shallow clone), so only today's files were checked, not the earlier commits of this branch`);
    else {
      const need = (bytes) => bytes ?? (() => { throw Error('git could not read the earlier commits of this branch'); })();
      const objects = need(gitBytes(root, ['rev-list', '--objects', 'HEAD', '--not', base]));
      const blobs = need(gitBytes(root, ['cat-file', '--batch-check=%(objecttype) %(objectname) %(objectsize) %(rest)'], objects)).toString().split('\n')
        .map((l) => /^blob (\S+) (\d+) (.*)$/.exec(l)).filter((m) => m && Number(m[2]) <= MAX_KEY_FILE);
      while (blobs.length > 0) {
        // About 50 MB at a time.
        const part = [];
        for (let size = 0; blobs.length > 0 && size < 5e7; size += Number(part.at(-1)[2])) part.push(blobs.shift());
        const data = need(gitBytes(root, ['cat-file', '--batch'], part.map((m) => `${m[1]}\n`).join('')));
        let at = 0;
        for (const [, id, size, file] of part) {
          at = data.indexOf(10, at) + 1;
          note(file, findKeys(data.subarray(at, at + Number(size))), id.slice(0, 10));
          at += Number(size) + 1;
        }
      }
    }
  }

  // Texts the owner allowed. Only an entry the default branch holds in the same words is quiet.
  const { fault, list } = ctx.exists(ALLOWED_KEYS) ? allowedKeys(ctx.read(ALLOWED_KEYS)) : { fault: null, list: [] };
  if (fault) out.push({ level: 'FAIL', message: `${ALLOWED_KEYS} ${fault}` });
  const known = list.length > 0 && base ? allowedKeys(gitRead(root, 'show', `${base}:./${ALLOWED_KEYS}`) ?? '[]').list : [];
  for (const e of list) {
    if (!known.some((k) => sameEntry(k, e))) warn(`${ALLOWED_KEYS} has a new entry for ${e.file} (${e.kind}, "${e.reason}", ${e.on}). Compare the words with what the owner wrote: "${e.words}"`);
  }
  for (const [file, all] of hits) {
    const keys = all.filter((k) => !list.some((e) => e.file === file && e.kind === k.kind && e.fingerprint === k.fingerprint));
    for (const k of keys.slice(0, 20)) {
      out.push({ level: 'FAIL', message: `${file}:${k.line} looks like a ${k.kind} key (starts "${k.start}", fingerprint ${k.fingerprint}${k.blob ? `, in an earlier commit of this branch, blob ${k.blob}` : ''}). ${KEY_ADVICE[k.kind] ?? 'Revoke it first, then remove it'}: drift-check skill, section 6` });
    }
    if (keys.length > 20) out.push({ level: 'FAIL', message: `${file}: ${keys.length - 20} more` });
  }
  // Text from outside must not start a line of its own: GitHub reads a log line that begins with "::" as a command.
  return out.map((f) => ({ ...f, message: f.message.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, (c) => ({ '\n': '\\n', '\r': '\\r', '\t': '\\t' })[c] ?? `\\u${c.codePointAt(0).toString(16).padStart(4, '0')}`) }));
}

export const CHECKS = [
  { name: 'codex-integrity', description: 'activated Codex files, lifecycle and skill parity', run: codexIntegrity },
  { name: 'kit-files', description: 'the kit record, unmerged .new files, conflict marks and changed programs', run: kitFiles },
  { name: 'leaked-keys', description: 'no well-known key format in a tracked file or an earlier commit of this branch', run: leakedKeys },
  { name: 'authority-map', description: "the owner's own rules documents equal the map and approvals the owner gave", run: authorityMap },
  {
    name: 'plan-lint',
    description: 'plan files follow the plan format',
    run: (ctx) => {
      if (!ctx.exists('docs/plans')) return [{ level: 'WARN', message: 'docs/plans does not exist' }];
      const { findings } = lintPlans(ctx.root);
      return findings.map((f) => ({ level: f.level, message: `${f.file}: ${f.message}` }));
    },
  },
  {
    name: 'authority-json',
    description: 'every docs/authority/**/*.json parses',
    run: (ctx) => {
      if (!keptAuthority(ctx) && !ctx.exists('docs/authority')) return [{ level: 'FAIL', message: 'docs/authority does not exist' }];
      const out = [];
      for (const file of authorityJson(ctx, (d) => d.role !== 'other')) {
        try {
          JSON.parse(ctx.read(file).replace(/^﻿/, ''));
        } catch (e) {
          out.push({ level: 'FAIL', message: `${file} is not valid JSON: ${e.message}` });
        }
      }
      return out;
    },
  },
  {
    name: 'invariants',
    description: 'cited invariant ids exist; active invariants are enforced where the registry says',
    run: (ctx) => {
      const kept = keptAuthority(ctx);
      const own = kept?.documents.find((d) => d.role === 'invariant_registry');
      if (kept && !own) return []; // authority-map says what is wrong with the map
      const regRel = kept ? `${kept.folder}/${own.path}` : 'docs/authority/invariant_registry.json';
      if (!ctx.exists(regRel)) return [{ level: 'FAIL', message: `${regRel} is missing` }];
      let reg;
      try {
        reg = JSON.parse(ctx.read(regRel).replace(/^﻿/, ''));
      } catch (e) {
        return [{ level: 'FAIL', message: `${regRel} is not valid JSON: ${e.message}` }];
      }
      const list = Array.isArray(reg) ? reg : reg.invariants;
      if (!Array.isArray(list)) return [{ level: 'FAIL', message: `${regRel} has no "invariants" array` }];
      const out = [];
      const ids = new Set();
      for (const inv of list) {
        if (!inv || typeof inv.id !== 'string' || !inv.id) {
          out.push({ level: 'FAIL', message: `${regRel}: an entry has no string "id"` });
          continue;
        }
        if (ids.has(inv.id)) out.push({ level: 'FAIL', message: `${regRel}: duplicate id ${inv.id}` });
        ids.add(inv.id);
      }
      // (1) citations in source comments
      const files = ctx.walk('.', (r, name) => CODE_EXT.has(path.extname(name)) && !NON_SOURCE_TOP.has(r.split('/')[0]) && !(kept && r.startsWith(`${kept.folder}/`)));
      const citeRe = /\(invariant(?:_registry)?:\s*([A-Za-z0-9][A-Za-z0-9_.-]*)\s*\)/g;
      for (const rel of files) {
        let text;
        try {
          text = ctx.read(rel);
        } catch {
          continue;
        }
        for (const m of text.matchAll(citeRe)) {
          if (!ids.has(m[1])) {
            const line = text.slice(0, m.index).split('\n').length;
            out.push({ level: 'FAIL', message: `${rel}:${line} cites invariant ${m[1]}, which is not in ${regRel}` });
          }
        }
      }
      // (2) enforcement surfaces of active invariants
      for (const inv of list) {
        if (!inv || inv.status !== 'active' || inv._example === true || inv.example === true) continue;
        const surfaces = Array.isArray(inv.enforcement_surfaces) ? inv.enforcement_surfaces : [];
        if (surfaces.length === 0) {
          out.push({ level: 'FAIL', message: `${inv.id} is active but has no enforcement_surfaces` });
          continue;
        }
        const broken = [];
        let ok = 0;
        for (const s of surfaces) {
          if (!s || typeof s.file !== 'string' || typeof s.match !== 'string' || !s.match) {
            broken.push(`a surface lacks "file" or "match"`);
          } else if (!ctx.exists(s.file)) broken.push(`${s.file} does not exist`);
          else if (!ctx.read(s.file).includes(s.match)) broken.push(`${s.file} no longer contains "${s.match.slice(0, 60)}"`);
          else ok += 1;
        }
        const tests = Array.isArray(inv.tests) ? inv.tests.filter((t) => typeof t === 'string' && t.trim()) : [];
        if (tests.length === 0) out.push({ level: 'FAIL', message: `${inv.id} is active but lists no test` });
        for (const t of tests) {
          const file = t.split('#')[0].trim();
          if (file && !ctx.exists(file)) out.push({ level: 'WARN', message: `${inv.id}: test file ${file} does not exist` });
        }
        if (ok === 0) out.push({ level: 'FAIL', message: `${inv.id} is active but none of its enforcement surfaces holds: ${broken.join('; ')}` });
        else if (broken.length > 0) out.push({ level: 'WARN', message: `${inv.id}: ${broken.length} of ${surfaces.length} enforcement surface(s) broken: ${broken.join('; ')}` });
      }
      return out;
    },
  },
  {
    name: 'registry-signoff',
    description: 'registry JSON files carry version and sign-off fields; no example entry after sign-off',
    run: (ctx) => {
      const out = [];
      for (const file of authorityJson(ctx, (d) => d.added_by_kit === true)) {
        let doc;
        try {
          doc = JSON.parse(ctx.read(file).replace(/^\uFEFF/, ''));
        } catch {
          continue; // reported by authority-json
        }
        if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;
        for (const k of ['registry_version', 'status', 'approved_by', 'approved_on']) {
          if (typeof doc[k] !== 'string' || !doc[k].trim()) out.push({ level: 'FAIL', message: `${file} lacks top-level "${k}"` });
        }
        if (typeof doc.status === 'string' && !['draft', 'signed_off'].includes(doc.status)) {
          out.push({ level: 'FAIL', message: `${file}: status must be "draft" or "signed_off", got "${doc.status}"` });
        }
        const examples = [];
        for (const [key, val] of Object.entries(doc)) {
          if (!Array.isArray(val)) continue;
          for (const e of val) if (e && typeof e === 'object' && (e._example === true || e.example === true)) examples.push(`${key}: ${e.id ?? e.name ?? e.code ?? '?'}`);
        }
        const exampleValues = [];
        const visit = (v, at) => {
          if (typeof v === 'string') {
            if (/\bEXAMPLE\b/.test(v)) exampleValues.push(at || '(root)');
          } else if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${at}[${i}]`));
          else if (v && typeof v === 'object') {
            if (v._example === true || v.example === true) return; // reported as an _example entry
            for (const [k, x] of Object.entries(v)) if (!k.startsWith('_')) visit(x, at ? `${at}.${k}` : k);
          }
        };
        visit(doc, '');
        if (exampleValues.length > 0) {
          out.push({
            level: doc.status === 'signed_off' ? 'FAIL' : 'WARN',
            message: `${file} is ${doc.status} and still has ${exampleValues.length} value(s) containing EXAMPLE (${exampleValues.slice(0, 8).join(', ')}${exampleValues.length > 8 ? ', ...' : ''}); replace them with the project's own text${doc.status === 'signed_off' ? ' (a signed-off registry must hold none)' : ' before sign-off'}`,
          });
        }
        if (examples.length > 0) {
          out.push({
            level: doc.status === 'signed_off' ? 'FAIL' : 'WARN',
            message: `${file} is ${doc.status} and still holds ${examples.length} _example entr${examples.length === 1 ? 'y' : 'ies'} (${examples.join(', ')}); delete them${doc.status === 'signed_off' ? ' (a signed-off registry must hold none)' : ' before sign-off'}`,
          });
        }
      }
      return out;
    },
  },
  {
    name: 'placeholders',
    description: 'no {{PLACEHOLDER}} left in CLAUDE.md, .claude/, .github/, docs/ (not docs/templates/); no <!-- FILL / <!-- OPTIONAL. FILL / <!-- SETUP: left',
    run: (ctx) => {
      const targets = [];
      if (ctx.exists('CLAUDE.md')) targets.push('CLAUDE.md');
      const textFile = /\.(md|json|ya?ml|txt|toml)$/;
      const kept = keptAuthority(ctx);
      const excluded = (rel) =>
        (kept?.folder && rel.startsWith(`${kept.folder}/`)) || // the owner's text is never edited to satisfy a check
        rel.split('/').includes('engineering_template') ||
        rel.startsWith('docs/templates/') ||
        rel.startsWith('docs/gate-reports/authority-setup/');
      for (const dir of ['.claude', '.github', 'docs']) {
        for (const rel of ctx.walk(dir, (r) => textFile.test(r))) {
          const full = `${dir}/${rel}`;
          if (!excluded(full)) targets.push(full);
        }
      }
      const level = ctx.strict ? 'FAIL' : 'WARN';
      const out = [];
      for (const rel of targets) {
        // {{PLACEHOLDER}} itself is the name used when documenting the convention; it is not a real token.
        const hits = [...ctx.read(rel).matchAll(TOKEN_RE)].map((m) => m[0]).filter((t) => t !== '{{PLACEHOLDER}}');
        if (hits.length > 0) {
          const distinct = [...new Set(hits)];
          out.push({ level, message: `${rel} still has ${hits.length} placeholder(s): ${distinct.slice(0, 6).join(' ')}${distinct.length > 6 ? ' ...' : ''}` });
        }
      }
      for (const rel of kept ? [] : ctx.walk('docs/authority', (r) => r.endsWith('.md'))) {
        const n = [...ctx.read(`docs/authority/${rel}`).matchAll(/<!--\s*(?:OPTIONAL\.\s*)?FILL\b/g)].length;
        if (n > 0) out.push({ level, message: `docs/authority/${rel} still has ${n} unfilled section(s) (<!-- FILL ... or <!-- OPTIONAL. FILL ...): write each one; an optional one may instead say "Not applicable — <reason>"` });
      }
      if (ctx.exists('CLAUDE.md')) {
        const n = [...ctx.read('CLAUDE.md').matchAll(/<!--\s*SETUP:/g)].length;
        if (n > 0) out.push({ level, message: `CLAUDE.md still has ${n} setup block(s) (<!-- SETUP: ...)` });
      }
      return out;
    },
  },
  {
    name: 'ci-gate',
    description: 'every CI job is required by the CI gate, which reads its result; no setup placeholder step left',
    run: (ctx) => {
      const rel = '.github/workflows/ci.yml';
      if (!ctx.exists(rel)) return [{ level: 'WARN', message: `${rel} does not exist: until CI exists the orchestrator runs every gate itself` }];
      const lines = ctx.read(rel).replace(/\r\n/g, '\n').split('\n');
      const start = lines.findIndex((l) => /^jobs:\s*(#.*)?$/.test(l));
      if (start < 0) return [{ level: 'FAIL', message: `${rel} has no top-level "jobs:"` }];
      const indentOf = (l) => l.length - l.trimStart().length;
      const meaningful = (l) => l.trim() !== '' && !l.trim().startsWith('#');
      let end = lines.length;
      for (let i = start + 1; i < lines.length; i++) {
        if (meaningful(lines[i]) && indentOf(lines[i]) === 0) {
          end = i;
          break;
        }
      }
      const first = lines.slice(start + 1, end).find(meaningful);
      if (!first) return [{ level: 'FAIL', message: `${rel} defines no jobs` }];
      const jobIndent = indentOf(first);
      const jobs = [];
      for (let i = start + 1; i < end; i++) {
        const l = lines[i];
        if (!meaningful(l) || indentOf(l) !== jobIndent) continue;
        const m = /^\s*(['"]?)([A-Za-z_][\w-]*)\1\s*:\s*(#.*)?$/.exec(l);
        if (!m) continue;
        if (jobs.length > 0) jobs[jobs.length - 1].to = i;
        jobs.push({ id: m[2], from: i + 1, to: end });
      }
      // a job's own keys sit one level in from the job id
      const keys = (j) => {
        const body = lines.slice(j.from, j.to);
        const k = body.find(meaningful);
        return { body, keyIndent: k ? indentOf(k) : jobIndent + 2 };
      };
      const keyLine = (j, name) => {
        const { body, keyIndent } = keys(j);
        const at = body.findIndex((l) => indentOf(l) === keyIndent && new RegExp(`^\\s*${name}\\s*:`).test(l));
        return at < 0 ? null : { at, body, keyIndent };
      };
      const valueOf = (l) => l.replace(/^\s*[\w-]+\s*:\s*/, '').replace(/\s+#.*$/, '').trim().replace(/^['"]|['"]$/g, '');
      const gate = jobs.find((j) => {
        const n = keyLine(j, 'name');
        return n && valueOf(n.body[n.at]) === 'CI gate';
      });
      if (!gate) return [{ level: 'FAIL', message: `${rel} has no job named "CI gate" (the check branch protection requires)` }];
      const out = [];
      const ifLine = keyLine(gate, 'if');
      if (!ifLine || !/^(\$\{\{\s*)?always\(\)(\s*\}\})?$/.test(valueOf(ifLine.body[ifLine.at]))) {
        out.push({ level: 'FAIL', message: 'the CI gate job lacks "if: always()": it would be skipped when a job fails, and a skipped required check counts as passed' });
      }
      const needs = [];
      const nl = keyLine(gate, 'needs');
      if (nl) {
        let v = valueOf(nl.body[nl.at]);
        // a flow list may run over several lines: needs: [\n  a,\n  b ]
        for (let i = nl.at + 1; v.startsWith('[') && !v.includes(']') && i < nl.body.length; i++) v += ` ${nl.body[i].replace(/\s+#.*$/, '').trim()}`;
        if (v.startsWith('[')) needs.push(...v.replace(/^\[|\].*$/g, '').split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean));
        else if (v) needs.push(v);
        else {
          for (const l of nl.body.slice(nl.at + 1)) {
            if (!meaningful(l)) continue;
            const m = /^\s*-\s*['"]?([A-Za-z_][\w-]*)['"]?\s*(#.*)?$/.exec(l);
            if (!m || indentOf(l) <= nl.keyIndent) break;
            needs.push(m[1]);
          }
        }
      }
      for (const j of jobs) {
        if (j !== gate && !needs.includes(j.id)) {
          out.push({ level: 'FAIL', message: `job "${j.id}" is not in the CI gate's needs: its failure would not block a merge (every test lane runs under the gate)` });
        }
      }
      // The gate must TEST each result, not only name it: a reference in a comment, in an echo, or in an env variable
      // that nothing but an echo reads does not block a merge.
      const code = lines.slice(gate.from, gate.to).map((l) => (l.trim().startsWith('#') ? '' : l.replace(/(^|\s)#.*$/, '$1')));
      // a line that tests something: not an echo / printf, and not a step's name
      const tests = (l) => !/^\s*(?:-\s*)?(?:(?:run\s*:\s*)?(?:echo|printf)\b|name\s*:)/.test(l);
      // an env line that only stores a result: NAME: ${{ needs.<job>.result }}, quoted or not
      const ENV_LINE = /^\s*([A-Za-z_]\w*)\s*:\s*(['"]?)\$\{\{\s*needs\.[\w-]+\.result\s*\}\}\2\s*$/;
      const grouped = code.some((l) => /needs\.\*\.result/.test(l));
      for (const n of needs) {
        if (!jobs.some((j) => j.id === n)) {
          out.push({ level: 'FAIL', message: `the CI gate needs "${n}", which is not a job in ${rel}` });
          continue;
        }
        const ref = new RegExp(String.raw`needs\.${reEsc(n)}\.result\b`);
        const refLines = code.filter((l) => ref.test(l));
        if (refLines.length === 0) {
          out.push({
            level: 'FAIL',
            message: grouped
              ? `the CI gate tests needs.*.result as a group but not needs.${n}.result by name: give each needed job its own env line and require_success line, so a skipped or cancelled run of it cannot pass`
              : `the CI gate needs "${n}" but never reads needs.${n}.result: a skipped or cancelled run of it would pass`,
          });
          continue;
        }
        const envNames = refLines.map((l) => ENV_LINE.exec(l)?.[1]).filter(Boolean);
        const direct = refLines.some((l) => !ENV_LINE.test(l) && tests(l));
        const viaEnv = envNames.some((v) => code.some((l) => new RegExp(String.raw`\$\{?${v}\b`).test(l) && tests(l) && !new RegExp(String.raw`^\s*${v}\s*:`).test(l)));
        if (!direct && !viaEnv) {
          out.push({ level: 'FAIL', message: `the CI gate reads needs.${n}.result but never tests it (only a comment, an echo or an unused variable names it): a failed run of it would pass; add its require_success line` });
        }
      }
      // A greenfield project's placeholder steps (AI_SETUP_GUIDE phase 5 step 7) are plan 001's to replace: a warning
      // while no plan is DONE, a failure once one is (plan 001 cannot close with one left).
      const placeholder = jobs.filter((j) => j !== gate && /plan 001 adds it|\bno (build|type check|tests?|lint|integration tests?) yet\b/i.test(lines.slice(j.from, j.to).join('\n')));
      if (placeholder.length > 0) {
        const done = (ctx.exists('docs/plans') ? ctx.walk('docs/plans', (r) => /^\d{3}_[^/]+\.md$/.test(r)) : []).filter((f) => {
          const head = stripHtmlComments(ctx.read(`docs/plans/${f}`)).split(/\n## /)[0];
          return /^\s*(?:[-*]\s+)?\*\*Status(?::\*\*|\*\*:)\s*`?DONE\b/im.test(head);
        });
        for (const j of placeholder) {
          if (done.length > 0) out.push({ level: 'FAIL', message: `job "${j.id}" still runs a setup placeholder step ("… yet — plan 001 adds it") although docs/plans/${done[0]} is DONE: replace it with the real command` });
          else out.push({ level: 'WARN', message: `job "${j.id}" still runs a setup placeholder step ("… yet — plan 001 adds it"): plan 001 replaces it with the real command before it is DONE` });
        }
      }
      // Another workflow that a pull request starts: read from its "on:" triggers, not from any mention of the word.
      const runsOnPullRequests = (text) => {
        const ls = text.replace(/\r\n/g, '\n').split('\n');
        const at = ls.findIndex((l) => /^['"]?on['"]?\s*:/.test(l));
        if (at < 0) return false;
        const isPR = (s) => /(?:^|[\s,[{-])['"]?pull_request(?:_target)?['"]?\s*(?:$|[\s,\]}:])/.test(s);
        const inline = ls[at].replace(/^['"]?on['"]?\s*:\s*/, '').replace(/\s+#.*$/, '');
        if (inline.trim()) return isPR(inline);
        let childIndent = -1;
        for (const l of ls.slice(at + 1)) {
          if (!meaningful(l)) continue;
          if (indentOf(l) === 0) break;
          if (childIndent < 0) childIndent = indentOf(l);
          if (indentOf(l) === childIndent && isPR(l.replace(/\s+#.*$/, ''))) return true;
        }
        return false;
      };
      for (const w of ctx.walk('.github/workflows', (r) => /\.ya?ml$/.test(r))) {
        if (w === 'ci.yml') continue;
        if (runsOnPullRequests(ctx.read(`.github/workflows/${w}`))) {
          out.push({ level: 'WARN', message: `.github/workflows/${w} runs on pull requests outside the CI gate: a test lane there does not block a merge; move its jobs into ci.yml under the gate` });
        }
      }
      return out;
    },
  },
  {
    name: 'db-setup-mirror',
    description: 'the consolidated database setup script mirrors every migration and states how many it mirrors',
    run: (ctx) => {
      const env = dbSettings(ctx);
      if (env.error) return [env.error];
      const mig = env.ENG_DB_MIGRATIONS_DIR;
      const setup = env.ENG_DB_SETUP_SCRIPT;
      if (unsetSetting(mig) || unsetSetting(setup)) {
        return [{ level: ctx.strict ? 'FAIL' : 'WARN', message: 'set ENG_DB_MIGRATIONS_DIR and ENG_DB_SETUP_SCRIPT in .claude/settings.json ("env"): the two paths, or "none" for a project with no SQL database' }];
      }
      if (isNone(mig) && isNone(setup)) return [];
      if (isNone(setup)) {
        return [{ level: 'WARN', message: `migrations in ${mig} but ENG_DB_SETUP_SCRIPT is "none": allowed only by the owner's recorded ruling (CLAUDE.md, Database Migration Workflow); CI then builds its test database from the migrations` }];
      }
      if (isNone(mig)) return [{ level: 'FAIL', message: `ENG_DB_SETUP_SCRIPT is ${setup} but ENG_DB_MIGRATIONS_DIR is "none": name the migrations folder (it may be empty)` }];
      if (!ctx.exists(setup)) return [{ level: 'FAIL', message: `${setup} (ENG_DB_SETUP_SCRIPT) does not exist` }];
      const out = [];
      if (!ctx.exists(mig)) out.push({ level: 'WARN', message: `${mig} (ENG_DB_MIGRATIONS_DIR) does not exist yet: no migrations are read` });
      const { files, migState, setupRaw, setupState, setupLog } = dbSchema(ctx, mig, setup);
      // the header states what it mirrors
      const head = setupRaw.split(/\r?\n/).slice(0, 40).join('\n');
      const count = /mirrors\s+migrations?\s*:\s*(\d+)/i.exec(head);
      const last = /\blast\s*:\s*([^\s)]+)/i.exec(head);
      const lastName = files.length > 0 ? path.basename(files[files.length - 1]) : 'none';
      if (!count) out.push({ level: 'FAIL', message: `${setup} has no "Mirrors migrations: <N> (last: <file>)" line in its first 40 lines` });
      else if (Number(count[1]) !== files.length) out.push({ level: 'FAIL', message: `${setup} says it mirrors ${count[1]} migration(s); ${mig} holds ${files.length}: mirror the missing ones and update the header` });
      if (count && last && last[1] !== lastName) out.push({ level: 'FAIL', message: `${setup} says the last migration it mirrors is ${last[1]}; the last in ${mig} is ${lastName}` });
      // every object the migrations leave in place is in the setup script
      const where = (st, kind, key) => st.origin.get(`${kind}:${key}`) ?? '?';
      for (const [t, cols] of migState.tables) {
        if (!setupState.tables.has(t)) {
          out.push({ level: 'FAIL', message: `table ${showName(t)} (from ${where(migState, 'table', t)}) is not in ${setup}` });
          continue;
        }
        const have = setupState.tables.get(t);
        for (const c of cols) if (!have.has(c)) out.push({ level: 'FAIL', message: `column ${showName(t)}.${showPart(c)} (from ${where(migState, 'column', `${t}.${c}`)}) is not in ${setup}` });
      }
      for (const kind of SQL_KINDS) {
        for (const k of migState[kind].keys()) if (!setupState[kind].has(k)) out.push({ level: 'FAIL', message: `${kind} ${showKey(kind, k)} (from ${where(migState, kind, k)}) is not in ${setup}` });
      }
      for (const t of migState.rls) if (!setupState.rls.has(t)) out.push({ level: 'FAIL', message: `row level security on ${showName(t)} (from ${where(migState, 'rls', t)}) is not enabled in ${setup}` });
      // objects the setup script leaves in place and the migrations do not: removed by a migration (FAIL: the test
      // database would differ from production), or never in any migration (WARN)
      const extra = [];
      const leftOver = (kind, key, label) => {
        if (migState.origin.has(`${kind}:${key}`)) out.push({ level: 'FAIL', message: `${label} is still in ${setup}, but a migration removed it (created in ${migState.origin.get(`${kind}:${key}`)}): the test database would differ from production` });
        else extra.push(label);
      };
      for (const [t, cols] of setupState.tables) {
        if (!migState.tables.has(t)) {
          leftOver('table', t, `table ${showName(t)}`);
          continue;
        }
        for (const c of cols) if (!migState.tables.get(t).has(c)) leftOver('column', `${t}.${c}`, `column ${showName(t)}.${showPart(c)}`);
      }
      for (const kind of SQL_KINDS) for (const k of setupState[kind].keys()) if (!migState[kind].has(k)) leftOver(kind, k, `${kind} ${showKey(kind, k)}`);
      for (const t of setupState.rls) if (!migState.rls.has(t) && migState.tables.has(t)) leftOver('rls', t, `row level security on ${showName(t)}`);
      if (extra.length > 0) out.push({ level: 'WARN', message: `${setup} creates ${extra.length} object(s) no migration creates (${extra.slice(0, 6).join(', ')}${extra.length > 6 ? ', …' : ''}): every schema change arrives through a migration` });
      // written to run twice (a hint; CI's second run is the proof)
      const notTwice = idempotencyHints(setupLog, setupState);
      if (notTwice.length > 0) out.push({ level: 'WARN', message: `${setup}: ${notTwice.length} statement(s) may fail on a second run (${notTwice.slice(0, 5).join('; ')}${notTwice.length > 5 ? '; …' : ''}); use IF NOT EXISTS / OR REPLACE / DROP … IF EXISTS first, unless a guard already makes it safe` });
      return out;
    },
  },
  {
    name: 'db-rls-coverage',
    description: 'when the project requires it, every table has row-level security on, in the migrations and in the setup script',
    run: (ctx) => {
      const env = dbSettings(ctx);
      if (env.error) return [env.error];
      const mig = env.ENG_DB_MIGRATIONS_DIR;
      const setup = env.ENG_DB_SETUP_SCRIPT;
      const rule = env.ENG_DB_REQUIRE_RLS;
      if (isNone(mig) && isNone(setup)) return [];
      if (unsetSetting(rule)) {
        return [{ level: ctx.strict ? 'FAIL' : 'WARN', message: 'set ENG_DB_REQUIRE_RLS in .claude/settings.json ("env") to "yes" (every table has row-level security on: required when clients can reach the database directly) or "no" (architecture §8 says why not)' }];
      }
      const r = rule.trim().toLowerCase();
      if (r === 'no') return [];
      if (r !== 'yes') return [{ level: 'FAIL', message: `ENG_DB_REQUIRE_RLS is "${rule}": use "yes" or "no"` }];
      if (unsetSetting(mig) || unsetSetting(setup)) return []; // db-setup-mirror reports the missing paths
      const { migState, hasSetup, setupState } = dbSchema(ctx, mig, setup);
      const out = [];
      for (const t of migState.tables.keys()) {
        if (!migState.rls.has(t)) out.push({ level: 'FAIL', message: `table ${showName(t)} (from ${migState.origin.get(`table:${t}`) ?? '?'}) has no row-level security in the migrations: enable it in a migration (ALTER TABLE ${showName(t)} ENABLE ROW LEVEL SECURITY) and mirror it` });
      }
      if (hasSetup) {
        for (const t of setupState.tables.keys()) {
          if (!migState.tables.has(t) && !setupState.rls.has(t)) out.push({ level: 'FAIL', message: `table ${showName(t)} has no row-level security in ${setup}` });
        }
      }
      return out;
    },
  },
  {
    name: 'index-paths',
    description: 'every docs/ path named in backticks in docs/INDEX.md exists',
    run: (ctx) => {
      if (!ctx.exists('docs/INDEX.md')) return [{ level: 'WARN', message: 'docs/INDEX.md does not exist' }];
      const out = [];
      const seen = new Set();
      const kept = keptAuthority(ctx);
      const text = ctx.read('docs/INDEX.md').replace(/```[\s\S]*?```/g, '');
      for (const m of text.matchAll(/`([^`\n]+)`/g)) {
        if (kept?.folder && m[1].startsWith(`${kept.folder}/`) && ctx.exists(m[1])) continue; // its name may hold a "#"
        let span = m[1].trim().replace(/#.*$/, '').replace(/:\d+(-\d+)?$/, '');
        if (!span || /[\s*<>{}…|]|\.\.\.|NNN/.test(span)) continue;
        let rel = null;
        if (span.startsWith('docs/') || (kept?.folder && span.startsWith(`${kept.folder}/`))) rel = span;
        else if (span.includes('/') && !span.startsWith('/') && !span.startsWith('.') && ctx.exists(`docs/${span.split('/')[0]}`)) rel = `docs/${span}`;
        if (!rel || seen.has(rel)) continue;
        seen.add(rel);
        if (!ctx.exists(rel.replace(/\/$/, ''))) out.push({ level: 'FAIL', message: `docs/INDEX.md names \`${span}\` but ${rel} does not exist` });
      }
      return out;
    },
  },
];

export const runChecks = (root, { strict = false, checks = CHECKS } = {}) => {
  const ctx = {
    root,
    strict,
    read: (rel) => readFileSync(path.join(root, rel), 'utf8'),
    exists: (rel) => existsSync(path.join(root, rel)),
    walk: (dir, accept) => walk(path.join(root, dir), accept),
  };
  return checks.filter(c=>(c.name!=='codex-integrity'||codexTrace(ctx))&&(c.name!=='kit-files'||hasKitFiles(ctx))&&(c.name!=='authority-map'||keptAuthority(ctx)!==null)).map((c) => {
    let findings;
    try {
      findings = c.run(ctx);
    } catch (e) {
      findings = [{ level: 'FAIL', message: `the check crashed: ${e.message}` }];
    }
    const level = findings.some((f) => f.level === 'FAIL') ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS';
    return { name: c.name, level, findings };
  });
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
  let strict = false;
  let quiet = false;
  let only = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--strict') strict = true;
    else if (argv[i] === '--quiet') quiet = true;
    else if (argv[i] === '--root' && argv[i + 1]) root = path.resolve(argv[++i]);
    else if (argv[i] === '--only' && argv[i + 1]) only = argv[++i];
    else {
      console.error(`drift-check: unknown argument "${argv[i]}". Usage: [--strict] [--quiet] [--root <dir>] [--only <check>]`);
      process.exit(2);
    }
  }
  const checks = only === null ? CHECKS : CHECKS.filter((c) => c.name === only);
  if (checks.length === 0) {
    console.error(`drift-check: unknown check "${only}". Known: ${CHECKS.map((c) => c.name).join(', ')}`);
    process.exit(2);
  }
  const results = runChecks(root, { strict, checks });
  if (results.length === 0) {
    console.log(`${only} does not apply`);
    process.exit(0);
  }
  for (const r of results) {
    if (quiet && r.level === 'PASS') continue;
    console.log(`${r.level} ${r.name}`);
    for (const f of r.findings) console.log(`    ${f.level} ${f.message}`);
  }
  const n = (l) => results.filter((r) => r.level === l).length;
  console.log(`drift-check: PASS ${n('PASS')} / WARN ${n('WARN')} / FAIL ${n('FAIL')}`);
  process.exit(n('FAIL') > 0 ? 1 : 0);
}
