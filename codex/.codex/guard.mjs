// Fail closed for malformed events and internal errors. Host controls must also
// prevent changes to the reviewed hook and its dependencies while active.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
const root=fs.realpathSync.native(path.dirname(import.meta.dirname));
// The stage names the reason category of a refusal; an error's own text is never printed.
let stage='Git environment override';
function reject(){throw Error('denied')}
function verify(dir){
  if(typeof dir!=='string'||!path.isAbsolute(dir)||!fs.statSync(dir).isDirectory())reject();
  const top=execFileSync('git',['-C',dir,'rev-parse','--show-toplevel'],{encoding:'utf8',timeout:4000,windowsHide:true}).trim();
  if(fs.realpathSync.native(top)!==root)reject();
}
async function main(){
  for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE'])if(process.env[k])reject();
  stage='project root';
  verify(process.cwd());
  stage='reviewed scripts';
  const {realCtx,decide,strictGit}=await import('../.claude/hooks/guard-bash.mjs');
  stage='default branch';
  const branch=JSON.parse(fs.readFileSync(path.join(root,'.claude/settings.json'),'utf8')).env.ENG_DEFAULT_BRANCH;
  if(typeof branch!=='string'||!branch||branch.startsWith('-')||branch.includes('{{')||branch!==branch.trim())reject();
  if(strictGit(root,['check-ref-format','--branch',branch])!==branch)reject();
  const remote=strictGit(root,['symbolic-ref','-q','refs/remotes/origin/HEAD']);
  if(remote&&remote!=='refs/remotes/origin/'+branch)reject();
  if(process.env.ENG_DEFAULT_BRANCH&&process.env.ENG_DEFAULT_BRANCH!==branch)reject();
  process.env.ENG_DEFAULT_BRANCH=branch;
  const args=process.argv.slice(2);
  if(args.length){
    stage='close-out check';
    if(args.length!==2)reject();
    if(args[0]==='--may-push')verify(path.resolve(args[1]));
    else if(args[0]==='--may-ready-or-merge'&&/^[1-9]\d*$/.test(args[1])){
      const response=execFileSync('gh',['repo','view','--json','defaultBranchRef'],{cwd:root,encoding:'utf8',timeout:15000,windowsHide:true});
      if(JSON.parse(response).defaultBranchRef?.name!==branch)reject();
    }else reject();
    const r=spawnSync(process.execPath,[path.join(root,'scripts/eng/closeout-guard.mjs'),...args],{cwd:root,windowsHide:true,stdio:'inherit',timeout:90000});
    return r.status??2;
  }
  stage='hook event';
  const e=JSON.parse(fs.readFileSync(0,'utf8'));
  if(e.hook_event_name!=='PreToolUse'||!['Bash','PowerShell'].includes(e.tool_name))reject();
  const command=e.tool_input?.command;
  if(typeof command!=='string'||!command.trim()||command.includes('\0'))reject();
  stage='working directory';
  verify(e.cwd);
  stage='Git context';
  const ctx=realCtx(e.cwd,root,{strict:true});
  stage='worktree listing';
  const trees=ctx.worktrees();
  if(!trees.some(t=>path.resolve(t.path)===path.resolve(root)))reject();
  stage='Git lookup during the decision';
  for(const mode of ['bash','powershell']){
    const result=decide(command,ctx,{mode});
    if(result.block!==false){
      console.error('Engineering guard denied the command under '+mode+' rules. Review the project restrictions and use an unambiguous permitted operation.');
      return 2;
    }
  }
  return 0;
}
try{process.exitCode=await main()}catch{
  const repair=stage==='worktree listing'?' Run git worktree list --porcelain in a shell outside the agent, then repair or prune the stale or unreadable entry.':'';
  console.error('Engineering guard blocked the operation ('+stage+'). Verify the event, reviewed scripts, Git context and default branch.'+repair);
  process.exitCode=2;
}
