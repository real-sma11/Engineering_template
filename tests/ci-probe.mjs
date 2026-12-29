import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {checkPins} from './cli-pins.mjs';
const prefix=path.join(process.env.RUNNER_TEMP,'kit-cli');
const pins=JSON.parse(fs.readFileSync(path.join(import.meta.dirname,'codex-cli-pins.json'),'utf8'));
const lock=JSON.parse(fs.readFileSync(path.join(prefix,'node_modules','.package-lock.json'),'utf8'));
console.log('Codex CLI packages matching their pinned integrity:',checkPins(lock,pins,'node_modules/@openai/codex-'+process.platform+'-'+process.arch));
const base=path.join(prefix,'node_modules','@openai');
const binaries=fs.readdirSync(base,{recursive:true}).filter(p=>{
  const name=process.platform==='win32'?'codex.exe':'codex';
  return path.basename(p)===name&&p.split(path.sep).includes('vendor')&&fs.statSync(path.join(base,p)).isFile();
});
assert.equal(binaries.length,1,'Require one pinned native Codex executable');
process.env.CODEX_BIN=path.join(base,binaries[0]);
await import('./trial-codex.mjs');
