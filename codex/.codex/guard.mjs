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
// A heredoc anywhere in the command, inside $( ) too: "<<" is no PowerShell, so the text behind it is read as Bash
// alone. A line that ends in @' or @" may open a PowerShell text block that only quotes a heredoc: then both are read.
const heredoc=(command,tokenize)=>tokenize(command,'bash').some(i=>i.heredocs?.length||(i.inner??[]).some(x=>heredoc(x,tokenize)));
const readers=(command,tokenize)=>heredoc(command,tokenize)&&!/@['"][ \t]*\r?$/m.test(command)?['Bash']:['Bash','PowerShell'];
// The files a patch names, as its own grammar reads them: spaces may stand before a header, a line of text starts with + or -.
const patched=patch=>[...patch.matchAll(/^[ \t]*\*\*\* (?:(?:Add|Update|Delete) File|Move to):[ \t]*(\S.*?)[ \t\r]*$/gm)].map(m=>m[1]);
async function main(){
  for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE'])if(process.env[k])reject();
  stage='project root';
  verify(process.cwd());
  stage='reviewed scripts';
  const {realCtx,decide,strictGit,ownFiles,tokenize,OWNER_STARTS}=await import('../.claude/hooks/guard-bash.mjs');
  stage='default branch';
  const env=JSON.parse(fs.readFileSync(path.join(root,'.claude/settings.json'),'utf8')).env,branch=env.ENG_DEFAULT_BRANCH;
  if(typeof branch!=='string'||!branch||branch.startsWith('-')||branch.includes('{{')||branch!==branch.trim())reject();
  if(strictGit(root,['check-ref-format','--branch',branch])!==branch)reject();
  const remote=strictGit(root,['symbolic-ref','-q','refs/remotes/origin/HEAD']);
  if(remote&&remote!=='refs/remotes/origin/'+branch)reject();
  if(process.env.ENG_DEFAULT_BRANCH&&process.env.ENG_DEFAULT_BRANCH!==branch)reject();
  process.env.ENG_DEFAULT_BRANCH=branch;
  // The kept folder of the authority docs comes from the project's settings too, never from the environment.
  delete process.env.ENG_AUTHORITY_DIR;
  if(typeof env.ENG_AUTHORITY_DIR==='string')process.env.ENG_AUTHORITY_DIR=env.ENG_AUTHORITY_DIR;
  const args=process.argv.slice(2);
  if(args.length){
    stage='close-out check';
    if(args.length!==2)reject();
    if(args[0]==='--may-push')verify(path.resolve(args[1]));
    else if(args[0]==='--may-ready-or-merge'&&/^[1-9]\d*$/.test(args[1])){
      const response=execFileSync('gh',['api','repos/{owner}/{repo}'],{cwd:root,encoding:'utf8',timeout:15000,windowsHide:true});
      if(JSON.parse(response).default_branch!==branch)reject();
    }else reject();
    const r=spawnSync(process.execPath,[path.join(root,'scripts/eng/closeout-guard.mjs'),...args],{cwd:root,windowsHide:true,stdio:'inherit',timeout:90000});
    return r.status??2;
  }
  stage='hook event';
  const e=JSON.parse(fs.readFileSync(0,'utf8'));
  const tool=e.tool_name,shell=['Bash','PowerShell'].includes(tool),patch=tool==='apply_patch';
  if(e.hook_event_name!=='PreToolUse'||typeof tool!=='string'||!(shell||patch||tool.startsWith('mcp__')))reject();
  const command=e.tool_input?.command;
  if((shell||patch)&&(typeof command!=='string'||!command.trim()||command.includes('\0')))reject();
  stage='files of the patch';
  const files=patch?patched(command):[];
  if(patch&&!files.length)reject();
  stage='working directory';
  verify(e.cwd);
  stage='Git context';
  const ctx=realCtx(e.cwd,root,{strict:true});
  // The one refusal of decide with a way on, so it is told in full, and before the look at the files such a call names.
  stage='look at the approval script';
  if(shell&&/approv/i.test(command)&&['bash','powershell'].some(mode=>decide(command,ctx,{mode}).reason?.endsWith(OWNER_STARTS))){
    console.error('Engineering guard denied the call: '+OWNER_STARTS);
    return 2;
  }
  // Codex shows no question of a hook and runs the call, so what Claude Code asks the owner about is refused here.
  stage='look at the protected files';
  const hits=shell?readers(command,tokenize).flatMap(t=>ownFiles(t,{command},ctx)):patch?files.flatMap(f=>ownFiles('Edit',{file_path:f},ctx)):ownFiles(tool,e.tool_input??{},ctx);
  if(hits.length){
    const paths=[...new Set(hits.map(h=>h.path))],law=hits.some(h=>h.group==='law'),guard=hits.some(h=>h.group==='guard');
    console.error('Engineering guard denied the call: it may change '+[guard&&"the guard's own files",law&&'the authority docs'].filter(Boolean).join(' and ')+
      ' ('+paths.slice(0,3).join(', ')+(paths.length>3?' and '+(paths.length-3)+' more':'')+'), and Codex cannot ask the owner. If it only reads, use cat or git diff. If the owner ruled this change, prepare it in .proposed/ '+
      'and give them the line that shows it (change-control §4). Never run or send that line yourself.');
    return 2;
  }
  if(!shell)return 0;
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
