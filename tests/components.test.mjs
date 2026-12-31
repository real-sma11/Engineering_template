// Installing chosen parts, keeping the owner's rules documents, and adding a part later
// (docs/plans/002_install_components.md). Every refusal is matched on its exact message, leaves the project's bytes
// as they were, and is followed by the corrected command, which must work in the same project.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {kit,project,fixture,fill,record,lastLine,ok,read,write,node,run,git,enable,log} from './helpers.mjs';

const windows=process.platform==='win32';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=(r,p)=>fs.readFileSync(path.join(r,p));
const has=(r,p)=>fs.existsSync(path.join(r,p));
const slash=p=>p.replaceAll('\\','/');
const install=(r,...args)=>node(r,path.join(kit,'install.mjs'),...args);
const drift=(r,...args)=>node(r,'scripts/eng/drift-check.mjs',...args);
const commit=(r,message='change')=>{git(r,'add','-A');git(r,'commit','-qm',message)};
// Every file outside .git with the SHA-256 of its exact bytes, and every link with its target.
const bytes=r=>Object.fromEntries(fs.readdirSync(r,{recursive:true}).map(slash).sort()
  .filter(p=>p!=='.git'&&!p.startsWith('.git/')&&!fs.lstatSync(path.join(r,p)).isDirectory())
  .map(p=>[p,fs.lstatSync(path.join(r,p)).isSymbolicLink()?'link to '+fs.readlinkSync(path.join(r,p)):sha(raw(r,p))]));
const data=()=>{
  assert.ok(has(kit,'components.json'),'components.json is missing');
  return JSON.parse(read(kit,'components.json'));
};
const part=id=>data().components.find(c=>c.id===id);
const kitFiles=()=>fs.readdirSync(path.join(kit,'root'),{recursive:true}).map(slash).filter(p=>fs.statSync(path.join(kit,'root',p)).isFile()).sort();
const installed=p=>p.split('/').map((s,i,all)=>i===all.length-1&&s==='CLAUDE.template.md'?'CLAUDE.md':s.replace(/^dot-/,'.').replace(/\.template\.json$/,'.json')).join('/');
const inside=(p,prefix)=>prefix.endsWith('/')?p.startsWith(prefix):p===prefix;
const partFiles=(...ids)=>kitFiles().filter(p=>p!=='gitignore.append.txt'&&ids.some(id=>part(id).paths.some(x=>inside(p,x)))).map(installed).sort();

// A run that must be refused: the exact message first, then the exit code, then the untouched project.
function refused(r,args,message,exit=2,run=install){
  const before=bytes(r), res=run(r,...args);
  assert.equal(res.stderr.replaceAll('\r\n','\n'),'install: '+message+'\n','refusal of '+JSON.stringify(args));
  assert.equal(res.status,exit,JSON.stringify(args));
  assert.deepEqual(bytes(r),before,'a refused run wrote something: '+JSON.stringify(args));
}
// The digest of the plan's section 4.4: CRLF folded to LF in bytes, except in a file that holds a NUL byte.
function digest(b){
  if(b.includes(0))return sha(b);
  return sha(Buffer.from(b.toString('latin1').replaceAll('\r\n','\n'),'latin1'));
}
const recordFile='docs/gate-reports/authority-setup/kit_record.json';
const mapFile='authority_map.json';
const readMap=(r,folder='docs/rules')=>JSON.parse(read(r,folder+'/'+mapFile));
const writeMap=(r,map,folder='docs/rules')=>write(r,folder+'/'+mapFile,JSON.stringify(map,null,2)+'\n');
const added={invariant_registry:'invariant_registry.json',error_codes:'registries/error_codes.json',bounds:'registries/bounds.json',
  variable_sources:'registries/variable_registry_sources.json',invariant_schema:'invariant_registry.md'};
const ownDocuments={
  'PRD.md':['constitution','# Our product\r\n\r\nNever lose an order.\r\n'],
  'ARCHITECTURE.md':['architecture','\uFEFF# How it is built\n\nOne database. No final newline.'],
  'legal/Terms é, 2026.txt':['other',Buffer.from('Caf\xe9 rules\r\nSecond line\r\n','latin1')],
  '.gitkeep':['other',''],
};
// A project that holds the owner's rules documents and their map, before the installation: what the guide's phases 2 to 4 leave.
function kept(t,{folder='docs/rules',documents=ownDocuments,digests=true}={}){
  const r=project(t);
  for(const [p,[,text]] of Object.entries(documents))write(r,folder+'/'+p,text);
  writeKeptMap(r,folder,documents,digests);
  return r;
}
function writeKeptMap(r,folder,documents,digests=true){
  const roles=new Set(Object.values(documents).map(([role])=>role));
  const list=Object.entries(documents).map(([p,[role]])=>({path:p,role,eol:raw(r,folder+'/'+p).includes(0)?'raw':'lf'}));
  for(const [role,p] of Object.entries(added))if(!roles.has(role))list.push({path:p,role,eol:'lf',added_by_kit:true});
  const map={schema:1,folder,order:list.map(d=>d.path),documents:list,
    approvals:[{on:'2026-12-20',by:'Sam Owner',words:'Yes, these are the rules, in this order.',documents:{}}]};
  for(const d of list)if(!d.added_by_kit)map.approvals[0].documents[d.path]=digest(raw(r,folder+'/'+d.path));
  writeMap(r,map,folder);
  if(digests)for(const d of list)if(d.added_by_kit)map.approvals[0].documents[d.path]=digest(show(r,folder+'/'+d.path,'--keep-authority',folder));
  writeMap(r,map,folder);
}
function show(r,...args){
  const res=spawnSync(process.execPath,[path.join(kit,'install.mjs'),'--show',...args],{cwd:r,windowsHide:true});
  assert.equal(res.stderr.toString(),'','--show '+args.join(' '));
  assert.equal(res.status,0);
  return res.stdout;
}
// The kept project installed, recorded and filled, not committed.
function keptInstalled(t,options={},...args){
  const folder=options.folder??'docs/rules', r=kept(t,options);
  record(r,ok(install(r,...args,'--keep-authority',folder)));
  fill(r,folder);
  return r;
}
const approve=(r,change,folder='docs/rules')=>{
  const map=readMap(r,folder);
  change(map);
  map.approvals.push({on:'2026-12-27',by:'Sam Owner',words:'Change it as you showed me.',
    documents:Object.fromEntries(map.documents.map(d=>[d.path,digest(raw(r,folder+'/'+d.path))]))});
  writeMap(r,map,folder);
};
// A copy of the kit with an edit, for the cases that need a changed or interrupted installer.
function kitCopy(t,edit){
  const dir=path.join(path.dirname(project(t,false)),'kit');
  for(const p of ['install.mjs','components.json','root','keep_authority'])if(has(kit,p))fs.cpSync(path.join(kit,p),path.join(dir,p),{recursive:true});
  edit?.(dir);
  return dir;
}
const legacy='installer-run: 2026-01-31T09:15:00Z files-created=84 written-as-new=0 overwritten=0';
const components=(ids,folder)=>'installer-components: '+ids+(folder?' authority=kept:'+folder:'')+' '+legacy;
const usage='Usage: node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>] [--show <path>] [--dry-run] [--force] [--update [--from <commit>]]';
const recordedMessage=(line,ids)=>'refused. '+log+' records that the installer already ran:\n  '+line+'\n'+
  'The part(s) '+ids+' are already installed. To add another part: --list-components, then --only <part>. To bring the project up to this kit: --update. Only if you really mean to overwrite the installed files with the template again: add --force.';
const dashboardMissing="the Claude Code kit's dashboard instructions are missing: update CLAUDE.md and .claude/skills/orchestrator/SKILL.md first (install.mjs --show <file>).";
// The state line of each part in --list-components, by id.
function states(r){
  const out=ok(install(r,'--list-components')).replaceAll('\r\n','\n'), found={};
  let id=null;
  for(const line of out.split('\n')){
    const head=/^([a-z]+) - /.exec(line), state=/^  state: (.*)$/.exec(line), lacks=/^    (\S+) lacks "(.+)"/.exec(line);
    if(head)found[id=head[1]]={lacks:[]};
    if(state)found[id].state=state[1];
    if(lacks)found[id].lacks.push(lacks[1]+' '+lacks[2]);
  }
  return found;
}

// ---- What a part is (components.json) ----

test('every file of the kit belongs to exactly one part and the default parts are the recorded install',()=>{
  const {components:list}=data();
  assert.deepEqual(list.map(c=>[c.id,c.title,c.installer,c.requires,c.default]),[
    ['authority','Rules documents','install.mjs',[],true],
    ['claude','Claude Code kit','install.mjs',['authority'],true],
    ['dashboard','Live dashboard','install.mjs',['claude'],true],
    ['codex','Codex','enable-codex.mjs',['claude'],false]]);
  for(const p of kitFiles())assert.equal(list.filter(c=>c.paths.some(x=>inside(p,x))).length,1,'root/'+p+' must belong to exactly one part');
  assert.ok(part('claude').paths.some(x=>inside('gitignore.append.txt',x)));
  const recorded=Object.keys(JSON.parse(read(kit,'tests/fixtures/base-install/paths.json')));
  assert.equal(recorded.length,88);
  assert.deepEqual([...partFiles('authority','claude','dashboard'),'.gitignore'].sort(),[...recorded].sort());
  // Each installed path is in one class of an update: a rules document (all of the part "authority"), a record or a kit file.
  const {records,filledInKit}=data(), law=partFiles('authority');
  assert.deepEqual(records,['docs/follow_ups.md','docs/manual_smoke_check.md','docs/plan_sequence.md','docs/operations/things_to_do_at_launch.md']);
  assert.deepEqual(filledInKit,['docs/INDEX.md']);
  assert.ok(law.length===10&&law.every(p=>p.startsWith('docs/authority/')));
  assert.equal(recorded.filter(p=>p.startsWith('docs/authority/')).length,10,'no other part installs a rules document');
  for(const p of [...records,...filledInKit])assert.ok(partFiles('claude').includes(p),p+' is installed, and is no rules document');
  assert.equal(recorded.filter(p=>p!=='.gitignore'&&!law.includes(p)&&!records.includes(p)).length,73,'the files an update merges');
  const lines=read(kit,'root/gitignore.append.txt').split(/\r?\n/).filter(Boolean).sort();
  assert.deepEqual([...new Set(list.flatMap(c=>c.gitignore))].sort(),lines,'every .gitignore line has a part');
  for(const c of list)for(const m of c.currentMarkers)if(c.id==='codex'||c.id==='dashboard'){
    const source=kitFiles().find(p=>installed(p)===m.file);
    assert.ok(source&&read(kit,'root/'+source).includes(m.text),c.id+': the current '+m.file+' holds its own marker');
  }
});
// The search of the plan's section 1, over the kit's sources or an installed project.
const names=/authority\/|registries\/|build_sequence|glossary|invariant_registry\.md/;
test('every rewrite entry matches its source once and every line that names a rules file is covered',()=>{
  const {rewrite}=data(), text=p=>read(kit,'root/'+p).replaceAll('\r\n','\n');
  const join=v=>Array.isArray(v)?v.join('\n'):v;
  const located=[...rewrite.blocks,...rewrite.absent,...rewrite.references,rewrite.setting];
  const covered=new Map();
  const cover=(file,from,to)=>{for(let n=from;n<=to;n++)covered.set(file+':'+n,true)};
  for(const e of located){
    const source=text(e.file), find=join(e.find), at=source.indexOf(find);
    assert.ok(at>=0,'not found in root/'+e.file+': '+find);
    assert.equal(source.indexOf(find,at+1),-1,'found twice in root/'+e.file+': '+find);
    // A line that is dropped only for an absent role still needs a rule for when the role is there.
    if(!rewrite.absent.includes(e))cover(e.file,source.slice(0,at).split('\n').length,source.slice(0,at+find.length).split('\n').length);
  }
  const rules=[...rewrite.paths,...rewrite.folders].map(e=>e.from);
  for(const from of rules)assert.ok(kitFiles().some(p=>text(p).includes(from)),'no source names '+from);
  for(const p of kitFiles()){
    if(p.startsWith('docs/authority/')||!/\.(md|json|ya?ml|mjs|txt)$/.test(p))continue;
    text(p).split('\n').forEach((line,i)=>{
      if(!names.test(line)||covered.has(p+':'+(i+1)))return;
      const allow=rewrite.allow.find(a=>a.file===p&&(!a.match||line.includes(a.match)));
      if(allow){assert.ok(allow.reason,'an allowed line needs a reason');return}
      let left=line;
      for(const from of [...rules].sort((a,b)=>b.length-a.length))left=left.replaceAll(from,'');
      assert.ok(!/\.mjs$/.test(p)&&!names.test(left),'root/'+p+':'+(i+1)+' names a rules file and no rule covers it: '+line);
    });
  }
});

// ---- Choosing parts ----

test('the changed usage line names the new options',t=>{
  const r=project(t);
  assert.equal(ok(install(r,'--help')).trim(),usage);
  refused(r,['--frobnicate'],'unknown argument "--frobnicate". '+usage);
});
test('a selection is checked before anything is written',t=>{
  const r=project(t);
  const unknown='unknown part "rules"; parts: authority, claude, dashboard, codex';
  refused(r,['--only','claude','--skip','dashboard'],'--only and --skip cannot be combined. '+usage);
  refused(r,['--only','rules,claude'],unknown);
  refused(r,['--skip','rules'],unknown);
  refused(r,['--only'],'--only needs a list of parts, for example --only claude,dashboard. '+usage);
  refused(r,['--only','codex'],'Codex is added with enable-codex.mjs; see CODEX_SETUP.md.');
  refused(r,['--skip','codex'],'Codex is added with enable-codex.mjs; see CODEX_SETUP.md.');
  refused(r,['--only','authority','--keep-authority','docs/rules'],'"authority" installs the kit\'s rules documents; --keep-authority keeps yours. Choose one.');
  refused(r,['--skip','authority,claude,dashboard'],'nothing is left to install: --skip names every part.');
  refused(r,['--list-components','--force'],'--list-components takes no other option. '+usage);
  refused(r,['--show','CLAUDE.md','--force'],'--show takes no other option than --keep-authority. '+usage);
  ok(install(r,'--only','authority,claude','--dry-run'));
  assert.deepEqual(bytes(r),{});
});
test('a part that lacks what it needs is refused and names what to add',t=>{
  const r=project(t);
  const claude='"claude" needs "authority": add it (--only authority,claude) or keep your own rules documents (--keep-authority <folder>).';
  refused(r,['--only','dashboard'],'"dashboard" needs "claude": add it (--only authority,claude,dashboard) or install it first.');
  refused(r,['--only','claude,dashboard'],claude.replace('authority,claude)','authority,claude,dashboard)'));
  refused(r,['--only','claude'],claude);
  refused(r,['--skip','authority'],claude.replace('authority,claude)','authority,claude,dashboard)'));
  const only=ok(install(r,'--only','authority'));
  record(r,only);
  refused(r,['--only','dashboard'],'"dashboard" needs "claude": add it (--only claude,dashboard) or install it first.');
  ok(install(r,'--only','claude,dashboard'));
  const empty=project(t);
  ok(install(empty,'--only','authority,claude,dashboard'));
  assert.deepEqual(Object.keys(bytes(empty)),[...partFiles('authority','claude','dashboard'),'.gitignore',recordFile].sort());
});
test('each selection writes exactly its own files and lists them per part',t=>{
  const claudeLines=['.claude/settings.local.json','.project-map/','.proposed/','engineering_template/'];
  for(const [args,ids,lines] of [
    [['--only','authority'],['authority'],[]],
    [['--only','authority,claude'],['authority','claude'],claudeLines],
    [['--skip','dashboard'],['authority','claude'],claudeLines],
    [['--only','dashboard,claude,authority'],['authority','claude','dashboard'],claudeLines]]){
    const r=project(t);
    write(r,'scripts/dashboard/mine.txt','mine');write(r,'docs/authority/mine.txt','mine');
    const out=ok(install(r,...args)).replaceAll('\r\n','\n');
    assert.deepEqual(Object.keys(bytes(r)),[...partFiles(...ids),...(lines.length?['.gitignore']:[]),recordFile,'docs/authority/mine.txt','scripts/dashboard/mine.txt'].sort(),args.join(' '));
    if(lines.length)assert.deepEqual(read(r,'.gitignore').trim().split('\n').sort(),[...lines].sort());
    const created=out.slice(out.indexOf('created: '),out.indexOf('skipped ('));
    assert.deepEqual([...created.matchAll(/^  \[(\w+)\] (\d+)$/gm)].map(m=>[m[1],Number(m[2])]),ids.map(id=>[id,partFiles(id).length]),'the list is grouped per part');
  }
  // Added later, the dashboard brings its own .gitignore line only when it is missing.
  const r=project(t);
  record(r,ok(install(r,'--skip','dashboard')));
  fs.writeFileSync(path.join(r,'.gitignore'),'dist\n');
  const before=bytes(r);
  ok(install(r,'--only','dashboard'));
  const after=bytes(r);
  assert.equal(read(r,'.gitignore'),'dist\n.project-map/\n');
  for(const p of Object.keys(before))if(p!=='.gitignore'&&p!==recordFile)assert.equal(after[p],before[p],p);
  assert.deepEqual(Object.keys(after).filter(p=>!(p in before)),partFiles('dashboard'));
});
test('leaving out the dashboard keeps its instructions, which apply only when it is on',t=>{
  const r=project(t), out=ok(install(r,'--skip','dashboard'));
  assert.match(lastLine(out),/^installer-components: authority,claude installer-run: /);
  assert.equal(has(r,'scripts/dashboard'),false);
  assert.match(read(r,'CLAUDE.md').replace(/\s+/g,' '),/\*\*Live dashboard\.\*\* When the owner has said yes to it \(the \*\*Dashboard:\*\* line of memory's `project_state\.md` says `on`\)/);
  assert.match(read(r,'.claude/skills/orchestrator/SKILL.md').replace(/\s+/g,' '),/- Live dashboard, when the \*\*Dashboard:\*\* line of memory's `project_state\.md` says `on`/);
});

// ---- The record ----

test('the record line names the parts, comes last and still satisfies the Codex installer',t=>{
  const r=project(t), source=read(kit,'enable-codex.mjs');
  const accepts=new RegExp(/log && \/(.+?)\/m\.test\(log\)/.exec(source)[1],'m');
  const run=(...args)=>{const out=ok(install(r,...args));assert.equal(out.match(/installer-run: \d/g).length,1,'one record line');return lastLine(out)};
  const first=run('--only','authority');
  assert.match(first,/^installer-components: authority installer-run: \S+Z files-created=10 written-as-new=0 overwritten=0$/);
  record(r,first);
  const second=run('--only','claude');
  assert.match(second,/^installer-components: claude installer-run: /);
  assert.ok(accepts.test('- 2026-12-27 phase 5: '+second));
  const plain=project(t), line=lastLine(ok(install(plain)));
  assert.match(line,/^installer-run: \S+Z files-created=87 written-as-new=0 overwritten=0$/);
  const own=kept(t);
  const keptLine=lastLine(ok(install(own,'--keep-authority','docs/rules')));
  assert.match(keptLine,/^installer-components: claude,dashboard authority=kept:docs\/rules installer-run: \S+Z files-created=\d+ written-as-new=0 overwritten=0$/);
  assert.ok(accepts.test(keptLine));
  assert.equal(ok(install(project(t),'--only','authority','--dry-run')).includes('installer-components:'),false);
});
test('the record is read as a union, an old line counts for what it installed, and prose is ignored',t=>{
  const r=project(t);
  record(r,legacy);
  // An install from before the dashboard existed: only its files tell.
  write(r,'CLAUDE.md','**Live dashboard.**');write(r,'.claude/skills/orchestrator/SKILL.md','- Live dashboard, when the');
  const dashboard=recordedMessage('- '+legacy,'dashboard');
  assert.match(states(r).dashboard.state,/^not installed$/);
  assert.match(states(r).authority.state,/^installed$/);
  ok(install(r,'--only','dashboard','--dry-run'));
  write(r,'scripts/dashboard/collect.mjs','x');
  refused(r,['--only','dashboard'],dashboard,1);
  fs.rmSync(path.join(r,'scripts'),{recursive:true});
  // Two runs of one part each make both recorded.
  record(r,components('authority'),components('claude'));
  assert.equal(states(r).dashboard.state,'not installed');
  refused(r,['--only','authority'],recordedMessage('- '+components('authority'),'authority'),1);
  refused(r,['--only','claude'],recordedMessage('- '+components('claude'),'claude'),1);
  // Prose that mentions the word is not a record; a damaged record is not read past.
  write(r,log,'The installer-components: line is written by the installer.\n- installer-components: dashboard was chosen\n');
  assert.equal(states(r).authority.state,'not installed');
  const damaged='- installer-components: Claude '+legacy;
  write(r,log,damaged+'\n');
  refused(r,['--only','authority'],'the record line in '+log+' is damaged. Restore it as the installer printed it, then run again:\n  '+damaged);
  write(r,log,components('authority')+'\n');
  ok(install(r,'--only','claude','--dry-run'));
});
test('a recorded part is refused, also in a dry run, with the way to add another part',t=>{
  const r=project(t), line='- '+lastLine(ok(install(r)));
  record(r,line.slice(2));
  const all=recordedMessage(line,'authority, claude, dashboard');
  refused(r,[],all,1);
  refused(r,['--dry-run'],all,1);
  refused(r,['--only','claude,dashboard'],recordedMessage(line,'claude, dashboard'),1);
  commit(r,'setup');
  ok(install(r,'--force'));
});
test('kept and kit rules documents are never switched, with or without --force',t=>{
  const r=keptInstalled(t);
  commit(r,'setup');
  const line=read(r,log).split('\n').find(l=>l.includes('installer-run:'));
  const mine='this project keeps its rules documents in docs/rules; "authority" would install the kit\'s. Use --only claude,dashboard (add --force to overwrite).\n  '+line;
  for(const force of [[],['--force']]){
    refused(r,force,mine,1);
    refused(r,['--only','authority',...force],mine,1);
    refused(r,['--keep-authority','docs/other',...force],'this project keeps its rules documents in docs/rules; the installer never changes to another folder (docs/other).\n  '+line,1);
  }
  refused(r,['--only','claude'],recordedMessage(line,'claude'),1);
  ok(install(r,'--only','claude','--force'));
  git(r,'checkout','--','.');
  ok(install(r,'--only','claude','--force','--keep-authority','docs/rules'));

  const k=fixture(t);
  write(k,'docs/rules/PRD.md','# Mine\n');
  commit(k,'setup');
  const kitLine=read(k,log).split('\n').find(l=>l.includes('installer-run:'));
  for(const force of [[],['--force']])refused(k,['--keep-authority','docs/rules',...force],
    'the kit\'s rules documents are installed in this project; the installer never changes to kept documents (docs/rules).\n  '+kitLine,1);
  ok(install(k,'--force'));
});
test('a kept folder on record is reused without naming it again',t=>{
  const r=kept(t);
  record(r,ok(install(r,'--only','claude','--keep-authority','docs/rules')));
  const before=bytes(r), out=ok(install(r,'--only','dashboard'));
  assert.match(lastLine(out),/^installer-components: dashboard authority=kept:docs\/rules installer-run: /);
  const after=bytes(r);
  assert.deepEqual(Object.keys(after).filter(p=>!(p in before)),partFiles('dashboard'));
  for(const p of Object.keys(before))if(p!==recordFile)assert.equal(after[p],before[p],p);
  assert.equal(has(r,'docs/authority'),false);
});
test('the list of parts shows what each holds, needs and what an older install lacks',t=>{
  const r=project(t), out=ok(install(r,'--list-components'));
  for(const [id,title] of [['authority','Rules documents'],['claude','Claude Code kit'],['dashboard','Live dashboard'],['codex','Codex']]){
    assert.ok(out.includes(id+' - '+title),title);
  }
  assert.match(out,/^  needs: claude$/m);
  assert.match(out,/^  needs: authority, or your own rules documents \(--keep-authority <folder>\)$/m);
  for(const s of Object.values(states(r)))assert.equal(s.state,'not installed');
  assert.deepEqual(bytes(r),{});
  const full=fixture(t);
  assert.deepEqual(Object.fromEntries(Object.entries(states(full)).map(([id,s])=>[id,s.state])),
    {authority:'installed',claude:'installed',dashboard:'installed',codex:'not installed'});
  const guard='.claude/hooks/guard-bash.mjs';
  write(full,guard,read(full,guard).replaceAll('export const strictGit','const strictGit'));
  assert.deepEqual(states(full).claude,{lacks:[guard+' export const strictGit'],
    state:'installed, but older than this kit: update '+guard+' first (install.mjs --show <file>; see CODEX_SETUP.md)'});
  assert.equal(states(full).codex.state,'not installed');
});
test('the dashboard is not added beside a Claude Code kit without its instructions',t=>{
  const r=project(t);
  record(r,ok(install(r,'--skip','dashboard')));
  const law=read(r,'CLAUDE.md');
  write(r,'CLAUDE.md',law.replace('**Live dashboard.**','**Dashboard.**'));
  refused(r,['--only','dashboard'],dashboardMissing);
  write(r,'CLAUDE.md',law);
  ok(install(r,'--only','dashboard'));
});

// ---- --force, .new and .gitignore ----

test('--force refuses uncommitted files and overwrites committed ones',t=>{
  const r=project(t);
  record(r,ok(install(r)));
  commit(r,'setup');
  const file='docs/follow_ups.md', other='.claude/settings.json', template=read(r,file);
  const message=list=>'--force would overwrite files with uncommitted changes: '+list+'. Commit them first, so the old text stays in git.';
  write(r,file,'filled\n');write(r,other,'{}\n');
  refused(r,['--force'],message(other+', '+file));
  refused(r,['--force','--dry-run'],message(other+', '+file));
  git(r,'add','--',file);
  refused(r,['--force'],message(other+', '+file));
  commit(r,'filled');
  git(r,'rm','-q','--cached','--',other);git(r,'commit','-qm','untracked');
  refused(r,['--force'],message(other));
  write(r,'.gitignore',read(r,'.gitignore')+'.claude/settings.json\n');
  git(r,'commit','-qam','ignored');
  refused(r,['--force'],message(other));
  git(r,'add','-f','--',other);git(r,'commit','-qm','tracked');
  // A file git was told not to look at hides its changes from git status.
  write(r,file,'edited again\n');
  git(r,'update-index','--assume-unchanged','--',file);
  refused(r,['--force'],message(file));
  git(r,'update-index','--no-assume-unchanged','--',file);
  git(r,'update-index','--skip-worktree','--',file);
  refused(r,['--force'],message(file));
  git(r,'update-index','--no-skip-worktree','--',file);
  git(r,'commit','-qam','edited');
  // An uncommitted file the run does not overwrite is not in the way.
  write(r,'notes.txt','mine');
  ok(install(r,'--force'));
  assert.equal(read(r,file),template);
  assert.equal(git(r,'show','HEAD:'+file),'edited again');
  assert.equal(read(r,'notes.txt'),'mine');
});
test('--force looks at the file a link leads to and never writes outside the project',t=>{
  const r=project(t), tools=path.join(r,'tools'), away=path.join(path.dirname(r),'away');
  const lost=list=>'--force would overwrite files with uncommitted changes: '+list+'. Commit them first, so the old text stays in git.';
  const outside=p=>p+' would be written outside the project, because a link is on its path. Remove the link, then run again.';
  write(r,'tools/eng/plan-lint.mjs','mine\n');
  link(tools,path.join(r,'scripts'));
  commit(r,'a linked folder');
  write(r,'tools/eng/plan-lint.mjs','not committed\n');
  refused(r,['--force'],lost('scripts/eng/plan-lint.mjs'));
  commit(r,'committed');
  ok(install(r,'--force'));
  assert.ok(raw(r,'tools/eng/plan-lint.mjs').equals(raw(kit,'root/scripts/eng/plan-lint.mjs')));
  fs.unlinkSync(path.join(r,'scripts'));
  write(away,'eng/plan-lint.mjs','elsewhere\n');
  link(away,path.join(r,'scripts'));
  commit(r,'linked away');
  refused(r,['--force'],outside('scripts/dashboard/README.md'));
  refused(r,['--only','authority,claude'],outside('scripts/eng/closeout-guard.mjs'));
  assert.deepEqual(Object.keys(bytes(away)),['eng/plan-lint.mjs']);
  assert.equal(read(away,'eng/plan-lint.mjs'),'elsewhere\n');
  fs.unlinkSync(path.join(r,'scripts'));
  // A second name of the same file on the disk keeps its text.
  const two=project(t);
  write(two,'AGENTS.md','mine\n');
  fs.linkSync(path.join(two,'AGENTS.md'),path.join(two,'CLAUDE.md'));
  commit(two,'two names');
  ok(install(two,'--force'));
  assert.equal(read(two,'AGENTS.md'),'mine\n');
  assert.ok(raw(two,'CLAUDE.md').equals(raw(kit,'root/CLAUDE.template.md')));
  if(noFileLinks(t))return; // the folder links above are junctions
  const one=project(t);
  write(one,'AGENTS.md','mine\n');
  fs.symlinkSync('AGENTS.md',path.join(one,'CLAUDE.md'));
  commit(one,'a linked file');
  write(one,'AGENTS.md','not committed\n');
  refused(one,['--force'],lost('CLAUDE.md'));
  commit(one,'committed');
  ok(install(one,'--force'));
  assert.ok(raw(one,'AGENTS.md').equals(raw(kit,'root/CLAUDE.template.md')));
  assert.equal(fs.readlinkSync(path.join(one,'CLAUDE.md')),'AGENTS.md');
  // What a run without --force creates through a link, too.
  const three=project(t), beyond=path.join(path.dirname(three),'beyond');
  fs.mkdirSync(beyond);
  write(three,'CLAUDE.md','mine\n');
  fs.symlinkSync(path.join(beyond,'new.md'),path.join(three,'CLAUDE.md.new'),'file');
  refused(three,['--only','authority,claude'],outside('CLAUDE.md.new'));
  fs.unlinkSync(path.join(three,'CLAUDE.md.new'));
  fs.symlinkSync(path.join(beyond,'ignore'),path.join(three,'.gitignore'),'file');
  refused(three,['--only','authority,claude'],outside('.gitignore'));
  assert.deepEqual(fs.readdirSync(beyond),[]);
  // The default installation keeps following the owner's links.
  ok(install(three));
  assert.deepEqual(fs.readdirSync(beyond),['ignore']);
});
test('the name of the temporary file is not followed, and a file of the owner there stays',t=>{
  const temporary='.gitignore.engineering-template.tmp', r=project(t), law='docs/rules/PRD.md';
  const inTheWay=(p,file)=>p+' is in the way: the installer writes '+file+' under that name first. Move or delete it, then run again.';
  write(r,temporary,'mine\n');
  refused(r,[],inTheWay(temporary,'.gitignore'));
  fs.unlinkSync(path.join(r,temporary));
  fs.mkdirSync(path.join(r,temporary));
  refused(r,['--only','authority,claude'],inTheWay(temporary,'.gitignore'));
  fs.rmdirSync(path.join(r,temporary));
  ok(install(r));
  const own=kept(t), list='docs/rules/registries/bounds.json'+temporary.slice('.gitignore'.length);
  write(own,list,'mine\n');
  refused(own,keep('docs/rules'),inTheWay(list,'docs/rules/registries/bounds.json'));
  fs.unlinkSync(path.join(own,list));
  if(noFileLinks(t))return;
  const lost=project(t);
  fs.mkdirSync(path.join(lost,'docs'));
  fs.symlinkSync('../'+temporary,path.join(lost,'docs/INDEX.md'),'file');
  refused(lost,[],inTheWay(temporary,'.gitignore'));
  // Also when it is empty and committed, so that --force may write over it.
  const both=project(t);
  fs.mkdirSync(path.join(both,'docs'));
  write(both,temporary,'');
  fs.symlinkSync('../'+temporary,path.join(both,'docs/INDEX.md'),'file');
  commit(both,'links');
  refused(both,['--force'],inTheWay(temporary,'.gitignore'));
  fs.symlinkSync(law,path.join(own,temporary),'file');
  const text=sha(raw(own,law));
  refused(own,keep('docs/rules'),inTheWay(temporary,'.gitignore'));
  assert.equal(sha(raw(own,law)),text);
});
test('two names that lead to one place lose no text, and a link may lead to a folder this run makes',t=>{
  const r=project(t);
  fs.mkdirSync(path.join(r,'notes'));fs.mkdirSync(path.join(r,'docs'));
  link(path.join(r,'notes'),path.join(r,'docs/plans'));link(path.join(r,'notes'),path.join(r,'docs/epics'));
  const out=ok(install(r));
  assert.match(lastLine(out),/files-created=86 written-as-new=1 overwritten=0$/);
  assert.match(out,/docs\/plans\/README\.md\.new  \(existing docs\/plans\/README\.md kept\)/);
  const of=p=>raw(kit,'root/docs/'+p+'/README.md');
  assert.ok(raw(r,'notes/README.md').equals(of('epics')));
  assert.ok(raw(r,'notes/README.md.new').equals(of('plans')));
  // A dry run reports the same.
  const dry=project(t);
  fs.mkdirSync(path.join(dry,'notes'));fs.mkdirSync(path.join(dry,'docs'));
  link(path.join(dry,'notes'),path.join(dry,'docs/plans'));link(path.join(dry,'notes'),path.join(dry,'docs/epics'));
  const said=ok(install(dry,'--dry-run'));
  assert.match(said,/^install: 86 created, 0 skipped-existing, 1 written-as-\.new,/m);
  assert.match(said,/docs\/plans\/README\.md\.new  \(existing docs\/plans\/README\.md kept\)/);
  if(noFileLinks(t))return;
  // Where letter case does not count, two spellings are one file; where it counts, they are two.
  const spelled=project(t), oneCase=windows||process.platform==='darwin';
  fs.mkdirSync(path.join(spelled,'docs'));
  fs.symlinkSync('../claude.md',path.join(spelled,'docs/INDEX.md'),'file');
  assert.match(lastLine(ok(install(spelled))),oneCase?/files-created=86 written-as-new=1 /:/files-created=87 written-as-new=0 /);
  assert.ok(raw(spelled,'CLAUDE.md').equals(raw(kit,'root/CLAUDE.template.md')));
  assert.ok(raw(spelled,oneCase?'docs/INDEX.md.new':'claude.md').equals(raw(kit,'root/docs/INDEX.md')));
  const two=project(t);
  fs.symlinkSync('docs/ignore',path.join(two,'.gitignore'),'file');
  fs.symlinkSync('docs',path.join(two,'scripts'),'dir');
  ok(install(two));
  assert.match(read(two,'docs/ignore'),/engineering_template\/$/m);
  assert.ok(has(two,'docs/eng/plan-lint.mjs'));
  // The same through ".." and with "/" at the end of a folder's name.
  const six=project(t);
  fs.symlinkSync('docs/plans/../ignore',path.join(six,'.gitignore'),'file');
  fs.mkdirSync(path.join(six,'scripts/dashboard'),{recursive:true});
  fs.symlinkSync('../../docs/plans/',path.join(six,'scripts/dashboard/README.md'),'dir');
  assert.match(lastLine(ok(install(six))),/ written-as-new=1 /);
  assert.match(read(six,'docs/ignore'),/engineering_template\/$/m);
  const seven=project(t);
  fs.symlinkSync('docs/',path.join(seven,'scripts'),'dir');
  fs.symlinkSync('.',path.join(seven,'l'),'dir');
  fs.symlinkSync('l/docs/plans/ignore',path.join(seven,'.gitignore'),'file');
  ok(install(seven));
  assert.ok(has(seven,'docs/eng/plan-lint.mjs'));
  assert.match(read(seven,'docs/plans/ignore'),/engineering_template\/$/m);
  // ".." behind a link: Windows takes it out of the text first, so there the two readings differ and the link is refused.
  const eight=project(t);
  fs.mkdirSync(path.join(eight,'docs/sub'),{recursive:true});
  fs.symlinkSync(path.join('docs','sub'),path.join(eight,'l'),'dir');
  fs.symlinkSync(path.join('l')+path.sep+'..'+path.sep+path.join('plans','ignore'),path.join(eight,'.gitignore'),'file');
  if(windows)refused(eight,[],'.gitignore is a link that cannot be followed. Remove or repair it, then run again.');
  else{ok(install(eight));assert.match(read(eight,'docs/plans/ignore'),/engineering_template\/$/m)}
  const three=project(t);
  fs.mkdirSync(path.join(three,'.claude'));
  fs.symlinkSync(path.join('..','docs','settings'),path.join(three,'.claude/settings.json'),'file');
  ok(install(three));
  assert.ok(raw(three,'docs/settings').equals(raw(kit,'root/dot-claude/settings.template.json')));
  // A folder this run made earlier stands at the name of the file: the file goes beside it, as with any other folder.
  const five=project(t);
  fs.mkdirSync(path.join(five,'.claude'));
  fs.symlinkSync(path.join('..','docs'),path.join(five,'.claude/settings.json'),'dir');
  assert.match(lastLine(ok(install(five))),/ written-as-new=1 /);
  assert.ok(raw(five,'.claude/settings.json.new').equals(raw(kit,'root/dot-claude/settings.template.json')));
  // One name for a file and a folder of the kit cannot work, whichever comes first.
  for(const [p,to,named] of [['CLAUDE.md','docs','docs/INDEX.md'],['.gitignore','docs','.gitignore']]){
    const four=project(t);
    fs.mkdirSync(path.dirname(path.join(four,p)),{recursive:true});
    fs.symlinkSync(to,path.join(four,p),'file');
    refused(four,[],named+' cannot be written: a link makes one name both a file and a folder of the kit. Remove the link, then run again.');
  }
});
test('a link is followed the way the system follows it',t=>{
  const r=project(t), away=path.join(path.dirname(r),'away'), law='docs/rules/PRD.md';
  if(windows)return t.diagnostic('NOT RUN: Windows takes ".." out of a link before it follows the folder before it');
  const lost='--force would overwrite files with uncommitted changes: CLAUDE.md. Commit them first, so the old text stays in git.';
  const outside=p=>p+' would be written outside the project, because a link is on its path. Remove the link, then run again.';
  fs.mkdirSync(path.join(r,'x/y'),{recursive:true});fs.mkdirSync(path.join(away,'sub'),{recursive:true});
  fs.symlinkSync('x/y',path.join(r,'l'));fs.symlinkSync('l/../t.md',path.join(r,'CLAUDE.md'));
  write(r,'t.md','decoy\n');write(r,'x/t.md','mine\n');
  commit(r,'links');
  write(r,'x/t.md','not committed\n');
  refused(r,['--force'],lost);
  commit(r,'committed');
  ok(install(r,'--force'));
  assert.equal(read(r,'t.md'),'decoy\n');
  assert.ok(raw(r,'x/t.md').equals(raw(kit,'root/CLAUDE.template.md')));
  // Behind a link that leaves the project.
  fs.unlinkSync(path.join(r,'l'));fs.symlinkSync(path.join(away,'sub'),path.join(r,'l'));
  write(away,'t.md','elsewhere\n');
  commit(r,'away');
  refused(r,['--force'],outside('CLAUDE.md'));
  assert.equal(read(away,'t.md'),'elsewhere\n');
  const two=project(t), decoy=()=>write(two,'ig','decoy\n');
  fs.mkdirSync(path.join(two,'x/y'),{recursive:true});decoy();
  fs.symlinkSync('x/y',path.join(two,'l'));fs.symlinkSync('l/../ig',path.join(two,'.gitignore'));
  write(two,'x/ig','real\n');
  ok(install(two));
  assert.equal(read(two,'ig'),'decoy\n');
  assert.match(read(two,'x/ig'),/^real\n[^]*engineering_template\/\n$/);
  const fresh=project(t); // the same with a file that does not exist yet
  fs.mkdirSync(path.join(fresh,'x/y'),{recursive:true});
  fs.symlinkSync('x/y',path.join(fresh,'l'));fs.symlinkSync('l/../ig',path.join(fresh,'.gitignore'));
  ok(install(fresh));
  assert.deepEqual([has(fresh,'x/ig'),has(fresh,'ig')],[true,false]);
  if(process.platform==='linux'){ // only Linux stores a name that is not UTF-8
    const odd=project(t), folder=Buffer.concat([Buffer.from(odd+'/d'),Buffer.from([0xff])]);
    fs.mkdirSync(folder);fs.symlinkSync(folder,path.join(odd,'scripts'));
    const no=install(odd,'--only','authority,claude');
    assert.deepEqual([no.stderr,no.status,has(odd,'CLAUDE.md')],['install: scripts/eng/closeout-guard.mjs is a link that cannot be followed. Remove or repair it, then run again.\n',2,false]);
  }
  // Into the kept folder.
  const own=kept(t), text=sha(raw(own,law));
  fs.symlinkSync('docs/rules/legal',path.join(own,'l'));fs.symlinkSync('l/../PRD.md',path.join(own,'CLAUDE.md'));
  write(own,'PRD.md','decoy\n');
  commit(own,'links');
  refused(own,[...keep('docs/rules'),'--force'],'CLAUDE.md would be written into docs/rules, where the rules documents stay as they are, because a link is on its path. Remove the link, then run again.');
  assert.equal(sha(raw(own,law)),text);
});
test('--force looks inside a repository within the project',t=>{
  const r=project(t), inner=path.join(r,'.claude'), message='--force would overwrite files with uncommitted changes: .claude/settings.json. Commit them first, so the old text stays in git.';
  write(r,'.claude/settings.json','{}\n');
  git(inner,'init','-q','-b','trunk');
  for(const [k,v] of [['user.name','Fixture'],['user.email','test@example.invalid']])git(inner,'config',k,v);
  refused(r,['--force'],message);
  commit(inner,'inner');commit(r,'outer');
  write(r,'.claude/settings.json','{"mine":1}\n');
  refused(r,['--force'],message);
  refused(r,['--only','authority,claude','--force'],message);
  commit(inner,'inner again');
  ok(install(r,'--force'));
  assert.ok(raw(r,'.claude/settings.json').equals(raw(kit,'root/dot-claude/settings.template.json')));
});
test('git variables in the environment do not lead the checks to another repository',t=>{
  const r=project(t), other=project(t);
  for(const x of [r,other])write(x,'CLAUDE.md','not committed\n');
  commit(other,'committed only here');
  const env={...process.env,GIT_DIR:path.join(other,'.git'),GIT_WORK_TREE:other,GIT_INDEX_FILE:path.join(other,'.git','index')};
  const res=spawnSync(process.execPath,[path.join(kit,'install.mjs'),'--force'],{cwd:r,env,encoding:'utf8',windowsHide:true});
  assert.equal(res.stderr.trim(),'install: --force would overwrite files with uncommitted changes: CLAUDE.md. Commit them first, so the old text stays in git.');
  assert.equal(read(r,'CLAUDE.md'),'not committed\n');
});
test('a file where a folder must be, or a folder where a file must be, is found before the first write',t=>{
  const inTheWay=(p,is,needs)=>p+' is a '+is+', and the kit needs a '+needs+' there. Move or rename it, then run again.';
  const r=project(t);
  write(r,'docs','mine\n');
  refused(r,[],inTheWay('docs','file','folder'));
  refused(r,['--dry-run'],inTheWay('docs','file','folder'));
  fs.unlinkSync(path.join(r,'docs'));
  fs.mkdirSync(path.join(r,'docs/INDEX.md'),{recursive:true});
  refused(r,['--force'],inTheWay('docs/INDEX.md','folder','file'));
  fs.rmdirSync(path.join(r,'docs/INDEX.md'));
  link(path.join(r,'gone'),path.join(r,'scripts'));
  refused(r,[],'scripts is a link to something that does not exist. Remove the link, then run again.');
  fs.unlinkSync(path.join(r,'scripts'));
  fs.mkdirSync(path.join(r,'.gitignore'));
  refused(r,[],inTheWay('.gitignore','folder','file'));
  fs.rmdirSync(path.join(r,'.gitignore'));
  if(!noFileLinks(t)){
    const no=p=>p+' is a link that cannot be followed. Remove or repair it, then run again.';
    write(r,'note.txt','mine\n');
    // More links in a row than a system follows (Linux stops at 40, Windows at 63).
    for(let n=0;n<70;n++)fs.symlinkSync(n?'chain-'+(n-1):'note.txt',path.join(r,'chain-'+n),'file');
    fs.symlinkSync('chain-69',path.join(r,'CLAUDE.md'),'file');
    refused(r,['--force'],no('CLAUDE.md'));
    for(const p of ['CLAUDE.md',...Array.from({length:70},(_,n)=>'chain-'+n)])fs.unlinkSync(path.join(r,p));
    for(const p of ['CLAUDE.md','.gitignore'])for(const to of [p,'no-folder/x','note.txt/','note.txt/.','note.txt/x','note.txt/..','new-name/']){
      if(windows&&/^note\.txt\/\.{0,2}$/.test(to)){t.diagnostic('NOT RUN: '+to+': Windows takes the end of such a text away and finds the file');continue}
      fs.symlinkSync(to,path.join(r,p),'file');
      refused(r,[],no(p));
      fs.unlinkSync(path.join(r,p));
    }
  }
  ok(install(r));
  const own=kept(t,{folder:'rules'});
  write(own,'docs','mine\n');
  refused(own,['--keep-authority','rules'],inTheWay('docs','file','folder'));
  fs.unlinkSync(path.join(own,'docs'));
  ok(install(own,'--keep-authority','rules'));
});
test('--force on one part leaves every other file as it is',t=>{
  const r=project(t);
  record(r,ok(install(r)));
  for(const p of ['CLAUDE.md','docs/authority/glossary.md','scripts/dashboard/README.md','scripts/eng/plan-lint.mjs'])write(r,p,read(r,p)+'changed\n');
  commit(r,'changed');
  write(r,'CLAUDE.md',read(r,'CLAUDE.md')+'and not committed\n');
  const before=bytes(r), out=ok(install(r,'--only','dashboard','--force'));
  assert.match(lastLine(out),/ overwritten=1$/);
  const after=bytes(r);
  for(const p of Object.keys(before))if(p!=='scripts/dashboard/README.md')assert.equal(after[p],before[p],p);
  assert.notEqual(after['scripts/dashboard/README.md'],before['scripts/dashboard/README.md']);
  assert.deepEqual(Object.keys(after),Object.keys(before));
});
test('an existing .new with other content is never overwritten',t=>{
  const r=project(t);
  write(r,'CLAUDE.md','mine\n');write(r,'CLAUDE.md.new','half merged\n');
  const message='CLAUDE.md.new already exists with other content. Merge or delete it, then run again.';
  refused(r,[],message);
  refused(r,['--dry-run'],message);
  fs.unlinkSync(path.join(r,'CLAUDE.md.new'));
  const out=ok(install(r)), sidecar=read(r,'CLAUDE.md.new');
  assert.match(lastLine(out),/ written-as-new=1 /);
  assert.equal(read(r,'CLAUDE.md'),'mine\n');
  assert.match(lastLine(ok(install(r))),/ files-created=0 written-as-new=1 /);
  assert.equal(read(r,'CLAUDE.md.new'),sidecar);
});
test('the new .gitignore lines are added without changing the rest of the file',t=>{
  const r=project(t), own=Buffer.from('# caf\xe9\r\nnode_modules/\r\ndist','latin1');
  fs.writeFileSync(path.join(r,'.gitignore'),own);
  assert.match(lastLine(ok(install(r,'--only','authority'))),/^installer-components: authority /);
  assert.ok(raw(r,'.gitignore').equals(own),'the rules documents add no line');
  record(r,components('authority'));
  ok(install(r,'--only','claude'));
  assert.equal(raw(r,'.gitignore').toString('latin1'),own.toString('latin1')+'\n.claude/settings.local.json\n.project-map/\n.proposed/\nengineering_template/\n');
  // A second name of the file on the disk keeps showing the same text, and the file keeps its mode, as before this kit.
  const two=project(t);
  write(two,'ignore','dist\n');fs.chmodSync(path.join(two,'ignore'),0o600);
  fs.linkSync(path.join(two,'ignore'),path.join(two,'.gitignore'));
  ok(install(two));
  assert.ok(raw(two,'ignore').equals(raw(two,'.gitignore')));
  const one=project(t);
  write(one,'.gitignore','dist\n');fs.chmodSync(path.join(one,'.gitignore'),0o600);
  const mode=fs.statSync(path.join(one,'.gitignore')).mode;
  ok(install(one));
  assert.equal(fs.statSync(path.join(one,'.gitignore')).mode,mode);
  if(noFileLinks(t))return;
  const linked=project(t);
  fs.symlinkSync('ignore-rules',path.join(linked,'.gitignore'),'file');
  ok(install(linked));
  assert.equal(fs.readlinkSync(path.join(linked,'.gitignore')),'ignore-rules');
  assert.match(read(linked,'ignore-rules'),/^engineering_template\/$/m);
});

// ---- Keeping the owner's rules documents: the folder and the map ----

const keep=folder=>['--keep-authority',folder];
const mapProblem=(text,folder='docs/rules')=>folder+'/'+mapFile+': '+text;
const nameRule=folder=>'the folder name "'+folder+'" is not allowed: use only ASCII letters, digits, ".", "_" and "-", and no "." at the start or end of a name. Rename the folder, then run again.';
const link=(target,at)=>fs.symlinkSync(target,at,'junction');
// Windows makes a link to a file only for an administrator or in developer mode. Without that right these parts are left
// out, and the case says so in its output.
const fileLinks=(()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'link-probe-'));
  try{fs.symlinkSync('x',path.join(dir,'y'),'file');return true}catch(e){if(!windows)throw e;return false}finally{fs.rmSync(dir,{recursive:true,force:true})}
})();
const noFileLinks=t=>{if(!fileLinks)t.diagnostic('NOT RUN: this account may not make links to files');return !fileLinks};

test('a kept folder that is outside, missing, ignored or behind a link is refused',t=>{
  const r=kept(t);
  const outside='The rules documents must be inside the project folder, so that the checks, CI and every agent can read them. Copy or move them into the project (for example docs/rules/) and run again.';
  const beside=path.join(path.dirname(r),'beside');
  fs.mkdirSync(beside);
  for(const f of ['../beside','docs/../../beside',beside,'../none',os.tmpdir()])refused(r,keep(f),outside);
  refused(r,keep('docs/none'),'"docs/none" is not a folder in this project. Name the folder that holds your rules documents.');
  refused(r,keep('docs/rules/PRD.md'),'"docs/rules/PRD.md" is not a folder in this project. Name the folder that holds your rules documents.');
  refused(r,['--keep-authority'],'--keep-authority needs the folder that holds your rules documents. '+usage);
  link(path.join(r,'docs/rules'),path.join(r,'docs/linked'));
  link(beside,path.join(r,'docs/away'));
  refused(r,keep('docs/linked'),'"docs/linked" is a link or lies behind one. Name the folder itself.');
  refused(r,keep('docs/away'),'"docs/away" is a link or lies behind one. Name the folder itself.');
  write(r,'.gitignore','docs/rules/\n');
  refused(r,keep('docs/rules'),'git ignores docs/rules, so its documents would never reach the repository. Remove that ignore rule, then run again.');
  write(r,'.gitignore','*.bak\n');
  fs.unlinkSync(path.join(r,'docs/linked'));fs.unlinkSync(path.join(r,'docs/away'));
  // A folder the kit writes that is a link into the kept folder.
  link(path.join(r,'docs/rules'),path.join(r,'docs/templates'));
  const into=p=>p+' would be written into docs/rules, where the rules documents stay as they are, because a link is on its path. Remove the link, then run again.';
  refused(r,keep('docs/rules'),into('docs/templates/builder_brief.md'));
  commit(r,'linked');
  refused(r,[...keep('docs/rules'),'--force'],into('docs/templates/builder_brief.md'));
  fs.unlinkSync(path.join(r,'docs/templates'));
  // The constitution under a second name.
  fs.linkSync(path.join(r,'docs/rules/PRD.md'),path.join(r,'CLAUDE.md'));
  commit(r,'a second name');
  const law=sha(raw(r,'docs/rules/PRD.md'));
  ok(install(r,...keep('docs/rules'),'--force'));
  assert.equal(sha(raw(r,'docs/rules/PRD.md')),law);
  assert.notEqual(sha(raw(r,'CLAUDE.md')),law);
});
test('a kept folder that overlaps a folder the kit writes is refused',t=>{
  const r=kept(t);
  const also=(folder,what)=>folder+' is also where the kit writes '+what+'; keep the rules documents in their own folder (for example docs/rules) and run again.';
  refused(r,keep('docs'),also('docs','its plans and records'));
  write(r,'SCRIPTS/rules/PRD.md','law\n');
  refused(r,keep('SCRIPTS/rules'),also('SCRIPTS/rules','scripts'));
  fs.rmSync(path.join(r,'SCRIPTS'),{recursive:true});
  refused(r,keep('.'),also('The project folder','all its files'));
  const all=data().components.filter(c=>c.id!=='authority').flatMap(c=>c.writesFolders);
  for(const f of ['docs/plans','docs/epics','docs/gate-reports','docs/handoff','docs/archive','docs/templates','docs/operations','docs/implementation',
    '.claude','.github','scripts','scripts/dashboard','.project-map','.codex','.agents'])assert.ok(all.includes(f),f+' is a folder some part writes');
  for(const f of all)for(const folder of [f,f+'/rules']){
    fs.mkdirSync(path.join(r,folder),{recursive:true});
    refused(r,keep(folder),also(folder,folder==='scripts/dashboard'||folder==='scripts/dashboard/rules'?'scripts':f));
  }
  fs.mkdirSync(path.join(r,'engineering_template'));
  refused(r,keep('engineering_template'),'engineering_template holds the kit itself; keep the rules documents in their own folder (for example docs/rules) and run again.');
  refused(r,keep('docs/gate-reports/authority-setup'),also('docs/gate-reports/authority-setup','docs/gate-reports'),2,(r,...args)=>{
    fs.mkdirSync(path.join(r,'docs/gate-reports/authority-setup'),{recursive:true});return install(r,...args)});
  // The part that is not chosen counts too, and the kit's own rules folder is the owner's to keep.
  refused(r,['--only','claude',...keep('.codex')],also('.codex','.codex'));
  ok(install(r,...keep('docs/rules')));
  const own=kept(t,{folder:'docs/authority'});
  ok(install(own,...keep('docs/authority')));
});
test('folder names and document names follow their rules',t=>{
  const r=kept(t);
  for(const f of ['docs/my rules','docs/r\u00e8gles','docs/`rules`','docs/.rules','docs/rules+more']){
    fs.mkdirSync(path.join(r,f),{recursive:true});
    refused(r,keep(f),nameRule(f));
  }
  if(!windows)for(const f of ['docs/a"b','docs/rules.']){
    fs.mkdirSync(path.join(r,f),{recursive:true});
    refused(r,keep(f),f.endsWith('.')?'unsafe path "docs/rules." (the kept folder)':nameRule(f));
  }
  const map=readMap(r), first=text=>mapProblem('the document name '+JSON.stringify(text)+' is not allowed: no `, |, ", <, >, *, ? and no dot at the start of the name of a document with a role. Rename the file, then run again.');
  for(const name of ['a`b.md','a|b.md','a"b.md','a<b.md','a>b.md','a*b.md','a?b.md']){
    writeMap(r,{...map,documents:[{...map.documents[0],path:name},...map.documents.slice(1)]});
    refused(r,keep('docs/rules'),first(name));
  }
  writeMap(r,{...map,documents:[{...map.documents[0],path:'.PRD.md'},...map.documents.slice(1)]});
  refused(r,keep('docs/rules'),first('.PRD.md'));
  writeMap(r,map);
  ok(install(r,...keep('docs/rules')));
  JSON.parse(read(r,'.claude/settings.json'));
});
test('the kept folder is stored as it is spelled on disk',t=>{
  const r=kept(t);
  if(windows){
    for(const f of ['DOCS\\Rules','docs\\rules\\','./docs/RULES'])
      assert.match(lastLine(ok(install(r,'--only','claude','--keep-authority',f,'--force','--dry-run')))+ok(install(r,'--show','.claude/settings.json','--keep-authority',f)),/"ENG_AUTHORITY_DIR": "docs\/rules"/,f);
    // The 8.3 spelling Windows gives the folder; where a volume has none, this is the long spelling again.
    const short=spawnSync('cmd.exe',['/d','/c','for %I in ("'+path.join(r,'docs\\rules')+'") do @echo %~sI'],{cwd:r,encoding:'utf8',windowsVerbatimArguments:true}).stdout.trim();
    assert.equal(fs.realpathSync.native(short),fs.realpathSync.native(path.join(r,'docs/rules')),'cmd printed: '+short);
    assert.match(ok(install(r,'--show','.claude/settings.json','--keep-authority',short)),/"ENG_AUTHORITY_DIR": "docs\/rules"/,short);
  }else{
    refused(r,keep('DOCS/Rules'),'"DOCS/Rules" is not a folder in this project. Name the folder that holds your rules documents.');
    refused(r,keep('docs\\rules'),'unsafe path "docs\\\\rules" (the kept folder)');
  }
  // The project under another name for its parent folder, which is how an 8.3 or a linked path arrives.
  const alias=path.join(path.dirname(path.dirname(r)),path.basename(path.dirname(r))+'-alias');
  fs.symlinkSync(path.dirname(r),alias,'junction');
  t.after(()=>fs.unlinkSync(alias));
  for(const f of ['docs/rules/','./docs/rules','docs/plans/../rules',path.join(r,'docs/rules'),path.join(alias,path.basename(r),'docs/rules')])
    assert.match(ok(install(r,'--show','.claude/settings.json','--keep-authority',f)),/"ENG_AUTHORITY_DIR": "docs\/rules"/,f);
});
test('the map is checked before anything is written',t=>{
  const r=kept(t), map=readMap(r), good=JSON.stringify(map);
  const file=docs=>({...map,documents:docs});
  const without=p=>({...map,documents:map.documents.filter(d=>d.path!==p),order:map.order.filter(x=>x!==p)});
  const change=(p,v)=>({...map,documents:map.documents.map(d=>d.path===p?{...d,...v}:d)});
  const approval=v=>({...map,approvals:[{...map.approvals[0],...v}]});
  const try1=(value,message)=>{
    if(value===null)fs.unlinkSync(path.join(r,'docs/rules',mapFile));
    else write(r,'docs/rules/'+mapFile,typeof value==='string'?value:JSON.stringify(value));
    refused(r,keep('docs/rules'),message);
  };
  try1(null,'docs/rules/'+mapFile+' does not exist. Write it with the owner first (AI_SETUP_GUIDE.md, phase 3).');
  write(r,'docs/rules/'+mapFile,'{ broken');
  const broken=install(r,...keep('docs/rules'));
  assert.match(broken.stderr,/^install: docs\/rules\/authority_map\.json: it is not valid JSON: /);
  assert.equal(broken.status,2);
  for(const [value,text] of [
    [[],'it must be an object with "schema": 1, "folder", "order", "documents" and "approvals"'],
    [{...map,schema:2},'it must be an object with "schema": 1, "folder", "order", "documents" and "approvals"'],
    [{...map,folder:'docs/other'},'its folder is "docs/other", but it is in docs/rules'],
    [change('PRD.md',{role:'other'}),'exactly one document needs the role constitution, found 0'],
    [change('ARCHITECTURE.md',{role:'constitution'}),'exactly one document needs the role constitution, found 2'],
    [change('PRD.md',{role:'boss'}),'PRD.md has the unknown role "boss"'],
    [file([...map.documents,map.documents[0]]),'PRD.md is listed twice'],
    [without('.gitkeep'),'.gitkeep is in the folder but not listed. Give it a role, or list it as "other"'],
    [{...without('.gitkeep'),documents:[...map.documents.filter(d=>d.path!=='.gitkeep'),{path:'gone.md',role:'other',eol:'lf'}],order:[...map.order.filter(p=>p!=='.gitkeep'),'gone.md']},'gone.md is listed but does not exist'],
    [{...map,order:map.order.slice(1)},'"order" must name every document exactly once; PRD.md is missing or repeated'],
    [{...map,order:[...map.order,'PRD.md']},'"order" must name every document exactly once; PRD.md is missing or repeated'],
    [{...map,order:[...map.order,'nope.md']},'"order" names nope.md, which is not a listed document'],
    [change('PRD.md',{eol:'raw'}),'PRD.md must have "eol": "lf"'],
    [change('legal/Terms é, 2026.txt',{role:'architecture'}),'ARCHITECTURE.md and legal/Terms é, 2026.txt both have the role architecture: give one of them the role "other"'],
    [{...map,approvals:[map.approvals[0],{on:'2026-12-21',by:'Sam Owner'},map.approvals[0]]},'"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents"'],
    [{...map,approvals:[]},'"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents"'],
    [approval({on:'yesterday'}),'"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents"'],
    [approval({words:' '}),'"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents"'],
    [approval({documents:{...map.approvals[0].documents,'PRD.md':'0'.repeat(64)}}),'PRD.md differs from the newest approval. The owner approves the exact text: record its digest with their words'],
    [approval({documents:{...map.approvals[0].documents,'PRD.md':undefined}}),'PRD.md has no digest in the newest approval'],
    [approval({documents:{...map.approvals[0].documents,'invariant_registry.json':undefined}}),'invariant_registry.json has no digest in the newest approval'],
    [approval({by:'Someone Else'}),'invariant_registry.json differs from the newest approval. The owner approves the exact text: record its digest with their words'],
    [without('registries/bounds.json'),'no document has the role bounds: list registries/bounds.json with "added_by_kit": true, and the kit adds it empty'],
    [change('registries/bounds.json',{path:'bounds.json'}),'bounds.json is marked "added_by_kit", but the kit adds the role bounds as registries/bounds.json'],
    [change('PRD.md',{added_by_kit:true}),'PRD.md is marked "added_by_kit", but the kit adds no document with the role constitution'],
  ])try1(value,mapProblem(text+'.'));
  write(r,'docs/rules/'+mapFile,good);
  if(process.platform==='linux'){
    const unlisted=name=>mapProblem(name+' is in the folder but not listed. Give it a role, or list it as "other".');
    fs.symlinkSync('gone',path.join(r,'docs/rules/dangling'));
    refused(r,keep('docs/rules'),unlisted('dangling'));
    fs.unlinkSync(path.join(r,'docs/rules/dangling'));
    fs.writeFileSync(notUtf8(r),'x');
    const no=install(r,...keep('docs/rules')); // refused() cannot read such a name
    assert.deepEqual([no.stderr,no.status,has(r,'CLAUDE.md')],['install: '+unlisted('caf\uFFFD.md')+'\n',2,false]);
    fs.unlinkSync(notUtf8(r));
  }
  write(r,'.gitignore','.gitkeep\n');
  refused(r,keep('docs/rules'),mapProblem('.gitkeep is listed but git ignores it.'));
  write(r,'.gitignore','registries/\n');
  refused(r,keep('docs/rules'),mapProblem('registries/error_codes.json is listed but git ignores it.'));
  write(r,'.gitignore',mapFile+'\n');
  for(const show of [[],['--show','CLAUDE.md']])
    refused(r,[...show,...keep('docs/rules')],mapProblem('git ignores it, so it would never reach the repository. Remove that ignore rule, then run again.'));
  write(r,'.gitignore','\n');
  ok(install(r,...keep('docs/rules')));
});
test('a document with a role is readable text and a rules list has the shape the checks read',t=>{
  const unreadable=(p,role)=>mapProblem(p+' is not a text file an agent can read (role '+role+'). Ask the owner for a text or Markdown version, or list it as "other".');
  for(const [name,body] of [['PRD.docx','words'],['PRD.md',Buffer.from([0x23,0x20,0xe9,0x0a])],['PRD.md',Buffer.from('a\0b')]]){
    const r=kept(t,{digests:false,documents:{[name]:['constitution',body],'x.bin':['other',Buffer.from([0,13,10,1])]}});
    refused(r,keep('docs/rules'),unreadable(name,'constitution'));
    fs.unlinkSync(path.join(r,'docs/rules',name));
    write(r,'docs/rules/LAW.rst','The law\n');
    writeKeptMap(r,'docs/rules',{'LAW.rst':['constitution'],'x.bin':['other']});
    ok(install(r,...keep('docs/rules')));
  }
  const broken=kept(t,{digests:false,documents:{'PRD.md':['constitution','law\n'],'codes.json':['error_codes','{ broken']}});
  const no=install(broken,...keep('docs/rules'));
  assert.match(no.stderr,/^install: docs\/rules\/authority_map\.json: codes\.json is not valid JSON: /);
  assert.equal(no.status,2);
  const list={registry_version:'1.0',status:'signed_off',approved_by:'Sam Owner',approved_on:'2026-12-20',invariants:[]};
  const {status,...lacking}=list;
  for(const body of [lacking,{...list,invariants:{}},[]]){
    const r=kept(t,{digests:false,documents:{'PRD.md':['constitution','law\n'],'rules.json':['invariant_registry',JSON.stringify(body)]}});
    refused(r,keep('docs/rules'),mapProblem('rules.json has the role invariant_registry but not the shape the checks read ("invariants" as a list, "registry_version", "status", "approved_by", "approved_on"). List it as "other", and the kit adds an empty one.'));
    write(r,'docs/rules/rules.json',JSON.stringify(list));
    writeKeptMap(r,'docs/rules',{'PRD.md':['constitution'],'rules.json':['invariant_registry']});
    ok(install(r,...keep('docs/rules')));
  }
});
test('an owner file at the name of an added file is refused, with or without --force',t=>{
  const r=kept(t), taken='docs/rules/registries/bounds.json';
  write(r,taken,'{"mine":1}\n');
  const message=taken+' already exists, and the kit adds its own empty list there. Move or rename your file under your own ruling and list it as "other", or, if it has the kit\'s shape, give it the role bounds without "added_by_kit".';
  refused(r,keep('docs/rules'),message);
  commit(r,'mine');
  refused(r,[...keep('docs/rules'),'--force'],message);
  git(r,'mv',taken,'docs/rules/limits.json');
  writeKeptMap(r,'docs/rules',{...ownDocuments,'limits.json':['other']});
  ok(install(r,...keep('docs/rules')));
  assert.equal(read(r,'docs/rules/limits.json'),'{"mine":1}\n');
});
// A name in the kept folder that is not UTF-8. Only Linux can store one.
const notUtf8=r=>Buffer.concat([Buffer.from(path.join(r,'docs/rules')+'/caf'),Buffer.from([0xe9]),Buffer.from('.md')]);
// Values no stored path may have. Every reader of a stored path gets the same table: the map, the record, the setting.
const unsafe=['..','../x','.git','docs/.git/x','C:/x','C:x','/etc/passwd','//server/share','docs\\rules','docs/rules.','docs/rules ','docs/ru\u0001les',''];
test('the installer refuses every unsafe stored path in the map and the record',t=>{
  const r=kept(t), map=readMap(r);
  link(path.join(r,'docs/rules'),path.join(r,'docs/linked'));
  for(const value of [...unsafe,'docs/linked']){
    writeMap(r,{...map,folder:value});
    refused(r,keep('docs/rules'),mapProblem('unsafe path '+JSON.stringify(value)+' ("folder").'));
  }
  fs.unlinkSync(path.join(r,'docs/linked'));
  fs.mkdirSync(path.join(r,'elsewhere'));write(r,'elsewhere/PRD.md','x');
  link(path.join(r,'elsewhere'),path.join(r,'docs/rules/linked'));
  for(const value of [...unsafe,'linked/PRD.md']){
    writeMap(r,{...map,documents:[{...map.documents[0],path:value},...map.documents.slice(1)]});
    refused(r,keep('docs/rules'),mapProblem('unsafe path '+JSON.stringify(value)+' ("documents").'));
  }
  fs.unlinkSync(path.join(r,'docs/rules/linked'));
  writeMap(r,map);
  link(path.join(r,'docs/rules'),path.join(r,'docs/linked'));
  for(const value of [...unsafe.filter(v=>v&&!/\s/.test(v)),'docs/linked']){
    write(r,log,components('claude',value)+'\n');
    refused(r,['--only','dashboard'],'unsafe path '+JSON.stringify(value)+' (the record line in '+log+')');
  }
  for(const value of ['docs/rules ','']){
    const line=components('claude','X').replace('X',value);
    write(r,log,line+'\n');
    refused(r,['--only','dashboard'],'the record line in '+log+' is damaged. Restore it as the installer printed it, then run again:\n  '+line);
  }
  write(r,log,components('claude','docs/rules')+'\n'+components('dashboard','docs/law')+'\n');
  refused(r,['--only','dashboard'],log+' records two kept folders, docs/rules and docs/law. Restore the record lines as the installer printed them, then run again.');
  fs.unlinkSync(path.join(r,'docs/linked'));
  fs.unlinkSync(path.join(r,log));
  ok(install(r,...keep('docs/rules')));
});

// ---- What the installer writes for kept documents ----

// The search of section 1 over what an installation wrote, outside the kept folder and the programs.
const mentions=(r,folder)=>Object.keys(bytes(r)).filter(p=>!p.startsWith(folder+'/')&&!p.endsWith('.mjs')&&p!==log&&/\.(md|json|ya?ml)$/.test(p))
  .flatMap(p=>read(r,p).split('\n').map((line,i)=>({at:p+':'+(i+1),line})).filter(x=>names.test(x.line)));
function resolves(r,folder,{at,line},documents){
  let left=line;
  for(const d of [...documents].sort((a,b)=>b.length-a.length))left=left.replaceAll(folder+'/'+d,'');
  left=left.replaceAll(new RegExp(folder.replaceAll('.','\\.')+'/(?:registries/)?(?=[`<*\\s]|$)','g'),'');
  assert.doesNotMatch(left,names,at+' names a rules file that is not the owner\'s');
}
test('an installation with kept documents names the owner\'s files everywhere',t=>{
  const documents={...ownDocuments,'plan/Order of work.md':['build_sequence','1. Orders\n'],'words.md':['glossary','Order: a sale\n']};
  const r=kept(t,{documents});
  ok(install(r,...keep('docs/rules')));
  const list=readMap(r).order, law=read(r,'CLAUDE.md'), index=read(r,'docs/INDEX.md');
  const found=mentions(r,'docs/rules');
  assert.ok(found.length>20,'the search still finds the places that name a rules file: '+found.length);
  for(const hit of found)resolves(r,'docs/rules',hit,list);
  // The precedence list follows the approved order; every document is in the index.
  const stack=law.slice(law.indexOf('## Authority Stack'),law.indexOf('**Conflict rule.**'));
  assert.deepEqual([...stack.matchAll(/^(\d+)\. `(docs\/rules\/[^`]+)`/gm)].map(m=>[Number(m[1]),m[2]]),list.map((p,i)=>[i+1,'docs/rules/'+p]));
  assert.match(stack,new RegExp('^'+(list.length+1)+'\\. Implementation specs in `docs/implementation/`','m'));
  assert.match(stack,/`docs\/INDEX\.md` maps every authority and\s+implementation document/);
  for(const p of list)assert.ok(index.includes('| `docs/rules/'+p+'` |'),p+' is in the index');
  for(const [text,where] of [['follows the failure policy in `docs/rules/ARCHITECTURE.md`',law],['Check the constitution (`docs/rules/PRD.md`)',law],
    ['is defined in `docs/rules/invariant_registry.md`',law],['| Authority documents and registries | `docs/rules/` |',law],
    ['<docs/rules/plan/Order of work.md milestone>',read(r,'docs/implementation/README.md')],
    ['Each code from docs/rules/registries/error_codes.json this area emits',read(r,'docs/implementation/README.md')],
    ['are named in `docs/rules/ARCHITECTURE.md`.',index],
    ['<`docs/rules/<file>` §x.y>',read(r,'docs/templates/builder_brief.md')]])assert.ok(where.includes(text),text);
  assert.equal(JSON.parse(read(r,'.claude/settings.json')).env.ENG_AUTHORITY_DIR,'docs/rules');
  assert.equal(JSON.parse(read(project2(t),'.claude/settings.json')).env.ENG_AUTHORITY_DIR,undefined,'a default installation has no such setting');
  assert.equal(has(r,'docs/authority'),false);
  // Programs are copied as they are; they read the setting.
  for(const p of partFiles('claude').filter(p=>p.endsWith('.mjs')))assert.ok(raw(r,p).equals(fs.readFileSync(path.join(kit,'root',p.replace(/^\.claude/,'dot-claude')))),p);
});
const project2=t=>fixture(t,false);
test('no kit text cites a section number of the owner\'s architecture',t=>{
  const r=kept(t);
  ok(install(r,...keep('docs/rules')));
  for(const p of Object.keys(bytes(r)).filter(p=>!p.startsWith('docs/rules/')&&/\.(md|json|yml)$/.test(p)))
    assert.doesNotMatch(read(r,p),/architecture(?:\.md)?`?,? \(?§|ARCHITECTURE\.md`?,? §/i,p);
  assert.match(read(r,'docs/INDEX.md'),/are named in `docs\/rules\/ARCHITECTURE\.md`\.$/m);
  assert.match(read(r,'.claude/skills/migration-authoring/SKILL.md'),/= `yes`,\r?\n  the migration that creates a table/);
});
test('a role nobody has leaves no dead reference',t=>{
  const documents={'LAW.md':['constitution','The law\n']}, r=kept(t,{folder:'rules',documents});
  ok(install(r,...keep('rules')));
  const list=readMap(r,'rules').order;
  for(const hit of mentions(r,'rules'))resolves(r,'rules',hit,list);
  for(const p of Object.keys(bytes(r)).filter(p=>/^(CLAUDE\.md|docs|\.claude)/.test(p)&&p.endsWith('.md')))
    assert.doesNotMatch(read(r,p),/\/undefined|`rules\/`? §|\{\{(?:path|folder)/,p);
  assert.match(read(r,'CLAUDE.md'),/^4\. A provider that is down follows the failure policy/m);
  // Nothing sends the reader to an architecture document, or to a level the owner's order does not have.
  for(const p of Object.keys(bytes(r)).filter(p=>!p.startsWith('rules/')&&p.endsWith('.md')))
    assert.doesNotMatch(read(r,p),/\bthe architecture\b(?! view)|architecture(?:'s| §| \(§)|\blevels? \d|level-1 law|build.sequence/i,p);
  assert.match(read(r,'docs/epics/README.md'),/first build of\s+\{\{PROJECT_NAME\}\}\. A normal plan needs no epic/);
});
test('text beside the name of the rules folder is left alone',t=>{
  const near='Keep `docs/authority-docs/x.md`, `docs/authority_docs/`, `old/docs/authority/y.md` and docs/authority.bak, but not `docs/authority/` or docs/authority.';
  // A longer file name is not the kit's file: only its folder is renamed.
  const longer=['See docs/authority/architecture.md.bak, `docs/authority/architecture.mdx` and docs/authority/architecture.md.','See docs/rules/architecture.md.bak, `docs/rules/architecture.mdx` and docs/rules/ARCHITECTURE.md.'];
  const changed=kitCopy(t,dir=>write(dir,'root/docs/epics/README.md',read(dir,'root/docs/epics/README.md')+'\n'+near+'\n'+longer[0]+'\n'));
  const r=kept(t);
  write(r,'docs/authority-docs/x.md','mine');write(r,'docs/rules_docs/y.md','mine');
  const before=bytes(r);
  ok(node(r,path.join(changed,'install.mjs'),...keep('docs/rules')));
  assert.ok(read(r,'docs/epics/README.md').includes(near.replace('`docs/authority/` or docs/authority.','`docs/rules/` or docs/authority.')),read(r,'docs/epics/README.md').slice(-420));
  assert.ok(read(r,'docs/epics/README.md').includes('\n'+longer[1]),read(r,'docs/epics/README.md').slice(-220));
  for(const p of Object.keys(before))assert.equal(sha(raw(r,p)),before[p],p);
});
test('a kit checked out with CRLF line endings writes the same text with CRLF',t=>{
  const crlf=p=>dir=>{const f='root/'+p;write(dir,f,read(dir,f).replaceAll('\r\n','\n').replaceAll('\n','\r\n'))};
  const changed=kitCopy(t,crlf('CLAUDE.template.md')), r=kept(t), plain=show(r,'CLAUDE.md',...keep('docs/rules')).toString().replaceAll('\r\n','\n');
  ok(node(r,path.join(changed,'install.mjs'),...keep('docs/rules')));
  assert.equal(read(r,'CLAUDE.md'),plain.replaceAll('\n','\r\n'));
});
test('the kit adds every list the owner lacks, empty and signed off, and only those',t=>{
  const r=kept(t);
  ok(install(r,...keep('docs/rules')));
  for(const [role,p] of Object.entries(added)){
    const text=read(r,'docs/rules/'+p);
    assert.equal(digest(raw(r,'docs/rules/'+p)),readMap(r).approvals[0].documents[p]);
    assert.doesNotMatch(text,/\{\{|EXAMPLE|_example"|docs\/authority/,p);
    if(!p.endsWith('.json'))continue;
    const doc=JSON.parse(text);
    assert.deepEqual([doc.registry_version,doc.status,doc.approved_by,doc.approved_on],['1.0','signed_off','Sam Owner','2026-12-20']);
    assert.deepEqual(doc[{invariant_registry:'invariants',error_codes:'codes',bounds:'bounds',variable_sources:'sources'}[role]],[]);
  }
  const mine={registry_version:'2.0',status:'signed_off',approved_by:'Sam Owner',approved_on:'2026-01-01',bounds:[]};
  const own=kept(t,{documents:{...ownDocuments,'limits.json':['bounds',JSON.stringify(mine)]}});
  const before=Object.keys(bytes(own));
  ok(install(own,...keep('docs/rules')));
  assert.deepEqual(Object.keys(bytes(own)).filter(p=>p.startsWith('docs/rules/')&&!before.includes(p)),
    Object.entries(added).filter(([role])=>role!=='bounds').map(([,p])=>'docs/rules/'+p).sort());
  assert.ok(read(own,'CLAUDE.md').includes('| `docs/rules/limits.json` | | Named limits'));
});
test('kept documents keep every byte through the installation, the checks and a later part',t=>{
  const documents={...ownDocuments,'scan.bin':['other',Buffer.from([0,13,10,255])]}, r=kept(t,{documents});
  const files=[...Object.keys(documents),mapFile].map(p=>'docs/rules/'+p);
  for(const p of files)fs.chmodSync(path.join(r,p),0o444);
  const state=()=>files.map(p=>{const s=fs.statSync(path.join(r,p),{bigint:true});return [p,sha(raw(r,p)),s.mtimeNs,s.ino,s.mode]});
  const before=state();
  const same=when=>assert.deepEqual(state(),before,'changed by '+when);
  record(r,ok(install(r,'--only','claude',...keep('docs/rules'))));same('the installation');
  fill(r,'docs/rules');
  assert.equal(drift(r,'--strict').stdout.match(/FAIL \d+$/m)?.[0],'FAIL 0',drift(r,'--strict').stdout);same('the drift check');
  ok(run(r,process.execPath,['.claude/hooks/session-start.mjs'],'{}'));same('the session hook');
  const extra=ok(install(r,'--only','dashboard'));same('adding a part');
  write(r,log,read(r,log)+'- '+lastLine(extra)+'\n');
  commit(r,'setup');
  ok(install(r,'--only','claude,dashboard','--force'));same('--force');
  for(const p of files)fs.chmodSync(path.join(r,p),0o644);
});
test('--force never replaces an added file that a ruling has filled',t=>{
  const r=keptInstalled(t), p='docs/rules/registries/bounds.json';
  const filled=JSON.parse(read(r,p));
  filled.bounds.push({name:'MAX_ITEMS',value:10});
  write(r,p,JSON.stringify(filled,null,2)+'\n');
  refused(r,['--only','claude','--force'],mapProblem('registries/bounds.json differs from the newest approval. The owner approves the exact text: record its digest with their words.'));
  approve(r,()=>{});
  commit(r,'setup');
  const before=sha(raw(r,p));
  ok(install(r,'--only','claude','--force'));
  assert.equal(sha(raw(r,p)),before);
});
test('an interrupted run is finished by running the same command again',t=>{
  const reference=kept(t), done=ok(install(reference,...keep('docs/rules')));
  const total=Number(/files-created=(\d+)/.exec(done)[1]), wanted=bytes(reference);
  assert.equal(read(kit,'install.mjs').split('// after-write').length,2,'one seam');
  const law=Object.keys(ownDocuments).map(p=>'docs/rules/'+p);
  for(const n of [1,Object.keys(added).length+1,total]){
    const broken=kitCopy(t,dir=>write(dir,'install.mjs',read(dir,'install.mjs').replace('// after-write','if((globalThis.writes=(globalThis.writes??0)+1)==='+n+')process.exit(73);')));
    const r=kept(t), before=bytes(r), stopped=node(r,path.join(broken,'install.mjs'),...keep('docs/rules'));
    assert.equal(stopped.stdout.includes('installer-run:'),false);
    assert.equal(stopped.status,73);
    assert.equal(Object.keys(bytes(r)).length,Object.keys(before).length+n,'write '+n+' was the last');
    assert.equal(has(r,'.gitignore'),false);
    const out=ok(install(r,...keep('docs/rules')));
    assert.equal(out.match(/installer-run:/g).length,1);
    assert.match(lastLine(out),new RegExp(' files-created='+(total-n)+' written-as-new=0 overwritten=0$'));
    assert.deepEqual(bytes(r),wanted);
    for(const p of law)assert.equal(bytes(r)[p],before[p]);
  }
});
test('a run stopped inside one file is finished, or says which file to delete first',t=>{
  const stop=(name)=>kitCopy(t,dir=>{
    const text=read(dir,'install.mjs'), copy='else copyFileSync(data.copy, target);';
    assert.equal(text.split(copy).length,2,'one place copies a file of the kit');
    write(dir,'install.mjs',text.replace(copy,"else if(rel==="+JSON.stringify(name)+"){writeFileSync(target,readFileSync(data.copy).subarray(0,100));process.exit(75)}"+copy));
  });
  const fresh=project(t);
  assert.equal(node(fresh,path.join(stop('CLAUDE.md'),'install.mjs')).status,75);
  assert.match(lastLine(ok(install(fresh))),/ written-as-new=1 /);
  assert.ok(raw(fresh,'CLAUDE.md.new').equals(raw(kit,'root/CLAUDE.template.md')));
  const own=project(t);
  write(own,'CLAUDE.md','mine\n');
  assert.equal(node(own,path.join(stop('CLAUDE.md.new'),'install.mjs')).status,75);
  refused(own,[],'CLAUDE.md.new already exists with other content. Merge or delete it, then run again.');
  fs.unlinkSync(path.join(own,'CLAUDE.md.new'));
  ok(install(own));
  assert.equal(read(own,'CLAUDE.md'),'mine\n');
  assert.ok(raw(own,'CLAUDE.md.new').equals(raw(kit,'root/CLAUDE.template.md')));
});
test('a link text that Windows cannot follow is refused there',t=>{
  if(!windows)return t.diagnostic('NOT RUN: the rule is about Windows');
  if(noFileLinks(t))return;
  // Node turns "/" into "\\" when it makes a link; other programs may not, so the reader is changed instead.
  const r=project(t), before=path.join(path.dirname(r),'slash.mjs');
  fs.writeFileSync(before,"import fs from 'node:fs';import {syncBuiltinESMExports} from 'node:module';const real=fs.readlinkSync;fs.readlinkSync=(...a)=>real(...a).replaceAll('\\\\','/');syncBuiltinESMExports();");
  fs.mkdirSync(path.join(r,'x'));
  fs.symlinkSync(path.join('x','t.md'),path.join(r,'CLAUDE.md'),'file');
  const res=run(r,process.execPath,['--import',pathToFileURL(before).href,path.join(kit,'install.mjs')]);
  assert.equal(res.stderr.trim(),'install: CLAUDE.md is a link that cannot be followed. Remove or repair it, then run again.');
  assert.equal(res.status,2);
  assert.equal(has(r,'docs'),false);
});
test('a list or a .gitignore is never left half written',t=>{
  const stop=kitCopy(t,dir=>{
    const text=read(dir,'install.mjs');
    assert.equal(text.split('renameSync(target').length,2,'one place moves a finished text into place');
    write(dir,'install.mjs',text.replace('renameSync(target','process.exit(74);renameSync(target'));
  });
  const temporary=r=>Object.keys(bytes(r)).filter(p=>p.endsWith('.engineering-template.tmp'));
  const r=kept(t), before=bytes(r), stopped=node(r,path.join(stop,'install.mjs'),...keep('docs/rules'));
  assert.equal(stopped.status,74,stopped.stderr);
  assert.deepEqual(temporary(r).map(p=>path.posix.dirname(p)),['docs/rules']);
  assert.deepEqual(Object.keys(bytes(r)).filter(p=>!temporary(r).includes(p)),Object.keys(before),'no list has its name yet');
  ok(install(r,...keep('docs/rules')));
  assert.deepEqual(temporary(r),[]);
  const plain=project(t);
  write(plain,'.gitignore','dist\n');
  assert.equal(node(plain,path.join(stop,'install.mjs')).status,74);
  assert.equal(read(plain,'.gitignore'),'dist\n');
  ok(install(plain));
  assert.match(read(plain,'.gitignore'),/^dist\n/);
  assert.deepEqual(temporary(plain),[]);
});
test('--show prints what the installer would write, also beside an installation',t=>{
  const r=kept(t), before=bytes(r);
  const wanted=Object.fromEntries(['CLAUDE.md','docs/INDEX.md','.claude/settings.json','scripts/eng/drift-check.mjs','docs/rules/invariant_registry.json','docs/rules/registries/bounds.json']
    .map(p=>[p,sha(show(r,p,...keep('docs/rules')))]));
  assert.deepEqual(bytes(r),before);
  record(r,ok(install(r,...keep('docs/rules'))));
  for(const [p,value] of Object.entries(wanted)){
    assert.equal(sha(raw(r,p)),value,p);
    assert.equal(sha(show(r,p)),value,p+' with the recorded folder');
  }
  const plain=project(t);
  const text=show(plain,'CLAUDE.md');
  ok(install(plain));
  assert.ok(raw(plain,'CLAUDE.md').equals(text));
});
test('--show works before the owner has approved, and the installation does not',t=>{
  const r=kept(t), map=readMap(r), {on,by}=map.approvals[0];
  const wanted=['CLAUDE.md','docs/INDEX.md','docs/rules/registries/error_codes.json'].map(p=>[p,sha(show(r,p,...keep('docs/rules')))]);
  const approvalNeeded=mapProblem('"approvals" must hold the owner\'s approval: "on" (YYYY-MM-DD), "by", "words" and "documents".');
  for(const draft of [{on,by},{on,by,words:'',documents:{}},{on,by,words:'x',documents:{'PRD.md':'0'.repeat(64)}}]){
    writeMap(r,{...map,approvals:[draft]});
    for(const [p,value] of wanted)assert.equal(sha(show(r,p,...keep('docs/rules'))),value,p);
    const no=install(r,...keep('docs/rules'));
    assert.match(no.stderr,/^install: docs\/rules\/authority_map\.json: /);
    assert.equal(no.status,2);
  }
  // Everything else about the map still holds, for every file.
  for(const p of ['CLAUDE.md','docs/rules/registries/error_codes.json']){
    writeMap(r,{...map,approvals:[{by}]});
    refused(r,['--show',p,...keep('docs/rules')],mapProblem('"approvals" must start with who approves and when: "on" (YYYY-MM-DD) and "by".'));
    writeMap(r,{...map,approvals:[{on,by}],order:map.order.slice(1)});
    refused(r,['--show',p,...keep('docs/rules')],mapProblem('"order" must name every document exactly once; PRD.md is missing or repeated.'));
  }
  writeMap(r,{...map,approvals:[{on,by}]});
  refused(r,keep('docs/rules'),approvalNeeded);
  writeMap(r,map);
  ok(install(r,...keep('docs/rules')));
});
test('--show refuses everything that is not an installed path',t=>{
  const r=kept(t), not=p=>'--show needs the exact path of a file the kit installs, for example CLAUDE.md; '+JSON.stringify(p)+' is not one.';
  for(const p of ['../secret','/etc/passwd','C:/x','docs/../CLAUDE.md','./CLAUDE.md','docs\\INDEX.md','components.json','install.mjs','dot-claude/settings.template.json','docs','gitignore.append.txt','.gitignore','claude.md'])
    for(const more of [[],keep('docs/rules')])refused(r,['--show',p,...more],not(p));
  refused(r,['--show'],'--show needs a path. '+usage);
  refused(r,['--show','docs/rules/PRD.md',...keep('docs/rules')],'docs/rules/PRD.md is the owner\'s own document; the kit never writes it.');
  refused(r,['--show','docs/rules/'+mapFile,...keep('docs/rules')],'docs/rules/'+mapFile+' is the owner\'s own document; the kit never writes it.');
  refused(r,['--show','docs/authority/architecture.md',...keep('docs/rules')],'this project keeps its rules documents in docs/rules; the kit\'s docs/authority/architecture.md is not installed.');
  refused(r,['--show','CLAUDE.md',...keep('docs/plans')],'"docs/plans" is not a folder in this project. Name the folder that holds your rules documents.');
  show(r,'docs/authority/architecture.md');
});

// ---- The drift check and the session hook on kept documents ----

// The findings of authority-map (or another check), and the run's exit code.
function findings(r,check='authority-map',...args){
  const res=drift(r,...args), lines=res.stdout.replaceAll('\r\n','\n').split('\n'), at=lines.findIndex(l=>l.endsWith(' '+check));
  const out=[];
  for(const l of lines.slice(at+1)){if(!l.startsWith('    '))break;out.push(l.trim())}
  return {level:at<0?null:lines[at].split(' ')[0],lines:out,exit:res.status,all:res.stdout};
}
const setting=(r,value)=>{
  const s=JSON.parse(read(r,'.claude/settings.json'));
  if(value===undefined)delete s.env.ENG_AUTHORITY_DIR;else s.env.ENG_AUTHORITY_DIR=value;
  write(r,'.claude/settings.json',JSON.stringify(s,null,2)+'\n');
};
const failsWith=(r,text,check='authority-map')=>{
  const f=findings(r,check,'--strict');
  assert.ok(f.lines.includes('FAIL '+text),'expected "FAIL '+text+'" in\n'+f.all);
  assert.equal(f.exit,1);
};
const passes=r=>{
  const f=findings(r,'authority-map','--strict');
  assert.ok(f.level&&f.level!=='FAIL','authority-map ran and holds:\n'+f.all);
  assert.match(f.all,/ \/ FAIL 0\n/,f.all);
  assert.equal(f.exit,0);
  return f;
};

test('the drift check accepts kept documents before and after their commit',t=>{
  const r=keptInstalled(t);
  assert.deepEqual(passes(r).lines,['WARN trunk could not be read here (no such branch, or a shallow clone), so earlier approvals were not compared with it']);
  commit(r,'setup');
  assert.deepEqual(passes(r),{...passes(r),level:'PASS',lines:[]});
  // Without a kept folder the check does not appear at all.
  const plain=fixture(t);
  assert.equal(findings(plain).level,null);
  assert.doesNotMatch(drift(plain,'--strict').stdout,/authority-map/);
  assert.ok(read(plain,'scripts/eng/drift-check.mjs').includes("name: 'authority-map'"));
});
test('the drift check reports each way kept documents and their map can go wrong',t=>{
  const r=keptInstalled(t);
  commit(r,'setup');
  const map=readMap(r), at='docs/rules/';
  const differs=p=>at+p+' differs from the newest approval (2026-12-20). It changes only by an owner ruling: add an "approvals" entry with the owner\'s words and the new digests';
  const reset=()=>{git(r,'reset','-q','--hard');git(r,'clean','-fdq')};
  const edit=change=>{const m=structuredClone(map);change(m);writeMap(r,m)};
  for(const [change,text] of [
    [()=>write(r,at+'NEW.md','x'),at+'NEW.md is in the folder but not in the map'],
    [()=>fs.unlinkSync(path.join(r,at+'PRD.md')),at+'PRD.md is in the map but does not exist'],
    [()=>{git(r,'rm','-q','--cached','--',at+'.gitkeep');write(r,'.gitignore','.gitkeep\n')},at+'.gitkeep is in the map but git ignores it'],
    [()=>write(r,at+'PRD.md',read(r,at+'PRD.md').replace('Never','Seldom')),differs('PRD.md')],
    [()=>write(r,at+'registries/bounds.json',read(r,at+'registries/bounds.json').replace('"bounds": []','"bounds": [1]')),differs('registries/bounds.json')],
    [()=>edit(m=>{m.documents[1].role='constitution'}),'the map needs exactly one document with the role constitution, and has 2'],
    [()=>edit(m=>{m.documents.find(d=>d.role==='other').role='architecture'}),'the map has 2 documents with the role architecture: only one may have it, the others are "other"'],
    [()=>edit(m=>{m.documents[1].role='boss'}),at+'ARCHITECTURE.md has a role the kit does not know'],
    [()=>edit(m=>{m.documents[1].eol='raw'}),at+'ARCHITECTURE.md must have "eol": "lf" in the map'],
    [()=>edit(m=>{m.documents.push(m.documents[1])}),at+'ARCHITECTURE.md is in the map twice'],
    [()=>edit(m=>{m.order.push('nope.md')}),'the order in the map names something that is not a document of the map'],
    [()=>edit(m=>{m.approvals=[]}),'the map holds no approval by the owner'],
    [()=>{fs.rmSync(path.join(r,at+'legal'),{recursive:true});write(r,at+'legal','x')},at+'legal is in the folder but not in the map'],
    // A broken link and a name that is not UTF-8: git on Windows lists no broken link, and only Linux stores such a name.
    ...(process.platform!=='linux'?[]:[[()=>fs.symlinkSync('gone',path.join(r,at+'dangling')),at+'dangling is in the folder but not in the map'],
      [()=>fs.writeFileSync(notUtf8(r),'x'),at+'caf\uFFFD.md is in the folder but not in the map']]),
    [()=>edit(m=>{m.order.pop()}),'the order in the map must name every document exactly once: '+map.order.at(-1)+' is missing or repeated'],
    [()=>edit(m=>{delete m.approvals[0].documents['PRD.md']}),at+'PRD.md has no digest in the newest approval (2026-12-20)'],
    [()=>edit(m=>{m.folder='docs/other'}),'ENG_AUTHORITY_DIR is docs/rules, but the map in that folder names docs/other'],
    [()=>fs.unlinkSync(path.join(r,at+mapFile)),at+mapFile+' does not exist'],
    [()=>write(r,at+mapFile,'{'),null],
    [()=>setting(r,undefined),'the setup log records the kept folder docs/rules, but ENG_AUTHORITY_DIR is not set in .claude/settings.json'],
    [()=>{fs.cpSync(path.join(r,'docs/rules'),path.join(r,'docs/law'),{recursive:true});const m=readMap(r,'docs/law');m.folder='docs/law';writeMap(r,m,'docs/law');setting(r,'docs/law')},
      'ENG_AUTHORITY_DIR is docs/law, but the setup log records the kept folder docs/rules'],
    [()=>write(r,'CLAUDE.md',read(r,'CLAUDE.md')+'\nSee `docs/authority/glossary.md`.\n'),'CLAUDE.md:'+(read(r,'CLAUDE.md').split('\n').length+1)+' names docs/authority/glossary.md, which is not in docs/rules'],
    [()=>write(r,'.claude/skills/own/SKILL.md','docs/authority\n'),'.claude/skills/own/SKILL.md:1 names docs/authority, which is not in docs/rules'],
    [()=>write(r,'docs/templates/own.md','(docs/authority/)\n'),'docs/templates/own.md:1 names docs/authority/, which is not in docs/rules'],
    [()=>write(r,'docs/INDEX.md',read(r,'docs/INDEX.md')+'\n`authority/glossary.md`\n'),'docs/INDEX.md:'+(read(r,'docs/INDEX.md').split('\n').length+1)+' names authority/glossary.md, which is not in docs/rules'],
    [()=>write(r,'docs/INDEX.md',read(r,'docs/INDEX.md').replaceAll('docs/rules/PRD.md','the constitution')),'docs/INDEX.md does not list docs/rules/PRD.md'],
  ]){
    change();
    if(text)failsWith(r,text);
    else assert.match(findings(r).lines[0]??'',/^FAIL docs\/rules\/authority_map\.json is not valid JSON: /);
    reset();
  }
  passes(r);
  // A name that only looks like the kit's folder is not a finding.
  write(r,'docs/templates/own.md','docs/authority-docs/a.md, docs/authority_docs, x/docs/authority/b.md\n');
  passes(r);
  // A rules list of another shape.
  const list=at+'invariant_registry.json';
  write(r,list,JSON.stringify({rules:[]}));
  approve(r,()=>{});
  failsWith(r,list+' has the role invariant_registry but not the shape the checks read ("invariants" as a list, "registry_version", "status", "approved_by", "approved_on")');
});
test('every document name the installer accepts passes the checks',t=>{
  const documents={'PRD.md':['constitution','law\n'],'C#.md':['glossary','words\n'],'a#b (1) & c; d\'e, [x] {y} $1 50%.txt':['other','x\n'],'Größe ü.md':['build_sequence','1\n']};
  const r=keptInstalled(t,{documents});
  commit(r,'setup');
  assert.deepEqual(passes(r).lines,[]);
});
test('an earlier approval and the record are compared with the default branch',t=>{
  const r=keptInstalled(t);
  commit(r,'setup');
  git(r,'switch','-qc','plan/001_rules');
  write(r,'docs/rules/PRD.md','# Our product\nNever lose an order or a refund.\n');
  approve(r,()=>{});
  const fresh='WARN approval 2 (2026-12-27, Sam Owner) is not on trunk yet: check its words against the owner\'s ruling';
  assert.deepEqual(passes(r).lines,[fresh]);
  const map=readMap(r);
  writeMap(r,{...map,approvals:[{...map.approvals[0],words:'Anything goes.'},map.approvals[1]]});
  failsWith(r,'approval 1 (2026-12-20, Sam Owner) differs from the copy on trunk: an approval is never edited or removed');
  writeMap(r,{...map,approvals:[map.approvals[1]]});
  failsWith(r,'approval 1 (2026-12-20, Sam Owner) differs from the copy on trunk: an approval is never edited or removed');
  writeMap(r,map);
  const text=read(r,log), line=text.split('\n').find(l=>l.includes('installer-components:'));
  write(r,log,text.replace(line,line.replace('claude,dashboard','claude')));
  failsWith(r,'the setup log no longer holds the record line that trunk has: '+line);
  write(r,log,text);
  passes(r);
  // A clone knows the default branch only as origin's.
  commit(r,'ruling');
  const copy=path.join(path.dirname(r),'clone');
  git(r,'clone','-q','-b','plan/001_rules',r,copy);
  assert.deepEqual(passes(copy).lines,[fresh]);
  git(copy,'update-ref','-d','refs/remotes/origin/trunk');
  assert.deepEqual(passes(copy).lines,['WARN trunk could not be read here (no such branch, or a shallow clone), so earlier approvals were not compared with it']);
});
test('the other checks read the kept documents and never ask to change them',t=>{
  const documents={'LAW.md':['constitution','{{TOKEN}} <!-- FILL: ours -->\n'],'data.json':['other','{ not json'],'rules.json':['invariant_registry',
    JSON.stringify({registry_version:'1',status:'signed_off',approved_by:'x',approved_on:'y',invariants:[{id:'OWN-1',status:'planned'}],note:'EXAMPLE'})],
    'ci/pipeline.yml':['other','# (invariant: OLD-9)\n']};
  const r=keptInstalled(t,{folder:'rules',documents});
  commit(r,'setup');
  passes(r);
  write(r,'src/a.mjs','// OWN-1 (invariant_registry: OWN-1)\n');
  passes(r);
  write(r,'src/b.mjs','// NOPE-1 (invariant_registry: NOPE-1)\n');
  failsWith(r,'src/b.mjs:1 cites invariant NOPE-1, which is not in rules/rules.json','invariants');
  fs.unlinkSync(path.join(r,'src/b.mjs'));
  const p='rules/registries/bounds.json';
  write(r,p,read(r,p).replace('"signed_off"','"maybe"'));approve(r,()=>{},'rules');
  failsWith(r,p+': status must be "draft" or "signed_off", got "maybe"','registry-signoff');
  write(r,p,'{');approve(r,()=>{},'rules');
  assert.match(findings(r,'authority-json').lines[0]??'',/^FAIL rules\/registries\/bounds\.json is not valid JSON/);
  git(r,'checkout','--','.');
  write(r,'docs/INDEX.md',read(r,'docs/INDEX.md')+'\n`rules/gone.md`\n');
  failsWith(r,'docs/INDEX.md names `rules/gone.md` but rules/gone.md does not exist','index-paths');
  // Under docs/, where the kit's own files are searched for unfilled tokens, the owner's text keeps its tokens too.
  const under=keptInstalled(t,{documents:{'LAW.md':['constitution','{{TOKEN}} <!-- FILL: ours -->\n']}});
  commit(under,'setup');
  passes(under);
  assert.match(ok(drift(under,'--strict')),/^PASS placeholders$/m);
});
test('the drift check refuses every unsafe stored path',t=>{
  const r=keptInstalled(t);
  commit(r,'setup');
  const map=readMap(r);
  link(path.join(r,'docs/rules'),path.join(r,'docs/linked'));
  for(const value of [...unsafe,'docs/linked']){
    setting(r,value);
    failsWith(r,'ENG_AUTHORITY_DIR in .claude/settings.json is not a safe path inside the project');
  }
  setting(r,'docs/rules');
  for(const value of [...unsafe,'docs/linked']){
    writeMap(r,{...map,folder:value});
    failsWith(r,'the folder in the map is not a safe path inside the project');
  }
  link(path.join(r,'docs/plans'),path.join(r,'docs/rules/linked'));
  for(const value of [...unsafe,'linked/README.md']){
    writeMap(r,{...map,documents:[{...map.documents[0],path:value},...map.documents.slice(1)]});
    failsWith(r,'document 1 in the map has no safe path inside the folder');
  }
  fs.unlinkSync(path.join(r,'docs/rules/linked'));
  writeMap(r,map);
  const text=read(r,log);
  for(const value of [...unsafe.filter(v=>v&&!/\s/.test(v)),'docs/linked']){
    write(r,log,text.replace('kept:docs/rules','kept:'+value));
    failsWith(r,'the kept folder in the setup log is not a safe path inside the project');
  }
  write(r,log,text);
  fs.unlinkSync(path.join(r,'docs/linked'));
  passes(r);
});
test('line endings change neither the documents\' digests nor the checks',t=>{
  const r=keptInstalled(t);
  git(r,'config','core.autocrlf','false');
  commit(r,'setup');
  for(const value of ['false','true','input']){
    const copy=path.join(path.dirname(r),'clone-'+value);
    git(r,'clone','-q','-c','core.autocrlf='+value,r,copy);
    if(value==='true')assert.ok(raw(copy,'docs/rules/invariant_registry.json').includes('\r\n'),'the checkout has CRLF');
    assert.deepEqual(passes(copy).lines,[],value);
    write(copy,'docs/rules/PRD.md',read(copy,'docs/rules/PRD.md').replace('Never','Rarely'));
    assert.match(findings(copy).lines.join('\n'),/^FAIL docs\/rules\/PRD\.md differs from the newest approval/m);
  }
});
const session=(r,env={})=>run(r,process.execPath,['.claude/hooks/session-start.mjs'],'{}',{CLAUDE_PROJECT_DIR:'',...env});
const context=res=>{
  assert.equal(res.status,0);
  assert.equal(res.stdout.trim().split('\n').length,1,'one JSON object');
  const o=JSON.parse(res.stdout).hookSpecificOutput;
  assert.equal(o.hookEventName,'SessionStart');
  return o.additionalContext;
};
test('the session hook names the kept folder and its constitution',t=>{
  const r=keptInstalled(t), said=context(session(r));
  assert.match(said,/the rules documents under docs\/rules\/ are read-only law \(the constitution is docs\/rules\/PRD\.md\)/);
  assert.doesNotMatch(said,/docs\/authority/);
  const fallback=context(run(r,process.execPath,['.claude/hooks/session-start.mjs'],'null',{CLAUDE_PROJECT_DIR:''}));
  assert.match(fallback,/The session-start hook hit a problem/);
  assert.match(fallback,/The rules documents under docs\/rules\/ are read-only law \(the constitution is docs\/rules\/PRD\.md\)\. /);
  assert.match(context(session(fixture(t))),/the authority documents under docs\/authority\/ are read-only law\.$/);
});
test('the session hook survives every unsafe or unreadable setting and never repeats it',t=>{
  const r=keptInstalled(t), map=readMap(r), settings=read(r,'.claude/settings.json');
  const line="the rules folder's map could not be read; run the drift check";
  const bad=(value,text=null)=>{
    const said=context(session(r));
    assert.ok(said.includes(line),JSON.stringify(value)+': '+said);
    if(text)assert.equal(said.includes(text),false,'the bad value is repeated');
    assert.match(said,/docs\/plan_sequence\.md/);
  };
  link(path.join(r,'docs/rules'),path.join(r,'docs/linked'));
  for(const value of [...unsafe,'docs/linked','docs/none',7,null]){
    setting(r,value);bad(value,String(value??'').length>3?String(value):null);
  }
  write(r,'.claude/settings.json',settings);
  for(const value of [...unsafe,'docs/linked']){writeMap(r,{...map,folder:value});bad(value,value.length>3?value:null)}
  for(const value of [...unsafe,'none.md']){
    writeMap(r,{...map,documents:[{...map.documents[0],path:value},...map.documents.slice(1)]});bad(value,value.length>3?value:null);
  }
  for(const text of ['{','[]','null','{"schema":1}']){write(r,'docs/rules/'+mapFile,text);bad(text)}
  writeMap(r,map);
  assert.ok(context(session(r)).includes('docs/rules/PRD.md'));
  write(r,'.claude/settings.json','{ "env": { "ENG_AUTHORITY_DIR": "docs/rules", }');
  bad('broken settings');
});

// ---- The guides ----

test('every phase a part names exists in the setup guide',()=>{
  const guide=read(kit,'AI_SETUP_GUIDE.md').replaceAll('\r\n','\n');
  const choosing=guide.slice(guide.indexOf('## Choosing parts'),guide.indexOf('\n## ',guide.indexOf('## Choosing parts')+5));
  assert.ok(guide.includes('## Choosing parts'),'the guide has a section "Choosing parts"');
  for(const c of data().components){
    assert.ok(c.phases.length,c.id);
    for(const id of c.phases){
      const [phase,step]=id.split('.'), at=guide.indexOf('\n## Phase '+phase+' ');
      assert.ok(at>0,c.id+': no phase '+phase);
      const section=guide.slice(at,(guide.indexOf('\n## ',at+5)+1||guide.length+1)-1);
      if(step)assert.match(section,new RegExp('^'+step+'\\. ','m'),c.id+': no step '+id);
    }
    assert.ok(choosing.includes('| '+c.title+' | '+c.phases.join(', ')+' |'),c.title+': the guide and components.json name the same phases');
  }
  assert.match(guide,/skipped — part not chosen/);
});
test('what an installed update skill looks for is in this kit',()=>{
  // That skill is as old as its project's kit and reads this kit's guide, so the names are written out here: change one
  // and every installed /update-ekit fails.
  const heading='Updating an older install', named=['AI_SETUP_GUIDE.md','install.mjs'], look='node <kit>/install.mjs --update --dry-run';
  const page=p=>read(kit,p).replaceAll('\r\n','\n'), skill=page('root/dot-claude/skills/update-ekit/SKILL.md'), guide=page('AI_SETUP_GUIDE.md');
  const at=guide.indexOf('\n### '+heading+'\n'), paths=text=>[...new Set([...text.matchAll(/<kit>\/([\w./-]*[\w/])/g)].map(m=>m[1]))].sort();
  assert.ok(at>0,'the guide has the section');
  const section=guide.slice(at,guide.indexOf('\n## ',at));
  assert.ok(skill.includes('"'+heading+'"')&&skill.includes('`'+look+'`')&&section.includes('`'+look+'`'));
  assert.deepEqual(paths(skill),named);
  for(const p of [...named,...paths(section)])assert.ok(fs.existsSync(path.join(kit,p)),p);
  // What the guide tells the reader to look for in the output, and in the memory seed.
  for(const said of ['update: nothing to do','update: only the record differs','deleted by the project, left out']){
    assert.ok(section.replace(/\s+/g,' ').includes('`'+said+'`'),said);assert.ok(read(kit,'update.mjs').includes(said),said);
  }
  // Codex's own files, and the two facts that must stand in both texts.
  const flat=text=>text.replace(/\s+/g,' ');
  assert.ok(section.includes('`0 change(s)`')&&read(kit,'codex/.codex/files.mjs').includes("' change(s)'"));
  for(const text of [skill,section])assert.ok(flat(text).includes("its merge waits for the owner's yes"));
  assert.ok(flat(skill).includes('Nowhere else:')&&flat(section).includes('Take it from nowhere else')&&flat(section).includes('only those they say yes to'));
  // The last step holds the order for Codex: the installed skill sends its reader there. The two required checks are jobs
  // of the workflow a project gets, and their click path is in the owner's guide.
  assert.ok(section.slice(section.search(/\n\d+\. (?![\s\S]*\n\d+\. )/)).includes('Where Codex is active'));
  for(const seen of ['`gh api repos/<owner>/<repo>/branches/<branch> --jq','`gh api repos/<owner>/<repo>/rules/branches/<branch> --jq','select(.type=="required_status_checks")',
    '.protection.required_status_checks.contexts','.parameters.required_status_checks[].context','*Only where* a workflow','When they say it is done, look again','an error is not an empty list',
    'take nothing out','The clicks are theirs','do only steps 8 to 10','Do it before you ask about the merge'])assert.ok(flat(section).includes(seen),seen);
  for(const job of ['CI gate','Drift Check'])assert.ok(section.includes('`'+job+'`')&&page('root/dot-github/workflows/ci.yml').includes('\n    name: '+job+'\n'),job);
  assert.ok(flat(section).includes('"Branch protection (setup step 8)"')&&page('HUMAN_GUIDE.md').includes('\n### Branch protection (setup step 8)\n'));
  const index=page('memory_seed/MEMORY.md'), rules=fs.readdirSync(path.join(kit,'memory_seed')).filter(p=>p.startsWith('feedback_'));
  assert.ok(section.includes('memory_seed/')&&rules.length>0);
  for(const p of rules)assert.equal(index.split('- ['+p+']('+p+')').length,2,p+' has one line in the index');
});

test('the page for cloud sessions is installed and named, and every text checks the protection the same way',()=>{
  const page=p=>read(kit,p).replaceAll('\r\n','\n'), name='docs/operations/cloud_sessions.md', rules=page('root/CLAUDE.template.md');
  assert.ok(partFiles('claude').includes(name),name+' is installed with the Claude Code kit');
  assert.equal(rules.split('`'+name+'`').length-1,2,'CLAUDE.md names it at the start of a session and beside the GitHub credential');
  assert.ok(page('MANIFEST.md').includes('\n| `root/'+name+'` | `'+name+'` | '),'MANIFEST.md has its row');
  // The test for a missing guard, and the text it looks for, are the same in both and in the guard itself.
  const cloud=page('root/'+name), canary='`git stash drop no-such-stash`';
  for(const text of [rules,cloud])assert.ok(text.includes(canary)&&text.includes('`guard-bash:`'));
  assert.match(read(kit,'root/dot-claude/hooks/guard-bash.mjs'),/guard-bash: /);
  assert.ok(cloud.trimEnd().split('\n').length<=60,'at most 60 lines');
  // The two filters for the protection of the default branch: one for each kind of rule, one spelling in all three texts.
  const filters=text=>['.ruleset_id','.enforce_admins'].map(part=>{
    const found=[...text.matchAll(/ --jq '([^'\n]+)'/g)].map(m=>m[1]).filter(f=>f.includes(part));
    assert.equal(found.length,1,'one filter with '+part);return found[0];
  });
  const expected=filters(cloud);
  for(const p of ['AI_SETUP_GUIDE.md','global/GLOBAL_SETUP.md']){
    assert.deepEqual(filters(page(p)),expected,p);
    assert.ok(page(p).includes(' --jq .current_user_can_bypass`'),p);
  }
  assert.ok(cloud.includes(' --jq .current_user_can_bypass`'));
  for(const text of [cloud,page('AI_SETUP_GUIDE.md'),page('global/GLOBAL_SETUP.md')].map(x=>x.replace(/\s+/g,' '))){
    assert.match(text,/current_user_can_bypass` prints `never`/);
    assert.match(text,/An error, an empty answer or a missing item counts as not protected/);
  }
  // Who merges is read from the pull request's own commit: the main session often sits in another checkout.
  assert.ok(cloud.includes('origin/<default>...<head>`')&&!cloud.includes('...HEAD'));
});

test('the digest command of the filling protocol gives the digests the installer checks',t=>{
  const text=read(kit,'authority_interview/FILLING_PROTOCOL.md').replaceAll('\r\n','\n'), found=/^node -e "(const c=.+)" docs\/rules\/PRD\.md$/m.exec(text);
  assert.ok(found,'FILLING_PROTOCOL.md has the command');
  // Bash reads \\ inside double quotes as one backslash and leaves \r and \n alone.
  const code=found[1].replaceAll('\\\\','\\'), r=kept(t), map=readMap(r), files=map.documents.filter(d=>!d.added_by_kit).map(d=>'docs/rules/'+d.path);
  const out=ok(run(r,process.execPath,['-e',code,...files])).trim().split('\n');
  assert.deepEqual(out,files.map(p=>map.approvals[0].documents[p.slice(11)]+' '+p));
  const name='docs/rules/invariant_registry.json';
  assert.equal(ok(run(r,process.execPath,['-e',code,'-'],show(r,name,...keep('docs/rules')))).trim(),map.approvals[0].documents['invariant_registry.json']+' -');
});
// The owner's guide: the examples in "Installing only some parts", each with its steps and commands.
function examples(){
  const text=read(kit,'HUMAN_GUIDE.md').replaceAll('\r\n','\n'), at=text.search(/^## .*Installing only some parts/m);
  assert.ok(at>=0,'HUMAN_GUIDE.md has a section "Installing only some parts"');
  const section=text.slice(at,(text.indexOf('\n## ',at+5)+1||text.length+1)-1);
  return Object.fromEntries(section.split(/^### /m).slice(1).map(s=>[s.split('\n')[0].trim(),{
    steps:(s.match(/^\d+\. /gm)??[]).length,
    commands:[...s.matchAll(/`(node (?:engineering_template|<kit>)\/[^`\n]+)`|^\s*(node (?:engineering_template|<kit>)\/.+)$/gm)].map(m=>(m[1]??m[2]).trim())}]));
}
// Runs a command of the guide as written, with this kit in the place of the project's engineering_template/ folder or <kit>.
const guided=(r,command)=>{
  const [,script,...args]=command.split(' ');
  return node(r,path.join(kit,script.replace(/^(?:engineering_template|<kit>)\//,'')),...args);
};
const newer='Get a newer version of the kit', mine='I already have rules documents', codexOnly='I already have rules documents and Claude, and only need Codex', later='Add a part later';
test('the commands in the owner\'s guide are the ones that work',t=>{
  const all=examples();
  assert.deepEqual(Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.commands])),{
    [newer]:['node <kit>/install.mjs --update --dry-run','node <kit>/install.mjs --update'],
    [mine]:['node engineering_template/install.mjs --keep-authority docs/rules --dry-run','node engineering_template/install.mjs --keep-authority docs/rules'],
    [codexOnly]:['node engineering_template/install.mjs --list-components','node engineering_template/enable-codex.mjs --dry-run','node engineering_template/enable-codex.mjs --apply'],
    [later]:['node <kit>/install.mjs --list-components','node <kit>/install.mjs --only dashboard --dry-run','node <kit>/install.mjs --only dashboard']});
  for(const [name,{steps}] of Object.entries(all))assert.ok(steps>=1&&steps<=5,name+': five steps or fewer');
  const r=project(t);
  record(r,ok(install(r,'--skip','dashboard')));
  for(const command of all[later].commands)ok(guided(r,command));
  assert.ok(has(r,'scripts/dashboard/collect.mjs'));
});

// ---- End to end ----

function keepsRules(t,folder){
  const r=kept(t,{folder}), documents=Object.keys(ownDocuments).map(p=>folder+'/'+p), before=bytes(r);
  const [preview,real]=examples()[mine].commands.map(c=>c.replace('docs/rules',folder));
  ok(guided(r,preview));
  assert.deepEqual(bytes(r),before);
  record(r,ok(guided(r,real)));
  // Right after the installation only what every setup still has to fill is open; nothing about the rules documents is.
  const open=drift(r,'--strict').stdout.replaceAll('\r\n','\n').split('\n').filter(l=>/^FAIL/.test(l));
  assert.deepEqual(open,['FAIL placeholders','FAIL db-setup-mirror','FAIL db-rls-coverage']);
  assert.notEqual(findings(r).level,'FAIL');
  fill(r,folder);
  passes(r);
  commit(r,'setup');
  assert.deepEqual(passes(r).lines,[]);
  for(const p of documents)assert.equal(sha(raw(r,p)),before[p],p);
  for(const p of Object.values(added))assert.ok(has(r,folder+'/'+p),p);
  assert.ok(context(session(r)).includes(folder+'/PRD.md'));
  return r;
}
test('end to end: the owner\'s rules documents stay and the rest is installed around them',t=>{keepsRules(t,'docs/rules')});
test('end to end: the owner\'s rules documents may live in docs/authority',t=>{keepsRules(t,'docs/authority')});
test('end to end: a checkout with CRLF line endings passes the same checks',t=>{
  const r=keepsRules(t,'docs/rules');
  for(const round of [1,2]){
    const copy=path.join(path.dirname(r),'crlf-'+round);
    git(r,'clone','-q','-c','core.autocrlf=true','-c','core.safecrlf=false',r,copy);
    assert.ok(raw(copy,'docs/rules/ARCHITECTURE.md').includes('\r\n'));
    assert.deepEqual(passes(copy).lines,[]);
    assert.ok(context(session(copy)).includes('docs/rules/PRD.md'));
  }
});
test('end to end: Codex is added to a project this kit installed',t=>{
  const r=fixture(t), [list,preview,apply]=examples()[codexOnly].commands;
  commit(r,'setup');
  assert.match(ok(guided(r,list)),/^codex - Codex$/m);
  assert.equal(states(r).codex.state,'not installed');
  assert.equal(states(r).claude.state,'installed');
  const before=bytes(r);
  ok(guided(r,preview));
  assert.deepEqual(bytes(r),before);
  ok(guided(r,apply));
  assert.equal(states(r).codex.state,'installed');
  assert.match(ok(drift(r,'--strict')),/ \/ FAIL 0/);
  ok(enable(r,'--deactivate','--apply'));
  assert.equal(states(r).codex.state,'not installed');
});
test('end to end: Codex is added to a Claude setup this kit did not install',t=>{
  const r=kept(t);
  write(r,'CLAUDE.md','# My instructions\n\nAlways write in Dutch.\n');
  write(r,'.claude/settings.json','{"env":{"MINE":"1"},"permissions":{"allow":[]}}\n');
  commit(r,'my project');
  const no=enable(r,'--dry-run');
  assert.match(no.stderr,/^Codex setup: Record the actual base installer-run event first/);
  const out=ok(install(r,'--only','claude,dashboard',...keep('docs/rules')));
  assert.match(lastLine(out),/ written-as-new=2 /);
  record(r,out);
  const law=read(r,'CLAUDE.md.new')+'\n## Project-specific instructions (kept from before setup)\n\nAlways write in Dutch.\n';
  const merged=JSON.parse(read(r,'.claude/settings.json.new'));
  write(r,'CLAUDE.md',law);
  write(r,'.claude/settings.json',JSON.stringify({...merged,env:{MINE:'1',...merged.env},permissions:{allow:[]}},null,2)+'\n');
  for(const p of ['CLAUDE.md.new','.claude/settings.json.new'])fs.unlinkSync(path.join(r,p));
  fill(r,'docs/rules');
  commit(r,'setup');
  passes(r);
  ok(enable(r,'--dry-run'));
  ok(enable(r,'--apply'));
  passes(r);
  assert.equal(states(r).codex.state,'installed');
  assert.ok(read(r,'.agents/skills/invariants/SKILL.md').includes('docs/rules/invariant_registry.json'));
});
// The kit as it was at an earlier commit: its installer and everything it copies.
function kitAt(t,revision,from=kit){
  const call=(input,...args)=>spawnSync('git',['-C',from,...args],{input,maxBuffer:1<<28,windowsHide:true});
  if(call(undefined,'cat-file','-e',revision+'^{commit}').status!==0)
    throw Error('Commit '+revision+' is not in this clone of the kit. Run git fetch --unshallow, then run the tests again (tests/README.md)');
  const rows=call(undefined,'ls-tree','-r','-z',revision,'root','install.mjs').stdout.toString().split('\0').filter(Boolean);
  const dir=path.join(path.dirname(project(t,false)),'kit');
  for(const row of rows){
    const [meta,p]=row.split('\t');
    write(dir,p,call(undefined,'cat-file','blob',meta.split(' ')[2]).stdout);
  }
  return dir;
}
test('the older-install cases name the missing history in a shallow clone',t=>{
  const shallow=path.join(path.dirname(project(t,false)),'shallow');
  git(kit,'clone','-q','--no-checkout','--depth','1',pathToFileURL(kit).href,shallow);
  assert.throws(()=>kitAt(t,'5dc1280',shallow),/git fetch --unshallow/);
  assert.match(read(kit,'tests/README.md'),/git fetch --unshallow/);
});
const guardFile='.claude/hooks/guard-bash.mjs', driftFile='scripts/eng/drift-check.mjs', orchestrator='.claude/skills/orchestrator/SKILL.md';
const codexMarkers=[guardFile+' export const strictGit',guardFile+' export const ownFiles',guardFile+' export const OWNER_STARTS',driftFile+' codex-integrity'];
// What the setup AI does with --show: here the project has no edits of its own to keep.
const update=(r,...files)=>{for(const p of files)write(r,p,show(r,p));fill(r);commit(r,'update')};
test('end to end: Codex is added after an installation from before Codex support is updated',t=>{
  const r=fixture(t,true,kitAt(t,'5dc1280'));
  commit(r,'setup');
  assert.deepEqual(states(r).claude,{lacks:codexMarkers,state:'installed, but older than this kit: update '+guardFile+', '+driftFile+' first (install.mjs --show <file>; see CODEX_SETUP.md)'});
  assert.match(enable(r,'--dry-run').stderr,/Merge the reviewed current interface into \.claude\/hooks\/guard-bash\.mjs/);
  update(r,guardFile,driftFile);
  assert.deepEqual(states(r).claude,{lacks:[],state:'installed'});
  ok(enable(r,'--dry-run'));
  ok(enable(r,'--apply'));
  assert.equal(states(r).codex.state,'installed');
});
test('end to end: the dashboard is added after an installation from before it existed is updated',t=>{
  const r=fixture(t,true,kitAt(t,'997dc4c'));
  commit(r,'setup');
  assert.deepEqual(states(r).claude.lacks.sort(),[...codexMarkers,'CLAUDE.md **Live dashboard.**',orchestrator+' - Live dashboard, when the'].sort());
  assert.equal(states(r).dashboard.state,'not installed');
  refused(r,['--only','dashboard'],dashboardMissing);
  update(r,'CLAUDE.md',orchestrator);
  assert.deepEqual(states(r).claude.lacks,codexMarkers);
  ok(install(r,'--only','dashboard'));
  assert.ok(has(r,'scripts/dashboard/collect.mjs'));
});
