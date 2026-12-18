#!/usr/bin/env node
// Run from the reviewed project root with clients closed. Only kit code runs.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {isUtf8} from 'node:buffer';
import {isDeepStrictEqual} from 'node:util';
import {spawnSync} from 'node:child_process';
import {safe,read,hash,setup,inventory,git,requireThat as check} from './codex/.codex/files.mjs';

const kit=fs.realpathSync.native(import.meta.dirname);
const guard='.claude/hooks/guard-bash.mjs', session='.claude/hooks/session-start.mjs';
const lock='.engineering/runtime-lock.json', payload='.engineering/runtime.json';
const settings='.claude/settings.json';
const stat=file=>fs.lstatSync(file,{throwIfNoEntry:false});
function text(bytes,label){
  check(bytes && isUtf8(bytes),'Missing or invalid UTF-8 in '+label);
  return bytes.toString().replaceAll('\r\n','\n');
}
function parse(raw,label){
  try{return JSON.parse(raw)}
  catch{check(false,'Invalid '+label)}
}
function validBranch(root,branch){
  if(branch.startsWith('-') || branch!==branch.trim() || /[\r\n\u2028\u2029]/u.test(branch))return false;
  // Match the installed guard, including rejection of shorthand such as @{-1}.
  try{return git(root,'check-ref-format','--branch',branch)===branch}
  catch{return false}
}
// Use the reviewed kit for names only. A local addition cannot substitute
// for a missing definition and project-specific instructions remain local.
function definitions(){
  const entries=dir=>fs.readdirSync(safe(kit,'root/dot-claude/'+dir),{withFileTypes:true});
  const roles=entries('agents').filter(e=>e.isFile() && e.name.endsWith('.md'));
  const skills=entries('skills').filter(e=>e.isDirectory());
  check(roles.length>=8 && skills.length>=16,'Use a complete source kit with all roles and skills');
  return new Map([
    ...roles.map(({name})=>['.claude/agents/'+name,name.slice(0,-3)]),
    ...skills.map(({name})=>['.claude/skills/'+name+'/SKILL.md',name])
  ]);
}
function checkDefinition(root,file,name){
  const doc=text(read(root,file),file);
  const header=/^\uFEFF?---[ \t]*\n([\s\S]*?)\n---[ \t]*\n/.exec(doc);
  const declared=header?.[1].match(/^name:[ \t]*(["']?)([\w-]+)\1[ \t]*(?:#.*)?$/m);
  // The drift-check skill documents literal markers in inline code.
  const unfilled=/\{\{(?!PLACEHOLDER\}\})[A-Z_0-9]+\}\}|(?<!`)<!--\s*(?:SETUP:|(?:OPTIONAL\.\s*)?FILL\b)/;
  check(declared?.[2]===name && doc.slice(header[0].length).trim() && !doc.includes('\0') && !unfilled.test(doc),
    'Invalid or unfilled base definition: '+file);
}
function inspect(root,files){
  const journal=path.join(git(root,'rev-parse','--absolute-git-dir'),'engineering-codex-journal');
  check(!stat(journal),'Resolve the Codex recovery journal first');
  check(!stat(safe(root,inventory)),'Deactivate Codex before enabling hybrid');
  for(const file of ['.codex/guard.mjs','.codex/session.mjs']){
    check(!read(root,file)?.includes('// engineering-hybrid-v1'),'Resolve the partial Codex installation: '+file);
  }
  check(!git(root,'status','--porcelain=v1','--untracked-files=all'),'Require a clean project without uncommitted changes');
  const gates=['.gitignore','.github/workflows/ci.yml','scripts/eng/drift-check.mjs',
    'scripts/eng/closeout-guard.mjs','scripts/eng/plan-lint.mjs','scripts/eng/next-plan-number.mjs'];
  const base=definitions();
  const required=[setup,'CLAUDE.md',settings,guard,session,...gates,...base.keys()];
  const tracked=new Set(git(root,'ls-files','-z','--',...required).split('\0'));
  for(const file of required)check(tracked.has(file),'Missing tracked base installation file: '+file);
  for(const file of gates)check(text(read(root,file),file).trim(),'Empty base installation file: '+file);
  for(const [file,name] of base)checkDefinition(root,file,name);
  // Include ignored sidecars, which are invisible to status. Limit the scan
  // to the installer's output trees, including optional dashboard merges.
  const sidecars=git(root,'ls-files','-z','--cached','--others','--','CLAUDE.md.new',
    '.claude/*.new','.github/*.new','docs/*.new','scripts/eng/*.new','scripts/dashboard/*.new');
  check(!sidecars,'Merge installer .new sidecars before activation');
  const ignored=spawnSync('git',['-C',root,'check-ignore','--no-index','--',...files.keys()],{windowsHide:true});
  check(ignored.status===1,'Check Git ignore rules: hybrid outputs must not be ignored');

  const log=text(read(root,setup),setup);
  check(/installer-run: \d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/m.test(log),
    'Record the actual installer-run event in the setup log');
  const events=log.split('\n').filter(line=>line.startsWith('- codex-event:'));
  if(events.length)check(parse(events.at(-1).slice(14),'Codex history')?.action==='deactivate','Resolve the active Codex installation first');
  const policy=text(read(root,'CLAUDE.md'),'CLAUDE.md');
  check(policy.trim() && !/\{\{(?!PLACEHOLDER\}\})[A-Z_0-9]+\}\}|<!--\s*(?:SETUP:|FILL\b)/.test(policy),'Finish filling the CLAUDE.md policy');
  const config=parse(text(read(root,settings),settings),settings);
  for(const key of ['ENG_DEFAULT_BRANCH','ENG_DB_MIGRATIONS_DIR','ENG_DB_SETUP_SCRIPT','ENG_DB_REQUIRE_RLS']){
    const value=config?.env?.[key];
    check(typeof value==='string' && value.trim() && !value.includes('{{'),'Fill '+key+' in '+settings);
  }
  check(!JSON.stringify(config.env).includes('{{'),'Fill the environment in '+settings);
  const branch=config.env.ENG_DEFAULT_BRANCH;
  check(validBranch(root,branch),'Invalid settings branch');
  for(const [event,file] of [['SessionStart',session],['PreToolUse',guard]]){
    const command={type:'command',command:'node',args:['${CLAUDE_PROJECT_DIR}/'+file]};
    const registration={hooks:[command]};
    if(event==='PreToolUse')registration.matcher='Bash|PowerShell';
    check(isDeepStrictEqual(config.hooks?.[event],[registration]),'Restore the original '+event+' hook registration in settings');
  }
  check(config.disableAllHooks!==true,'Enable hooks in settings');

  const originals=new Map();
  for(const rel of files.keys()){
    if(rel!==guard && rel!==session){
      check(!stat(safe(root,rel)),'Hybrid runtime path already exists: '+rel);
      continue;
    }
    const bytes=read(root,rel),current=text(bytes,rel);
    const stock=text(read(kit,'root/dot-claude/hooks/'+path.basename(rel)),rel);
    const filled=stock.replace('// An unfilled {{DEFAULT_BRANCH}}',()=> '// An unfilled '+branch);
    check(current===stock || rel===guard && current===filled,'Customized hook: '+rel);
    originals.set(rel,bytes);
  }
  return originals;
}

function publish(root,files,originals){
  const dir=safe(root,'.engineering');
  if(!stat(dir))fs.mkdirSync(dir);
  // A missing lock leaves every published adapter offline until the last write.
  for(const rel of [...files.keys()].filter(p=>p!==lock).concat(lock)){
    const dest=safe(root,rel),bytes=files.get(rel);
    if(originals.has(rel)){
      const temp=dest+'.'+randomUUID()+'.tmp';
      fs.writeFileSync(temp,bytes,{flag:'wx',mode:fs.statSync(dest).mode & 0o777,flush:true});
      check(read(root,rel)?.equals(originals.get(rel)),'Hook changed during activation: '+rel);
      fs.renameSync(temp,dest);
    }else{
      fs.writeFileSync(dest,bytes,{flag:'wx',flush:true});
    }
    // after-write
  }
  for(const [rel,bytes] of files)check(read(root,rel)?.equals(bytes),'Unexpected change to '+rel);
}

async function main(){
  const [flag,...rest]=process.argv.slice(2);
  check(!rest.length && ['--apply','--dry-run'].includes(flag),'Usage: node enable-hybrid.mjs (--dry-run | --apply)');
  const root=fs.realpathSync.native(process.cwd());
  check(root!==kit,'Cannot install on the source kit');
  // Validate both paths before Node can follow a link and run either module.
  for(const p of ['hybrid/pack.mjs','hybrid/runtime.mjs'])check(read(kit,p),'Missing kit module '+p);
  const {pack,preflight}=await import('./hybrid/pack.mjs');
  const {seed,load}=await import('./hybrid/runtime.mjs');
  const files=pack();
  preflight(root,{activating:true});
  const originals=inspect(root,files);
  const dryRun=flag==='--dry-run';
  seed(root,files.get(lock),files.get(payload),dryRun);
  if(!dryRun){
    publish(root,files,originals);
    load(root,Object.fromEntries([guard,session].map(rel=>[path.basename(rel),hash(files.get(rel))])));
  }
  console.log(dryRun?'Preview only':'Review and commit the hybrid release');
  for(const [rel,bytes] of files)console.log(hash(bytes),rel);
}

try{await main()}
catch(error){
  console.error('Hybrid setup stopped.',error.conflict || !error.code && !error.cmd ? error.message : 'Check Git and filesystem access.');
  console.error('Keep clients closed. Preserve interrupted changes and retry in a fresh reviewed worktree.');
  process.exitCode=1;
}
