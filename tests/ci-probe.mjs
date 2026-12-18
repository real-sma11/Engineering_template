import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {removeTemp,tempPrefix} from './helpers.mjs';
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
const executable=path.join(base,binaries[0]);
for(const profile of ['stock','hybrid']){
  // Separate processes and homes even during fixture creation. Check for leftovers
  // after the child's Windows cleanup retries, including its final exit handler.
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cli-'));
  try{
    const env={...process.env,CODEX_BIN:executable,HOME:dir,USERPROFILE:dir,CODEX_HOME:path.join(dir,'codex'),
      GIT_CONFIG_NOSYSTEM:'1',TEMP:dir,TMP:dir,TMPDIR:dir};
    const child=spawnSync(process.execPath,[path.join(import.meta.dirname,'probe.mjs'),profile],{stdio:'inherit',env});
    if(child.error)throw child.error;
    assert.equal(child.status,0,profile+' CLI probe failed');
    assert.deepEqual(fs.readdirSync(dir).filter(p=>p.startsWith(tempPrefix)),[],profile+' fixture left behind');
  }finally{assert.equal(removeTemp(dir),null,profile+' home left behind')}
}
