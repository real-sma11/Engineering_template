import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {fixture,git,kit,log,ok,read,run,write} from './helpers.mjs';

const guard='.claude/hooks/guard-bash.mjs', session='.claude/hooks/session-start.mjs';
const lock='.engineering/runtime-lock.json', vendor='.engineering/runtime.json', boot='.engineering/runtime.mjs';
const targets=[guard,session,lock,vendor,boot].sort();
const marker='// engineering-hybrid-v1';
const codexHooks=['.codex/guard.mjs','.codex/session.mjs'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=(r,p)=>fs.readFileSync(path.join(r,p));
const lf=text=>text.replaceAll('\r\n','\n');
const exists=(r,p)=>fs.existsSync(path.join(r,p));
const remove=(r,p)=>fs.unlinkSync(path.join(r,p));
const settings='.claude/settings.json';
const source=p=>'root/dot-claude/hooks/'+path.basename(p);

function commit(r,files,message){
  git(r,'add','--',...files);
  git(r,'commit','-qm',message);
}
function homeAt(dir){
  fs.mkdirSync(dir);
  write(dir,'unrelated','PRIVATE_FIXTURE_DATA');
  return {HOME:dir,USERPROFILE:dir,XDG_CONFIG_HOME:dir};
}
function project(t){
  const r=fixture(t), tmp=path.dirname(r), env=homeAt(path.join(tmp,'home'));
  git(r,'config','core.autocrlf','false');
  commit(r,git(r,'ls-files','--others','--exclude-standard','-z').split('\0').filter(Boolean),'Base');
  return {r,tmp,env};
}
const cli=({r,env},script,...args)=>run(r,process.execPath,[script,...args],undefined,env);
function capability(name){
  assert.ok(exists(kit,name),'Kit must provide '+name+' for offline hybrid projects');
  return path.join(kit,name);
}
const activate=(ctx,...args)=>cli(ctx,capability('enable-hybrid.mjs'),...args);
function release(t){
  capability('hybrid/runtime.mjs');
  const ctx=project(t);
  ok(activate(ctx,'--apply'));
  return ctx;
}
function cache({r,env}){
  const {version,sha256}=JSON.parse(read(r,lock));
  return path.join(env.HOME,'.engineering-runtime',version,sha256,'runtime.json');
}
// No Git commands or text conversion here. Status can refresh the index or invoke a configured helper.
function snapshot(root){
  const files={};
  function walk(dir){
    for(const name of fs.readdirSync(dir)){
      const file=path.join(dir,name), p=path.relative(root,file).replaceAll('\\','/');
      const info=fs.lstatSync(file);
      if(info.isSymbolicLink()) files[p]='link '+fs.readlinkSync(file);
      else if(info.isDirectory()){
        if(p!=='.git'){files[p+'/']='dir';walk(file)}
      }else files[p]=sha(fs.readFileSync(file));
    }
  }
  walk(root);
  if(exists(root,'.git/index')) files['.git/index']=sha(raw(root,'.git/index'));
  return files;
}
const state=({r,env})=>[snapshot(r),snapshot(env.HOME)];
function rejected(result,reason){
  const output=result.stderr+result.stdout;
  assert.ok(result.status>0,'Expected refusal: '+reason);
  assert.match(output,reason);
  assert.doesNotMatch(output,/ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|\n\s+at |PRIVATE_FIXTURE_DATA/);
}
function inert(ctx,operation,reason){
  const before=state(ctx), result=operation();
  if(reason) rejected(result,reason);
  else ok(result);
  assert.deepEqual(state(ctx),before);
  return result.stdout;
}
function refuse(ctx,reason){
  inert(ctx,()=>activate(ctx,'--apply'),reason);
}
function healthy(ctx){
  const pin=JSON.parse(read(ctx.r,lock));
  const output=inert(ctx,()=>cli(ctx,boot,'doctor'));
  assert.ok(output.includes(pin.version)&&output.includes(pin.sha256),output);
}
function checkGovernance(ctx){
  const {r}=ctx, role='.claude/agents/reviewer.md', skill='.claude/skills/orchestrator/SKILL.md';
  const extra='.claude/skills/project/SKILL.md', config=JSON.parse(read(r,settings));
  config.env.TEST_KEY='reviewed';
  write(r,settings,JSON.stringify(config));
  write(r,extra,'---\nname: project\ndescription: Local instructions\n---\nLocal steps\n');
  for(const file of [role,skill])write(r,file,read(r,file)+'\nLocal notes about the literal {{PLACEHOLDER}}.\n');
  commit(r,[role,skill,extra,settings],'Customize the local roles, skills and environment');
  inert(ctx,()=>activate(ctx,'--dry-run'));
  config.env.TEST_KEY='{{SAMPLE_PLACEHOLDER}}';
  for(const [file,bad,reason] of [
    [skill,null,/orchestrator/], // A seventeenth skill cannot substitute for this one.
    [role,null,/reviewer/],
    [settings,JSON.stringify(config),/settings/],
    [role,read(r,role)+'\n{{MODEL_STRONG}}\n',/reviewer/],
    ['.claude/skills/change-control/SKILL.md',' \n',/change-control/],
    [skill,Buffer.from([255]),/orchestrator/]
  ]){
    const original=raw(r,file);
    if(bad===null)remove(r,file); else write(r,file,bad);
    commit(r,[file],'Incomplete '+file);
    for(const flag of ['--dry-run','--apply'])inert(ctx,()=>activate(ctx,flag),reason);
    write(r,file,original);
    commit(r,[file],'Restore '+file);
  }
}

function checkLineEndings(ctx){
  const r=path.join(ctx.tmp,'strict clone'), fresh={...ctx,r}, attrs='.git/info/attributes';
  git(ctx.r,'clone','-q','--no-local','-c','core.autocrlf=true','-c','core.safecrlf=true',ctx.r,r);
  assert.ok(read(r,guard).includes('\r\n'));
  assert.equal(git(r,'status','--porcelain'),'');
  for(const flag of ['--dry-run','--apply'])inert(fresh,()=>activate(fresh,flag),/safecrlf/i);

  git(r,'config','core.safecrlf','warn');
  inert(fresh,()=>activate(fresh,'--dry-run'));
  git(r,'config','core.safecrlf','true');
  git(r,'config','core.autocrlf','false');
  git(r,'config','core.eol','crlf');
  for(const spec of ['text','crlf','eol=crlf']){
    write(r,attrs,vendor+' '+spec+'\n');
    inert(fresh,()=>activate(fresh,'--dry-run'),/safecrlf/i);
  }
  git(r,'config','core.autocrlf','true');
  write(r,attrs,targets.map(p=>p+' text eol=lf\n').join('')+vendor+' text=unset !eol\n');
  inert(fresh,()=>activate(fresh,'--dry-run'),/safecrlf/i);
  write(r,attrs,targets.map(p=>p+' text eol=lf\n').join(''));
  inert(fresh,()=>activate(fresh,'--dry-run'));
  ok(activate(fresh,'--apply'));
  git(r,'add','--',...targets);
  assert.deepEqual(git(r,'diff','--cached','--name-only').split('\n').sort(),targets);
  healthy(fresh);
}

function copyKit(ctx,installer=false){
  const dir=path.join(ctx.tmp,'kit copy');
  for(const p of ['hybrid',installer?'root/dot-claude':'root/dot-claude/hooks',...(installer?['enable-hybrid.mjs','enable-codex.mjs','codex']:[])]){
    fs.cpSync(path.join(kit,p),path.join(dir,p),{recursive:true});
  }
  return dir;
}
// Keep an alternate spelling in import.meta.filename even on runners without
// Windows short names. Only the parent of the kit or checkout is redirected.
function aliasParent(tmp){
  const real=path.join(tmp,'real'), alias=path.join(tmp,'alias');
  fs.mkdirSync(real);
  fs.symlinkSync(real,alias,'junction');
  return alias;
}
function redirectHybrid(dir,other){
  const hybrid=path.join(dir,'hybrid');
  const version=read(other,'hybrid/version.txt').trim();
  write(other,'hybrid/version.txt',version.replace(/\d+$/,n=>String(Number(n)+1))+'\n');
  fs.renameSync(hybrid,hybrid+'.original');
  fs.symlinkSync(path.join(other,'hybrid'),hybrid,'junction');
}
function rejectForeignKit(ctx,installer,reason){
  const tmp=path.join(ctx.tmp,'installer');
  fs.mkdirSync(tmp);
  const dir=copyKit({tmp:aliasParent(tmp)},true), other=copyKit(ctx);
  const script=path.join(dir,installer), marker=path.join(ctx.tmp,'module ran');
  inert(ctx,()=>cli(ctx,'--preserve-symlinks-main','--preserve-symlinks',script,'--dry-run'));
  const modules=['hybrid/pack.mjs','hybrid/runtime.mjs'];
  for(const root of [dir,other])for(const p of modules){
    fs.appendFileSync(path.join(root,p),'\nfs.appendFileSync('+JSON.stringify(marker)+','+JSON.stringify(p)+');\n');
  }
  const refuse=()=>inert(ctx,()=>{
    const result=cli(ctx,script,'--apply');
    if(fs.existsSync(marker))assert.fail('Unexpected installer imports: '+fs.readFileSync(marker,'utf8'));
    return result;
  },reason);
  const hybrid=path.join(dir,'hybrid');
  redirectHybrid(dir,other);
  refuse();
  fs.unlinkSync(hybrid);
  fs.renameSync(hybrid+'.original',hybrid);
  // Both modules must pass inspection before either is imported.
  for(const p of modules){
    const file=path.join(dir,p);
    fs.linkSync(file,file+'.link');
    refuse();
    fs.unlinkSync(file+'.link');
  }
}

test('stock setup retains local hooks and refuses a recorded rerun',t=>{
  const ctx=project(t);
  for(const p of [guard,session]) assert.deepEqual(raw(ctx.r,p),raw(kit,source(p)));
  assert.equal(exists(ctx.r,'.engineering'),false);
  inert(ctx,()=>cli(ctx,path.join(kit,'install.mjs')),/installer already ran/);
  assert.match(ok(cli(ctx,guard,'--self-test')),/663\/663/);
});

test('force cannot replace even an isolated hybrid trace',t=>{
  const ctx=project(t);
  for(const p of [...targets,...codexHooks]){
    const original=exists(ctx.r,p)?raw(ctx.r,p):null;
    write(ctx.r,p,p.startsWith('.engineering/')?'damaged':marker+'\n');
    inert(ctx,()=>cli(ctx,path.join(kit,'install.mjs'),'--force'),/hybrid/i);
    if(original) write(ctx.r,p,original);
    else {remove(ctx.r,p);fs.rmdirSync(path.join(ctx.r,path.dirname(p)))}
  }
});

test('pack emits canonical reviewed bytes and rejects missing or repeated guard entries',async t=>{
  capability('hybrid/pack.mjs');
  const {pack}=await import('../hybrid/pack.mjs');
  const ctx=project(t), files=pack(), copy=copyKit(ctx);
  assert.ok(files instanceof Map);
  assert.deepEqual([...files.keys()].sort(),targets);
  for(const p of targets) assert.ok(Buffer.isBuffer(files.get(p)),p);
  const version=read(kit,'hybrid/version.txt').trim();
  assert.match(version,/^\d+\.\d+\.\d+$/);
  const seam='if (isMain()) {', original=lf(read(kit,source(guard)));
  const payload=JSON.stringify({schema:1,version,guard:original.replace(seam,'export function runGuard() {'),
    session:lf(read(kit,source(session)))})+'\n';
  assert.equal(files.get(vendor).toString(),payload);
  assert.deepEqual(JSON.parse(files.get(lock)),{schema:1,version,sha256:sha(payload),adapters:1});
  const hashes={};
  for(const p of [guard,session]){
    const name=path.basename(p), adapter=lf(read(kit,'hybrid/'+name));
    assert.ok(adapter.includes(marker));
    assert.equal(files.get(p).toString(),adapter);
    hashes[name]=sha(adapter);
  }
  const template=lf(read(kit,'hybrid/runtime.mjs'));
  assert.equal(template.split('"__HYBRID_HASHES__"').length,2);
  const [start,end]=template.split('"__HYBRID_HASHES__"'), rendered=files.get(boot).toString();
  assert.ok(rendered.startsWith(start)&&rendered.endsWith(end));
  assert.deepEqual(JSON.parse(rendered.slice(start.length,rendered.length-end.length)),hashes);
  for(const p of [guard,session]) write(copy,source(p),lf(read(kit,source(p))).replaceAll('\n','\r\n'));
  const stage=path.join(ctx.tmp,'reviewed output'), packer=path.join(copy,'hybrid/pack.mjs');
  ok(cli(ctx,packer,'--out',stage));
  for(const p of targets) assert.deepEqual(raw(stage,p),files.get(p),p);
  const before=snapshot(stage);
  rejected(cli(ctx,packer,'--out',stage),/exist|exclusive|new directory/i);
  assert.deepEqual(snapshot(stage),before);
  const alias=copyKit({tmp:aliasParent(ctx.tmp)},true);
  const runPack=()=>cli(ctx,'--preserve-symlinks-main',path.join(alias,'hybrid/pack.mjs'),'--out',stage+' alias');
  ok(runPack());
  assert.deepEqual(snapshot(stage+' alias'),before);
  inert(ctx,()=>cli(ctx,'--preserve-symlinks-main','--preserve-symlinks',path.join(alias,'enable-hybrid.mjs'),'--dry-run'));
  redirectHybrid(alias,copyKit({tmp:path.join(ctx.tmp,'second')}));
  const output=stage+' redirected';
  const result=cli(ctx,path.join(alias,'hybrid/pack.mjs'),'--out',output);
  if(exists(output,lock))assert.fail('Packed foreign release '+JSON.parse(read(output,lock)).version);
  rejected(result,/unsafe release input/i);
  assert.ok(!fs.existsSync(output));
  fs.unlinkSync(path.join(alias,'hybrid'));
  fs.renameSync(path.join(alias,'hybrid.original'),path.join(alias,'hybrid'));
  const hooks=path.join(alias,'root/dot-claude/hooks'), moved=path.join(ctx.tmp,'moved');
  fs.renameSync(hooks,moved);
  fs.symlinkSync(moved,hooks,'junction');
  rejected(runPack(),/unsafe release input/i);
  for(const text of [original.replace(seam,'if (isMain()){'),original+'\n'+seam+'\n}\n']){
    write(copy,source(guard),text);
    rejected(cli(ctx,packer,'--out',stage+' bad'),/guard|entry|isMain/i);
    assert.ok(!exists(stage+' bad',lock));
  }
});

test('preview predicts the five published files and leaves project index and home untouched',t=>{
  const ctx=project(t), {r}=ctx;
  checkGovernance(ctx);
  rejectForeignKit(ctx,'enable-hybrid.mjs',/link.*hybrid/i);
  write(r,guard,lf(read(r,guard)).replace('{{DEFAULT_BRANCH}}','trunk').replaceAll('\n','\r\n'));
  commit(r,[guard],'Fill branch comment');
  const before=snapshot(r), preview=inert(ctx,()=>activate(ctx,'--dry-run')).replaceAll('\\','/');
  ok(activate(ctx,'--apply'));
  const after=snapshot(r);
  assert.deepEqual([...new Set([...Object.keys(before),...Object.keys(after)])]
    .filter(p=>before[p]!==after[p]&&p!=='.engineering/').sort(),targets);
  for(const p of targets) assert.ok(preview.includes(p)&&preview.includes(after[p]),p);
  assert.deepEqual(fs.readFileSync(cache(ctx)),raw(r,vendor));
  assert.equal(read(ctx.env.HOME,'unrelated'),'PRIVATE_FIXTURE_DATA');
  healthy(ctx);
  commit(r,targets,'Reviewed hybrid');
  inert(ctx,()=>cli(ctx,path.join(kit,'install.mjs'),'--force'),/hybrid/i);
  refuse(ctx,/hybrid|runtime|adapter|hook/i);
  const clone=path.join(aliasParent(ctx.tmp),'checkout');
  git(r,'clone','--no-local','-q',r,clone);
  const viaAlias=(p,...args)=>cli(ctx,'--preserve-symlinks-main',path.join(clone,p),...args);
  const doctor=viaAlias(boot,'doctor'), replay=viaAlias(guard,'--self-test'), start=viaAlias(session);
  const imported=cli(ctx,'--preserve-symlinks','--input-type=module','-e',
    'const g=await import(process.argv[1]); console.log(g.guardCases().length)',pathToFileURL(path.join(clone,guard)).href);
  for(const result of [doctor,replay,start,imported])ok(result);
  assert.ok(doctor.stdout.includes(JSON.parse(read(r,lock)).sha256));
  assert.match(replay.stdout,/663\/663/);
  assert.match(JSON.parse(start.stdout).hookSpecificOutput.additionalContext,/START HERE/);
  assert.equal(imported.stdout.trim(),'663');
  ok(viaAlias(boot,'restore'));
  const hooks=path.join(clone,'.claude/hooks'), moved=path.join(ctx.tmp,'moved');
  fs.renameSync(hooks,moved);
  fs.symlinkSync(moved,hooks,'junction');
  assert.equal(viaAlias(guard,'--self-test').status,2);
  assert.match(JSON.parse(ok(viaAlias(session))).hookSpecificOutput.additionalContext,/^STOP\b/);
  rejected(viaAlias(boot,'doctor'),/unsafe directory or link/i);
});

test('activation requires reviewed policy event settings registrations and pristine hooks',t=>{
  const ctx=project(t), {r}=ctx;
  inert(ctx,()=>activate(ctx,'--dry-run'));
  const originalSettings=raw(r,settings), config=JSON.parse(originalSettings);
  git(r,'switch','-qc','review-fixture');
  assert.equal(git(r,'check-ref-format','--branch','@{-1}'),config.env.ENG_DEFAULT_BRANCH);
  for(const branch of ['-invalid','HEAD','@{-1}']){
    config.env.ENG_DEFAULT_BRANCH=branch;
    write(r,settings,JSON.stringify(config));
    commit(r,[settings],'Invalid settings branch '+branch);
    for(const flag of ['--dry-run','--apply']){
      inert(ctx,()=>activate(ctx,flag),/Invalid settings branch/);
    }
  }
  write(r,settings,originalSettings);
  commit(r,[settings],'Restore settings branch');
  inert(ctx,()=>activate(ctx,'--dry-run'));
  write(r,'dirty','local');
  refuse(ctx,/clean|dirty|untracked|changes/i);
  remove(r,'dirty');
  for(const p of ['scripts/eng/drift-check.mjs','scripts/eng/closeout-guard.mjs',
      'scripts/eng/plan-lint.mjs','scripts/eng/next-plan-number.mjs','.github/workflows/ci.yml','.gitignore']){
    const original=raw(r,p);
    remove(r,p);
    commit(r,[p],'Remove '+p);
    refuse(ctx,/missing tracked base/i);
    write(r,p,original);
    commit(r,[p],'Restore '+p);
  }
  write(r,'.git/info/exclude','*.new\n');
  write(r,settings+'.new','unresolved');
  refuse(ctx,/sidecar|\.new/i);
  remove(r,settings+'.new');
  remove(r,'.git/info/exclude');
  const changes=[
    ...codexHooks.map(p=>[p,marker+'\n',/Codex/i]),
    ['CLAUDE.md.new','unresolved',/sidecar|\.new/i],
    ['scripts/eng/drift-check.mjs.new','unresolved',/sidecar|\.new/i],
    [log,'# No recorded event',/setup|event|installer/i],
    ['CLAUDE.md','{{PROJECT_NAME}}',/policy|CLAUDE|fill/i],
    [settings,read(kit,'root/dot-claude/settings.template.json'),/settings|fill|branch/i],
    [settings,read(r,settings).replace('Bash|PowerShell','Bash'),/settings|hook|register|matcher/i],
    [guard,read(r,guard).replace('{{DEFAULT_BRANCH}}','other'),/guard|hook/i],
    [session,read(r,session)+'\nimport fs from "node:fs"; fs.writeFileSync("ran","1");',/session|hook/i],
    [boot,'import fs from "node:fs"; fs.writeFileSync("ran","1");',/exist|runtime|hybrid/i],
    ['.gitignore',read(r,'.gitignore')+'\n'+lock+'\n',/ignor/i]
  ];
  for(const [p,text,reason] of changes){
    const original=exists(r,p)?raw(r,p):null;
    write(r,p,text);
    commit(r,[p],'Test '+p);
    refuse(ctx,reason);
    if(original) write(r,p,original); else remove(r,p);
    commit(r,[p],'Reinstate base');
  }
  inert(ctx,()=>activate(ctx,'--dry-run'));
  const journal=path.join(r,'.git/engineering-codex-journal');
  fs.mkdirSync(journal);
  refuse(ctx,/Codex|journal|recover/i);
  fs.rmdirSync(journal);
  ok(cli(ctx,path.join(kit,'enable-codex.mjs'),'--apply'));
  const inventory='.codex/inventory.json';
  commit(r,[log,inventory,...Object.keys(JSON.parse(read(r,inventory)).files)],'Codex active');
  refuse(ctx,/Codex/i);
  remove(r,inventory);
  commit(r,[inventory],'Missing inventory');
  refuse(ctx,/Codex|activation/i);
});

test('Git preflight blocks conversion filters and context overrides before inspecting content',t=>{
  const ctx=project(t), {r,env}=ctx;
  checkLineEndings(ctx);
  inert(ctx,()=>activate(ctx,'--dry-run'));
  inert(ctx,()=>activate(ctx,'--apply','--force'),/force|usage/i);
  inert(ctx,()=>activate({...ctx,env:{...env,GIT_DIR:path.join(r,'.git')}},'--apply'),/git/i);
  git(r,'config','submodule.recurse','true');
  refuse(ctx,/submodule|recurs/i);
  git(r,'config','--unset','submodule.recurse');
  const attrs='.git/info/attributes';
  for(const value of ['unspecified','unset']){
    write(r,attrs,vendor+' working-tree-encoding='+value+'\n');
    for(const flag of ['--dry-run','--apply']){
      inert(ctx,()=>activate(ctx,flag),/Unsupported Git attribute: working-tree-encoding/);
    }
  }
  write(r,attrs,vendor+' !working-tree-encoding\n');
  inert(ctx,()=>activate(ctx,'--dry-run'));
  function checkDrivers(projectRoot,expectRefusal){
    for(const driver of ['unset','unspecified']){
      const key='filter.'+driver+'.clean';
      git(projectRoot,'config',key,'echo called > filtered && cat');
      write(projectRoot,attrs,vendor+' filter='+driver+'\n');
      expectRefusal();
      git(projectRoot,'config','--unset',key);
    }
    remove(projectRoot,attrs);
  }
  checkDrivers(r,()=>refuse(ctx,/filter/i));
  for(const [i,p] of targets.entries()){
    write(r,attrs,p+' '+['ident','filter=probe','working-tree-encoding=UTF-8'][i%3]+'\n');
    refuse(ctx,/attribute|filter|ident|encoding|transform/i);
  }
  remove(r,attrs);
  write(r,'.git/monitor','#!/bin/sh\necho called > monitored\nexit 1\n');
  fs.chmodSync(path.join(r,'.git/monitor'),0o755);
  git(r,'config','core.fsmonitor','.git/monitor');
  inert(ctx,()=>activate(ctx,'--dry-run'));
  git(r,'status','--porcelain');
  assert.ok(exists(r,'monitored'),'monitor control');
  git(r,'config','--unset','core.fsmonitor');
  remove(r,'monitored');
  write(r,attrs,'CLAUDE.md filter=probe\n');
  git(r,'config','filter.probe.clean','echo called > filtered && cat');
  fs.utimesSync(path.join(r,'CLAUDE.md'),1,1);
  refuse(ctx,/filter/i);
  git(r,'status','--porcelain');
  assert.ok(exists(r,'filtered'),'clean filter control');

  const hybrid=release(t);
  commit(hybrid.r,targets,'Reviewed hybrid');
  rejectForeignKit(hybrid,'enable-codex.mjs',/Hybrid verification failed/i);
  const codex=()=>cli(hybrid,path.join(kit,'enable-codex.mjs'),'--dry-run');
  inert(hybrid,codex);
  checkDrivers(hybrid.r,()=>inert(hybrid,codex,/Hybrid verification failed/i));
});

test('interrupted publication leaves no lock until all four other files are present',t=>{
  const ctx=project(t), {r}=ctx;
  inert(ctx,()=>activate(ctx,'--dry-run'));
  const dir=copyKit(ctx,true), installer='enable-hybrid.mjs', code=read(dir,installer);
  assert.equal(code.split('// after-write').length,2);
  write(dir,installer,code.replace('// after-write',
    'if ((globalThis.published = (globalThis.published || 0) + 1) === 4) process.exit(73);'));
  const interrupted=cli(ctx,path.join(dir,installer),'--apply');
  assert.equal(interrupted.status,73,interrupted.stderr);
  assert.ok(!exists(r,lock));
  for(const p of [guard,session]) assert.ok(read(r,p).includes(marker));
  for(const p of [boot,vendor]) assert.ok(exists(r,p));
  rejected(cli(ctx,boot,'doctor'),/lock|pin/i);
  inert(ctx,()=>cli(ctx,path.join(kit,'install.mjs'),'--force'),/hybrid/i);
  refuse(ctx,/clean|dirty|changes|hybrid|runtime|hook/i);
});

test('doctor identifies damaged release inputs and restore never trusts a corrupt vendor',t=>{
  const ctx=release(t), {r}=ctx;
  healthy(ctx);
  const pin=JSON.parse(read(r,lock)), payload=raw(r,vendor);
  const badPin=fields=>JSON.stringify({...pin,...fields})+'\n';
  const faults=[
    [lock,null],[lock,'{'],[lock,badPin({schema:2})],[lock,badPin({adapters:2})],
    [lock,badPin({version:'latest'})],[lock,badPin({version:'../other'})],
    [lock,badPin({version:'9.9.9'})],[lock,badPin({sha256:'a'.repeat(64)})],
    [lock,badPin({sha256:'../other'})],[vendor,null],[vendor,Buffer.from([255])],
    [vendor,' '+payload],[vendor,payload+'\n'],[guard,read(kit,source(guard))],
    [session,read(r,session)+'\n// changed']
  ];
  for(const [p,text] of faults){
    const original=raw(r,p);
    if(text===null) remove(r,p); else write(r,p,text);
    inert(ctx,()=>cli(ctx,boot,'doctor'),/trusted|recover|restore|review|repair/i);
    inert(ctx,()=>cli(ctx,boot,'restore'),/lock|pin|runtime|payload|vendor|adapter|hook|version|digest|hash|schema|UTF|json|guard|session/i);
    write(r,p,original);
  }
  healthy(ctx);
  fs.unlinkSync(cache(ctx));
  write(r,vendor,payload+'\n');
  inert(ctx,()=>cli(ctx,boot,'restore'),/runtime|payload|vendor|digest|hash|canonical/i);
});

test('tampered cache is neither accepted nor overwritten even for terminal CRLF',t=>{
  const ctx=release(t), file=cache(ctx);
  healthy(ctx);
  const bytes=fs.readFileSync(file);
  for(const tampered of [bytes.toString().replace(/\n$/,'\r\n'),bytes+'PRIVATE_FIXTURE_DATA']){
    fs.writeFileSync(file,tampered);
    inert(ctx,()=>cli(ctx,boot,'doctor'),/quarantine|corrupt|cache/i);
    inert(ctx,()=>cli(ctx,boot,'restore'),/quarantine|corrupt|cache/i);
  }
  fs.unlinkSync(file);
  inert(ctx,()=>cli(ctx,boot,'doctor'),/restore/i);
  ok(cli(ctx,boot,'restore'));
  assert.deepEqual(fs.readFileSync(file),bytes);
  const stats=fs.statSync(file,{bigint:true});
  inert(ctx,()=>cli(ctx,boot,'restore'));
  assert.equal(fs.statSync(file,{bigint:true}).ctimeNs,stats.ctimeNs);
  healthy(ctx);
});

test('cache and project links are rejected even when they resolve to the correct bytes',t=>{
  const ctx=release(t), {r,tmp}=ctx;
  healthy(ctx);
  for(const file of [cache(ctx),path.join(r,vendor),path.join(r,lock),path.join(r,session),path.join(r,boot)]){
    const alias=path.join(tmp,'alias');
    fs.linkSync(file,alias);
    inert(ctx,()=>cli(ctx,boot,'doctor'),/link|unsafe|regular/i);
    inert(ctx,()=>cli(ctx,boot,'restore'),/link|unsafe|regular/i);
    fs.unlinkSync(alias);
  }
  const dir=path.dirname(cache(ctx)), external=path.join(tmp,'outside');
  fs.renameSync(dir,external);
  fs.symlinkSync(external,dir,'junction');
  const before=snapshot(external);
  inert(ctx,()=>cli(ctx,boot,'doctor'),/link|unsafe|directory|path/i);
  inert(ctx,()=>cli(ctx,boot,'restore'),/link|unsafe|directory|path/i);
  assert.deepEqual(snapshot(external),before);
});

test('kit free clones restore the same pinned bytes with autocrlf on and off',t=>{
  const ctx=release(t), {r,tmp}=ctx;
  commit(r,targets,'Reviewed hybrid');
  for(const convert of ['true','false']){
    const clone=path.join(tmp,'clone '+convert);
    git(tmp,'clone','--quiet','-c','core.autocrlf='+convert,r,clone);
    const fresh={r:clone,env:homeAt(path.join(tmp,'home '+convert))};
    assert.equal(exists(clone,'engineering_template'),false);
    assert.equal(read(clone,vendor).endsWith('\r\n'),convert==='true');
    inert(fresh,()=>cli(fresh,boot,'doctor'),/restore/i);
    ok(cli(fresh,boot,'restore'));
    healthy(fresh);
    assert.deepEqual(fs.readFileSync(cache(fresh)),raw(r,vendor));
    assert.match(ok(cli(fresh,guard,'--self-test')),/663\/663/);
    assert.equal(git(clone,'status','--porcelain'),'');
  }
});

test('a staged engine upgrade and rollback preserve both immutable releases and the other project',t=>{
  const ctx=release(t), {r,tmp}=ctx;
  commit(r,targets,'First release');
  const original=cache(ctx), first=raw(r,vendor), peer=path.join(tmp,'other project');
  git(tmp,'clone','-q',r,peer);
  const other={...ctx,r:peer}, untouched=snapshot(peer);
  healthy(other);
  const copy=copyKit(ctx), stage=path.join(tmp,'new release');
  const version=JSON.parse(read(r,lock)).version.split('.');
  version[2]=String(Number(version[2])+1);
  write(copy,'hybrid/version.txt',version.join('.')+'\n');
  write(copy,source(guard),read(copy,source(guard))+'\n// second engine\n');
  ok(cli(ctx,path.join(copy,'hybrid/pack.mjs'),'--out',stage));
  for(const p of [guard,session,boot]) assert.deepEqual(raw(stage,p),raw(r,p));
  const oldLock=raw(r,lock);
  write(r,vendor,raw(stage,vendor));
  inert(ctx,()=>cli(ctx,boot,'restore'),/version|digest|hash|pin|payload|runtime/i);
  write(r,lock,raw(stage,lock));
  const second=cache(ctx);
  assert.notEqual(second,original);
  inert(ctx,()=>cli(ctx,boot,'doctor'),/restore/i);
  ok(cli(ctx,boot,'restore'));
  healthy(ctx);
  assert.ok(fs.readFileSync(second,'utf8').includes('second engine'));
  assert.match(ok(cli(ctx,guard,'--self-test')),/663\/663/);
  healthy(other);
  assert.deepEqual(snapshot(peer),untouched);
  assert.deepEqual(fs.readFileSync(original),first);
  const entries=snapshot(ctx.env.HOME);
  write(r,vendor,first);
  write(r,lock,oldLock);
  ok(cli(ctx,boot,'restore'));
  healthy(ctx);
  assert.deepEqual(snapshot(ctx.env.HOME),entries);
  assert.equal(git(r,'status','--porcelain'),'');
});
