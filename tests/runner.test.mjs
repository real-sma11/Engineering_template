import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fixture,write,removeTemp,tempPrefix} from './helpers.mjs';
test('a throwaway folder a child process holds for a moment is still removed; one held longer is reported, not thrown',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),tempPrefix));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  // A child whose working folder is inside the throwaway folder keeps Windows from removing it (EBUSY or EPERM).
  const hold=async ms=>{
    const c=spawn(process.execPath,['-e','process.stdout.write("ready");setTimeout(()=>{},'+ms+')'],{cwd:dir,stdio:['ignore','pipe','ignore'],windowsHide:true});
    // The child holds its working folder only once it has started, so wait for it to say so.
    await once(c.stdout,'data');
    return c;
  };
  await hold(6000);
  assert.equal(removeTemp(dir),null);
  assert.equal(fs.existsSync(dir),false);
  fs.mkdirSync(dir);
  const child=await hold(60000);
  child.stdout.resume();
  const code=removeTemp(dir,1);
  if(process.platform==='win32'){
    assert.match(code,/^E(?:BUSY|PERM|ACCES|NOTEMPTY)$/);
    assert.equal(fs.existsSync(dir),true);
  }
  child.kill();
  await once(child,'exit');
  assert.equal(removeTemp(dir),null);
  assert.equal(fs.existsSync(dir),false);
});
test('empty skipped pending broken and uncollected cases cannot pass via a green sibling',async t=>{
  const {spawnSync}=await import('node:child_process');
  const env={...process.env};
  delete env.NODE_TEST_CONTEXT;
  const suite=names=>spawnSync(process.execPath,['tests/single.mjs',root,JSON.stringify(names)],{env,encoding:'utf8',timeout:15000});
  const root=fixture(t);
  const good="import {test} from 'node:test';test('good',()=>{});";
  write(root,'sample.mjs',good);
  const check=suite(['good']);
  assert.equal(check.status,0,check.stderr);
  for(const extra of ['', "test.skip('second',()=>{});","test.todo('second');","throw Error('bad import')","test('different',()=>{});"]){
    write(root,'sample.mjs',good+extra);
    assert.equal(suite(['good','second']).status,1);
  }
  write(root,'sample.mjs','');
  assert.equal(suite(['good']).status,1);
});
