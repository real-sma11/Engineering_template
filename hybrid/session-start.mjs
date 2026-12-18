// engineering-hybrid-v1
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

try {
  const entry = import.meta.main === false ? import.meta.filename : process.argv[1];
  const parent = path.resolve(entry, '../../..');
  const root = fs.realpathSync.native(parent);
  const hook = '.claude/hooks/session-start.mjs';
  if (path.relative(path.join(parent, hook), entry) ||
      path.relative(path.join(root, hook), fs.realpathSync.native(import.meta.filename))) throw Error();

  // Check the bootstrap path before running any project code.
  const dir = path.join(root, '.engineering');
  if (!fs.lstatSync(dir).isDirectory()) throw Error();
  const file = path.join(dir, 'runtime.mjs');
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1) throw Error();
  const {load, checkMemory} = await import(pathToFileURL(file));
  const {session} = load(root);
  process.env.CLAUDE_PROJECT_DIR = root;
  checkMemory(root);
  await import('data:text/javascript;base64,' + Buffer.from(session).toString('base64'));
} catch {
  const additionalContext = 'STOP. Review the hybrid runtime and memory binding. Run node .engineering/runtime.mjs doctor, repair the installation and restart.';
  process.stdout.write(JSON.stringify({hookSpecificOutput: {hookEventName: 'SessionStart', additionalContext}}) + '\n');
}
