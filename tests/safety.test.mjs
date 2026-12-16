import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fixture,active,read,write,enable,ok,node,log} from './helpers.mjs';
import {decide} from '../codex/.codex/watch.mjs';

test('refuse conflicting skill trees or unfilled role inputs before enabling either hook',t=>{
  const r=fixture(t),extra='.agents/skills/extra/SKILL.md';
  write(r,extra,'unrelated');
  assert.equal(enable(r,'--dry-run').status,1);
  fs.unlinkSync(path.join(r,extra));
  write(r,'.claude/agents/fixer.md','{{MODEL_STRONG}}');
  assert.equal(enable(r,'--dry-run').status,1);
  assert.equal(fs.existsSync(path.join(r,'.codex/hooks.json')),false);
});
test('binary asset round trip, stale copies, deletion and unresolved tokens',t=>{
  const r=fixture(t), p='orchestrator/sample.bin', original='.claude/skills/'+p, copy='.agents/skills/'+p;
  const bytes=Buffer.from([0,0xff,0x0d,0x0a]);
  write(r,original,bytes);
  assert.equal(enable(r,'--dry-run').status,1);
  write(r,'.gitattributes','*.bin -text\n');
  ok(enable(r,'--apply'));
  assert.deepEqual(fs.readFileSync(path.join(r,copy)),bytes);
  const more=Buffer.concat([bytes,bytes]);
  write(r,original,more);
  ok(node(r,'.codex/skills.mjs','--apply'));
  assert.deepEqual(fs.readFileSync(path.join(r,copy)),more);
  write(r,'.claude/skills/orchestrator/example.md','{{UNFILLED}}');
  assert.equal(node(r,'.codex/skills.mjs','--apply').status,1);
  fs.unlinkSync(path.join(r,copy));
  assert.equal(node(r,'.codex/skills.mjs','--apply').status,1);
});
test('malformed lifecycle and unmanaged runtime edits fail drift',t=>{
  const r=active(t), state=read(r,log), bad=state.replace('"action":"activate"','"action":"bogus"');
  assert.notEqual(bad,state);
  write(r,log,bad);
  assert.equal(node(r,'scripts/eng/drift-check.mjs','--strict').status,1);
  write(r,log,state);
  write(r,'.codex/runtime.md','tampered');
  assert.equal(node(r,'scripts/eng/drift-check.mjs','--strict').status,1);
  assert.equal(enable(r,'--deactivate','--apply').status,1);
});
test('a stale ready observation cannot pass without a distinct prior draft on that same PR',()=>{
  const head='b'.repeat(40);
  const task={kind:'ci',id:'ready1',repo:'o/p',workflow:4,branch:'plan/x',pr:1,head,execution:12,draftId:11,attempt:1,event:'pull_request',jobs:['CI gate'],start:1,estimate:12000};
  const run={id:12,run_attempt:1,event:'pull_request',head_sha:head,head_branch:task.branch,workflow_id:4,repository:{full_name:'o/p'},status:'completed',conclusion:'success',pull_requests:[{number:1,head:{sha:head}}]};
  const jobs=[{name:'CI gate',id:3,status:'completed',conclusion:'success',run_id:12,run_attempt:1}];
  const prior={...run,id:11};
  assert.equal(decide(task,{run,jobs}).state,'blocked');
  assert.equal(decide(task,{run,jobs,prior:{...prior,id:10}}).state,'blocked');
  assert.equal(decide(task,{run,jobs,prior:{...prior,pull_requests:[{number:3,head:{sha:head}}]}}).state,'blocked');
  assert.equal(decide(task,{run,jobs,prior}).state,'complete');
});
test('an unverified writer or missing heartbeat requires inspection before replacing a worker',t=>{
  const r=active(t);
  const file=path.join(path.dirname(r),'agent.jsonl'), id='review';
  const cmd=(...args)=>node(r,'.codex/watch.mjs',...args);
  ok(cmd('start',file,JSON.stringify({kind:'agent',estimate:90000,id,progress:path.join(r,'review.md')})));
  const original=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(JSON.parse(ok(cmd('check',file,id))).state,'inspect');
  ok(cmd('attach',file,id,'worker'));
  const evidence=JSON.stringify({execution:'worker',status:'completed'});
  assert.equal(JSON.parse(ok(cmd('check',file,id,evidence))).state,'inspect');
  const old={...original,id:'different',time:Date.now()};
  fs.writeFileSync(file+'.review.json',JSON.stringify(old));
  assert.equal(JSON.parse(ok(cmd('check',file,id,evidence))).state,'inspect');
});
