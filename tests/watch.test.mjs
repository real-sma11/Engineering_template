import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {active,read,write,node,ok} from './helpers.mjs';

test('deadline floors, launch gaps and stale worker identities are explicit',async()=>{
  const {decide,deadline}=await import('../codex/.codex/watch.mjs');
  assert.equal(deadline(5,2000),300005);
  assert.equal(deadline(5,500000),625005);
  const worker={kind:'agent',id:'one',start:100,estimate:1};
  assert.equal(decide(worker,{},200).state,'inspect');
  worker.execution='abc';
  assert.equal(decide(worker,{execution:'old',status:'completed'},200).state,'blocked');
  assert.equal(decide(worker,{execution:'abc',status:'running'},300099).state,'wait');
  assert.equal(decide(worker,{execution:'abc',status:'running'},300100).state,'inspect');
  assert.equal(decide(worker,{execution:'abc',status:'stopped'},200).state,'inspect');
});
test('CI requires exact attempt, complete jobs and separate matching draft registration',async()=>{
  const {decide}=await import('../codex/.codex/watch.mjs');
  const head='a'.repeat(40);
  const task={kind:'ci',id:'ci1',repo:'owner/repo',workflow:12,branch:'plan/001',pr:2,head,execution:3,attempt:1,event:'workflow_dispatch',jobs:['Build','CI gate'],start:100,estimate:1};
  const run={repository:{full_name:'owner/repo'},id:3,workflow_id:12,run_attempt:1,head_branch:task.branch,head_sha:head,event:task.event,status:'completed',conclusion:'success'};
  const jobs=task.jobs.map((name,i)=>({id:i+1,name,status:'completed',conclusion:'success',run_id:3,run_attempt:1}));
  const draft={...run,event:'pull_request',id:4,pull_requests:[{number:2,head:{sha:head}}]};
  const data={run,jobs,drafts:[draft]};
  const result=(data,now=101)=>decide(task,data,now).state;
  assert.equal(result(data),'complete');
  assert.equal(result({...data,drafts:[]}), 'wait');
  assert.notEqual(result({...data,drafts:[]},300102),'complete');
  for(const overrides of [{head_sha:'b'.repeat(40)},{id:2},{run_attempt:2},{conclusion:'failure'},{event:'push'}]){
    assert.equal(result({...data,run:{...run,...overrides}}),'blocked');
  }
  for(const outcomes of [[],jobs.slice(1),[...jobs,jobs[0]],[jobs[0],{...jobs[1],conclusion:'skipped'}]]){
    assert.equal(result({...data,jobs:outcomes}),'blocked');
  }
});
test('process arms, records a heartbeat, checks and terminates on matching completion',async t=>{
  const r=active(t), file='.codex/watch.mjs',log=path.join(path.dirname(r),'resume.jsonl');
  const launch={kind:'agent',id:'agent1',estimate:10000,progress:path.join(r,'notes.md')};
  const command=(...args)=>node(r,file,...args);
  ok(command('start',log,JSON.stringify(launch)));
  assert.notEqual(command('start',log,JSON.stringify(launch)).status,0);
  ok(command('attach',log,launch.id,'worker-1'));
  const child=spawn(process.execPath,[file,'arm',log,launch.id],{cwd:r,windowsHide:true});
  const ended=once(child,'exit');
  t.after(()=>{if(child.exitCode===null)child.kill()});
  await once(child.stdout,'data');
  const status=state=>ok(command('check',log,launch.id,JSON.stringify({execution:'worker-1',status:state})));
  assert.match(status('running'),/wait/);
  assert.match(status('completed'),/complete/);
  assert.equal((await ended)[0],0);
  assert.match(fs.readFileSync(log,'utf8'),/"complete"/);
});
