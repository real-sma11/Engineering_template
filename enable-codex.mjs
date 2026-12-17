#!/usr/bin/env node
// Run externally with all clients closed. No implicit installation or trust decisions.
import path from 'node:path';
import fs from 'node:fs';
import {parseArgs} from 'node:util';
import {execFileSync} from 'node:child_process';
import {
  project,setup,inventory,skills,git,read,safe,list,hash,digest,validate,verifyManifest,
  requireThat as check,planChange,printChanges,transaction,recover,skillCopies,pruneEmpty
} from './codex/.codex/files.mjs';

const kit=path.join(import.meta.dirname,'codex');
const config='.codex/config.toml',hooks='.codex/hooks.json';
const version=read(kit,'version.txt').toString().trim();
const options=Object.fromEntries(['dry-run','apply','deactivate','upgrade','recover','help'].map(k=>[k,{type:'boolean'}]));
options.adopt={type:'string',multiple:true};
const usage='node enable-codex.mjs (--dry-run | --apply) [--upgrade | --deactivate | --recover] [--adopt=.codex/config.toml:SHA256]';
const buf=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
const json=bytes=>JSON.parse(bytes.toString());
const roles=['planner','design-reviewer','reviewer','implementer','integrator','mechanic','fixer','project-map'];

const marker='// engineering-hybrid-v1';
const bootstrap='.engineering/runtime.mjs';
const adapters=['.claude/hooks/guard-bash.mjs','.claude/hooks/session-start.mjs'];
const guard='.codex/guard.mjs', session='.codex/session.mjs';

// The Codex-only distribution still works on stock projects. Even one remaining
// marker (including in Codex itself) must prevent a silent downgrade on upgrade.
async function hybridBootstrap(root){
  const managed=[bootstrap,'.engineering/runtime.json','.engineering/runtime-lock.json'];
  if(!managed.some(p=>fs.existsSync(safe(root,p))) &&
     ![...adapters,guard,session].some(p=>read(root,p)?.includes(marker)))return null;
  try{
    // Validate both paths before Node can follow a link and run either module.
    const source=fs.realpathSync.native(import.meta.dirname);
    for(const p of ['hybrid/pack.mjs','hybrid/runtime.mjs'])check(read(source,p),'Missing kit module '+p);
    const {pack,preflight}=await import('./hybrid/pack.mjs');
    preflight(root);
    const {load}=await import('./hybrid/runtime.mjs');
    const release=pack(),expected={};
    const trusted=digest(bootstrap,release.get(bootstrap));
    validate(root,bootstrap,trusted);
    for(const p of adapters){
      const entry=digest(p,release.get(p));
      validate(root,p,entry);
      expected[path.basename(p)]=entry.sha256;
    }
    // Only the kit verifier runs at setup. The consumer may have independently
    // upgraded the compatible lock and payload since this kit was released.
    load(root,expected);
    return trusted.sha256;
  }catch{
    check(false,'Hybrid verification failed. Check Git settings, review the bootstrap and adapters against the matching kit, then run doctor and repair before Codex setup');
  }
}

// Specialize the two stock hooks before the normal inventory and transaction.
// An upstream change to any insertion point requires review.
function generateHybrid(desired,bootstrapHash){
  const loader=`${marker}
import {validate} from './files.mjs';
async function verifiedRuntime(){
  validate(root,'${bootstrap}',{binary:false,sha256:'${bootstrapHash}'});
  return import('../${bootstrap}');
}
`;
  function generate(file,edits){
    let source=desired.get(file).toString().replaceAll('\r\n','\n');
    for(const [before,after] of edits){
      const parts=source.split(before);
      check(parts.length===2,'Review hybrid integration with '+file);
      source=parts.join(after);
    }
    desired.set(file,Buffer.from(loader+source));
  }
  generate(guard,[
    ["const {realCtx,decide,strictGit}=await import('../.claude/hooks/guard-bash.mjs');",`const verifier=await verifiedRuntime();
  const {guard}=verifier.load(root);
  const {realCtx,decide,strictGit}=await import('data:text/javascript;base64,'+Buffer.from(guard).toString('base64'));`],
    ['Engineering guard blocked the operation','Engineering guard denied the operation']
  ]);
  generate(session,[
    ['function briefing(e){',`async function briefing(e){
  const verifier=await verifiedRuntime();
  const runtime=verifier.load(root);
  verifier.checkMemory(root);`],
    ['additionalContext=briefing(', 'additionalContext=await briefing('],
    ['const digest=hash(policy);',`const policyHash=hash(policy);
  const digest=hash(JSON.stringify([policyHash,runtime]));`],
    ["CLAUDE.md SHA256 '+digest","CLAUDE.md SHA256 '+policyHash"],
    ['Unverified session context or handoff','Unverified session context, handoff or hybrid runtime. Review the verifier and run doctor']
  ]);
}

function base(root,hybrid){
  check(root!==fs.realpathSync.native(import.meta.dirname),'Cannot install on the source kit');
  const log=read(root,setup)?.toString();
  check(log && /^.*installer-run: \d{4}-\d\d-\d\dT\S+Z files-created=\d+ written-as-new=\d+ overwritten=\d+\s*$/m.test(log),'Record the actual base installer-run event first');
  const policy=read(root,'CLAUDE.md');
  check(policy?.length && policy.length<=131072 && !/\{\{(?!PLACEHOLDER\}\})[A-Z_0-9]+\}\}|<!--\s*SETUP:/.test(policy),'Finish CLAUDE.md and check the 131072 byte budget');
  const env=json(read(root,'.claude/settings.json')).env;
  check(env?.ENG_DEFAULT_BRANCH && !JSON.stringify(env).includes('{{'),'Fill .claude/settings.json first');
  for(const file of ['AGENTS.md','AGENTS.override.md','CLAUDE.md.new'])check(!read(root,file),'Resolve conflict: '+file);
  for(const dir of ['.claude','.github','docs','scripts/eng']){
    const conflict=list(root,dir).find(p=>p.endsWith('.new'));
    check(!conflict,'Merge sidecar before activation: '+conflict);
  }
  for(const name of roles){
    const role=read(root,'.claude/agents/'+name+'.md')?.toString();
    check(role && role.includes('name: '+name)&&!/\{\{(?!PLACEHOLDER\}\})[A-Z][A-Z0-9_]*\}\}/.test(role),'Missing or unfilled role '+name);
  }
  for(const [file,token] of [[adapters[0],hybrid?marker:'export const strictGit'],['scripts/eng/drift-check.mjs','codex-integrity'],['scripts/eng/closeout-guard.mjs','--may-ready-or-merge']]){
    check(read(root,file)?.includes(token),'Merge the reviewed current interface into '+file+' before proceeding');
  }
  return log;
}
function inspectAdoption(p,actual,required){
  if(p===config){
    const existing=actual.toString(),block=required.toString();
    // Only an exact, top-level prefix of unrelated simple keys may precede the managed block.
    check(existing.endsWith(block),'Append the exact reviewed top-level Codex configuration block');
    const prefix=existing.slice(0,-block.length);
    prefix.split(/\r?\n/).forEach((line,i)=>{
      check(/^\s*(?:#.*|(?:model|model_reasoning_effort|verbosity|model_verbosity)\s*=\s*"[a-zA-Z0-9._-]+"\s*)?$/.test(line),
        'Unsupported shared TOML at '+p+' line '+(i+1)+': '+JSON.stringify(line.slice(0,80))+'. Before the managed block only comments and the simple model and verbosity keys may stand (a table there would capture the managed keys). Move it after the managed block is removed, or remove the Codex layer with --deactivate and this receipt');
    });
    return {block};
  }
  check(p===hooks,'Only config.toml and hooks.json allow adoption');
  const original=json(actual),rules=json(required).hooks;
  for(const [event,rule] of Object.entries(rules)){
    check(JSON.stringify(original.hooks?.[event])===JSON.stringify(rule),'Conflicting hooks for '+event);
  }
  return {events:Object.keys(rules)};
}
function withoutManaged(p,before,info){
  if(p===config){
    const lf=info.block?.replaceAll('\r\n','\n'), text=before.toString();
    check(lf,'Managed configuration changed');
    // A second copy of the block, or of its first (marker) line, would outlive the removal as an orphaned configuration.
    const marker=lf.split('\n')[0].trim(), lines=text.split('\n').flatMap((l,i)=>l.trim()===marker?[i+1]:[]);
    const copies=Math.max(lines.length,text.replaceAll('\r\n','\n').split(lf).length-1);
    check(copies<=1,'The managed configuration block appears '+copies+' times in '+p+' (its first line "'+marker+'" is on '+
      (lines.length>1?'lines '+lines.slice(0,-1).join(', ')+' and '+lines.at(-1):'line '+lines.join(''))+
      '). Delete every copy except the one at the end of the file, then rerun with a new receipt');
    // The block is cut from the raw bytes, in whichever line-ending form it was saved; every other byte stays as it is.
    for(const block of [lf,lf.replaceAll('\n','\r\n')]){
      const tail=Buffer.from(block);
      if(before.length>=tail.length&&before.subarray(before.length-tail.length).equals(tail))return before.subarray(0,before.length-tail.length);
    }
    check(false,'Managed configuration changed');
  }
  check(p===hooks,'Unexpected adoption');
  const obj=json(before);
  for(const name of info.events){
    check(['SessionStart','PreToolUse'].includes(name),'Unknown managed hook');
    delete obj.hooks[name];
  }
  return buf(obj);
}
// An adopted shared file belongs to the owner as well as the kit. An owner edit to it fails the integrity check until
// the owner reviews the whole file and passes a new receipt (path and SHA-256 of the exact bytes). The receipt is
// accepted only when the kit-managed part is still exact (inspectAdoption), and it replaces the recorded digest
// before the inventory is verified, so every other managed file is still checked byte for byte.
function readopt(root,old,pending,deactivate){
  for(const p of Object.keys(old.adopted||{})){
    const now=read(root,p);
    if(!now||digest(p,now).sha256===old.files[p]?.sha256)continue;
    const key=p+':'+hash(now);
    check(pending.delete(key),'Adopted shared file changed: '+p+'. Review the whole file, then pass --adopt='+p+':'+hash(now)+' to rerun with its new receipt');
    // Removing the layer strips the recorded block, so the owner's own lines before it need not follow the prefix rule.
    if(deactivate&&p===config){
      const block=old.adopted[p]?.block;
      check(block&&now.toString().replaceAll('\r\n','\n').endsWith(block.replaceAll('\r\n','\n')),'Managed configuration changed in '+p+': restore the exact managed block at the end of the file');
    }else old.adopted[p]=inspectAdoption(p,now,read(kit,p));
    old.files[p]=digest(p,now);
  }
}
// An existing installation (its setup record is committed) is changed only from a clean tree, so the change can be
// reviewed and staged on its own. A first activation during setup, before anything is committed, is not held to it.
// Files the run is told to adopt (--adopt receipts) are the reviewed edits it expects and do not count.
function requireCommitted(root,expected){
  try{git(root,'ls-files','--error-unmatch','--',setup)}catch{return}
  const out=execFileSync('git',['-C',root,'status','--porcelain=v1','-z','--untracked-files=all'],{encoding:'utf8',timeout:8000,windowsHide:true});
  const parts=out.split('\0'), dirty=[];
  for(let i=0;i<parts.length;i++){
    const row=parts[i];
    if(row.length<4)continue;
    if(/[RC]/.test(row.slice(0,2)))i++;
    if(!expected.includes(row.slice(3)))dirty.push(row.slice(3));
  }
  check(!dirty.length,'Commit or remove these changes first (an existing installation is changed only from a clean tree): '+
    dirty.slice(0,10).join(', ')+(dirty.length>10?', and '+(dirty.length-10)+' more':''));
}
async function main(){
  const {values:args}=parseArgs({options});
  if(args.help){console.log(usage);return}
  if(!!args.apply===!!args['dry-run']||[args.upgrade,args.deactivate,args.recover].filter(Boolean).length>1||args.recover&&args.adopt)throw Error(usage);
  const root=project();
  if(args.recover)return recover(root,{dryRun:!args.apply});

  check(!fs.existsSync(path.join(git(root,'rev-parse','--absolute-git-dir'),'engineering-codex-journal')),
    'An earlier run was interrupted: inspect it with --recover --dry-run, then run --recover --apply before continuing');
  const hybrid=await hybridBootstrap(root);
  const log=base(root,hybrid);
  const history=log.split(/\r?\n/).filter(x=>x.startsWith('- codex-event: ')).map(x=>JSON.parse(x.slice(15)));
  const last=history.at(-1);
  const oldBytes=read(root,inventory),old=oldBytes&&json(oldBytes);
  check(Boolean(old)===(last?.action==='activate'),'Activation history and inventory disagree');
  const pending=new Set(args.adopt||[]);
  if(old){
    check(old.version===last.version,'Wrong inventory version');
    readopt(root,old,pending,args.deactivate);
    verifyManifest(root,old);
    check(JSON.stringify(Object.keys(old.files).filter(p=>p.startsWith('.codex/')).sort())===JSON.stringify(last.paths),'Managed files disagree with setup history');
  }
  const changes=[], adopted=old?.adopted||{};
  let event,verify;
  if(args.deactivate){
    check(old,'No active installation');
    for(const p of Object.keys(old.files)){
      const next=adopted[p]?withoutManaged(p,read(root,p),adopted[p]):null;
      planChange(root,changes,p,next);
    }
    planChange(root,changes,inventory,null);
    event={...last,action:'deactivate'};
    verify=()=>{
      for(const {p,after} of changes)if(p!==setup)check(after?read(root,p)?.equals(after):!read(root,p),'Incomplete removal '+p);
    };
  }else{
    check(!args.upgrade || old,'Upgrade requires a previous activation');
    check(!old || old.version===version || args.upgrade,'Preview a version change with --upgrade');
    const desired=skillCopies(root);
    if(fs.existsSync(safe(root,'.agents/skills'))){
      const unowned=list(root,'.agents/skills').find(p=>!old?.files[p]);
      check(!unowned,'Resolve unmanaged skill before activation: '+unowned);
    }
    for(const p of list(kit,'.codex')){
      check(p!==inventory && !p.endsWith('.new'),'Unexpected source '+p);
      desired.set(p,read(kit,p));
    }
    for(const name of roles)check(desired.has('.codex/agents/'+name+'.toml'),'Kit missing '+name);
    for(const p of [config,hooks,'.codex/runtime.md','.codex/watch.mjs',guard,session,'.codex/skills.mjs'])check(desired.has(p),'Incomplete kit: '+p);
    if(hybrid)generateHybrid(desired,hybrid);
    const files={};
    for(const p of Object.keys(old?.files||{})){
      if(!desired.has(p)){
        check(args.upgrade && !adopted[p] && !p.startsWith(skills),'Unexpected obsolete path '+p);
        planChange(root,changes,p,null);
      }
    }
    for(const p of [...desired.keys()].sort()){
      let bytes=desired.get(p);
      const before=read(root,p);
      if(old?.files[p] && !args.upgrade && !adopted[p]){
        check(digest(p,bytes).sha256===old.files[p].sha256,'Use skill refresh or reviewed upgrade for '+p);
        if(!p.startsWith(skills))bytes=before;
      }else if(before && (!old?.files[p]||adopted[p])){
        const key=p+':'+hash(before);
        check(adopted[p]||pending.delete(key),'Conflict '+p+' (sha256 '+hash(before)+'). Review and merge before adopting shared config or hooks');
        adopted[p]=inspectAdoption(p,before,bytes);
        bytes=before;
      }
      files[p]=digest(p,bytes);
      planChange(root,changes,p,bytes);
    }
    const manifest={schema:1,version,files,adopted};
    if(!old||JSON.stringify(json(oldBytes))!==JSON.stringify(manifest))planChange(root,changes,inventory,buf(manifest));
    const paths=Object.keys(files).filter(p=>p.startsWith('.codex/')).sort();
    event={schema:1,action:'activate',version,paths,adopted};
    verify=()=>{verifyManifest(root,manifest);check(JSON.stringify(json(read(root,inventory)))===JSON.stringify(manifest),'Inventory mismatch')};
    changes.sort((a,b)=>Number(a.p===config)-Number(b.p===config)||a.p.localeCompare(b.p));
  }
  check(!pending.size,'Unused adoption receipt');
  if(changes.length){
    // A run with nothing to change is never refused. Deactivation does not count the files it removes or restores:
    // verifyManifest has checked their bytes, and the setup record and inventory are its own.
    const expected=(args.adopt||[]).map(k=>k.slice(0,k.lastIndexOf(':')));
    if(args.deactivate)expected.push(...Object.keys(old.files),inventory,setup);
    if(args.apply)requireCommitted(root,expected);
  }
  if(changes.length)planChange(root,changes,setup,Buffer.from(log.trimEnd()+'\n- codex-event: '+JSON.stringify(event)+'\n'));
  printChanges(changes);
  if(args.apply){
    transaction(root,changes,verify,()=>{
      // after-write
    });
    pruneEmpty(root,changes.filter(c=>!c.after).map(c=>c.p));
  }
}
try{await main()}catch(e){console.error('Codex setup:',e.message);process.exitCode=e.conflict?1:2}
