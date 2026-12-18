// engineering-hybrid-v1
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Early Node 24 releases predate import.meta.main. Imports must never consume stdin.
const direct = import.meta.main ?? (fs.existsSync(process.argv[1]) &&
  fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(import.meta.filename));
let engine;
try {
  const entry = direct ? process.argv[1] : import.meta.filename;
  const parent = path.resolve(entry, '../../..');
  const root = fs.realpathSync.native(parent);
  const hook = '.claude/hooks/guard-bash.mjs';
  if (path.relative(path.join(parent, hook), entry) ||
      path.relative(path.join(root, hook), fs.realpathSync.native(import.meta.filename))) throw Error();

  // The reviewed verifier is itself executable. Refuse redirects before importing it.
  const dir = path.join(root, '.engineering');
  if (!fs.lstatSync(dir).isDirectory()) throw Error();
  const file = path.join(dir, 'runtime.mjs');
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) throw Error();
  const {load} = await import(pathToFileURL(file));
  const {guard} = load(root);
  engine = await import('data:text/javascript;base64,' + Buffer.from(guard).toString('base64'));
  if (direct) {
    process.env.CLAUDE_PROJECT_DIR = root;
    engine.runGuard();
  }
} catch {
  const message = 'Engineering guard denied the operation. Review the hybrid runtime and run node .engineering/runtime.mjs doctor.';
  if (!direct) throw Error(message);
  process.stderr.write(message + '\n');
  process.exit(2);
}

const {decide, guardCases, realCtx, strictGit, tokenize} = engine;
export {decide, guardCases, realCtx, strictGit, tokenize};
