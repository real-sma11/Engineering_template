import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {kit,active,fixture,ok,read,write,node,git,hook,enable} from './helpers.mjs';
// The briefing a session hook returned. A refusal is the whole briefing, so tests compare it exactly.
const brief=out=>JSON.parse(out).hookSpecificOutput.additionalContext;
const STALE='STOP. Stale policy. Start a new session. Resolve before work. Read .codex/runtime.md.';
test('default kit versus opt-in capability contract',t=>{
  const r=fixture(t);
  const facts=()=>({
    roles:fs.readdirSync(path.join(r,'.claude/agents')).filter(p=>fs.existsSync(path.join(r,'.codex/agents',p.replace('.md','.toml')))).length,
    skills:fs.readdirSync(path.join(r,'.claude/skills')).filter(p=>fs.existsSync(path.join(r,'.agents/skills',p,'SKILL.md'))).length,
    hooks:fs.existsSync(path.join(r,'.codex/hooks.json')),
    watch:fs.existsSync(path.join(r,'.codex/watch.mjs')),
    inventory:fs.existsSync(path.join(r,'.codex/inventory.json'))
  });
  // The default install has none of the Codex capabilities; the opt-in command adds all of them.
  assert.deepEqual(facts(),JSON.parse(read(kit,'tests/fixtures/base-install/capabilities.json')));
  ok(enable(r,'--apply'));
  assert.deepEqual(facts(),{roles:8,skills:16,hooks:true,watch:true,inventory:true});
});
test('role routing preserves effort, limits, role source and parent-only decisions',t=>{
  const r=active(t);
  for(const f of fs.readdirSync(path.join(r,'.claude/agents'))){
    const name=f.slice(0,-3),p='.codex/agents/'+name+'.toml',toml=read(r,p);
    const effort=read(r,'.claude/agents/'+f).match(/^effort: (\w+)/m)[1];
    assert.ok(toml.includes('name = "'+name+'"')&&toml.includes('model_reasoning_effort = "'+effort+'"'));
    assert.match(toml,/model = "gpt-6\.3-astra"/);
    assert.ok(toml.includes('.claude/agents/'+f));
    assert.match(toml,/Do not spawn/);
    if(name==='fixer')assert.match(toml,/Never tick/);
    if(name==='planner')assert.match(toml,/review-history.md/);
  }
  fs.unlinkSync(path.join(r,'.codex/agents/fixer.toml'));
  assert.equal(node(r,'scripts/eng/drift-check.mjs','--strict').status,1);
});
test('startup resume and compact include complete skills, detect stale policy and nested shadows',t=>{
  const r=active(t);
  const event={hook_event_name:'SessionStart',cwd:path.join(r,'docs'),session_id:'fixture'};
  for(const source of ['startup','resume','compact']){
    const body=JSON.parse(ok(hook(r,'session',{...event,source}))).hookSpecificOutput.additionalContext;
    for(const name of ['orchestrator','change-control'])assert.ok(body.includes(read(r,'.agents/skills/'+name+'/SKILL.md').trim()));
    assert.match(body,/runtime.md/);
  }
  write(r,'CLAUDE.md',read(r,'CLAUDE.md')+'\nchange');
  assert.equal(brief(ok(hook(r,'session',{...event,source:'compact'}))),STALE);
  // A clear keeps the session id; after a policy change it must stop and say to start a new session.
  assert.equal(brief(ok(hook(r,'session',{...event,source:'clear'}))),STALE);
  write(r,'docs/AGENTS.md','shadow');
  assert.equal(brief(ok(hook(r,'session',{...event,source:'startup'}))),'STOP. Instruction shadow. Resolve before work. Read .codex/runtime.md.');
});
test('the remembered policy digest lives in the Git directory, owner-only, and nothing is left in the temporary folder',t=>{
  const r=active(t), tmp=os.tmpdir(), session='record-'+process.pid;
  const leftovers=()=>fs.readdirSync(tmp).filter(f=>f.startsWith('codex-policy-'));
  const before=leftovers();
  const event={hook_event_name:'SessionStart',cwd:r,session_id:session};
  // A file another user planted at the old shared location must not decide anything.
  const planted=path.join(tmp,'codex-policy-'+createHash('sha256').update(JSON.stringify([fs.realpathSync.native(r),session])).digest('hex')+'.txt');
  fs.writeFileSync(planted,'0'.repeat(64));
  t.after(()=>fs.rmSync(planted,{force:true}));
  assert.doesNotMatch(ok(hook(r,'session',{...event,source:'startup'})),/STOP/);
  fs.rmSync(planted,{force:true});
  assert.doesNotMatch(ok(hook(r,'session',{...event,source:'resume'})),/STOP/);
  assert.deepEqual(leftovers(),before);
  const records=path.join(git(r,'rev-parse','--absolute-git-dir'),'engineering-codex','sessions');
  const files=fs.readdirSync(records);
  assert.equal(files.length,1);
  if(process.platform!=='win32')assert.equal(fs.statSync(path.join(records,files[0])).mode&0o077,0);
  for(const source of ['resume','compact'])assert.equal(brief(ok(hook(r,'session',{...event,session_id:'never-started-'+source,source}))),STALE,source+' with no record');
  const old=path.join(records,'0'.repeat(64)+'.txt');
  fs.writeFileSync(old,'x');
  const longAgo=new Date(Date.now()-40*86400000);
  fs.utimesSync(old,longAgo,longAgo);
  ok(hook(r,'session',{...event,session_id:'another',source:'startup'}));
  assert.equal(fs.existsSync(old),false,'records older than 30 days are removed at a startup');
});
test('a memory folder another client created is bound by an explicit command that never replaces a binding',t=>{
  const r=active(t), home=path.join(path.dirname(r),'existing-home');
  const call=(...args)=>run(r,process.execPath,['.codex/session.mjs',...args],'',{HOME:home,USERPROFILE:home});
  const slug=fs.realpathSync.native(r).replace(/[^a-zA-Z0-9]/g,'-');
  const memory=path.join(home,'.claude','projects',slug,'memory');
  fs.mkdirSync(memory,{recursive:true});
  write(memory,'MEMORY.md','existing index');
  assert.equal(call('--bind','--consent').status,2,'a plain bind refuses a folder it did not create');
  assert.equal(call('--bind','--existing').status,2,'consent is required');
  // The command prints the canonical folder (a temporary folder can be given in 8.3 short form on Windows).
  assert.equal(ok(call('--bind','--consent','--existing')).trim(),path.join(fs.realpathSync.native(home),'.claude','projects',slug,'memory'));
  const binding=JSON.parse(read(memory,'.engineering-binding.json'));
  assert.equal(binding.main,fs.realpathSync.native(r));
  assert.equal(read(memory,'MEMORY.md'),'existing index');
  ok(call('--bind','--consent'));
  ok(call('--bind','--consent','--existing'));
  write(memory,'.engineering-binding.json',JSON.stringify({main:'elsewhere',common:'elsewhere'}));
  assert.equal(call('--bind','--consent','--existing').status,2,'a conflicting binding is never replaced');
  assert.match(read(memory,'.engineering-binding.json'),/elsewhere/);
  const empty=path.join(path.dirname(r),'empty-home');
  assert.equal(run(r,process.execPath,['.codex/session.mjs','--bind','--consent','--existing'],'',{HOME:empty,USERPROFILE:empty}).status,2,'--existing needs the folder to exist');
});
test('a registered handoff is found under any name of its worktree folder; a link inside a worktree leads only to a registered worktree',t=>{
  const r=active(t), base=path.dirname(r), home=path.join(base,'private');
  fs.mkdirSync(home);
  const call=()=>run(r,process.execPath,['.codex/session.mjs'],JSON.stringify({cwd:r,session_id:'names',hook_event_name:'SessionStart',source:'startup'}),{HOME:home,USERPROFILE:home});
  const mem=ok(run(r,process.execPath,['.codex/session.mjs','--bind','--consent'],'',{HOME:home,USERPROFILE:home})).trim();
  write(mem,'MEMORY.md','Test memory');
  write(r,'docs/handoff/001_test.md','local');
  git(r,'add','--','docs/handoff');git(r,'commit','-qm','fixture');
  const sibling=path.join(base,'a long worktree folder name');
  git(r,'worktree','add','-q','-b','plan/001_names',sibling);
  const expected=JSON.stringify([path.join(fs.realpathSync.native(sibling),'docs','handoff','001_test.md')]);
  const via=path.join(base,'via');
  fs.symlinkSync(sibling,via,'junction');
  const names=[via];
  if(process.platform==='win32'){
    names.push(sibling.toUpperCase());
    const short=execFileSync('cmd.exe',['/d','/s','/c','"for %I in ("'+sibling+'") do @echo %~sI"'],{encoding:'utf8',windowsVerbatimArguments:true}).trim();
    // A volume with 8.3 names turned off returns the long name; the other names still cover the comparison.
    if(short.toLowerCase()!==sibling.toLowerCase())names.push(short);
  }
  for(const name of names){
    write(mem,'project_state.md',path.join(name,'docs','handoff','001_test.md'));
    const said=brief(ok(call()));
    assert.ok(said.includes('Verified handoff paths: '+expected),name+': '+said.slice(0,120));
  }
  const elsewhere=path.join(base,'elsewhere');
  write(elsewhere,'001_test.md','UNRELATED_DATA');
  fs.rmSync(path.join(sibling,'docs','handoff'),{recursive:true});
  fs.symlinkSync(elsewhere,path.join(sibling,'docs','handoff'),'junction');
  for(const name of [sibling,via]){
    write(mem,'project_state.md',path.join(name,'docs','handoff','001_test.md'));
    const out=ok(call());
    assert.match(brief(out),/^STOP\. /,'a link inside the worktree that leaves the registered worktrees is refused');
    assert.doesNotMatch(out,/UNRELATED_DATA/);
  }
  // A link inside a worktree may lead only to a handoff in a registered worktree: here, the main checkout's.
  fs.unlinkSync(path.join(sibling,'docs','handoff'));
  fs.symlinkSync(path.join(r,'docs','handoff'),path.join(sibling,'docs','handoff'),'junction');
  write(mem,'project_state.md',path.join(sibling,'docs','handoff','001_test.md'));
  const main=brief(ok(call()));
  assert.ok(main.includes('Verified handoff paths: '+JSON.stringify([path.join(fs.realpathSync.native(r),'docs','handoff','001_test.md')])),main.slice(0,160));
});
test('project memory requires consent, rejects collision and validates registered handoffs',t=>{
  const r=active(t), home=path.join(path.dirname(r),'private');
  fs.mkdirSync(home);
  const call=(...args)=>run(r,process.execPath,['.codex/session.mjs',...args],JSON.stringify({cwd:r,session_id:'memory',hook_event_name:'SessionStart',source:'startup'}),{HOME:home,USERPROFILE:home});
  assert.equal(call('--bind').status,2);
  const mem=ok(call('--bind','--consent')).trim();
  const index='MEMORY.md';
  write(mem,index,'Test memory');write(mem,'project_state.md','docs/handoff/001_test.md');
  write(r,'docs/handoff/001_test.md','local');
  assert.match(ok(call()),/001_test/);
  git(r,'add','--','docs/handoff');git(r,'commit','-qm','fixture');
  const sibling=path.join(path.dirname(r),'worktree');
  git(r,'worktree','add','-q','-b','plan/001_wt',sibling);
  write(mem,'project_state.md',path.join(sibling,'docs/handoff/001_test.md'));
  assert.match(ok(call()),/001_test/);
  write(mem,'project_state.md',path.join(home,'docs/handoff/002_foreign.md'));
  write(home,'docs/handoff/002_foreign.md','UNRELATED_DATA');
  const out=ok(call());
  assert.match(brief(out),/^STOP\. /);
  assert.doesNotMatch(out,/UNRELATED_DATA/);
  fs.unlinkSync(path.join(mem,'.engineering-binding.json'));
  assert.equal(call('--bind','--consent').status,2);
});
import {run} from './helpers.mjs';
