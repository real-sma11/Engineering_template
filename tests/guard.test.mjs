import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {active,fixture,read,write,git,run,hook,node,ok} from './helpers.mjs';

test('strict hook handles malformed input and denies the PowerShell assignment',t=>{
  const root=fixture(t),legacy='.claude/hooks/guard-bash.mjs';
  const assignment={hook_event_name:'PreToolUse',cwd:root,tool_name:'Bash',tool_input:{command:'$x = git stash'}};
  const old=run(root,process.execPath,[legacy],JSON.stringify(assignment));
  assert.equal(old.status,0);
  const r=active(t);
  assert.equal(hook(r,'guard',{...assignment,cwd:r}).status,2);
  // Every malformed case carries a command the guard allows, so only the input check can refuse it.
  const event={hook_event_name:'PreToolUse',cwd:r,tool_name:'Bash',tool_input:{command:'git status'}};
  ok(hook(r,'guard',event));
  ok(hook(r,'guard',{...event,tool_name:'PowerShell'}));
  for(const input of ['{',{},{...event,hook_event_name:'PostToolUse'},{...event,tool_name:'Unknown'},
    {...event,tool_input:{command:false}},{...event,cwd:root},{...event,cwd:undefined},{...event,tool_input:{command:' '}}]){
    assert.equal(hook(r,'guard',input).status,2,JSON.stringify(input));
  }
  for(const command of ['git status','echo hello','git log -2'])ok(hook(r,'guard',{...event,tool_input:{command}}));
  write(r,legacy,'throw new Error("untrusted message")');
  const broken=hook(r,'guard',{...event,tool_input:{command:'echo hello'}});
  assert.equal(broken.status,2);
  assert.doesNotMatch(broken.stderr,/untrusted message/);
});
test('both parser decisions replay all original fixtures and expose conservative denials',async()=>{
  const guard=await import('../root/dot-claude/hooks/guard-bash.mjs');
  assert.equal(typeof guard.guardCases,'function');
  let missed=0,extra=0,wrong=0,allowed=0;
  const cases=guard.guardCases();
  for(const [raw,ctx,mode,want] of cases){
    const cmd=raw.replace(/^MSG-PS-NO-AND:/,'');
    const bash=guard.decide(cmd,ctx,{mode:'bash'}).block;
    const ps=guard.decide(cmd,ctx,{mode:'powershell'}).block;
    if(!want)allowed++;
    if(want&&!bash)wrong++;
    if(want&&!bash&&!ps)missed++;
    if(!want&&(bash||ps)){extra++; console.log('Conservative denial:',cmd)}
    assert.equal(mode==='bash'?bash:ps,want);
  }
  assert.deepEqual([cases.length,allowed,wrong,missed,extra],[663,195,30,0,8]);
});
test('strict Git context rejects errors and partial records while allowing absent config',async()=>{
  const {strictGit}=await import('../root/dot-claude/hooks/guard-bash.mjs');
  for(const args of [['worktree','list','--porcelain'],['config','--get','key.test'],['for-each-ref'],['symbolic-ref','--short','-q','HEAD']]){
    for(const result of [{status:128},{error:new Error('timeout'),status:null},{status:0,stdout:'partial'}]){
      assert.throws(()=>strictGit('.',args,()=>result));
    }
  }
  assert.equal(strictGit('.',['config','--get','x.y'],()=>({status:1,stdout:''})),null);
});
test('strict worktree listing accepts prunable and bare rows and rejects one bad row in a complete listing',async()=>{
  const {strictGit}=await import('../root/dot-claude/hooks/guard-bash.mjs');
  const sha='a'.repeat(40), main='worktree /repo\nHEAD '+sha+'\nbranch refs/heads/main';
  const listing=(...rows)=>strictGit('.',['worktree','list','--porcelain'],()=>({status:0,stdout:rows.join('\n\n')+'\n\n',stderr:''}));
  for(const row of [
    'worktree /wt/a\nHEAD '+sha+'\nbranch refs/heads/plan/001_a\nprunable gitdir file points to non-existent location',
    'worktree /wt/b\nHEAD '+sha+'\ndetached\nlocked\nprunable gitdir file points to non-existent location',
    'worktree /wt/c\nHEAD '+sha+'\nbranch refs/heads/plan/002_c\nlocked reason text',
  ])assert.equal(listing(main,row),(main+'\n\n'+row).trim());
  assert.equal(listing('worktree /repo.git\nbare',main.replace('/repo','/wt/d')).startsWith('worktree /repo.git\nbare'),true);
  for(const bad of [
    'worktree /wt/a\nHEAD zz\nbranch refs/heads/x',
    'worktree /wt/a\nbranch refs/heads/x',
    'worktree "/wt/quoted"\nHEAD '+sha+'\ndetached',
    'worktree /wt/a\nHEAD '+sha+'\nbranch refs/heads/x\nunknown attribute',
    'worktree /wt/a\nHEAD '+sha+'\nbare',
  ])assert.throws(()=>listing(main,bad),/Incomplete worktree listing/,bad);
});
test('a stale worktree does not lock out the repair command and a refusal names its reason',t=>{
  const r=active(t);
  git(r,'add','-A');git(r,'commit','-qm','fixture');
  const stale=path.join(path.dirname(r),'stale');
  git(r,'worktree','add','-q','-b','plan/009_stale',stale);
  fs.rmSync(stale,{recursive:true,force:true});
  assert.match(git(r,'worktree','list','--porcelain'),/prunable/);
  const event={hook_event_name:'PreToolUse',cwd:r,tool_name:'Bash',tool_input:{command:'git status'}};
  for(const command of ['git status','git worktree prune'])ok(hook(r,'guard',{...event,tool_input:{command}}));
  const legacy='.claude/hooks/guard-bash.mjs', source=read(r,legacy);
  const unreadable=source.replace("if (args[0] === 'worktree') {","if (args[0] === 'worktree') { throw Error('Incomplete worktree listing');");
  assert.notEqual(unreadable,source);
  write(r,legacy,unreadable);
  const refused=hook(r,'guard',event);
  assert.equal(refused.status,2);
  assert.match(refused.stderr,/worktree listing/);
  write(r,legacy,source);
  ok(hook(r,'guard',event));
  write(r,'.claude/settings.json',read(r,'.claude/settings.json').replace('"ENG_DEFAULT_BRANCH": "trunk"','"ENG_DEFAULT_BRANCH": "-x"'));
  assert.match(hook(r,'guard',event).stderr,/default branch/);
});
test('closeout uses installed trunk, rejects conflicts and checks a clean linked branch',t=>{
  const r=active(t);
  git(r,'add','--','.claude','.agents','.codex','docs','scripts','CLAUDE.md');
  git(r,'commit','-qm','fixture');
  const tree=path.join(path.dirname(r),'linked');
  git(r,'worktree','add','-q','-b','plan/001_test',tree);
  const check=(dir,env={})=>run(dir,process.execPath,['.codex/guard.mjs','--may-push',dir],undefined,env);
  assert.equal(check(r).status,1);
  ok(check(tree));
  assert.notEqual(check(tree,{ENG_DEFAULT_BRANCH:'main'}).status,0);
  git(tree,'symbolic-ref','refs/remotes/origin/HEAD','refs/remotes/origin/main');
  assert.notEqual(check(tree).status,0);
});
