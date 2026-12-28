// The kit record, the update command and the kit-files check (docs/plans/006_update_command.md). Later and earlier kits
// are throwaway clones of this kit with its present files committed on top; the expected texts are worked out here from
// what each side changed, never copied from an output. Every refusal leaves the project's bytes as they were.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {kit,project,fill,record,lastLine,ok,read,write,node,run,git,log} from './helpers.mjs';

const windows=process.platform==='win32';
const recordFile='docs/gate-reports/authority-setup/kit_record.json';
const driftFile='scripts/eng/drift-check.mjs', reviewer='.claude/agents/reviewer.md', settings='.claude/settings.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const lf=b=>b.includes(0)?b:Buffer.from(b.toString('latin1').replaceAll('\r\n','\n'),'latin1');
const raw=(r,p)=>fs.readFileSync(path.join(r,p));
const text=(r,p)=>lf(raw(r,p)).toString('utf8');
const has=(r,p)=>fs.existsSync(path.join(r,p));
const slash=p=>windows?p.replaceAll('\\','/'):p;
const names=dir=>fs.readdirSync(dir,{recursive:true}).map(slash).sort();
// Every file outside .git and the kit's folder with the SHA-256 of its exact bytes.
const bytes=r=>Object.fromEntries(names(r).filter(p=>!/^(?:\.git|engineering_template)(?:\/|$)/.test(p)&&fs.lstatSync(path.join(r,p)).isFile()).map(p=>[p,sha(raw(r,p))]));
const commit=(r,message='change')=>{git(r,'add','-A');git(r,'commit','-qm',message)};
const head=r=>git(r,'rev-parse','HEAD');
const append=(r,p,line)=>write(r,p,read(r,p)+line);
const swap=(r,p,from,to)=>{assert.equal(text(r,p).split(from).length,2,JSON.stringify(from)+' stands once in '+p);write(r,p,text(r,p).replace(from,()=>to))};
const source=p=>'root/'+(p==='CLAUDE.md'?'CLAUDE.template.md':p===settings?'dot-claude/settings.template.json':p.replace(/^\./,'dot-'));

// ---- Kits: made once for the whole file, removed when the process ends ----

const keep={after(){}};
let shelf;
const place=(name)=>path.join(shelf??=project(keep,false),name);
const identity=dir=>{git(dir,'config','user.name','Fixture');git(dir,'config','user.email','test@example.invalid');return dir};
const clone=(from,to)=>{ok(run(path.dirname(to),'git',['clone','-q',from,to]));git(to,'checkout','-q','-B','main');return identity(to)};
const inKit=['install.mjs','update.mjs','components.json','root','keep_authority'];
const older=['1606e6d','5dc1280','51f1b22','857ee4b'];
// This kit with its present files as one commit after the last older version: few versions to compare, however many
// commits a branch or a later main has.
function now(){
  const dir=place('now');
  if(fs.existsSync(dir))return dir;
  place('');clone(kit,dir);
  fs.rmSync(path.join(dir,'root'),{recursive:true});
  for(const p of inKit)if(has(kit,p))fs.cpSync(path.join(kit,p),path.join(dir,p),{recursive:true});
  if(run(dir,'git',['cat-file','-e',older.at(-1)+'^{commit}']).status!==0){
    fs.rmSync(dir,{recursive:true});
    throw Error('Commit '+older.at(-1)+' is not in this clone of the kit. Run git fetch --unshallow, then run the tests again (tests/README.md)');
  }
  git(dir,'reset','-q','--soft',older.at(-1));commit(dir,'the kit under test');
  return dir;
}
// This kit at an earlier commit.
function version(id){
  const dir=place('v-'+id);
  if(fs.existsSync(dir))return dir;
  clone(now(),dir);git(dir,'reset','-q','--hard',id);
  return dir;
}
const freshClone=(t,from=now())=>clone(from,path.join(project(t,false),'kit'));
// A later kit: a clone of `from` with an edit, committed.
function later(t,edit,from=now()){const dir=freshClone(t,from);edit(dir);commit(dir,'later');return dir}

// ---- Projects ----

const install=(r,dir,...args)=>node(r,path.join(dir,'install.mjs'),...args);
const update=(r,dir,...args)=>install(r,dir,'--update',...args);
// Every file as git checks it out: on Windows, or with core.autocrlf=true anywhere, with CRLF.
const checkedOut=r=>{for(const p of git(r,'ls-files','-z').split('\0').filter(p=>p&&fs.statSync(path.join(r,p)).isFile()))fs.unlinkSync(path.join(r,p));git(r,'checkout','--','.')};
const converts=run(kit,'git',['config','--get','core.autocrlf']).stdout.trim()==='true';
// A project set up from a kit, filled and committed, as the setup guide leaves it.
function setUp(t,dir,{args=[],known=true,edit,skip}={}){
  const r=project(t);
  record(r,ok(install(r,dir,...args)));
  fill(r,skip);
  if(!known)fs.rmSync(path.join(r,recordFile),{force:true});
  edit?.(r);
  commit(r,'setup');
  if(converts)checkedOut(r);
  return r;
}
const plain=out=>out.replaceAll('\r\n','\n');
// The entries of one list of the output, by its title.
function list(out,title){
  const lines=plain(out).split('\n'), at=lines.findIndex(l=>l.startsWith(title+': '));
  if(at<0)return [];
  const rest=lines.slice(at+1), end=rest.findIndex(l=>!l.startsWith('  '));
  return rest.slice(0,end<0?rest.length:end).filter(l=>!l.startsWith('   ')).map(l=>l.slice(2));
}
const first=entries=>entries.map(e=>e.split(/ \(|, |: /)[0]);
const lists=out=>plain(out).split('\n').filter(l=>!l.startsWith('update: ')).join('\n');
const versions=out=>plain(out).split('\n').filter(l=>/^(?:authority|claude|dashboard)(?:, [a-z]+)*: /.test(l));
function refused(r,dir,args,message,cwd=r){
  const before=bytes(r), status=run(r,'git',['status','--porcelain']).stdout, res=install(cwd,dir,'--update',...args);
  assert.equal(plain(res.stderr),'install: '+message+'\n','refusal of '+JSON.stringify(args));
  assert.equal(res.status,2);
  assert.deepEqual(bytes(r),before,'a refused run wrote something');
  assert.equal(run(r,'git',['status','--porcelain']).stdout,status);
}
const usage='Usage: node engineering_template/install.mjs [--list-components] [--only a,b | --skip a,b] [--keep-authority <folder>] [--show <path>] [--dry-run] [--force] [--update [--from <commit>]]';
const damaged=reason=>recordFile+' is damaged: '+reason+'. Restore it from git, then run again.';
const drift=(r,...args)=>node(r,driftFile,...args);
const check=(r,...args)=>{
  const lines=plain(drift(r,...args).stdout).split('\n'), at=lines.findIndex(l=>/^(?:PASS|WARN|FAIL) kit-files$/.test(l));
  if(at<0)return null;
  const end=lines.findIndex((l,i)=>i>at&&!l.startsWith('    '));
  return [lines[at],...lines.slice(at+1,end).map(l=>l.trim())];
};
const law='docs/authority/system_constitution.md', index='docs/INDEX.md', follow='docs/follow_ups.md', atLaunch='docs/operations/things_to_do_at_launch.md';
const records=[follow,'docs/manual_smoke_check.md','docs/plan_sequence.md',atLaunch];
const isLaw=p=>p.startsWith('docs/authority/');
const ownText=p=>isLaw(p)||records.includes(p)||p===index;
// Phases 2 to 4 of the setup guide: the rules, the index and the records are filled inside the kit folder.
function fillKit(dir){
  for(const p of names(path.join(dir,'root/docs/authority')))if(p.endsWith('.md'))append(dir,'root/docs/authority/'+p,'\nThe owner decided this.\n');
  append(dir,'root/'+index,'\n| docs/archive/ | ours |\n');
  for(const p of [follow,atLaunch])append(dir,'root/'+p,'\n- Renew the token: only the owner.\n');
}
const readRecord=r=>JSON.parse(read(r,recordFile));
const needRecord=r=>assert.ok(has(r,recordFile),'the installation wrote no '+recordFile);
// What an installation writes: the kit's files under their installed names.
const installed=dir=>names(path.join(dir,'root')).filter(p=>p!=='gitignore.append.txt'&&fs.statSync(path.join(dir,'root',p)).isFile())
  .map(p=>p.split('/').map(s=>s==='CLAUDE.template.md'?'CLAUDE.md':s.replace(/^dot-/,'.').replace(/\.template\.json$/,'.json')).join('/')).sort();

// ---- record: ----

test('record: an installation writes the commit, the parts and the digests, last',t=>{
  const dir=now(), r=project(t), out=ok(install(r,dir)), wrote='install: wrote the kit record '+recordFile;
  needRecord(r);
  const lines=plain(out).trim().split('\n');
  assert.equal(lines.at(-3),wrote);
  assert.match(lines.at(-1),/^installer-run: \S+ files-created=84 /,'the record is not counted');
  const {schema,parts,files}=readRecord(r);
  assert.deepEqual({schema,parts},{schema:1,parts:{authority:head(dir),claude:head(dir),dashboard:head(dir)}});
  assert.deepEqual(Object.keys(files),installed(dir));
  for(const [p,d] of Object.entries(files))assert.equal(d,ownText(p)?null:sha(lf(raw(dir,source(p)))),p);
  assert.equal(raw(r,recordFile).includes('\r\n'),raw(dir,'components.json').includes('\r\n'));
  const dry=project(t), would=ok(install(dry,dir,'--dry-run'));
  assert.match(would,/^install: would write the kit record docs\/gate-reports\/authority-setup\/kit_record\.json$/m);
  assert.deepEqual(bytes(dry),{});
  // Last: a run stopped after the last kit file and .gitignore has no record yet, and a file that went to .new is in it.
  const stop=freshClone(t);
  swap(stop,'install.mjs','// after-write','if((globalThis.writes=(globalThis.writes??0)+1)===85)process.exit(73);');
  const s=project(t);
  assert.equal(install(s,stop).status,73);
  assert.deepEqual([has(s,'.gitignore'),has(s,recordFile)],[true,false]);
  const mine=project(t);
  write(mine,'CLAUDE.md','# Mine\n');
  ok(install(mine,dir));
  assert.equal(readRecord(mine).files['CLAUDE.md'],files['CLAUDE.md']);
});
test('record: a kit folder filled as the setup guide says gives the same record as a fresh clone',t=>{
  const dir=freshClone(t), r=project(t), fresh=project(t);
  fillKit(dir);
  write(dir,'.git/info/exclude','*.swp\n');
  write(dir,'root/docs/plans/.DS_Store','finder');write(dir,'root/dot-claude/x.swp','swap');write(dir,'root/scripts/eng/a.txt','a');
  ok(install(r,dir));ok(install(fresh,now()));
  needRecord(r);
  assert.deepEqual(readRecord(r),readRecord(fresh));
  assert.ok(has(r,'docs/plans/.DS_Store')&&has(r,'scripts/eng/a.txt')&&has(r,'.claude/x.swp'),'strays are installed as before');
  assert.match(read(r,law),/The owner decided this/);
});
test('record: a kit without its own history, or with another kit file changed, is recorded as null',t=>{
  const none={authority:null,claude:null,dashboard:null}, commits=Object.fromEntries(Object.keys(none).map(p=>[p,head(now())]));
  const parts=(dir,r=project(t))=>{ok(install(r,dir));needRecord(r);return readRecord(r).parts};
  // A zip download inside the project's own repository, which has a commit of its own.
  const r=project(t), zip=path.join(r,'engineering_template');
  write(r,'a.txt','a');commit(r);
  fs.cpSync(now(),zip,{recursive:true,filter:p=>path.basename(p)!=='.git'});
  assert.deepEqual(parts(zip,r),none);
  assert.equal(Object.values(readRecord(r).files).filter(d=>d===null).length,15,'ten rules files, four records and the index');
  for(const change of [d=>append(d,source(reviewer),'\nx\n'),d=>fs.unlinkSync(path.join(d,source('docs/templates/epic.md'))),d=>append(d,'components.json','\n'),
    d=>append(d,'keep_authority/invariant_registry.md','\nx\n')]){
    const dir=freshClone(t);change(dir);
    assert.deepEqual(parts(dir),none,String(change));
  }
  const dir=freshClone(t);
  append(dir,'README.md','\nx\n');
  assert.deepEqual(parts(dir),commits,'a file that is not installed does not count');
  // The same folder under another spelling: a link to it, or on Windows other letters.
  const other=windows?dir.toUpperCase():path.join(path.dirname(dir),'link');
  if(!windows)fs.symlinkSync(dir,other);
  assert.deepEqual(parts(other),commits);
});
test('record: a part added later joins the record',t=>{
  const r=project(t), dir=later(t,d=>append(d,source('scripts/dashboard/wrap-publish.mjs'),'// later\n'));
  record(r,ok(install(r,now(),'--skip','dashboard')));
  needRecord(r);
  const before=readRecord(r);
  assert.deepEqual(Object.keys(before.parts),['authority','claude']);
  assert.equal(Object.keys(before.files).some(p=>p.startsWith('scripts/dashboard/')),false);
  ok(install(r,dir,'--only','dashboard'));
  const after=readRecord(r);
  assert.deepEqual(after.parts,{authority:head(now()),claude:head(now()),dashboard:head(dir)});
  for(const [p,d] of Object.entries(before.files))assert.equal(after.files[p],d);
  assert.deepEqual(Object.keys(after.files),installed(dir));
  assert.equal(after.files['scripts/dashboard/wrap-publish.mjs'],sha(lf(raw(dir,source('scripts/dashboard/wrap-publish.mjs')))));
});
const badRecords=good=>[
  ['{"schema": 1,',/^it is not valid JSON: /],
  [{...good,schema:2},'it must be an object with "schema": 1, "parts" and "files"'],
  [{schema:1,parts:good.parts},'it must be an object with "schema": 1, "parts" and "files"'],
  [{...good,parts:{...good.parts,extra:null}},'unknown part "extra"'],
  ...['main','--all','abc123','a'.repeat(41),'A'.repeat(40),7].map(v=>[{...good,parts:{...good.parts,claude:v}},'the commit of "claude" is '+JSON.stringify(v)+', not 40 hexadecimal characters or null']),
  ...['../x.md','docs//a.md','.git/config','C:\\a'].map(p=>[{...good,files:{...good.files,[p]:null}},'unsafe path '+JSON.stringify(p)]),
  [{...good,files:{...good.files,'CLAUDE.md':'abc'}},'the digest of CLAUDE.md is not 64 hexadecimal characters or null'],
  [{...good,files:{...good.files,[driftFile]:null}},'the digest of '+driftFile+' is null'],
];
test('record: a damaged record is refused before the first write',t=>{
  const r=project(t);
  record(r,ok(install(r,now(),'--skip','dashboard')));
  needRecord(r);
  const good=readRecord(r);
  for(const [bad,reason] of badRecords(good)){
    write(r,recordFile,typeof bad==='string'?bad:JSON.stringify(bad));
    const before=bytes(r);
    for(const args of [[],['--dry-run']]){
      const res=install(r,now(),'--only','dashboard',...args);
      if(typeof reason==='string')assert.equal(plain(res.stderr),'install: '+damaged(reason)+'\n');
      else assert.match(res.stderr.replace(/^install: \S+ is damaged: /,''),reason);
      assert.equal(res.status,2);
      assert.deepEqual(bytes(r),before);
    }
  }
});

// ---- update: ----

const brief='docs/templates/builder_brief.md', epic='docs/templates/epic.md', gate='docs/templates/gate_report.md';
const planLint='scripts/eng/plan-lint.mjs', collect='scripts/dashboard/collect.mjs';
// A line of its own before the n-th "## " heading: away from the lines the setup fills.
const placed=(whole,line,n=2)=>{const at=[...whole.matchAll(/^## /gm)][n-1]?.index;assert.ok(at,'the text has '+n+' headings');return whole.slice(0,at)+line+'\n\n'+whole.slice(at)};
const inMiddle=(r,p,line,n)=>write(r,p,placed(text(r,p),line,n));
test('update: an untouched file is replaced, an edited one merged, a conflict leaves it and writes a marked .new',t=>{
  const dir=later(t,d=>{
    append(d,source(brief),'Kit line.\n');append(d,source(planLint),'// kit line\n');
    inMiddle(d,source('CLAUDE.md'),'A new line of the kit.');append(d,source(epic),'Kit end.\n');append(d,source(gate),'Same end.\n');
  });
  const r=setUp(t,now(),{edit:r=>{append(r,'CLAUDE.md','\n## Own\n\nUse tabs.\n');append(r,epic,'Own end.\n');append(r,gate,'Same end.\n')}});
  const before=bytes(r), mine=text(r,'CLAUDE.md'), old=text(r,epic).replace('Own end.\n','');
  const out=ok(update(r,dir));
  assert.deepEqual(versions(out),['authority, claude, dashboard: recorded: '+head(now())]);
  assert.deepEqual(list(out,'replaced'),[brief+' (the project never changed it), 1 line came in',planLint+' (the project never changed it), 1 line came in']);
  assert.deepEqual(list(out,'merged'),['CLAUDE.md, 1 line came in']);
  assert.deepEqual(list(out,'written as .new'),[epic+'.new: a conflict, marked in the text']);
  assert.equal(text(r,brief),text(dir,source(brief)));
  assert.equal(text(r,planLint),text(dir,source(planLint)));
  assert.equal(text(r,'CLAUDE.md'),placed(mine,'A new line of the kit.'));
  assert.equal(text(r,epic+'.new'),old+'<<<<<<< this project\nOwn end.\n||||||| kit before\n=======\nKit end.\n>>>>>>> kit now\n');
  const after=bytes(r);
  assert.deepEqual(Object.keys(after).filter(p=>after[p]!==before[p]),[...new Set(['CLAUDE.md',recordFile,brief,epic+'.new',planLint])].sort());
  const {parts,files}=readRecord(r);
  assert.deepEqual(parts,{authority:head(dir),claude:head(dir),dashboard:head(dir)});
  for(const [p,d] of Object.entries(files))assert.equal(d,ownText(p)?null:sha(lf(raw(dir,source(p)))),p);
  assert.equal(names(r).some(p=>p.endsWith('.tmp')),false);
});
test('update: new, deleted, colliding and removed files, and a run that only writes the record',t=>{
  const fresh='.claude/skills/fresh/SKILL.md', ours='docs/templates/ours.md', same='docs/templates/same.md', moved='docs/templates/moved.md', renamed='docs/templates/worker_brief.md';
  const dir=later(t,d=>{
    write(d,source(fresh),'fresh\n');write(d,source(ours),'the kit\'s\n');write(d,source(same),'same\n');
    fs.renameSync(path.join(d,source(gate)),path.join(d,source(moved)));append(d,source(epic),'Kit end.\n');append(d,source(planLint),'// kit\n');
    fs.renameSync(path.join(d,source(brief)),path.join(d,source(renamed)));
  });
  const r=setUp(t,now(),{edit:r=>{
    for(const p of [epic,brief])fs.unlinkSync(path.join(r,p));
    write(r,ours,'the project\'s\n');write(r,same,'same\n');
    // A project whose repository has SHA-256 object names; the kit's has SHA-1.
    fs.rmSync(path.join(r,'.git'),{recursive:true});git(r,'init','-q','-b','trunk','--object-format=sha256');identity(r);
  }});
  const out=ok(update(r,dir));
  assert.deepEqual(list(out,'created'),[fresh,moved,renamed]);
  assert.deepEqual(list(out,'written as .new'),[ours+'.new: the project has its own file there']);
  assert.deepEqual(list(out,'deleted by the project, left out'),[brief+': no longer in the kit; if a created file is its new name, decide whether the project wants it',epic]);
  assert.deepEqual(list(out,'no longer in the kit, not deleted'),[gate]);
  assert.match(out,/^next: read the git diff of each replaced and merged file; take out again what the project had removed on purpose and the kit moved$/m);
  assert.deepEqual([text(r,ours),text(r,ours+'.new'),has(r,epic),has(r,gate),text(r,fresh)],['the project\'s\n','the kit\'s\n',false,true,'fresh\n']);
  const {files}=readRecord(r);
  assert.deepEqual([epic in files,gate in files,files[ours],files[same]],[false,false,sha('the kit\'s\n'),sha('same\n')]);
  write(r,ours,read(r,ours+'.new'));fs.unlinkSync(path.join(r,ours+'.new'));commit(r,'settled');
  // The deleted file stays out of the next update too, and the kit's removal is said once.
  const again=ok(update(r,dir));
  assert.match(lastLine(again),/^update: nothing to do/);
  assert.deepEqual(list(again,'deleted by the project, left out'),[epic]);
  // A later kit that changes no text of this project: only the record moves on.
  const next=later(t,d=>append(d,'keep_authority/invariant_registry.md','\nx\n'),dir), before=bytes(r);
  const only=ok(update(r,next));
  assert.match(only,/^update: only the record differs: docs\/gate-reports\/authority-setup\/kit_record\.json$/m);
  const after=bytes(r);
  assert.deepEqual(Object.keys(after).filter(p=>after[p]!==before[p]),[recordFile]);
  assert.equal(readRecord(r).parts.claude,head(next));
});
test('update: a merge that breaks a file, names a key twice or changes ci.yml on both sides, and text that cannot be merged, go to .new with the reason',t=>{
  const ci='.github/workflows/ci.yml', tokens='scripts/dashboard/tokens.mjs', handoff='docs/templates/handoff.md', plan='docs/templates/plan.md', review='docs/templates/review_findings.md';
  const hook='.claude/hooks/session-start.mjs';
  const marked='.claude/marked.json';
  const base=later(t,d=>{for(const p of ['.claude/extra.json',marked])write(d,source(p),'{\n  "a": 1,\n  "b": 2,\n  "c": 3,\n  "d": 4,\n  "e": 5\n}\n')});
  const dir=later(t,d=>{
    swap(d,source(settings),'  "hooks": {','  "permissions": {\n    "deny": ["Read(kit)"]\n  },\n  "hooks": {');
    swap(d,source('.claude/extra.json'),'  "a": 1,','  "a": 10,');swap(d,source(marked),'  "e": 5','  "e": 50');
    append(d,source(ci),'# kit\n');append(d,source(tokens),'const added = 1;\n');append(d,source(hook),'// kit\n');
    for(const p of [handoff,plan,review])append(d,source(p),'Kit end.\n');
  },base);
  const r=setUp(t,base,{edit:r=>{
    git(r,'config','core.autocrlf','false'); // so that mixed line endings can be committed
    write(r,settings,text(r,settings).replace(/\n\}\s*$/,',\n  "permissions": {\n    "deny": ["Read(own)"]\n  }\n}\n'));
    swap(r,'.claude/extra.json','  "e": 5','  "e": 5 // ours');
    write(r,marked,'\ufeff'+text(r,marked)); // a byte order mark is no reason for a .new
    write(r,hook,text(r,hook).replaceAll('\n','\r\n'));
    swap(r,ci,text(r,ci).split('\n')[0],'# ours');
    const program=text(r,tokens), at=program.search(/^import /m);
    write(r,tokens,program.slice(0,at)+'const added = 2;\n'+program.slice(at));
    fs.writeFileSync(path.join(r,handoff),Buffer.concat([raw(r,handoff),Buffer.from([0,10])]));
    fs.writeFileSync(path.join(r,plan),Buffer.concat([raw(r,plan),Buffer.from([0xe9,10])]));
    write(r,review,text(r,review).replace('\n','\r\n')+'Ours.\n');
  }});
  const before=bytes(r), out=ok(update(r,dir));
  assert.deepEqual(list(out,'written as .new'),[
    '.claude/extra.json.new: the merged text does not parse',
    settings+'.new: the merged text names the key "permissions" twice',
    ci+'.new: changed on both sides; a .yml file is never merged unseen',
    handoff+'.new: cannot be merged (a NUL byte); this is the kit\'s text',
    plan+'.new: cannot be merged (not UTF-8); this is the kit\'s text',
    review+'.new: cannot be merged (mixed line endings); this is the kit\'s text',
    tokens+'.new: the merged text does not parse']);
  assert.deepEqual(list(out,'replaced'),[hook+' (the project never changed it), 1 line came in']);
  assert.equal(raw(r,hook).toString(),text(dir,source(hook)).replaceAll('\n','\r\n'),'a text committed with CRLF keeps it, without any git setting');
  assert.deepEqual(list(out,'merged'),[marked+', 1 line came in']);
  assert.equal(text(r,marked),'\ufeff'+text(dir,source(marked)));
  const after=bytes(r);
  for(const p of ['.claude/extra.json',settings,ci,handoff,plan,review,tokens])assert.equal(after[p],before[p],p);
  for(const p of [handoff,plan,review])assert.equal(text(r,p+'.new'),text(dir,source(p)));
  assert.match(read(r,settings+'.new'),/Read\(kit\)[^]*Read\(own\)/);
  assert.match(text(r,ci+'.new'),/^# ours\n[^]*\n# kit\n$/);
});
test('update: line endings and mode are what the project checks out',t=>{
  const crlf='docs/templates/handoff.md', fresh='docs/templates/fresh.md', freshProgram='scripts/eng/fresh.mjs';
  const r=setUp(t,now(),{edit:r=>{
    for(const p of Object.keys(bytes(r)))write(r,p,text(r,p));
    write(r,'.gitattributes','*.mjs text eol=lf\n');
    append(r,collect,'// own end\n');append(r,brief,'Own end.\n');inMiddle(r,epic,'Own title line.');
    write(r,crlf,text(r,crlf).replaceAll('\n','\r\n'));
    git(r,'config','core.autocrlf','false');
    if(!windows)for(const p of [planLint,collect])fs.chmodSync(path.join(r,p),0o755);
  }});
  git(r,'config','core.autocrlf','true');git(r,'config','core.safecrlf','true');
  checkedOut(r);
  assert.ok(raw(r,epic).includes('\r\n')&&!raw(r,planLint).includes('\r'),'the fixture has both forms');
  const dir=later(t,d=>{
    for(const p of [epic,crlf,gate])append(d,source(p),'Kit end.\n');
    for(const p of [planLint,collect])append(d,source(p),'// kit end\n');
    append(d,source(brief),'Kit end.\n');
    write(d,source(fresh),'one\ntwo\n');write(d,source(freshProgram),'// one\n');
  });
  const out=ok(update(r,dir));
  assert.deepEqual(first(list(out,'written as .new')),[brief+'.new',collect+'.new']);
  const every=(p,eol)=>assert.equal(raw(r,p).toString('latin1').replaceAll('\r\n','\n').replaceAll('\n',eol),raw(r,p).toString('latin1'),p+' has one kind of line ending');
  for(const p of [epic,crlf,gate,fresh,brief+'.new',recordFile])every(p,'\r\n');
  for(const p of [planLint,freshProgram,collect+'.new'])every(p,'\n');
  if(!windows)assert.deepEqual([planLint,collect+'.new',fresh,brief+'.new'].map(p=>fs.statSync(path.join(r,p)).mode&0o111),[0o111,0o111,0,0],'a .new has the mode of the file it replaces');
  for(const p of [brief,collect])fs.renameSync(path.join(r,p+'.new'),path.join(r,p));
  const added=run(r,'git',['add','-A']);
  assert.equal(added.status,0,added.stderr);
  // In the repository the text committed with CRLF still has it, and the others have LF.
  const blob=p=>run(r,'git',['cat-file','blob',':'+p]).stdout;
  assert.equal(blob(crlf),text(dir,source(crlf)).replaceAll('\n','\r\n'));
  for(const p of [epic,gate,fresh,planLint,recordFile])assert.equal(blob(p).includes('\r'),false,p);
});
test('update: tokens to fill and .gitignore lines are listed and added',t=>{
  const fresh='.claude/skills/fresh/SKILL.md';
  const base=later(t,d=>{append(d,'root/gitignore.append.txt','old-kit/\n');swap(d,'components.json','"gitignore": [".claude/settings.local.json",','"gitignore": ["old-kit/", ".claude/settings.local.json",')});
  const dir=later(t,d=>{
    write(d,source(fresh),'Use {{NEW_TOOL}} and {{PLACEHOLDER}}.\n');
    inMiddle(d,source('CLAUDE.md'),'Ask {{NEW_PERSON}}.\n\n<!-- SETUP: name the person. -->');
    append(d,source(brief),'{{TEMPLATE_TOKEN}}\n');append(d,source(planLint),'// {{PROGRAM_TOKEN}}\n');
    append(d,'root/gitignore.append.txt','new-kit/\n');swap(d,'components.json','"gitignore": ["old-kit/",','"gitignore": ["new-kit/", "old-kit/",');
    // A line of the dashboard, which this project does not have.
    append(d,'root/gitignore.append.txt','board-kit/\n');
    const parts=JSON.parse(read(d,'components.json'));parts.components.find(p=>p.id==='dashboard').gitignore.push('board-kit/');write(d,'components.json',JSON.stringify(parts,null,2)+'\n');
  },base);
  const r=setUp(t,base,{args:['--skip','dashboard'],edit:r=>{
    git(r,'config','core.autocrlf','false'); // so that mixed line endings can be committed
    write(r,'.gitignore','own/\r\n'+text(r,'.gitignore').replace('old-kit/\n','').replace('.project-map/\n','')+'dist');
    write(r,'CLAUDE.md',text(r,'CLAUDE.md')+'\nWrite {{OWN_TOKEN}} there.\n'); // whole, so that a CRLF checkout does not make it mixed
  }});
  const ignore=raw(r,'.gitignore').toString(), out=ok(update(r,dir));
  assert.deepEqual(list(out,'.gitignore lines added'),['new-kit/']);
  assert.equal(raw(r,'.gitignore').toString(),ignore+'\nnew-kit/\n','lines the project removed stay removed, and mixed line endings stay as they are');
  assert.deepEqual(list(out,'to fill'),['{{NEW_TOOL}} in '+fresh,'{{NEW_PERSON}} in CLAUDE.md','<!-- SETUP: name the person. --> in CLAUDE.md'],'what the project already had is not listed');
});
test('update: rules documents and records are never changed, and are named, new ones too',t=>{
  const newLaw='docs/authority/privacy.md', newRecord='docs/new_record.md', smoke='docs/manual_smoke_check.md', taken='docs/plan_sequence.md';
  const dir=later(t,d=>{
    append(d,'root/'+law,'\nA sharper rule.\n');write(d,'root/'+newLaw,'# Privacy\n');for(const p of [follow,taken])append(d,'root/'+p,'\n## A new heading\n');append(d,'root/'+index,'\nKit line.\n');
    write(d,'root/'+newRecord,'# New record\n');
    swap(d,'components.json','"docs/follow_ups.md",\n        "docs/gate-reports/"','"docs/follow_ups.md",\n        "docs/new_record.md",\n        "docs/gate-reports/"');
    assert.match(read(d,'components.json'),/"records": \[/,'components.json names no records');
    swap(d,'components.json','"records": [','"records": ["docs/new_record.md", ');
  });
  // One project filled its rules and records, the other left them as installed: neither is written.
  for(const filled of [true,false]){
    const r=setUp(t,now(),{edit:r=>{if(filled)for(const p of [law,follow])append(r,p,'\nOurs.\n');fs.unlinkSync(path.join(r,smoke));write(r,taken,text(dir,source(taken)))}});
    const before=bytes(r), out=ok(update(r,dir)), after=bytes(r);
    assert.deepEqual(list(out,'rules documents the kit changed, never written'),[newLaw+': new in the kit',law]);
    assert.deepEqual(list(out,'records the kit changed, never written'),[follow],'not the one that already has the kit\'s text');
    assert.deepEqual(list(out,'created'),[newRecord]);
    assert.equal(text(r,newRecord),'# New record\n');
    for(const p of Object.keys(before))if(isLaw(p)||records.includes(p))assert.equal(after[p],before[p],p);
    assert.deepEqual([has(r,newLaw),has(r,smoke),names(r).some(p=>p.endsWith('.new'))],[false,false,false]);
    assert.deepEqual(first(list(out,'merged')).concat(first(list(out,'replaced'))),[index]);
    const {files}=readRecord(r);
    assert.deepEqual([files[law],files[follow],files[newRecord],files[index]],[null,null,null,null]);
    commit(r,'updated');
    const again=ok(update(r,dir));
    assert.deepEqual([...list(again,'rules documents the kit changed, never written'),...list(again,'records the kit changed, never written')],[],'named once');
  }
});
test('update: the dry run prints the same list and writes nothing',t=>{
  const dir=later(t,d=>{append(d,source(brief),'Kit line.\n');append(d,source(epic),'Kit end.\n');inMiddle(d,source('CLAUDE.md'),'Kit.');append(d,'root/'+law,'\nx\n');write(d,source('.claude/new.md'),'{{X}}\n')});
  const r=setUp(t,now(),{edit:r=>append(r,epic,'Own end.\n')});
  // Clean files that git status does not look at: the update writes them, and the change must not stay hidden.
  git(r,'update-index','--skip-worktree','--',brief,epic);git(r,'update-index','--assume-unchanged','--','CLAUDE.md',epic);
  const before=bytes(r), index=sha(raw(r,'.git/index'));
  const dry=ok(update(r,dir,'--dry-run'));
  assert.deepEqual(bytes(r),before);
  assert.equal(sha(raw(r,'.git/index')),index);
  assert.match(lastLine(dry),/^update: dry run: nothing was written$/);
  const real=ok(update(r,dir));
  assert.equal(lists(dry),lists(real));
  assert.equal(list(real,'replaced').length+list(real,'merged').length+list(real,'written as .new').length+list(real,'created').length,4);
  assert.notDeepEqual(bytes(r),before);
  fs.renameSync(path.join(r,epic+'.new'),path.join(r,epic));
  const shown=()=>git(r,'status','--porcelain').split('\n').map(l=>l.trim().slice(2)).filter(p=>[brief,epic,'CLAUDE.md'].includes(p)).sort();
  assert.deepEqual(shown(),[],'the fixture hides the three files');
  const hidden=plain(real).split('\n').filter(l=>/update-index/.test(l)), says=(mark,...files)=>'next: git status hides the change in files marked '+mark+'. Show it: git update-index --no-'+mark+' -- '+files.join(' ');
  assert.deepEqual(hidden,[says('skip-worktree',brief,epic),says('assume-unchanged','CLAUDE.md',epic)]);
  for(const l of hidden)git(r,...l.split('git ').at(-1).split(' '));
  assert.deepEqual(shown(),['CLAUDE.md',brief,epic]);
  assert.doesNotMatch(ok(update(setUp(t,now()),dir)),/update-index/,'only said when a file is marked');
});
test('update: a stopped run is finished by the same command, and a repeat writes nothing',t=>{
  const dir=later(t,d=>{
    append(d,source(brief),'Kit line.\n');append(d,source(epic),'Kit end.\n');inMiddle(d,source('CLAUDE.md'),'Kit.');write(d,source('.claude/new.md'),'new\n');
    append(d,'root/gitignore.append.txt','new-kit/\n');swap(d,'components.json','"gitignore": [".claude/settings.local.json",','"gitignore": ["new-kit/", ".claude/settings.local.json",');
  });
  const r=setUp(t,now(),{edit:r=>append(r,epic,'Own end.\n')}), at=bytes(r);
  const reset=()=>{git(r,'reset','-q','--hard');git(r,'clean','-qfd');assert.deepEqual(bytes(r),at)};
  const whole=ok(update(r,dir)), wanted=bytes(r), total=Object.keys(wanted).filter(p=>wanted[p]!==at[p]).length;
  assert.equal(total,6);
  const mtimes=()=>Object.keys(wanted).map(p=>fs.statSync(path.join(r,p),{bigint:true}).mtimeNs);
  const times=mtimes(), repeat=ok(update(r,dir));
  assert.equal(lists(repeat),lists(whole),'the same command plans the same');
  assert.match(lastLine(repeat),/^update: nothing to do/);
  assert.deepEqual(mtimes(),times);
  const stop=freshClone(t,dir), program=read(stop,'install.mjs');
  assert.equal(program.split('// after-write').length,2);
  const rename='renameSync(target + TEMPORARY, target);';
  assert.equal(program.split(rename).length,2);
  const tmp=path.join(project(t,false),'tmp');fs.mkdirSync(tmp);
  for(let n=1;n<=total;n++)for(const inside of n===1||n===total?[false,true]:[false]){
    reset();
    // Stopped after the n-th write, or inside it: half a temporary file is left.
    write(stop,'install.mjs',inside
      ?program.replace(rename,'if((globalThis.writes=(globalThis.writes??0)+1)==='+n+'){writeFileSync(target + TEMPORARY, data.subarray(0, 3));process.exit(73);}'+rename)
      :program.replace('// after-write','if((globalThis.writes=(globalThis.writes??0)+1)==='+n+')process.exit(73);'));
    assert.equal(run(r,process.execPath,[path.join(stop,'install.mjs'),'--update'],undefined,{TMPDIR:tmp,TEMP:tmp,TMP:tmp}).status,73);
    assert.deepEqual(fs.readdirSync(tmp),[],'a stopped run leaves no temporary folder');
    const half=bytes(r);
    assert.equal(Object.keys(half).filter(p=>!p.endsWith('.tmp')&&half[p]!==at[p]).length,inside?n-1:n);
    assert.equal(half[recordFile]!==at[recordFile],!inside&&n===total,'the record comes last');
    assert.equal(lists(ok(update(r,dir))),lists(whole));
    assert.deepEqual(bytes(r),wanted,'stopped at write '+n);
  }
  // A write that fails, as on a full disk: no stack trace, and the same command finishes it.
  reset();
  write(stop,'install.mjs',program.replace(rename,"if((globalThis.writes=(globalThis.writes??0)+1)===3)throw Error('ENOSPC: no space left on device');"+rename));
  const full=update(r,stop);
  assert.equal(full.status,2,full.stderr);
  assert.equal(plain(full.stderr),'install: the update stopped at '+brief+': ENOSPC: no space left on device. Put that right, then run the same command again: it finishes the rest.\n');
  assert.equal(lists(ok(update(r,dir))),lists(whole));
  assert.deepEqual(bytes(r),wanted);
  // A settled .new is the project's own work: it must be committed first.
  fs.renameSync(path.join(r,epic+'.new'),path.join(r,epic));
  refused(r,dir,[],'commit or remove these changes first: '+epic+'.');
  commit(r,'updated');
  assert.match(lastLine(ok(update(r,dir))),/^update: nothing to do/);
});
const added={invariant_registry:'invariant_registry.json',error_codes:'registries/error_codes.json',bounds:'registries/bounds.json',variable_sources:'registries/variable_registry_sources.json',invariant_schema:'invariant_registry.md'};
// The owner's own rules documents in docs/rules with their map; the newest approval holds the digest of every text.
function ownRules(r,dir){
  const folder='docs/rules', own={'PRD.md':'constitution','ARCH.md':'architecture'};
  write(r,folder+'/PRD.md','# Our product\r\n\r\nNever lose an order.\r\n');write(r,folder+'/ARCH.md','# How\n\nOne database.');
  const documents=[...Object.entries(own).map(([p,role])=>({path:p,role,eol:'lf'})),...Object.entries(added).map(([role,p])=>({path:p,role,eol:'lf',added_by_kit:true}))];
  const map={schema:1,folder,order:documents.map(d=>d.path),documents,approvals:[{on:'2026-12-20',by:'Sam Owner',words:'Yes.',documents:{}}]};
  const save=()=>write(r,folder+'/authority_map.json',JSON.stringify(map,null,2)+'\n');
  save();
  for(const d of documents)map.approvals[0].documents[d.path]=sha(lf(Buffer.from(d.added_by_kit?ok(install(r,dir,'--show',folder+'/'+d.path,'--keep-authority',folder)):read(r,folder+'/'+d.path))));
  save();
  return {map,save};
}
test('update: a kept rules folder stays byte for byte and merged text names it',t=>{
  const r=project(t), dir=now(), {map,save}=ownRules(r,dir), filled='docs/rules/registries/bounds.json';
  record(r,ok(install(r,dir,'--keep-authority','docs/rules')));
  needRecord(r);
  assert.deepEqual(readRecord(r).parts,{claude:head(dir),dashboard:head(dir)});
  assert.equal(Object.keys(readRecord(r).files).some(p=>p.startsWith('docs/rules/')||isLaw(p)),false);
  fill(r,'docs/rules');
  // A ruling filled one of the lists the kit added.
  write(r,filled,read(r,filled).replace(/\}\s*$/,',"ruled": true}\n').replace(/\n,/,','));JSON.parse(read(r,filled));
  map.approvals.push({...map.approvals[0],documents:{...map.approvals[0].documents,'registries/bounds.json':sha(lf(raw(r,filled)))}});save();
  append(r,'CLAUDE.md','\n## Own\n');
  commit(r,'setup');
  const next=later(t,d=>{inMiddle(d,source('CLAUDE.md'),'First read docs/authority/architecture.md.');append(d,source(epic),'See docs/authority/system_constitution.md.\n');append(d,'root/'+law,'\nx\n')});
  // The commit of another kit than the one whose digests stand there.
  const good=read(r,recordFile);
  write(r,recordFile,JSON.stringify({...JSON.parse(good),parts:{claude:head(next),dashboard:head(next)}}));commit(r,'another commit');
  refused(r,next,[],damaged('the digest of CLAUDE.md is not that of kit '+head(next)));
  git(r,'reset','-q','--hard','HEAD^');
  // A name the kit's path rule does not allow, in a folder that is the owner's.
  if(!windows){write(r,'docs/rules/a\\b.txt','mine');commit(r,'an odd name')}
  const folder=()=>Object.entries(bytes(r)).filter(([p])=>p.startsWith('docs/rules/')), before=folder();
  // The user's own ignore file has no say in the temporary repositories.
  const settingsFile=path.join(project(t,false),'gitconfig'), ignoreFile=path.join(path.dirname(settingsFile),'ignore');
  fs.writeFileSync(ignoreFile,'*.md\n');fs.writeFileSync(settingsFile,'[core]\n\texcludesFile = '+JSON.stringify(slash(ignoreFile))+'\n');git(r,'config','core.excludesFile',path.join(path.dirname(settingsFile),'none'));
  const out=ok(run(r,process.execPath,[path.join(next,'install.mjs'),'--update'],undefined,{GIT_CONFIG_GLOBAL:settingsFile}));
  assert.deepEqual(folder(),before);
  assert.match(text(r,'CLAUDE.md'),/\n\nFirst read docs\/rules\/ARCH\.md\.\n/);
  assert.match(text(r,epic),/See docs\/rules\/PRD\.md\.\n$/);
  assert.deepEqual([has(r,'docs/authority'),list(out,'rules documents the kit changed, never written').length,first(list(out,'merged')),first(list(out,'replaced'))],[false,0,['CLAUDE.md'],[epic]]);
  assert.deepEqual(readRecord(r).parts,{claude:head(next),dashboard:head(next)});
  assert.equal(Object.keys(readRecord(r).files).some(p=>p.startsWith('docs/rules/')||isLaw(p)),false,'nothing of the kept folder is recorded');
  commit(r,'updated');
  // The owner renames a document: the recorded version's text now names the new path, and that is no damage.
  const renamed=p=>p==='ARCH.md'?'HOW.md':p;
  fs.renameSync(path.join(r,'docs/rules/ARCH.md'),path.join(r,'docs/rules/HOW.md'));
  map.order=map.order.map(renamed);for(const d of map.documents)d.path=renamed(d.path);
  map.approvals.push({...map.approvals.at(-1),documents:Object.fromEntries(Object.entries(map.approvals.at(-1).documents).map(([p,d])=>[renamed(p),d]))});save();
  commit(r,'a renamed document');
  assert.deepEqual(versions(ok(update(r,next,'--dry-run'))),['claude, dashboard: recorded: '+head(next)]);
  git(r,'reset','-q','--hard','HEAD^');
  // Without the commit the version is still found by the digests, although a list was filled.
  write(r,recordFile,JSON.stringify({...readRecord(r),parts:{claude:null,dashboard:null}}));commit(r);
  assert.deepEqual(versions(ok(update(r,next))),['claude, dashboard: found by its digests: '+head(next)]);
  // The drift check lists the kept folder with git, whatever the user's shell says about paths.
  const plainly=drift(r).stdout;
  for(const name of ['LITERAL','GLOB','NOGLOB','ICASE'])assert.equal(run(r,process.execPath,[driftFile],undefined,{['GIT_'+name+'_PATHSPECS']:'1'}).stdout,plainly,name);
});
test('update: Codex is upgraded after the commit',t=>{
  const r=setUp(t,now()), codex=(dir,...args)=>node(r,path.join(dir,'enable-codex.mjs'),...args);
  ok(codex(now(),'--apply'));commit(r,'codex');
  const skill='.claude/skills/build-stage/SKILL.md', fresh='.claude/skills/fresh/SKILL.md';
  const dir=later(t,d=>{append(d,source(skill),'\nA new rule.\n');write(d,source(fresh),'---\nname: fresh\ndescription: Load for a test.\n---\n\nFresh.\n')});
  const before=bytes(r), out=ok(update(r,dir)), after=bytes(r);
  assert.match(out,/^next: .*enable-codex\.mjs --upgrade/m);
  assert.deepEqual(Object.keys(after).filter(p=>/^\.(?:codex|agents)\//.test(p)&&after[p]!==before[p]),[]);
  commit(r,'updated');
  assert.match(drift(r,'--strict').stdout,/^FAIL codex-integrity$/m);
  ok(codex(dir,'--upgrade','--dry-run'));ok(codex(dir,'--upgrade','--apply'));commit(r,'codex upgraded');
  assert.match(read(r,'.agents/skills/build-stage/SKILL.md'),/A new rule\./);
  assert.ok(has(r,'.agents/skills/fresh/SKILL.md'));
  const passed=ok(drift(r,'--strict'));
  assert.match(passed,/ FAIL 0$/m);assert.match(passed,/^PASS codex-integrity$/m);assert.match(passed,/^PASS kit-files$/m);
  assert.doesNotMatch(ok(update(setUp(t,now()),dir)),/enable-codex/,'only named when it is active');
});
test('update: nothing is left in the temporary folder or changed in the kit folder',t=>{
  const r=setUp(t,now()), dir=later(t,d=>append(d,source(brief),'Kit line.\n'));
  append(dir,'install.mjs','// changed\n');append(dir,source(epic),'Not committed.\n');fillKit(dir);write(dir,'root/stray.txt','stray');
  const tmp=path.join(project(t,false),'tmp');fs.mkdirSync(tmp);
  const state=()=>[git(dir,'status','--porcelain'),sha(raw(dir,'.git/index')),names(path.join(dir,'.git')).join('\n')], before=state();
  const go=(...args)=>run(r,process.execPath,[path.join(dir,'install.mjs'),'--update',...args],undefined,{TMPDIR:tmp,TEMP:tmp,TMP:tmp,GIT_INDEX_FILE:path.join(tmp,'elsewhere'),GIT_DIR:tmp});
  const out=ok(go());
  assert.equal(plain(out).split('\n')[0],'update: changed in the kit folder and never used: install.mjs, root/docs/templates/epic.md');
  assert.deepEqual(first(list(out,'replaced')),[brief],'the text is the kit\'s last commit');
  assert.deepEqual([fs.readdirSync(tmp),state()],[[],before]);
  // Settings of the user's shell that change how git reads paths.
  for(const name of ['LITERAL','GLOB','NOGLOB','ICASE']){
    const res=run(r,process.execPath,[path.join(dir,'install.mjs'),'--update','--dry-run'],undefined,{['GIT_'+name+'_PATHSPECS']:'1'});
    assert.deepEqual([res.status,plain(res.stderr)],[0,''],name);
  }
  const nowhere=path.join(tmp,'missing'), res=run(r,process.execPath,[path.join(dir,'install.mjs'),'--update'],undefined,{TMPDIR:nowhere,TEMP:nowhere,TMP:nowhere});
  assert.equal(res.status,2,res.stderr);
  assert.match(plain(res.stderr),/^install: the temporary folder .*missing cannot be used: ENOENT.*\n$/);
  const failed=go('--from','nope');
  assert.equal(failed.status,2);
  assert.deepEqual([fs.readdirSync(tmp),state()],[[],before]);
  write(r,'loose.txt','x');
  assert.match(go().stderr,/commit or remove these changes first: /);
  assert.deepEqual([fs.readdirSync(tmp),state()],[[],before]);
});

// ---- refuse: ----

test('refuse: history: no history, a shallow clone and a wrong --from',t=>{
  const r=setUp(t,now()), out=project(t,false);
  const zip=path.join(r,'engineering_template');
  fs.cpSync(now(),zip,{recursive:true,filter:p=>path.basename(p)!=='.git'});
  refused(r,zip,[],'--update needs the kit\'s history. Run it from a fresh git clone of the kit.');
  fs.rmSync(zip,{recursive:true});
  const shallow=path.join(out,'shallow');
  git(out,'clone','-q','--depth','1',pathToFileURL(now()).href,shallow);
  refused(r,shallow,[],'--update needs the kit\'s whole history. Run it from a fresh git clone of the kit without --depth.');
  const side=freshClone(t);
  git(side,'checkout','-q','-b','side');append(side,source(brief),'x\n');commit(side);
  const other=head(side);git(side,'checkout','-q','main');
  for(const value of ['nope','-x','HEAD:root',other,'HEAD^{tree}'])for(const args of [[],['--dry-run']])
    refused(r,side,['--from',value,...args],'--from '+JSON.stringify(value)+' is not a commit this kit version was built from.');
});
test('refuse: versions: a kit older than the project names the nearest, and an old installer that refuses the map',t=>{
  const near=later(t,d=>append(d,source(gate),'Near.\n')), newer=later(t,d=>append(d,source(brief),'Newer.\n'),near), r=setUp(t,newer);
  needRecord(r);
  const message='the project has kit '+head(newer)+', which this kit folder does not contain, and no version here has the same text. Run --update from a fresh git clone of the kit. If this is one, name the version to compare with; the nearest is --from ';
  refused(r,near,[],message+head(near)+'.');
  const forced=ok(update(r,near,'--from',head(near)));
  assert.deepEqual(versions(forced),['authority, claude, dashboard: given with --from: '+head(near)]);
  // The kept folder's map no longer fits: the installer's own message comes through.
  const own=project(t), {map,save}=ownRules(own,now());
  record(own,ok(install(own,now(),'--keep-authority','docs/rules')));fill(own,'docs/rules');commit(own,'setup');
  append(own,'docs/rules/PRD.md','More.\n');commit(own,'a change nobody approved');
  const working=read(now(),'install.mjs'), broken=later(t,d=>write(d,'install.mjs','process.exit(1);\n'));
  const next=later(t,d=>{write(d,'install.mjs',working);append(d,source(brief),'Later.\n')},broken);
  refused(own,next,[],'the kit at '+head(next)+' cannot be installed here: docs/rules/authority_map.json: PRD.md differs from the newest approval. The owner approves the exact text: record its digest with their words.');
  map.approvals[0].documents['PRD.md']=sha(lf(raw(own,'docs/rules/PRD.md')));save();commit(own,'approved');
  // An older kit whose installer knows no kept folder.
  write(own,recordFile,JSON.stringify({...readRecord(own),parts:{claude:null,dashboard:null},files:{}}));commit(own,'no version');
  // A version whose installer cannot run here is left out of the comparison, and named.
  assert.ok(plain(ok(update(own,next,'--dry-run'))).split('\n').includes('not compared, because it cannot be installed here: '+head(broken)));
  const before=bytes(own), early=update(own,next,'--from','51f1b22');
  assert.equal(early.status,2);assert.deepEqual(bytes(own),before);
  assert.ok(early.stderr.startsWith('install: the kit at '+git(next,'rev-parse','51f1b22')+' cannot be installed here: unknown argument "--only".'),early.stderr);
});
test('refuse: uncommitted changes and a waiting .new',t=>{
  const dir=later(t,d=>{append(d,source(epic),'Kit end.\n');append(d,source(brief),'Kit line.\n')});
  const first='commit or remove these changes first: ';
  const r=setUp(t,now(),{edit:r=>append(r,epic,'Own end.\n')});
  const reset=()=>{git(r,'reset','-q','--hard');git(r,'clean','-qfdx')};
  const both=(message,...args)=>refused(r,dir,args,message);
  write(r,'src/a.js','x');append(r,'CLAUDE.md','x\n');
  both(first+'CLAUDE.md, src/a.js.');both(first+'CLAUDE.md, src/a.js.','--dry-run');
  reset();
  for(let i=0;i<12;i++)write(r,'n/'+String(i).padStart(2,'0'),'x');
  both(first+Array.from({length:10},(_,i)=>'n/'+String(i).padStart(2,'0')).join(', ')+' and 2 more.');
  reset();
  fs.unlinkSync(path.join(r,brief));both(first+brief+'.');reset();
  for(const flag of ['skip-worktree','assume-unchanged']){
    git(r,'update-index','--'+flag,'--',brief);
    ok(update(r,dir,'--dry-run'));
    append(r,brief,'Hidden.\n');
    assert.equal(git(r,'status','--porcelain'),'');
    both(first+brief+' (git status does not show it: marked skip-worktree or assume-unchanged).');
    git(r,'update-index','--no-'+flag,'--',brief);reset();
  }
  git(r,'update-index','--skip-worktree','--',brief);fs.unlinkSync(path.join(r,brief));
  both(first+brief+' (in the last commit, but not on disk: never commit that. End a sparse checkout with git sparse-checkout disable).');
  git(r,'update-index','--no-skip-worktree','--',brief);reset();
  // A folder in place of the file: the project deleted the file.
  fs.unlinkSync(path.join(r,brief));write(r,brief+'/a.md','mine');commit(r,'a folder');
  assert.deepEqual(list(ok(update(r,dir,'--dry-run')),'deleted by the project, left out'),[brief]);
  git(r,'reset','-q','--hard','HEAD^');
  write(r,brief+'.engineering-template.tmp','mine');
  both(brief+'.engineering-template.tmp is in the way: the update writes '+brief+' under that name first. Move or delete it, then run again.');
  reset();
  write(r,epic+'.new','mine');
  both(epic+'.new already exists with other content. Merge or delete it, then run again.');
  reset();
  append(r,'.gitignore','*.new\n');commit(r,'ignore');
  both('git ignores '+epic+'.new, so the update could not be reviewed or committed. Change that ignore rule, then run again.');
  // A project that ignores .claude: its files are on disk, but in no commit.
  const s=setUp(t,now(),{edit:r=>append(r,'.gitignore','.claude/\n')}), later2=later(t,d=>append(d,source(reviewer),'x\n'));
  const res=update(s,later2);
  assert.equal(res.status,2);
  assert.match(res.stderr,/^install: commit or remove these changes first: \.claude\/agents\/design-reviewer\.md \(ignored by git\), .* and \d+ more\.\r?\n$/);
  // The kit folder and engineering_template/ are left out of the look.
  reset();
  const inside=clone(dir,path.join(r,'kit here'));
  fs.mkdirSync(path.join(r,'engineering_template'));write(r,'engineering_template/x','x');
  git(r,'reset','-q','--hard','HEAD^');
  ok(update(r,inside));
});
test('refuse: links, a wrong folder and a project without a record',t=>{
  const dir=later(t,d=>{append(d,source(brief),'Kit line.\n');append(d,source('CLAUDE.md'),'\nKit.\n')});
  const link=p=>p+' is a link or lies behind one; --update writes only real files of the project.';
  const r=setUp(t,now());
  for(const args of [['--force'],['--only','claude'],['--show','CLAUDE.md'],['--keep-authority','docs/rules'],['--list-components']])
    refused(r,dir,args,'--update takes no other option than --from and --dry-run. '+usage);
  assert.equal(plain(install(r,dir,'--from','HEAD').stderr),'install: --from works only with --update. '+usage+'\n');
  const top='--update runs from the top folder of a project that has at least one commit.';
  refused(r,dir,[],top,path.join(r,'docs'));
  const empty=project(t);
  refused(empty,dir,[],top);
  refused(dir,dir,[],top);refused(dir,dir,[],top,path.join(dir,'root'));
  write(empty,'a.txt','a');commit(empty);
  refused(empty,dir,[],log+' records no installation, so there is nothing to update.');
  needRecord(r);
  write(r,recordFile,'{}');commit(r,'damaged');
  refused(r,dir,[],damaged('it must be an object with "schema": 1, "parts" and "files"'));
  git(r,'reset','-q','--hard','HEAD^');
  // The commit of one kit with the digests of another, as after a merge conflict settled by hand.
  const good=readRecord(r), other=p=>damaged('the digest of '+p+' is not that of kit '+head(dir));
  write(r,recordFile,JSON.stringify({...good,parts:{...good.parts,claude:head(dir)}}));commit(r,'another commit');
  refused(r,dir,[],other('CLAUDE.md'));
  write(r,recordFile,JSON.stringify({schema:1,parts:{...good.parts,claude:head(dir)},files:{...Object.fromEntries(Object.entries(good.files).filter(([p])=>!['CLAUDE.md',brief].includes(p))),'docs/templates/gone.md':'0'.repeat(64)}}));commit(r,'a file that kit does not have');
  refused(r,dir,[],other('docs/templates/gone.md'));
  git(r,'reset','-q','--hard','HEAD~2');
  // A submodule, not checked out: its files are in another repository, and nobody deleted them.
  git(r,'rm','-rq','--cached','.claude');fs.rmSync(path.join(r,'.claude'),{recursive:true});fs.mkdirSync(path.join(r,'.claude'));
  git(r,'update-index','--add','--cacheinfo','160000,'+head(r)+',.claude');git(r,'commit','-qm','a submodule');
  refused(r,dir,[],reviewer.replace('reviewer','design-reviewer')+' belongs to a submodule; --update writes only files of the project\'s own repository.');
  git(r,'reset','-q','--hard','HEAD^');
  // The rules documents may be in a submodule: the update never writes them.
  git(r,'rm','-rq','--cached','docs/authority');fs.rmSync(path.join(r,'docs/authority'),{recursive:true});fs.mkdirSync(path.join(r,'docs/authority'));
  git(r,'update-index','--add','--cacheinfo','160000,'+head(r)+',docs/authority');git(r,'commit','-qm','rules in a submodule');
  assert.deepEqual(first(list(ok(update(r,dir,'--dry-run')),'replaced')),[brief]);
  git(r,'reset','-q','--hard','HEAD^');
  // A junction needs no right on Windows. The folder it leads to is outside the project.
  const away=path.join(path.dirname(r),'away');
  fs.renameSync(path.join(r,'docs/templates'),away);fs.symlinkSync(away,path.join(r,'docs/templates'),'junction');
  const files=names(away).map(p=>[p,sha(raw(away,p))]);
  const message=link(brief);
  refused(r,dir,[],message);
  if(!windows){commit(r,'a linked folder');refused(r,dir,[],message)}
  assert.deepEqual(names(away).map(p=>[p,sha(raw(away,p))]),files);
  if(!windows){
    git(r,'reset','-q','--hard','HEAD^');
    fs.renameSync(path.join(r,'CLAUDE.md'),path.join(r,'AGENTS.md'));fs.symlinkSync('AGENTS.md',path.join(r,'CLAUDE.md'));commit(r,'a linked file');
    refused(r,dir,[],link('CLAUDE.md'));
  }
});

// ---- older: ----

test('older: the parts of one line share one version, the older on a tie, and a guess is marked as one',t=>{
  const a=later(t,d=>{append(d,source(brief),'Version a.\n');append(d,source(gate),'Also a.\nIn more lines\nthan the project\nhas changed.\nTwice.\n* {{ITEM}}\n')}), b=later(t,d=>append(d,'root/'+law,'\nOnly a rule.\n'),a);
  const c=later(t,d=>{append(d,source(epic),'Version c.\n');append(d,source(planLint),'// version c\n');swap(d,source(gate),'Twice.\n* {{ITEM}}\n','Thrice.\n')},b);
  const r=setUp(t,b,{known:false,edit:r=>{append(r,'CLAUDE.md','\n## Own\n');swap(r,brief,'Version a.\n','');swap(r,gate,'Twice.\n* {{ITEM}}\n','* Ours.\n')}});
  const out=ok(update(r,c,'--dry-run'));
  // The brief now equals the kit before a. Taken alone it would name that one; all files together name a, not b.
  const [line,...more]=versions(out);
  assert.deepEqual(more,[]);
  assert.match(line,new RegExp('^authority, claude, dashboard: worked out by comparison: '+head(a)+' \\(\\d+ lines differ; the next is [0-9a-f]{40} with \\d+\\)$'));
  assert.deepEqual(list(out,'replaced'),[epic+' (equal to kit '+head(a)+'), 1 line came in',planLint+' (equal to kit '+head(a)+'), 1 line came in']);
  assert.deepEqual(list(out,'rules documents the kit changed, never written'),[law]);
  const differs=plain(out).slice(plain(out).indexOf('still differs from this kit'));
  assert.match(differs,/\n  docs\/templates\/builder_brief\.md\n    missing: Version a\.\n/);
  // Neither the old text between the marks of a conflict nor an own line that only a bare token would match.
  assert.deepEqual(list(out,'written as .new'),[gate+'.new: a conflict, marked in the text']);
  assert.doesNotMatch(differs,/only in an earlier kit/);
  assert.doesNotMatch(out,/never changed it/);
  // --from is a guess too, and is marked and listed the same way.
  const from=ok(update(r,c,'--dry-run','--from',head(b).slice(0,10)));
  assert.deepEqual(versions(from),['authority, claude, dashboard: given with --from: '+head(b)]);
  assert.deepEqual(first(list(from,'replaced')),[epic,planLint]);
  assert.match(from,/\n    missing: Version a\.\n/);assert.doesNotMatch(from,/never changed it/);
  // A recorded version is not replaced by --from. Two parts with different commits have two versions.
  const s=project(t);
  record(s,ok(install(s,a,'--skip','dashboard')));
  write(s,log,read(s,log)+'- '+lastLine(ok(install(s,b,'--only','dashboard')))+'\n');
  commit(s,'setup');needRecord(s);
  const two=ok(update(s,c,'--from',head(b)));
  assert.deepEqual(versions(two),['authority, claude: recorded: '+head(a),'dashboard: recorded: '+head(b)]);
  assert.doesNotMatch(two,/still differs from this kit/);
  commit(s,'updated');
  // A part that stands only in the record.
  write(s,log,read(s,log).trimEnd().split('\n').slice(0,-1).join('\n')+'\n');commit(s,'no dashboard line');
  assert.match(plain(ok(update(s,c,'--dry-run'))),/^no longer in the project, or not in the setup log, so not updated: dashboard$/m);
  git(s,'reset','-q','--hard','HEAD^');
  // Without a record, each line of the setup log is a version of its own.
  fs.unlinkSync(path.join(s,recordFile));commit(s);
  assert.deepEqual(versions(ok(update(s,c,'--dry-run'))).map(l=>l.split(': ').slice(0,2).join(': ')),['authority, claude: worked out by comparison','dashboard: worked out by comparison']);
});
// Every line of the kit's text in a file the project still has is in the result, or the output names it.
function nothingSilent(r,out){
  const shown=new Map(), counted=new Set();
  let at=null;
  for(const line of plain(out).slice(plain(out).indexOf('still differs from this kit')).split('\n').slice(1)){
    if(/^  \S/.test(line))shown.set(at=line.trim(),new Set());
    else if(/^    missing: /.test(line))shown.get(at).add(line.slice(13));
    else if(/^    and \d+ more$/.test(line))counted.add(at);
    else if(!/^    /.test(line))break;
  }
  for(const p of installed(now()).filter(p=>!isLaw(p)&&!records.includes(p)&&has(r,p))){
    const have=new Set(text(r,has(r,p+'.new')?p+'.new':p).split('\n').map(l=>l.trim()));
    for(const l of text(now(),source(p)).replace(/<!--\s*(?:SETUP:|(?:OPTIONAL\.\s*)?FILL\b)[\s\S]*?-->/g,'').split('\n').map(l=>l.trim()))
      if(l&&!l.includes('{{')&&!have.has(l)&&!counted.has(p))assert.ok(shown.get(p)?.has(l),p+' lacks a line nobody named: '+l);
  }
  return shown;
}
test('older: a deleted section stays out and a kit change left out of a hand merge comes in or is listed, for each older version',t=>{
  // The project deleted what its own version had brought, so the file equals an older kit's.
  const a=later(t,d=>{append(d,source(brief),'\n## Section\n\nOf version a.\n');append(d,source(gate),'Version a.\nIn more lines\nthan the section.\nAnd one.\n')});
  const b=later(t,d=>inMiddle(d,source(brief),'Version b.'),a);
  const r=setUp(t,a,{known:false,edit:r=>swap(r,brief,'\n## Section\n\nOf version a.\n','')});
  assert.equal(text(r,brief),text(now(),source(brief)));
  const said=ok(update(r,b));
  assert.match(text(now(),source(index)),/<!-- FILL/,'the index has a FILL block');
  assert.doesNotMatch(said,/FILL|SETUP:/,'what the setup takes out is not missing');
  assert.equal(text(r,brief),placed(text(now(),source(brief)),'Version b.'));
  assert.match(said,/\n    missing: ## Section\n    missing: Of version a\.\n/);
  // A hand merge that left out one place of each program the kit changed since, in a project with a stray file and with
  // its dashboard deleted.
  for(const id of older){
    const p=setUp(t,version(id),{edit:p=>{
      write(p,'docs/.DS_Store','finder');fs.rmSync(path.join(p,'scripts/dashboard'),{recursive:true,force:true});
      for(const file of ['CLAUDE.md','.claude/hooks/guard-bash.mjs','.claude/skills/orchestrator/SKILL.md',driftFile]){
        const old=new Set(text(p,file).split('\n')), lines=text(now(),source(file)).split('\n');
        const from=lines.findIndex(l=>l.trim()&&!old.has(l)&&!l.includes('{{'));
        if(from<0)continue;
        let to=from+1;
        while(to<from+8&&lines[to].trim()&&!old.has(lines[to]))to++;
        lines.splice(from,to-from);
        write(p,file,lines.join('\n'));
      }
      fill(p);append(p,'CLAUDE.md','\nOurs.\n');
    }});
    const out=ok(update(p,now()));
    assert.match(versions(out)[0],/^authority, claude: worked out by comparison: /,id);
    assert.equal(has(p,'scripts/dashboard'),false);
    nothingSilent(p,out);
    assert.match(text(p,'CLAUDE.md'),/\nOurs\.\n/);
  }
});
// Settles a .new as the guide says: both sides' lines, without the marks and the old text, then moved over the original.
function settle(r){
  for(const p of names(r).filter(p=>p.endsWith('.new')&&!p.startsWith('.git/'))){
    const merged=text(r,p).replace(/^<{7} this project\n([^]*?)^\|{7} kit before\n[^]*?^={7}\n([^]*?)^>{7} kit now\n/gm,(_,ours,theirs)=>theirs+ours.split('\n').filter(l=>/OWN/.test(l)).map(l=>l+'\n').join(''));
    write(r,p.slice(0,-4),merged);fs.unlinkSync(path.join(r,p));
  }
  fill(r);
}
test('older: real installations of every older version reach this kit, keep the owner\'s lines and pass the strict drift check',t=>{
  for(const id of older){
    const own=[];
    const line=(r,p,where,l)=>{own.push([p,l]);where==='end'?append(r,p,'\n'+l+'\n'):inMiddle(r,p,l,1)};
    const r=setUp(t,version(id),{edit:r=>{
      line(r,'CLAUDE.md','end','OWN rule: use tabs.');line(r,'CLAUDE.md','middle','OWN first line.');
      line(r,'.claude/skills/orchestrator/SKILL.md','end','OWN: ask Sam on Fridays.');line(r,reviewer,'end','OWN reviewer rule.');line(r,index,'end','OWN index line.');line(r,follow,'end','- OWN entry.');
      write(r,settings,text(r,settings).replace(/\n\}\s*$/,',\n  "permissions": {\n    "deny": ["Read(OWN)"]\n  }\n}\n'));own.push([settings,'"deny": ["Read(OWN)"]']);
      swap(r,driftFile,'\n];\n\nexport const runChecks','\n  { name: \'own-check\', description: \'OWN check\', run: () => [] },\n];\n\nexport const runChecks');
      own.push([driftFile,'{ name: \'own-check\', description: \'OWN check\', run: () => [] },']);
    }});
    const out=ok(update(r,now()));
    assert.match(versions(out)[0],new RegExp(': worked out by comparison: '+git(now(),'rev-parse',id)+' '),id);
    nothingSilent(r,out);
    assert.equal(has(r,driftFile+'.new'),false,'an own check at the end merges');
    settle(r);
    for(const [p,l] of own)assert.ok(text(r,p).split('\n').some(x=>x.trim()===l),id+' '+p+' lost: '+l);
    assert.equal(readRecord(r).parts.claude,head(now()));
    const done=drift(r,'--strict');
    assert.match(done.stdout,/^PASS own-check$/m);assert.match(done.stdout,/^(?:PASS|WARN) kit-files$/m);
    assert.equal(done.status,0,id+'\n'+done.stdout);
    commit(r,'updated');
    assert.match(lastLine(ok(update(r,now()))),/^update: nothing to do/);
  }
});
test('older: a kit from a zip download and a squash-merged branch are found by their digests',t=>{
  const change=d=>append(d,source(brief),'Version a.\n'), a=later(t,change);
  const next=later(t,d=>append(d,source(brief),'Version b.\n'),later(t,d=>append(d,'root/'+law,'\nx\n'),a));
  const zip=path.join(project(t,false),'zip');
  fs.cpSync(a,zip,{recursive:true,filter:p=>path.basename(p)!=='.git'});
  write(zip,'root/docs/plans/.DS_Store','finder');fillKit(zip);
  const own=r=>{append(r,'CLAUDE.md','\nOurs.\n');append(r,brief,'Ours.\n')};
  const r=setUp(t,zip,{edit:own});
  needRecord(r);
  assert.deepEqual(readRecord(r).parts,{authority:null,claude:null,dashboard:null});
  const found=ok(update(r,next,'--from',head(next)));
  assert.deepEqual(versions(found),['authority, claude, dashboard: found by its digests: '+head(a)],'the older of two with the same digests, whatever --from says');
  assert.match(found,/^--from was not needed: the version is known$/m);
  assert.match(text(r,brief+'.new'),/Version a\.\n<{7} this project\nOurs\.\n\|{7} kit before\n={7}\nVersion b\.\n>{7} kit now\n$/);
  // A branch of the kit, squash-merged later: its last commit is in no clone, its text is.
  const branch=later(t,change);append(branch,'README.md','\nx\n');commit(branch,'the last commit of the branch');
  const s=setUp(t,branch,{edit:own}), said=ok(update(s,next));
  assert.deepEqual(versions(said),['authority, claude, dashboard: kit '+head(branch)+' is not in this kit\'s history; found by its digests: '+head(a)]);
  assert.doesNotMatch(said,/still differs from this kit/);
});
test('older: the walk from a filled kit folder through two updates',t=>{
  const origin=later(t,d=>append(d,source(gate),'Kit v1.\n')), at=head(origin), gone='docs/templates/decision_brief.md';
  // Set up from the kit folder inside the project, cloned or as a zip, filled in place.
  const begin=(zip,committed)=>{
    const r=project(t), dir=path.join(r,'engineering_template');
    if(zip)fs.cpSync(origin,dir,{recursive:true,filter:p=>path.basename(p)!=='.git'});else clone(origin,dir);
    if(committed)git(r,'-c','advice.addEmbeddedRepo=false','add','-A');
    fillKit(dir);write(dir,'root/docs/plans/.DS_Store','finder');
    record(r,ok(install(r,dir)));fill(r);
    append(r,'CLAUDE.md','\nOurs.\n');append(r,reviewer,'\nOurs.\n');append(r,follow,'\n- A decision still owed.\n');fs.unlinkSync(path.join(r,gone));
    commit(r,'setup');
    if(converts)checkedOut(r);
    if(committed)assert.match(git(r,'status','--porcelain'),/^ ?M engineering_template$/,'committed by accident, and never clean again');
    return r;
  };
  const cloned=begin(false), zipped=begin(true), accident=begin(false,true);
  needRecord(cloned);
  append(origin,'root/'+law,'\nA sharper rule.\n');inMiddle(origin,'root/'+index,'A new line of the kit.');append(origin,'root/'+follow,'\n## A new heading\n');inMiddle(origin,source('CLAUDE.md'),'Kit v2.');
  inMiddle(origin,source(reviewer),'A new reviewer rule.');append(origin,source(gone),'Kit v2.\n');
  commit(origin,'second kit');
  const fresh=freshClone(t,origin), results=[];
  const save=read(cloned,recordFile), step=(r,dir,known,rule,label)=>{
    if(!known){fs.unlinkSync(path.join(r,recordFile));commit(r,'no record')}
    const before=bytes(r), out=ok(update(r,dir)), after=bytes(r);
    assert.equal(versions(out).length,1,label);assert.ok(versions(out)[0].startsWith('authority, claude, dashboard: '+rule+': '+at),label+' '+versions(out)[0]);
    for(const p of Object.keys(before))if(isLaw(p)||records.includes(p))assert.equal(after[p],before[p],p);
    assert.deepEqual(list(out,'rules documents the kit changed, never written'),[law]);assert.deepEqual(list(out,'records the kit changed, never written'),[follow]);
    assert.deepEqual(first(list(out,'merged')),['.claude/agents/reviewer.md','CLAUDE.md',index]);assert.deepEqual(list(out,'deleted by the project, left out'),[gone]);
    assert.match(text(r,index),/A new line of the kit\.\n[^]*\| docs\/archive\/ \| ours \|\n/);
    results.push([label,Object.fromEntries(Object.entries(after).filter(([p])=>p!==log))]);
    commit(r,'updated');
    if(results.length<=3){ // the filled folder itself, and a clone with a record and without
      assert.match(lastLine(ok(update(r,dir))),/^update: nothing to do/,label);assert.deepEqual(bytes(r),after);
    }
    git(r,'reset','-q','--hard',known?'HEAD^':'HEAD~2');
  };
  // From the filled folder itself, once it has the new commit; its own files are never read.
  const inside=path.join(cloned,'engineering_template');
  git(inside,'fetch','-q');git(inside,'update-ref','refs/heads/main','origin/main');git(inside,'read-tree','HEAD');
  for(const p of [reviewer,gone,'CLAUDE.md'])git(inside,'checkout','--',source(p));
  step(cloned,inside,true,'recorded','the filled folder itself');
  for(const known of [true,false])step(cloned,fresh,known,known?'recorded':'worked out by comparison','left, record '+known);
  for(const known of [true,false])step(zipped,fresh,known,known?'found by its digests':'worked out by comparison','zip, record '+known);
  step(accident,fresh,true,'recorded','committed by accident');
  fs.rmSync(inside,{recursive:true});
  for(const known of [true,false])step(cloned,fresh,known,known?'recorded':'worked out by comparison','deleted, record '+known);
  for(const [label,after] of results)assert.deepEqual(after,results[0][1],label);
  assert.equal(read(cloned,recordFile),save);
  // The second update starts from the record the first one wrote.
  ok(update(cloned,fresh));commit(cloned,'updated');
  const second=head(fresh), third=later(t,d=>{append(d,source(epic),'Kit v3.\n');append(d,source(gone),'Kit v3.\n');inMiddle(d,source('CLAUDE.md'),'Kit v3.')},fresh);
  const done=[];
  for(const [commitId,said] of [[second,'recorded: '+second],['0'.repeat(40),'kit '+'0'.repeat(40)+' is not in this kit\'s history; found by its digests: '+second]]){
    write(cloned,recordFile,read(cloned,recordFile).replaceAll(second,commitId));
    if(git(cloned,'status','--porcelain'))commit(cloned,'record');
    const out=ok(update(cloned,third,'--dry-run'));
    assert.deepEqual(versions(out),['authority, claude, dashboard: '+said]);
    assert.deepEqual([first(list(out,'replaced')),first(list(out,'merged')),list(out,'deleted by the project, left out'),list(out,'rules documents the kit changed, never written'),list(out,'created')],[[epic],['CLAUDE.md'],[gone],[],[]]);
    done.push(ok(update(cloned,third)));
    assert.equal(has(cloned,gone),false);
    git(cloned,'reset','-q','--hard');
  }
});

// ---- drift: ----

test('drift: a missing or damaged record, a waiting .new and conflict marks fail',t=>{
  const r=setUp(t,now());
  assert.deepEqual(check(r),['PASS kit-files']);
  const fails=(message)=>{for(const args of [[],['--strict']])assert.deepEqual(check(r,...args),['FAIL kit-files','FAIL '+message]);assert.equal(drift(r).status,1);git(r,'checkout','-q','--','.');git(r,'clean','-qfd')};
  const missing='this project has no kit record. Run install.mjs --update; if the record was deleted, restore it from git';
  const good=readRecord(r);
  fs.unlinkSync(path.join(r,recordFile));fails(missing);
  fs.unlinkSync(path.join(r,recordFile));write(r,log,'- 2026-01-01 phase 5: installer-components: authority,claude installer-run: 2026-01-31T09:15:00Z files-created=84 written-as-new=0 overwritten=0\n');fails(missing);
  for(const [bad,reason] of badRecords(good)){
    write(r,recordFile,typeof bad==='string'?bad:JSON.stringify(bad));
    if(typeof reason==='string')fails(recordFile+' is damaged: '+reason);
    else{const [level,line]=check(r);assert.equal(level,'FAIL kit-files');assert.match(line.replace(/^FAIL \S+ is damaged: /,''),reason)}
  }
  write(r,brief+'.new','x');fails(brief+'.new waits beside '+brief+': merge it, then delete it');
  for(const mark of ['<<<<<<< this project','||||||| kit before','>>>>>>> kit now'])for(const p of ['CLAUDE.md',law]){
    append(r,p,'\r\n'+mark+'\r\n');fails(p+' has a conflict mark in line '+(text(r,p).split('\n').length-1)+': '+JSON.stringify(mark.slice(0,8).trim()));
  }
});
test('drift: a changed program is named, filled texts and a project without a record are no finding',t=>{
  const r=setUp(t,now(),{edit:r=>{append(r,'CLAUDE.md','\nOurs.\n\n    <<<<<<< in an example\n=======\n');fs.unlinkSync(path.join(r,epic));write(r,'docs/mine.md.new','x')}});
  assert.deepEqual(check(r,'--strict'),['PASS kit-files']);
  write(r,planLint,text(r,planLint).replaceAll('\n','\r\n'));
  assert.deepEqual(check(r),['PASS kit-files'],'line endings are no difference');
  append(r,planLint,'// ours\n');fs.unlinkSync(path.join(r,collect));
  const allowed='. Allowed: the plan that changed it says why, and an update merges it';
  for(const args of [[],['--strict']])assert.deepEqual(check(r,...args),['WARN kit-files','WARN '+collect+' is missing'+allowed,'WARN '+planLint+' differs from the kit\'s text'+allowed]);
  assert.equal(drift(r,'--strict').status,0);
  // No record and no record line: the check prints nothing. Prose about the line is no record line.
  fs.unlinkSync(path.join(r,recordFile));write(r,log,'The installer-run: line comes here.\n');
  assert.equal(check(r),null);
});
