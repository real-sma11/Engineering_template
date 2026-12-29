import {safe} from '../codex/.codex/files.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fixture,active,kit,enable,ok,read,write,node,log,git} from './helpers.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const fixtureDir='tests/fixtures/base-install/';
const regenerate='If this change to the installed files is intended, run node tests/fixtures/create-manifest.mjs, review git diff -- tests/fixtures/base-install/ and commit it with the change (tests/README.md).';
const inventory='.codex/inventory.json';
const drift=r=>node(r,'scripts/eng/drift-check.mjs','--strict');
function snapshot(r){
  return Object.fromEntries(fs.readdirSync(r,{recursive:true}).map(p=>p.replaceAll('\\','/')).sort()
    .filter(p=>!p.startsWith('.git/')&&fs.statSync(path.join(r,p)).isFile())
    .map(p=>[p,hash(read(r,p).replaceAll('\r\n','\n'))]));
}
test('default installation preserves the recorded file set and digests',t=>{
  const r=fixture(t,false);
  const original=JSON.parse(read(kit,fixtureDir+'paths.json')), actual=snapshot(r);
  assert.deepEqual(actual,snapshot(fixture(t,false)));
  // The kit record names the kit's commit, so it is checked apart: every recorded file but .gitignore, by this kit's digest.
  const kitRecord='docs/gate-reports/authority-setup/kit_record.json', {parts,files}=JSON.parse(read(r,kitRecord));
  delete actual[kitRecord];
  assert.deepEqual(Object.keys(parts),['authority','claude','dashboard']);
  assert.deepEqual(Object.keys(files),Object.keys(original).filter(p=>p!=='.gitignore').sort());
  for(const [p,d] of Object.entries(files))if(d!==null)assert.equal(d,original[p],p);
  assert.deepEqual(Object.keys(actual),Object.keys(original),'The default install added or removed files. '+regenerate);
  for(const p of Object.keys(original))assert.equal(actual[p],original[p],'Installed '+p+' differs from the recorded digest. '+regenerate);
  for(const unrelated of [false,true]){
    if(unrelated) write(r,'.codex/config.toml','model = "unrelated"');
    assert.match(ok(node(r,'.claude/hooks/guard-bash.mjs','--self-test')),/715\/715/);
    assert.match(ok(node(r,'scripts/eng/drift-check.mjs')), /WARN 4 \/ FAIL 0/);
    assert.equal(drift(r).status,1);
  }
});
test('preview is inert and repeat activation preserves bytes and setup history',t=>{
  const r=fixture(t), before=snapshot(r);
  assert.equal(drift(r).status,0,drift(r).stdout);
  const preview=ok(enable(r,'--dry-run'));
  assert.deepEqual(snapshot(r),before);
  assert.match(preview,/hooks.json/);
  ok(enable(r,'--apply'));
  const after=snapshot(r);
  ok(enable(r,'--apply'));
  assert.deepEqual(snapshot(r),after);
  assert.equal(read(r,log).match(/"action":"activate"/g).length,1);
  assert.ok(after[inventory]);
  ok(drift(r));
});
test('refuse unsatisfied prerequisites and collisions without partial installation',t=>{
  const r=fixture(t);
  for(const [p,v] of [[log,'no event'],['CLAUDE.md.new','conflict'],['AGENTS.md','shadow'],['.codex/watch.mjs','independent']]){
    const prior=fs.existsSync(path.join(r,p))?read(r,p):null;
    write(r,p,v);
    const before=snapshot(r);
    assert.equal(enable(r,'--apply').status,1,p);
    assert.deepEqual(snapshot(r),before);
    if(prior===null) fs.unlinkSync(path.join(r,p)); else write(r,p,prior);
  }
  const foreign=path.join(path.dirname(r),'other');
  fs.mkdirSync(foreign);
  try{
    fs.symlinkSync(foreign,path.join(r,'.agents'),'junction');
    assert.equal(enable(r,'--apply').status,1);
  }catch(error){
    if(error.code!=='EPERM'||process.env.CI)throw error;
    console.log('OS refused creation, checking junction rejection with an injected lstat result');
    const dest=path.join(r,'.agents');
    const stat=fs.lstatSync;
    const patched=t.mock.method(fs,'lstatSync',(file,...args)=>file===dest?{isSymbolicLink:()=>true}:stat(file,...args));
    assert.throws(()=>safe(r,'.agents/skills'),/link/);
    patched.mock.restore();
  }
  assert.deepEqual(fs.readdirSync(foreign),[]);
});
test('deactivation is distinct from damage and activation can repeat',t=>{
  const r=active(t), old=read(r,inventory), file='.codex/watch.mjs', body=read(r,file);
  fs.unlinkSync(path.join(r,inventory));
  assert.equal(drift(r).status,1);
  write(r,inventory,old);
  ok(enable(r,'--deactivate','--apply'));
  assert.match(read(r,log),/"action":"deactivate"/);
  for(const dir of ['.codex','.agents'])assert.equal(fs.existsSync(path.join(r,dir)),false,dir+' left behind empty');
  ok(drift(r));
  const events=read(r,log);
  write(r,log,events.split('\n').filter(l=>!l.includes('"deactivate"')).join('\n'));
  assert.equal(drift(r).status,1);
  write(r,log,events);
  write(r,file,body);
  assert.equal(drift(r).status,1);
  fs.unlinkSync(path.join(r,file));
  ok(enable(r,'--apply'));
  ok(drift(r));
  fs.unlinkSync(path.join(r,inventory));
  assert.equal(drift(r).status,1);
});
test('upgrade changes only verified files and rolls recovery back to previous bytes',t=>{
  const r=active(t), v2=path.join(path.dirname(r),'v2');
  fs.mkdirSync(v2);
  for(const p of ['enable-codex.mjs','codex']) fs.cpSync(path.join(kit,p),path.join(v2,p),{recursive:true});
  const script=path.join(v2,'enable-codex.mjs'), file='.codex/watch.mjs', before=read(r,file);
  const next=before+'\n// revision 2\n';
  write(v2,'codex/'+file,next);
  write(v2,'codex/version.txt','2\n');
  write(r,file,before+'// owner');
  assert.equal(node(r,script,'--upgrade','--apply').status,1);
  assert.equal(read(r,file),before+'// owner');
  write(r,file,before);
  const original=snapshot(r);
  const source=read(v2,'enable-codex.mjs');
  assert.match(source,/\/\/ after-write/);
  write(v2,'enable-codex.mjs',source.replace('// after-write','process.exit(73);'));
  assert.equal(node(r,script,'--upgrade','--apply').status,73);
  write(v2,'enable-codex.mjs',source);
  ok(node(r,script,'--recover','--apply'));
  assert.deepEqual(snapshot(r),original);
  ok(node(r,script,'--upgrade','--apply'));
  assert.equal(read(r,file),next);
  ok(drift(r));
});
test('reviewed config adoption binds the precise merged bytes and preserves unrelated keys',t=>{
  const r=fixture(t), p='.codex/config.toml';
  const merged='model_reasoning_effort = "high"\n'+read(kit,'codex/'+p);
  write(r,p,merged);
  assert.equal(enable(r,'--apply').status,1);
  const approval='--adopt='+p+':'+hash(merged);
  write(r,p,merged+'\n');
  assert.equal(enable(r,'--apply',approval).status,1);
  write(r,p,merged);
  ok(enable(r,'--apply',approval));
  assert.equal(read(r,p),merged);
  ok(enable(r,'--deactivate','--apply'));
  assert.match(read(r,p),/model_reasoning_effort/);
  assert.doesNotMatch(read(r,p),/project_doc_max_bytes/);
});
test('an adopted shared file stays editable through a new receipt while its managed part stays exact',t=>{
  const r=fixture(t), p='.codex/config.toml', h='.codex/hooks.json';
  const merged='model = "a"\n'+read(kit,'codex/'+p);
  const hooks=JSON.parse(read(kit,'codex/'+h));
  hooks.hooks.Stop=[{hooks:[{type:'command',command:'echo own'}]}];
  const ownHooks=JSON.stringify(hooks,null,2)+'\n';
  write(r,p,merged); write(r,h,ownHooks);
  ok(enable(r,'--apply','--adopt='+p+':'+hash(merged),'--adopt='+h+':'+hash(ownHooks)));
  ok(drift(r));
  const edited=merged.replace('model = "a"','model = "b"');
  write(r,p,edited);
  const failed=drift(r);
  assert.equal(failed.status,1);
  assert.match(failed.stdout+failed.stderr,/--adopt=\.codex\/config\.toml:/);
  assert.match(enable(r,'--dry-run').stderr,/--adopt=\.codex\/config\.toml:/);
  const receipt='--adopt='+p+':'+hash(edited), before=snapshot(r);
  ok(enable(r,'--dry-run',receipt));
  assert.deepEqual(snapshot(r),before);
  assert.equal(enable(r,'--dry-run','--adopt='+p+':'+hash(merged)).status,1);
  ok(enable(r,'--apply',receipt));
  ok(drift(r));
  assert.match(ok(enable(r,'--dry-run')),/^0 change\(s\)$/m);
  assert.equal(read(r,p),edited);
  const managed=edited.replace('project_doc_max_bytes = 131072','project_doc_max_bytes = 1');
  write(r,p,managed);
  assert.equal(enable(r,'--dry-run','--adopt='+p+':'+hash(managed)).status,1);
  write(r,p,edited);
  hooks.hooks.Stop[0].hooks[0].command='echo changed';
  const ownHooks2=JSON.stringify(hooks,null,2)+'\n';
  write(r,h,ownHooks2);
  assert.equal(drift(r).status,1);
  ok(enable(r,'--apply','--adopt='+h+':'+hash(ownHooks2)));
  ok(drift(r));
  hooks.hooks.PreToolUse=[];
  const tampered=JSON.stringify(hooks,null,2)+'\n';
  write(r,h,tampered);
  assert.equal(enable(r,'--dry-run','--adopt='+h+':'+hash(tampered)).status,1);
  write(r,h,ownHooks2);
  write(r,p,merged);
  ok(enable(r,'--deactivate','--apply','--adopt='+p+':'+hash(merged)));
  assert.equal(read(r,p),'model = "a"\n');
  assert.match(read(r,h),/echo changed/);
  ok(drift(r));
});
test('a project with no trace of the Codex layer gets the drift output it had before the Codex check existed',t=>{
  for(const filled of [false,true]){
    const r=fixture(t,filled), script='scripts/eng/drift-check.mjs', source=read(r,script);
    const entry=source.split('\n').find(l=>l.includes("name: 'codex-integrity'"));
    assert.ok(entry);
    write(r,'scripts/eng/drift-check-without-codex.mjs',source.replace(entry+'\n',''));
    write(r,'.agents/skills/own-tool/SKILL.md','a skill of another tool, not a copy of .claude/skills');
    for(const flags of [[],['--strict']]){
      const now=node(r,script,...flags), before=node(r,'scripts/eng/drift-check-without-codex.mjs',...flags);
      assert.equal(now.stdout,before.stdout,'filled='+filled+' '+flags);
      assert.equal(now.status,before.status);
      assert.doesNotMatch(now.stdout,/codex/);
    }
  }
});
test('an interrupted activation fails drift and names recovery',t=>{
  const r=fixture(t), v2=path.join(path.dirname(r),'crash'), before=snapshot(r);
  for(const p of ['enable-codex.mjs','codex']) fs.cpSync(path.join(kit,p),path.join(v2,p),{recursive:true});
  const source=read(v2,'enable-codex.mjs');
  assert.match(source,/\/\/ after-write/);
  write(v2,'enable-codex.mjs',source.replace('// after-write',"if(fs.existsSync(path.join(process.cwd(),'.agents')))process.exit(73);"));
  assert.equal(node(r,path.join(v2,'enable-codex.mjs'),'--apply').status,73);
  const gitDir=git(r,'rev-parse','--absolute-git-dir'), journal=path.join(gitDir,'engineering-codex-journal');
  assert.ok(fs.existsSync(journal));
  const half=drift(r);
  assert.equal(half.status,1);
  assert.match(half.stdout,/--recover/);
  const saved=path.join(path.dirname(r),'journal-copy');
  fs.renameSync(journal,saved);
  const orphan=drift(r);
  assert.equal(orphan.status,1,'skill copies without an activation record');
  assert.match(orphan.stdout,/--recover/);
  fs.renameSync(saved,journal);
  const preview=ok(enable(r,'--recover','--dry-run'));
  assert.match(preview,/^remove \.agents\/skills\//m);
  assert.ok(fs.existsSync(journal),'a recovery preview keeps the journal');
  ok(enable(r,'--recover','--apply'));
  assert.equal(fs.existsSync(path.join(r,'.agents')),false);
  assert.match(ok(enable(r,'--recover','--dry-run')),/No recovery journal/);
  assert.match(ok(enable(r,'--recover','--apply')),/No recovery journal/);
  assert.deepEqual(snapshot(r),before);
  ok(drift(r));
});
test('an apply on a committed installation refuses uncommitted changes and names them',t=>{
  const r=fixture(t), p='.codex/config.toml';
  git(r,'add','-A');git(r,'commit','-qm','setup');
  for(let i=0;i<12;i++)write(r,'notes/'+String(i).padStart(2,'0')+'.txt','x');
  write(r,'CLAUDE.md',read(r,'CLAUDE.md')+'\nedit\n');
  const before=snapshot(r);
  ok(enable(r,'--dry-run'));
  const refused=enable(r,'--apply');
  assert.equal(refused.status,1);
  assert.match(refused.stderr,/CLAUDE\.md/);
  assert.match(refused.stderr,/notes\/00\.txt/);
  assert.match(refused.stderr,/and 3 more/);
  assert.deepEqual(snapshot(r),before);
  git(r,'checkout','--','CLAUDE.md');fs.rmSync(path.join(r,'notes'),{recursive:true});
  const merged='model = "a"\n'+read(kit,'codex/'+p);
  write(r,p,merged);
  ok(enable(r,'--apply','--adopt='+p+':'+hash(merged)));
  // Before the activation is committed: an identical rerun changes nothing and is not refused, and the activation
  // can be undone (its own files are verified byte for byte); an unrelated change still refuses the undo.
  assert.match(ok(enable(r,'--apply')),/^0 change\(s\)$/m);
  write(r,'notes.txt','unrelated');
  const undo=enable(r,'--deactivate','--apply');
  assert.equal(undo.status,1);
  assert.match(undo.stderr,/notes\.txt/);
  assert.doesNotMatch(undo.stderr,/\.codex|setup_log/);
  fs.unlinkSync(path.join(r,'notes.txt'));
  ok(enable(r,'--deactivate','--apply'));
  assert.equal(read(r,p),'model = "a"\n');
  git(r,'add','-A');git(r,'commit','-qm','undo recorded');
  write(r,p,merged);
  ok(enable(r,'--apply','--adopt='+p+':'+hash(merged)));
  git(r,'add','-A');git(r,'commit','-qm','codex');
  ok(enable(r,'--deactivate','--apply'));
  assert.equal(read(r,p),'model = "a"\n');
});
test('after an interrupted run on a committed installation the first message names recovery',t=>{
  const r=fixture(t), v2=path.join(path.dirname(r),'crash');
  git(r,'add','-A');git(r,'commit','-qm','setup');
  ok(enable(r,'--apply'));
  git(r,'add','-A');git(r,'commit','-qm','codex');
  for(const p of ['enable-codex.mjs','codex']) fs.cpSync(path.join(kit,p),path.join(v2,p),{recursive:true});
  write(v2,'enable-codex.mjs',read(v2,'enable-codex.mjs').replace('// after-write','process.exit(73);'));
  assert.equal(node(r,path.join(v2,'enable-codex.mjs'),'--deactivate','--apply').status,73);
  for(const args of [['--apply'],['--deactivate','--apply']]){
    const next=enable(r,...args);
    assert.equal(next.status,1);
    assert.match(next.stderr,/--recover/);
    assert.doesNotMatch(next.stderr,/Commit or remove/);
  }
  ok(enable(r,'--recover','--apply'));
  ok(drift(r));
});
test('deactivation accepts an owner table before the managed block but never a changed managed hook',t=>{
  const r=fixture(t), p='.codex/config.toml', h='.codex/hooks.json';
  const merged='model = "a"\n'+read(kit,'codex/'+p);
  const hooks=JSON.parse(read(kit,'codex/'+h));
  hooks.hooks.Stop=[{hooks:[{type:'command',command:'echo own'}]}];
  const ownHooks=JSON.stringify(hooks,null,2)+'\n';
  write(r,p,merged); write(r,h,ownHooks);
  ok(enable(r,'--apply','--adopt='+p+':'+hash(merged),'--adopt='+h+':'+hash(ownHooks)));
  const tabled='[mcp_servers.x]\ncommand = "y"\n'+merged;
  write(r,p,tabled);
  const receipt='--adopt='+p+':'+hash(tabled);
  const refused=enable(r,'--dry-run',receipt);
  assert.equal(refused.status,1,'an active configuration may not put the managed keys inside a table');
  assert.match(refused.stderr,/line 1/);
  assert.match(refused.stderr,/\[mcp_servers\.x\]/);
  assert.match(refused.stderr,/--deactivate/);
  hooks.hooks.PreToolUse[0].hooks[0].timeout=99;
  const changed=JSON.stringify(hooks,null,2)+'\n';
  write(r,h,changed);
  const hookRefused=enable(r,'--deactivate','--dry-run',receipt,'--adopt='+h+':'+hash(changed));
  assert.equal(hookRefused.status,1,'a changed managed hook is refused even on deactivation');
  assert.match(hookRefused.stderr,/Conflicting hooks for PreToolUse/);
  write(r,h,ownHooks);
  ok(enable(r,'--deactivate','--dry-run',receipt));
  ok(enable(r,'--deactivate','--apply',receipt));
  assert.equal(read(r,p),'[mcp_servers.x]\ncommand = "y"\nmodel = "a"\n');
  assert.match(read(r,h),/echo own/);
  ok(drift(r));
});
test('deactivation leaves an owner\'s CRLF lines byte for byte and refuses a duplicated managed block',t=>{
  const r=fixture(t), p='.codex/config.toml', block=read(kit,'codex/'+p);
  const merged='model = "a"\n'+block;
  write(r,p,merged);
  ok(enable(r,'--apply','--adopt='+p+':'+hash(merged)));
  const pasted='[mcp_servers.x]\n'+block+merged;
  write(r,p,pasted);
  const twice=enable(r,'--deactivate','--dry-run','--adopt='+p+':'+hash(pasted));
  assert.equal(twice.status,1,'a second copy of the managed block would outlive deactivation');
  assert.match(twice.stderr,/lines 2 and 6/);
  assert.match(twice.stderr,/delete/i);
  const owner='# mine\r\n[mcp_servers.x]\r\ncommand = "y"\r\nmodel = "a"\r\n';
  const crlf=owner+block.replaceAll('\r\n','\n').replaceAll('\n','\r\n');
  write(r,p,crlf);
  ok(enable(r,'--deactivate','--apply','--adopt='+p+':'+hash(crlf)));
  assert.equal(fs.readFileSync(path.join(r,p),'latin1'),Buffer.from(owner).toString('latin1'),'the owner\'s bytes are untouched');
  ok(drift(r));
});
test('kit-free clone checks and refreshes canonical skills while protecting independent edits',t=>{
  const r=active(t), name='orchestrator/SKILL.md', source='.claude/skills/'+name, target='.agents/skills/'+name;
  git(r,'config','core.autocrlf','true');
  git(r,'add','--','.claude','.agents','.codex','docs','.github','CLAUDE.md','scripts');
  git(r,'commit','-qm','fixture');
  const copy=path.join(path.dirname(r),'clone');
  const archive=path.join(path.dirname(r),'fixture.bundle');
  git(r,'bundle','create',archive,'HEAD','refs/heads/trunk');
  git(r,'clone','--quiet','-c','core.autocrlf=false',archive,copy);
  const skills=(...args)=>node(copy,'.codex/skills.mjs',...args);
  ok(skills('--check'));
  write(copy,source,read(copy,source)+'\nUpdated\n');
  assert.equal(drift(copy).status,1);
  ok(skills('--dry-run')); ok(skills('--apply'));
  assert.equal(read(copy,source),read(copy,target));
  ok(drift(copy));
  write(copy,target,'independent edit');
  assert.equal(skills('--apply').status,1);
  assert.equal(read(copy,target),'independent edit');
});
