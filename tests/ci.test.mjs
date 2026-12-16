import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read,kit} from './helpers.mjs';
import {observe,decide} from '../codex/.codex/watch.mjs';
import {checkPins} from './cli-pins.mjs';

// The jobs of a workflow by indentation: each job's own keys (four spaces in) and its lines.
function jobs(yaml){
  const lines=yaml.replaceAll('\r\n','\n').split('\n'), at=lines.indexOf('jobs:');
  assert.ok(at>0,'no top-level jobs: key');
  const out={};let job=null;
  for(const line of lines.slice(at+1)){
    if(/^\S/.test(line))break;
    const name=/^  ([\w-]+):\s*$/.exec(line);
    if(name){job=out[name[1]]={keys:{},lines:[]};continue}
    if(!job)continue;
    job.lines.push(line);
    const key=/^    ([\w-]+):\s*(.*)$/.exec(line);
    if(key)job.keys[key[1]]=key[2];
  }
  return out;
}
// The block scalar under "run: |" of the step named name, and that step's env mapping.
function step(job,name){
  const i=job.lines.findIndex(l=>l.trim()==='- name: '+name);
  assert.ok(i>=0,'no step '+name);
  const env={},run=[];let mode=null;
  for(const line of job.lines.slice(i+1)){
    if(/^      - /.test(line))break;
    if(/^        env:\s*$/.test(line)){mode='env';continue}
    if(/^        run: \|\s*$/.test(line)){mode='run';continue}
    if(/^        \S/.test(line)){mode=null;continue}
    if(mode==='env'){const m=/^          (\w+): (.*?)(?:\s+#.*)?$/.exec(line);if(m)env[m[1]]=m[2]}
    if(mode==='run')run.push(line.slice(10));
  }
  return {env,run:run.join('\n').trim()};
}
const draftOnly="github.event_name != 'pull_request' || github.event.pull_request.draft == false";

test('CI skips heavy jobs on drafts at job level and its gate fails a draft or any job that did not succeed',()=>{
  const yaml=read(kit,'.github/workflows/ci.yml'), all=jobs(yaml), gate=all.gate;
  const heavy=['linux','windows'];
  for(const name of heavy){
    assert.equal(all[name]?.keys.if,draftOnly,name+' must skip drafts with a job-level condition');
    assert.ok(all[name].lines.some(l=>l.trim()==='run: node tests/run.mjs'||l.trim()==='node tests/run.mjs'),name+' runs the suite');
  }
  for(const [name,job] of Object.entries(all)){
    assert.ok(!job.lines.some(l=>/^\s{6,}(?:- )?if:/.test(l)),name+': no step-level conditions; a skipped step leaves the job green');
  }
  assert.equal(gate.keys.name,'CI gate');
  assert.equal(gate.keys.if,'always()');
  const needed=gate.keys.needs.replace(/^\[|\]$/g,'').split(',').map(s=>s.trim()).sort();
  assert.deepEqual(needed,Object.keys(all).filter(n=>n!=='gate').sort(),'the gate needs every other job');
  const {env,run}=step(gate,'Evaluate the needed jobs');
  assert.equal(env.EVENT_NAME,'${{ github.event_name }}');
  assert.equal(env.PR_DRAFT,'${{ github.event.pull_request.draft }}');
  const results=Object.fromEntries(needed.map(n=>{
    const k=Object.keys(env).find(k=>env[k]==='${{ needs.'+n+'.result }}');
    assert.ok(k,'the gate reads the result of '+n);
    return [n,k];
  }));
  const probe=spawnSync('bash',['-c','echo ok'],{encoding:'utf8'});
  assert.equal(probe.stdout?.trim(),'ok','bash is required to run the gate script');
  const gateExit=(event,draft,outcome)=>spawnSync('bash',['-c',run],{encoding:'utf8',
    env:{...process.env,EVENT_NAME:event,PR_DRAFT:draft,...Object.fromEntries(needed.map(n=>[results[n],outcome[n]??'success']))}}).status;
  assert.equal(gateExit('pull_request','false',{}),0);
  assert.equal(gateExit('workflow_dispatch','',{}),0);
  assert.equal(gateExit('push','',{}),0);
  assert.notEqual(gateExit('pull_request','true',{}),0,'a draft pull request is red');
  assert.notEqual(gateExit('pull_request','',{}),0,'an unreadable draft flag counts as a draft');
  for(const n of needed)for(const v of ['skipped','cancelled','failure',''])assert.notEqual(gateExit('pull_request','false',{[n]:v}),0,n+'='+v);
});
test('CI pins every action to a full commit and the Codex CLI to its registry integrity',()=>{
  const yaml=read(kit,'.github/workflows/ci.yml');
  const uses=[...yaml.matchAll(/^\s*(?:- )?uses: (\S+)(.*)$/gm)];
  assert.ok(uses.length>=4);
  for(const [,ref,rest] of uses)assert.match(ref+rest,/^[\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/,ref);
  const pins=JSON.parse(read(kit,'tests/codex-cli-pins.json'));
  assert.ok(yaml.includes('@openai/codex@'+pins.version),'the workflow installs the pinned version');
  const lock={packages:{'':{},'node_modules/@openai/codex':{version:pins.version,integrity:pins.packages['node_modules/@openai/codex']},
    'node_modules/@openai/codex-linux-x64':{version:pins.version+'-linux-x64',integrity:pins.packages['node_modules/@openai/codex-linux-x64']}}};
  const key='node_modules/@openai/codex-linux-x64';
  assert.equal(checkPins(lock,pins,key),2);
  assert.throws(()=>checkPins({packages:{...lock.packages,[key]:{...lock.packages[key],integrity:'sha512-AAAA'}}},pins,key),/Integrity mismatch/);
  assert.throws(()=>checkPins({packages:{...lock.packages,'node_modules/@openai/other':{version:pins.version,integrity:'x'}}},pins,key),/Unpinned/);
  assert.throws(()=>checkPins(lock,pins,'node_modules/@openai/codex-win32-x64'),/Missing/);
  assert.throws(()=>checkPins({},pins,key),/No installed package list/);
});
test('watch REST pagination, incomplete evidence, stale attempt and failure log probes',()=>{
  const task={kind:'ci',id:'ci',start:10,estimate:5000,repo:'o/p',branch:'plan/001',pr:1,head:'e'.repeat(40),execution:3,attempt:1,workflow:4,event:'workflow_dispatch',jobs:['CI gate']};
  const row={repository:{full_name:task.repo},id:3,run_attempt:1,status:'completed',conclusion:'success',workflow_id:4,head_branch:task.branch,head_sha:task.head,event:task.event};
  const job={id:90,name:'CI gate',run_id:3,run_attempt:1,status:'completed',conclusion:'success'};
  const draft={...row,event:'pull_request',id:8,pull_requests:[{number:1,head:{sha:task.head}}]};
  const queries=[];
  const get=url=>{
    queries.push(url);
    if(url.endsWith('/runs/3'))return row;
    if(url.includes('/attempts/1/jobs'))return {total_count:1,jobs:[job]};
    const first=Array.from({length:100},(_,i)=>({id:i+10}));
    return {total_count:101,workflow_runs:url.endsWith('page=1')?first:[draft]};
  };
  assert.equal(decide(task,observe(task,get),101).state,'complete');
  assert.ok(queries.some(url=>url.endsWith('page=2')));
  assert.throws(()=>observe(task,url=>url.includes('/jobs')?{jobs:[],total_count:1}:get(url)));
  assert.throws(()=>observe(task,()=>{throw Error('HTTP 401')}));
  let i=0;
  assert.throws(()=>observe(task,url=>url.endsWith('/runs/3')&&i++?{...row,run_attempt:2}:get(url)));
  row.conclusion=job.conclusion='failure';
  const logs=[];
  const failure=observe(task,(url,raw)=>{if(raw){logs.push(url);return 'sample'}return get(url)});
  assert.equal(logs.length,1);
  assert.equal(decide(task,failure).state,'blocked');
});
