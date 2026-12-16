#!/usr/bin/env node
// Read-only supervision. No spawning workers, retries, trust changes or GitHub mutations.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {requireThat as check} from './files.mjs';

export const deadline=(start,estimate)=>start+Math.max(300000,Math.ceil(estimate*1.25));
const verdict=(state,reason)=>({state,reason});
const blocked=reason=>verdict('blocked',reason);
const inspect=reason=>verdict('inspect',reason);
function identity(task,run){
  return run?.repository?.full_name===task.repo && run.workflow_id===task.workflow &&
    run.head_branch===task.branch && run.head_sha===task.head;
}
function samePR(task,run){
  return run.pull_requests?.some(p=>p.number===task.pr&&p.head?.sha===task.head);
}
export function decide(task,data,now=Date.now()){
  if(!task.execution)return inspect('Pending launch. Reconcile before attaching or replacing.');
  const expired=now>=deadline(task.start,task.estimate);
  const pending=reason=>expired?inspect('Deadline reached. '+reason):verdict('wait',reason);
  if(task.kind==='agent'){
    if(data.execution!==task.execution)return blocked('Worker identity mismatch');
    if(data.status==='completed')return verdict('complete','Worker reported completion. Verify the work independently.');
    if(data.status==='running')return pending('Worker running');
    return inspect('Worker stopped or status uncertain. Inspect files, commits and live writer.');
  }
  const {run,jobs,drafts}=data;
  if(!identity(task,run)||run.id!==task.execution||run.run_attempt!==task.attempt||run.event!==task.event)
    return blocked('Run, repository, head, workflow, event or attempt mismatch');
  if(task.event==='pull_request'&&(!samePR(task,run)||!Number.isSafeInteger(task.draftId)||
    task.draftId>=run.id))return blocked('Wrong ready run');
  if(run.status!=='completed')return pending('Waiting for workflow');
  if(run.conclusion!=='success')return blocked('Workflow conclusion '+run.conclusion+'. Inspect failed jobs. Redraft on real failure.');
  if(!Array.isArray(jobs)||!task.jobs.length||jobs.length!==task.jobs.length||
    new Set(jobs.map(j=>j.name)).size!==jobs.length||
    jobs.some(j=>!task.jobs.includes(j.name)||j.run_id!==task.execution||j.run_attempt!==task.attempt||
      j.status!=='completed'||j.conclusion!=='success'))return blocked('Wrong, missing, skipped or unsuccessful jobs');
  if(task.event==='workflow_dispatch'){
    if(!Array.isArray(drafts))return blocked('No registration evidence');
    const matches=drafts.filter(d=>identity(task,d)&&d.event==='pull_request'&&samePR(task,d));
    if(matches.length>1)return blocked('Ambiguous draft registration');
    if(!matches.length)return pending('Draft push has not registered');
    return {...verdict('complete','Dispatch passed and draft registered'),draftId:matches[0].id};
  }
  const {prior}=data;
  if(!identity(task,prior)||prior.id!==task.draftId||prior.event!=='pull_request'||!samePR(task,prior))
    return blocked('Prior draft is unverified or belongs to another pull request');
  return verdict('complete','Ready workflow passed. Recheck head, queue and guard before merge.');
}

export function observe(task,request){
  const base='repos/'+task.repo+'/actions', runPath=base+'/runs/'+task.execution;
  const run=request(runPath);
  if(!identity(task,run)||run.id!==task.execution||run.run_attempt!==task.attempt||
    run.status!=='completed')return {run};
  const attempt=runPath+'/attempts/'+task.attempt;
  function pages(url,key){
    const all=[];
    let expected;
    for(let page=1;page<=100;page++){
      const part=request(url+(url.includes('?')?'&':'?')+'per_page=100&page='+page);
      expected??=part.total_count;
      check(Number.isInteger(expected)&&expected>=0&&expected===part.total_count&&Array.isArray(part[key]),'Incomplete pagination');
      all.push(...part[key]);
      check(new Set(all.map(v=>v.id)).size===all.length,'Duplicate page');
      if(all.length===expected)return all;
      check(part[key].length===100&&all.length<expected,'Truncated page');
    }
    throw Error('API page budget exceeded');
  }
  const jobs=pages(attempt+'/jobs','jobs');
  if(run.conclusion!=='success'){
    const failures=jobs.filter(j=>j.conclusion==='failure').slice(0,3);
    for(const job of failures){
      check(Number.isSafeInteger(job.id),'Invalid job');
      // Do not copy untrusted logs or tokens into the transcript.
      const log=request(base+'/jobs/'+job.id+'/logs',true);
      console.error('Inspect job '+job.id+' in GitHub. Log bytes received: '+Buffer.byteLength(log));
    }
    return {run,jobs};
  }
  const drafts=task.event==='workflow_dispatch'?pages(base+'/workflows/'+task.workflow+
    '/runs?event=pull_request&head_sha='+task.head,'workflow_runs'):[];
  const latest=request(runPath);
  check(latest.run_attempt===run.run_attempt&&latest.id===run.id,'Attempt changed during inspection');
  const prior=task.event==='pull_request'?request(base+'/runs/'+task.draftId):undefined;
  return {run:latest,jobs,drafts,prior};
}
function github(){
  const end=Date.now()+30000;
  return (url,raw=false)=>{
    const left=end-Date.now();
    if(left<=0)throw Error('Polling budget exhausted');
    const output=execFileSync('gh',['api','--method','GET',url],{encoding:'utf8',timeout:Math.min(10000,left),
      windowsHide:true,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe'],env:{...process.env,GH_PROMPT_DISABLED:'1'}});
    return raw?output:JSON.parse(output);
  };
}

function validate(t){
  check(/^[A-Za-z0-9_-]{1,80}$/.test(t.id)&&Number.isSafeInteger(t.estimate)&&t.estimate>0&&Number.isSafeInteger(t.start),'Invalid watch');
  if(t.kind==='agent'){
    check(typeof t.progress==='string'&&path.isAbsolute(t.progress),'Supply absolute progress file');
    return;
  }
  if(t.event==='pull_request')check(Number.isSafeInteger(t.draftId)&&t.draftId>0,'Supply a prior draft run ID');
  check(t.kind==='ci'&&/^[\w.-]+\/[\w.-]+$/.test(t.repo)&&/^[a-f0-9]{40}$/.test(t.head)&&
    ['workflow_dispatch','pull_request'].includes(t.event)&&typeof t.branch==='string'&&t.branch&&
    [t.pr,t.workflow,t.attempt].every(n=>Number.isSafeInteger(n)&&n>0)&&
    Array.isArray(t.jobs)&&t.jobs.includes('CI gate')&&new Set(t.jobs).size===t.jobs.length,'Invalid CI identity');
}
async function main(){
  const [cmd,log,arg,extra]=process.argv.slice(2);
  check(path.isAbsolute(log)&&['start','attach','arm','check'].includes(cmd),'Use start|attach|arm|check with a private absolute resume log');
  const append=row=>fs.appendFileSync(log,JSON.stringify(row)+'\n',{mode:0o600,flush:true});
  const rows=()=>fs.existsSync(log)?fs.readFileSync(log,'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s)):[];
  if(cmd==='start'){
    const t={...JSON.parse(arg),type:'start',start:Date.now(),cwd:process.cwd()};
    validate(t);
    check(!t.execution&&!rows().some(r=>r.id===t.id),'Duplicate ID or premature execution assignment');
    append(t);
    console.log(JSON.stringify({id:t.id,deadline:deadline(t.start,t.estimate)}));return;
  }
  const history=rows().filter(r=>r.id===arg);
  const task=history[0];
  check(task?.type==='start'&&history.filter(r=>r.type==='start').length===1,'Unknown or ambiguous launch');
  validate(task);
  check(!history.some(r=>r.type==='complete'),'Already retired');
  const attachments=history.filter(r=>r.type==='attach');
  check(attachments.length<=1,'Ambiguous attachments');
  task.execution=attachments[0]?.execution;
  if(cmd==='attach'){
    const execution=task.kind==='ci'?Number(extra):extra;
    check(!task.execution&&execution&&(task.kind==='agent'||Number.isSafeInteger(execution)&&execution>0),'Invalid or duplicate execution');
    append({id:arg,type:'attach',execution});return;
  }
  const file=log+'.'+arg+'.json';
  const heartbeat=()=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const fresh=b=>b&&b.id===arg&&b.start===task.start&&Date.now()-b.time>=0&&Date.now()-b.time<10000;
  if(cmd==='arm'){
    const owner=randomUUID();
    check(!fresh(heartbeat()),'Watcher already running');
    while(true){
      if(rows().some(r=>r.id===arg&&r.type==='complete'))return;
      const old=heartbeat();
      check(!fresh(old)||old.owner===owner,'Competing watcher');
      const time=Date.now();
      const beat={owner,pid:process.pid,id:arg,start:task.start,time,expired:time>=deadline(task.start,task.estimate)};
      if(task.progress&&fs.existsSync(task.progress))beat.lastChange=fs.statSync(task.progress).mtimeMs;
      const tmp=file+'.'+owner;
      fs.writeFileSync(tmp,JSON.stringify(beat),{flag:'wx',mode:0o600});
      fs.renameSync(tmp,file);
      if(!old||old.owner!==owner||beat.expired)console.log(JSON.stringify(beat));
      if(beat.expired)return;
      await sleep(Math.min(1000,deadline(task.start,task.estimate)-time));
    }
  }
  const beat=heartbeat();
  const result=!task.execution?decide(task,{}):!fresh(beat)||beat.expired?
    inspect('Watcher missing or expired. Inspect live work. Keep original deadline.'):
    decide(task,task.kind==='ci'?observe(task,github()):JSON.parse(extra||'{}'));
  if(result.state==='complete')append({type:'complete',id:arg,execution:task.execution,time:Date.now()});
  console.log(JSON.stringify(result));
  if(result.state==='blocked')process.exitCode=2;
}
if(import.meta.filename===path.resolve(process.argv[1])){
  try{await main()}catch(e){
    console.log(JSON.stringify(blocked(e.conflict?e.message:'Watch failed. Check local log, authentication, API permissions and timeouts.')));
    process.exitCode=2;
  }
}
