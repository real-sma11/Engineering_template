import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fixture,git,kit,log,ok,read,run,write} from './helpers.mjs';

const guard='.claude/hooks/guard-bash.mjs', startup='.claude/hooks/session-start.mjs';
const cg='.codex/guard.mjs', cs='.codex/session.mjs', inventory='.codex/inventory.json';
const bootstrap='.engineering/runtime.mjs', lock='.engineering/runtime-lock.json', vendor='.engineering/runtime.json';
const marker='// engineering-hybrid-v1', binding='.engineering-binding.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=fs.realpathSync.native;
const exists=(r,p)=>fs.existsSync(path.join(r,p));
const remove=(r,p)=>fs.unlinkSync(path.join(r,p));
const event=(cwd,command='git status')=>({cwd,hook_event_name:'PreToolUse',tool_name:'Bash',tool_input:{command}});
const session=(cwd,source='startup',session_id='original')=>({cwd,source,session_id,hook_event_name:'SessionStart'});
function commit(r,message){
  git(r,'add','--','.');
  git(r,'commit','-qm',message);
}
function project(t,hybrid=true){
  const r=canon(fixture(t)),base=path.dirname(r),home=path.join(base,'home');
  fs.mkdirSync(home);
  const env={HOME:home,USERPROFILE:home,ENG_DEFAULT_BRANCH:'trunk',CLAUDE_PROJECT_DIR:r};
  const call=(file,args=[],input='',cwd=r,vars={})=>run(cwd,process.execPath,[file,...args],
    typeof input==='string'?input:JSON.stringify(input),{...env,...vars});
  const enable=(...args)=>call(path.join(kit,'enable-codex.mjs'),args);
  const drift=()=>call('scripts/eng/drift-check.mjs',['--strict']);
  const stock=read(r,guard);
  git(r,'config','core.autocrlf','false');
  commit(r,'completed base');
  if(hybrid){
    assert.ok(exists(kit,'enable-hybrid.mjs'),'The kit must provide hybrid hook activation');
    ok(call(path.join(kit,'enable-hybrid.mjs'),['--apply']));
    for(const file of [guard,startup])assert.ok(read(r,file).includes(marker),file);
    commit(r,'reviewed hybrid release');
  }
  return {r,base,home,call,enable,drift,stock};
}
function context(result){
  const {hookSpecificOutput:out}=JSON.parse(ok(result));
  assert.equal(out.hookEventName,'SessionStart');
  assert.equal(typeof out.additionalContext,'string');
  return out.additionalContext;
}
function sanitized(result){
  assert.doesNotMatch(result.stdout+result.stderr,/PRIVATE_CANARY|ERR_MODULE|SyntaxError|\n\s+at |data:text\/javascript/);
  return result;
}
function stop(result){
  const text=context(sanitized(result));
  assert.match(text,/^STOP\b/);
  assert.match(text,/repair|restore|doctor|resolve|recover|bind|verify|review|restart|start a new session/i);
  return text;
}
function denied(result){
  assert.equal(sanitized(result).status,2,result.stderr);
  assert.equal(result.stdout,'');
  assert.match(result.stderr,/Engineering guard denied/);
}
function records(r){
  const d=path.join(git(r,'rev-parse','--absolute-git-dir'),'engineering-codex','sessions');
  return fs.readdirSync(d).sort().map(name=>[name,read(d,name)]);
}
// Both pre-hybrid setup paths call base() and require this literal token, even on --upgrade.
// Keep that interface check independent of the current installer and of repository history.
const legacyAccepts=r=>read(r,guard).includes('export const strictGit');

test('stock hooks and Codex activation still work without a shared runtime',t=>{
  const {r,call,enable}=project(t,false);
  assert.ok(legacyAccepts(r));
  assert.match(context(call(startup)),/START HERE/);
  ok(call(guard,[],event(r)));
  assert.equal(call(guard,[],event(r,'git stash')).status,2);
  ok(enable('--apply'));
  for(const file of [cg,cs])assert.equal(read(r,file),read(kit,'codex/'+file));
  ok(call(cg,[],event(r)));
  assert.match(context(call(cs,[],session(r))),/Engineering session startup/);
});

test('Codex refuses partial hybrid traces before activation and upgrade',t=>{
  const {r,call,enable}=project(t,false), accepted=[];
  for(const flags of [[],['--upgrade']]){
    ok(enable(...flags,'--dry-run'));
    const before=read(r,log);
    for(const file of [bootstrap,vendor,lock,guard,startup]){
      const original=exists(r,file)?read(r,file):null;
      write(r,file,(original??'')+'\n'+(original?marker:'throw Error("PRIVATE_CANARY")')+'\n');
      const refused=sanitized(enable(...flags,'--dry-run'));
      if(refused.status!==1)accepted.push([flags[0]??'activation',file,refused.status]);
      assert.equal(read(r,log),before);
      if(original===null)remove(r,file); else write(r,file,original);
    }
    if(!flags.length){
      ok(enable('--apply'));
      commit(r,'stock Codex');
      ok(call(cg,[],event(r)));
    }
  }
  assert.deepEqual(accepted,[],'each partial trace must cause a Codex setup conflict');
});

test('Claude adapters replay stock guard decisions and bind startup to their own checkout',t=>{
  const {r,base,call}=project(t);
  assert.equal(legacyAccepts(r),false,'old Codex activation must refuse');
  const original=file=>path.join(kit,'root/dot-claude/hooks',path.basename(file));
  const self=ok(call(original(guard),['--self-test']));
  assert.match(self,/663\/663/);
  assert.equal(ok(call(guard,['--self-test'])),self);
  const replay=ok(call('--input-type=module',['-e',`
    import assert from 'node:assert/strict';
    const g=await import('./.claude/hooks/guard-bash.mjs');
    for(const name of ['strictGit','guardCases','decide','realCtx','tokenize'])assert.equal(typeof g[name],'function');
    for(const [raw,c,mode,want] of g.guardCases())
      assert.equal(g.decide(raw.replace(/^MSG-PS-NO-AND:/,''),c,{mode}).block,want);
    console.log(g.guardCases().length);
  `]));
  assert.equal(replay.trim(),'663');
  for(const [command,status] of [['git status',0],['git stash',2]]){
    const control=call(original(guard),[],event(r,command)), actual=call(guard,[],event(r,command));
    assert.equal(control.status,status);
    assert.deepEqual([actual.status,actual.stdout,actual.stderr],[status,control.stdout,control.stderr]);
  }
  ok(call(guard,[],'{')); // preserve the Claude event contract
  const wt=path.join(base,'linked');
  git(r,'worktree','add','-q','-b','plan/001_host',wt);
  write(wt,'docs/handoff/001_linked.md','linked handoff');
  commit(wt,'branch handoff');
  write(base,'docs/handoff/999_PRIVATE_CANARY.md','foreign handoff');
  for(const root of [r,wt])for(const cwd of [root,path.join(root,'docs')]){
    const control=call(original(startup),[],{cwd},cwd,{CLAUDE_PROJECT_DIR:root});
    const actual=call(path.join(root,startup),[],{cwd:base},cwd,{CLAUDE_PROJECT_DIR:base});
    assert.equal(ok(sanitized(actual)),ok(control));
    assert.match(context(actual),/001_linked.md/);
  }
  ok(call(path.join(wt,guard),[],event(wt),wt));
});

test('Claude memory needs explicit ownership even with colliding slugs and linked checkouts',t=>{
  const {r,home,base,call,enable}=project(t);
  const memory=dir=>path.join(home,'.claude','projects',canon(dir).replace(/[^a-zA-Z0-9]/g,'-'),'memory');
  const mem=memory(r),start=dir=>call(startup,[],{cwd:dir},dir,{CLAUDE_PROJECT_DIR:dir});
  const bind=['bind','--consent','--existing'];
  assert.match(context(start(r)),/START HERE/);
  assert.notEqual(call(bootstrap,bind).status,0);
  assert.ok(!fs.existsSync(mem));
  write(mem,'MEMORY.md','PRIVATE_CANARY');
  write(mem,'project_state.md','PRIVATE_CANARY');
  stop(start(r));
  for(const args of [['bind','--existing'],['bind','--consent']])assert.notEqual(call(bootstrap,args).status,0);
  assert.ok(!exists(mem,binding));
  ok(call(bootstrap,bind));
  const proof=read(mem,binding);
  assert.deepEqual(JSON.parse(proof),{main:r,common:canon(path.join(r,'.git'))});
  assert.ok(context(sanitized(start(r))).includes(path.join(mem,'project_state.md')));
  ok(enable('--apply'));
  assert.equal(call(cs,['--bind']).status,2);
  assert.equal(ok(call(cs,['--bind','--consent'])).trim(),mem);
  assert.match(context(sanitized(call(cs,[],session(r)))),/Verified handoff paths/);
  commit(r,'Codex with shared memory');
  const other=path.join(base,path.basename(r).replace(' ','-'));
  git(r,'clone','-q','--no-local',r,other);
  assert.equal(memory(other),mem);
  stop(start(other));
  stop(call(cs,[],session(other),other));
  assert.notEqual(call(bootstrap,bind,'',other).status,0);
  assert.equal(read(mem,binding),proof);
  assert.equal(read(mem,'project_state.md'),'PRIVATE_CANARY');
  const wt=path.join(base,'linked');
  git(r,'worktree','add','-q','-b','plan/001_memory',wt);
  assert.ok(context(start(wt)).includes(path.join(mem,'project_state.md')));
  const local=memory(wt);
  write(local,'MEMORY.md','PRIVATE_CANARY');
  stop(start(wt));
  assert.notEqual(call(bootstrap,bind,'',wt).status,0);
  assert.ok(!exists(local,binding));
  write(local,binding,JSON.stringify({main:r,common:path.join(other,'.git')}));
  stop(start(wt));
  fs.renameSync(local,path.join(base,'unbound'));
  fs.symlinkSync(mem,local,'junction');
  stop(start(wt));
  fs.unlinkSync(local);
  assert.ok(context(start(wt)).includes(path.join(mem,'project_state.md')));
  assert.equal(read(mem,binding),proof);
  // A copied gitfile still points into this repository but names an unregistered worktree.
  const fake=path.join(base,'unregistered');
  fs.cpSync(wt,fake,{recursive:true});
  stop(start(fake));
});

test('both hosts reject damaged releases before executing cached code or recording sessions',t=>{
  const {r,home,call,enable}=project(t);
  ok(enable('--apply'));
  const pin=JSON.parse(read(r,lock)), payload=JSON.parse(read(r,vendor));
  const cache=path.join(home,'.engineering-runtime',pin.version,pin.sha256,'runtime.json');
  const imported=()=>call('--input-type=module',['-e',`
    try { await import('./.claude/hooks/guard-bash.mjs'); console.log('loaded'); }
    catch { console.log('rejected'); }
  `]);
  const healthy=()=>{
    ok(call(guard,[],event(r)));
    ok(call(cg,[],event(r)));
    assert.equal(ok(imported()).trim(),'loaded');
    assert.match(context(call(startup)),/START HERE/);
    assert.match(context(call(cs,[],session(r))),/Engineering session startup/);
  };
  healthy();
  const before=records(r);
  assert.equal(before.length,1);
  const poison='import {writeFileSync as mark} from "node:fs"; mark("executed","PRIVATE_CANARY"); throw Error("PRIVATE_CANARY");\n';
  const damaged=JSON.stringify({...payload,guard:poison,session:poison})+'\n';
  const badPin=changes=>JSON.stringify({...pin,...changes})+'\n';
  for(const [file,bytes] of [
    [bootstrap,null],[bootstrap,'export const PRIVATE_CANARY = ;'],
    [bootstrap,read(r,bootstrap)+'\nthrow Error("PRIVATE_CANARY");\n'],[vendor,null],[vendor,damaged],
    [lock,null],[lock,'{"PRIVATE_CANARY":'],[lock,badPin({schema:2})],[lock,badPin({version:'latest'})],
    [lock,badPin({sha256:'f'.repeat(64)})],[cache,null],[cache,damaged]
  ]){
    const target=path.resolve(r,file),original=fs.readFileSync(target);
    if(bytes===null)fs.unlinkSync(target); else fs.writeFileSync(target,bytes);
    const blocked=sanitized(call(guard,[],event(r)));
    assert.equal(blocked.status,2,file);
    assert.equal(blocked.stdout,'');
    assert.equal(ok(sanitized(imported())).trim(),'rejected',file);
    denied(call(cg,[],event(r)));
    stop(call(startup));
    stop(call(cs,[],session(r,'startup','new-session')));
    assert.deepEqual(records(r),before);
    assert.ok(!exists(r,'executed'),file);
    if(bytes===null)assert.ok(!fs.existsSync(target),'no automatic repair');
    else assert.equal(fs.readFileSync(target,'utf8'),bytes);
    fs.writeFileSync(target,original);
  }
  healthy();
});

test('Codex verifies the pin independently before commands and close-out after a partial rollback',t=>{
  const {r,stock,call,enable}=project(t);
  ok(enable('--apply'));
  const close='scripts/eng/closeout-guard.mjs';
  write(r,close,'import fs from "node:fs"; fs.writeFileSync("reached","yes");\n');
  const push=()=>call(cg,['--may-push',r]);
  ok(call(cg,[],event(r)));
  ok(push());
  assert.equal(read(r,'reached'),'yes');
  remove(r,'reached');
  write(r,guard,stock);
  for(const missing of [false,true]){
    if(missing)remove(r,lock);
    ok(call(guard,[],event(r))); // the substituted legacy guard alone would allow it
    denied(call(cg,[],event(r)));
    denied(push());
    assert.ok(!exists(r,'reached'));
  }
});

test('Codex binds resume and compact to both verified content and the real policy',t=>{
  const {r,base,call,enable,drift}=project(t);
  ok(enable('--apply'));
  const policy=read(r,'CLAUDE.md'),nested=path.join(r,'docs');
  const brief=(source,id)=>call(path.join(r,cs),[],session(nested,source,id),nested);
  function fresh(source,id){
    const text=context(brief(source,id));
    assert.ok(text.includes('CLAUDE.md SHA256 '+sha(policy)));
    for(const skill of ['orchestrator','change-control'])assert.ok(text.includes(read(r,'.claude/skills/'+skill+'/SKILL.md').trim()));
  }
  for(const source of ['startup','resume','compact'])fresh(source);
  ok(call(cg,[],event(r)));
  denied(call(cg,[],event(r,'git stash')));
  for(const bad of ['{',{}, {...event(r),tool_name:'Other'},{...event(r),cwd:base}]){
    const result=sanitized(call(cg,[],bad));
    assert.equal(result.status,2);
    assert.match(result.stderr,/Engineering guard (?:denied|blocked)/);
  }
  const saved=records(r);
  function stale(){
    for(const source of ['resume','compact']){
      assert.match(stop(brief(source)),/stale|new session/i);
      assert.deepEqual(records(r),saved);
    }
  }
  write(r,'CLAUDE.md',policy+'\nEdited policy\n');
  stale();
  write(r,'CLAUDE.md',policy);
  fresh('resume');
  const skill='.agents/skills/orchestrator/SKILL.md', original=read(r,skill);
  write(r,skill,original+'\nindependent\n');
  assert.match(stop(brief('compact')),/Refresh skills/);
  assert.equal(drift().status,1);
  write(r,skill,original);
  ok(drift());
  // A reviewed compatible change to the engine alone must invalidate the old record.
  const next=JSON.parse(read(r,vendor)), pin=JSON.parse(read(r,lock));
  next.guard+='\n// changed engine\n';
  const bytes=JSON.stringify(next)+'\n';
  write(r,vendor,bytes);
  write(r,lock,JSON.stringify({...pin,sha256:sha(bytes)})+'\n');
  ok(call(bootstrap,['restore']));
  ok(call(bootstrap,['doctor']));
  stale();
  fresh('startup','after-change');
  fresh('compact','after-change');
  assert.equal(records(r).length,2);
});

test('Codex inventories both generated hooks and recovers an interrupted hybrid upgrade',t=>{
  const {r,base,call,enable,drift}=project(t);
  const checks=()=>{
    const files=JSON.parse(read(r,inventory)).files;
    for(const file of [cg,cs]){
      const body=read(r,file);
      assert.ok(body.includes(marker));
      assert.equal(files[file].sha256,sha(body.replaceAll('\r\n','\n')));
    }
    ok(call(bootstrap,['doctor']));
    ok(call('.codex/skills.mjs',['--check']));
    ok(drift());
  };
  ok(enable('--apply'));
  assert.equal(legacyAccepts(r),false,'old Codex upgrade must refuse');
  const snapshot=()=>[cg,cs,inventory,log].map(file=>read(r,file)),before=snapshot();
  assert.match(ok(enable('--apply')),/^0 change\(s\)$/m);
  assert.deepEqual(snapshot(),before);
  checks();
  commit(r,'active Codex');
  for(const file of [cg,cs]){
    const body=read(r,file),edit=body.replace(marker,'// owner edit');
    write(r,file,edit);
    assert.notEqual(call(bootstrap,['doctor']).status,0);
    assert.equal(drift().status,1);
    assert.equal(enable('--upgrade','--dry-run').status,1);
    assert.equal(read(r,file),edit);
    write(r,file,body);
  }
  // Upgrade uses kit code, never the consumer verifier.
  const source=read(r,bootstrap);
  write(r,bootstrap,source+'\nprocess.getBuiltinModule("fs").writeFileSync("executed","yes");\n');
  assert.equal(enable('--upgrade','--dry-run').status,1);
  assert.ok(!exists(r,'executed'));
  write(r,bootstrap,source);
  const v2=path.join(base,'v2');
  for(const file of ['enable-codex.mjs','codex','hybrid','root/dot-claude/hooks'])
    fs.cpSync(path.join(kit,file),path.join(v2,file),{recursive:true});
  const installer='enable-codex.mjs',code=read(v2,installer);
  const next=(...args)=>call(path.join(v2,installer),args);
  write(v2,'codex/version.txt','2\n');
  for(const file of [cg,cs])write(v2,'codex/'+file,read(v2,'codex/'+file)+'\n// revision 2\n');
  write(v2,installer,code.replace('// after-write','process.exit(73);'));
  assert.equal(next('--upgrade','--apply').status,73);
  assert.match(read(r,cg),/revision 2/);
  assert.equal(drift().status,1);
  write(v2,installer,code);
  assert.match(ok(next('--recover','--dry-run')),/restore/);
  ok(next('--recover','--apply'));
  assert.deepEqual(snapshot(),before);
  checks();
  ok(next('--upgrade','--apply'));
  for(const file of [cg,cs])assert.match(read(r,file),/revision 2/);
  checks();
});

test('hybrid receipts preserve owner keys and events across removal and kit-free reactivation checks',t=>{
  const {r,base,call,enable,drift}=project(t);
  const config='.codex/config.toml',hooks='.codex/hooks.json';
  const merge=label=>{
    write(r,config,'model = "'+label+'"\n'+read(kit,'codex/'+config));
    const obj=JSON.parse(read(kit,'codex/'+hooks));
    obj.hooks.Stop=[{hooks:[{type:'command',command:'echo '+label}]}];
    write(r,hooks,JSON.stringify(obj,null,2)+'\n');
    return [config,hooks].map(file=>'--adopt='+file+':'+sha(read(r,file)));
  };
  const original=merge('first');
  ok(enable('--dry-run',...original));
  ok(enable('--apply',...original));
  commit(r,'adopted files');
  const edited=merge('second');
  assert.equal(drift().status,1);
  for(const index of [0,1]){
    const stale=[...edited];
    stale[index]=original[index];
    assert.equal(enable('--dry-run',...stale).status,1);
  }
  ok(enable('--apply',...edited));
  ok(drift());
  commit(r,'updated receipts');
  ok(enable('--deactivate','--apply'));
  assert.equal(read(r,config),'model = "second"\n');
  assert.deepEqual(JSON.parse(read(r,hooks)).hooks,{Stop:[{hooks:[{type:'command',command:'echo second'}]}]});
  assert.match(read(r,log),/"action":"deactivate"/);
  assert.ok(!exists(r,inventory));
  ok(drift());
  ok(call(guard,[],event(r)));
  commit(r,'deactivation');
  ok(enable('--apply',...merge('second')));
  commit(r,'reactivation');
  const clone=path.join(base,'standalone');
  git(r,'clone','-q','--no-local',r,clone);
  ok(call(bootstrap,['restore'],'',clone));
  ok(call(bootstrap,['doctor'],'',clone));
  ok(call('scripts/eng/drift-check.mjs',['--strict'],'',clone));
  ok(call('.codex/skills.mjs',['--check'],'',clone));
  ok(call(cg,[],event(clone),clone));
  assert.match(context(call(cs,[],session(clone),clone)),/Engineering session startup/);
});
