import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,write} from './helpers.mjs';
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
