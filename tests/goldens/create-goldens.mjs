// Records what the default installation does: the output, exit code and files of the
// installer, the drift check and the session-start hook. The case in tests/goldens.test.mjs compares every run with
// the files in tests/goldens/default/, on every system.
//
//   node tests/goldens/create-goldens.mjs --check               compare; exit 1 and name the difference if there is one
//   node tests/goldens/create-goldens.mjs --kit <folder>        write the goldens from another copy of the kit
//   node tests/goldens/create-goldens.mjs                       write the goldens from this kit
//
// The committed files were first written from the kit at commit 51f1b22, and written again in Plan 005 for one added
// skill: four files changed, only in that skill's line and the file counts. Never write them again to silence a
// difference: an intended change is listed line by line in the plan that makes it. The messages Plan 002 changed on
// purpose are not in here; tests/components.test.mjs asserts each of them (docs/plans/002_install_components.md,
// section 4.2). See tests/README.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {kit as here,project,fixture,fill,record,node,run,git,read,write,log} from '../helpers.mjs';
import {mask,maskDrift,maskHook} from './mask.mjs';

export const folder=path.join(import.meta.dirname,'default');
const lines=text=>text.split('\n');
const tree=r=>fs.readdirSync(r,{recursive:true}).map(p=>p.replaceAll('\\','/'))
  .filter(p=>p!=='.git'&&!p.startsWith('.git/')&&fs.statSync(path.join(r,p)).isFile()).sort();
const commit=(r,message)=>{git(r,'add','-A');git(r,'commit','-qm',message)};

// Every golden by file name. `t.after` receives the clean-up of the throwaway folders.
export function build(t,kit=here){
  const out={}, where=r=>({root:r,kit});
  const install=(r,...args)=>node(r,path.join(kit,'install.mjs'),...args);
  const result=(r,res,extra={})=>({exit:res.status,stdout:lines(mask(res.stdout,where(r))),stderr:lines(mask(res.stderr,where(r))),...extra});

  let r=project(t);
  out['install-1-empty']=result(r,install(r),{files:tree(r),gitignore:read(r,'.gitignore')});

  r=project(t);
  out['install-2-dry-run']=result(r,install(r,'--dry-run'),{files:tree(r)});

  r=project(t);
  const own={'CLAUDE.md':'# Mine\n','.claude/settings.json':'{"mine":true}\n','docs/authority/architecture.md':'my architecture\r\n'};
  for(const [p,text] of Object.entries(own))write(r,p,text);
  write(r,'docs/plans/README.md',fs.readFileSync(path.join(kit,'root/docs/plans/README.md')));
  write(r,'.gitignore','node_modules/\r\n.project-map/\r\ndist');
  out['install-3-existing-files']=result(r,install(r),{files:tree(r),gitignore:read(r,'.gitignore'),
    kept:Object.fromEntries(Object.keys(own).map(p=>[p,read(r,p)]))});

  r=project(t);
  record(r,install(r).stdout);
  commit(r,'setup');
  write(r,'CLAUDE.md','# Edited\n');write(r,'.claude/settings.json','{}\n');fs.unlinkSync(path.join(r,'docs/plan_sequence.md'));
  commit(r,'edits');
  out['install-5-force-after-commit']=result(r,install(r,'--force'),{files:tree(r),
    restored:Object.fromEntries([['CLAUDE.md','CLAUDE.template.md'],['.claude/settings.json','dot-claude/settings.template.json']]
      .map(([p,source])=>[p,read(r,p)===read(kit,'root/'+source)]))});

  r=project(t,false);
  out['install-8-no-repository']=result(r,install(r),{files:tree(r)});

  const drift=(r,...args)=>{
    const res=node(r,'scripts/eng/drift-check.mjs',...args);
    return {exit:res.status,stdout:lines(maskDrift(res.stdout,where(r))),stderr:lines(mask(res.stderr,where(r)))};
  };
  const home=path.join(path.dirname(r),'home');
  fs.mkdirSync(home);
  const hook=(r,input)=>{
    const res=run(r,process.execPath,['.claude/hooks/session-start.mjs'],input,{HOME:home,USERPROFILE:home,CLAUDE_PROJECT_DIR:''});
    return {exit:res.status,stderr:lines(res.stderr),json:maskHook(res.stdout,{...where(r),home})};
  };
  const unfilled=fixture(t,false,kit), filled=fixture(t,true,kit);
  for(const [name,p] of [['unfilled',unfilled],['filled',filled]]){
    out['drift-'+name]=drift(p);
    out['drift-'+name+'-strict']=drift(p,'--strict');
  }
  out['hook-no-setting']=hook(filled,'{}');
  out['hook-fallback']=hook(filled,'null');
  write(filled,'docs/handoff/001_after_setup.md','# Handoff\n');
  out['hook-with-handoff']=hook(filled,'{}');
  fs.unlinkSync(path.join(filled,'docs/handoff/001_after_setup.md'));

  const registry='docs/authority/invariant_registry.json', law='docs/authority/system_constitution.md';
  const failures={
    'broken-json':()=>write(filled,'docs/authority/registries/bounds.json','{"bounds": [}\n'),
    'registry-deleted':()=>fs.unlinkSync(path.join(filled,registry)),
    'authority-removed':()=>fs.rmSync(path.join(filled,'docs/authority'),{recursive:true}),
    'unknown-invariant':()=>write(filled,'src/a.mjs','// NOPE-1: a rule (invariant_registry: NOPE-1)\n'),
    'fill-comment':()=>write(filled,law,read(filled,law)+'\n<!-- FILL: a missing section -->\n'),
    'example-signed-off':()=>write(filled,registry,read(filled,registry).replace('"status": "draft"','"status": "signed_off"')),
    'token-in-index':()=>write(filled,'docs/INDEX.md',read(filled,'docs/INDEX.md')+'\n{{PROJECT_NAME}}\n'),
  };
  commit(filled,'filled');
  for(const [name,change] of Object.entries(failures)){
    change();
    out['drift-failures/'+name]=drift(filled,'--strict');
    fs.rmSync(path.join(filled,'src'),{recursive:true,force:true});
    git(filled,'checkout','--','.');
  }
  return out;
}
export const load=()=>Object.fromEntries(fs.readdirSync(folder,{recursive:true}).map(p=>p.replaceAll('\\','/'))
  .filter(p=>p.endsWith('.json')).map(p=>[p.slice(0,-5),JSON.parse(fs.readFileSync(path.join(folder,p),'utf8'))]));
export function compare(actual,expected=load()){
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort(),'The set of goldens changed');
  for(const name of Object.keys(expected))assert.deepEqual(actual[name],expected[name],'Default behaviour differs from tests/goldens/default/'+name+'.json (tests/README.md)');
}
if(path.resolve(process.argv[1])===import.meta.filename){
  const args=process.argv.slice(2), tasks=[];
  const usage='Usage: node tests/goldens/create-goldens.mjs [--check | --kit <folder>]';
  assert.ok(!args.length||args.length===1&&args[0]==='--check'||args.length===2&&args[0]==='--kit',usage);
  try{
    const made=build({after:fn=>tasks.push(fn)},args[0]==='--kit'?path.resolve(args[1]):here);
    if(args[0]==='--check'){
      compare(made);
      console.log(Object.keys(made).length+' goldens match');
    }else{
      fs.rmSync(folder,{recursive:true,force:true});
      for(const [name,data] of Object.entries(made)){
        const file=path.join(folder,name+'.json');
        fs.mkdirSync(path.dirname(file),{recursive:true});
        fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
      }
      console.log(Object.keys(made).length+' goldens written to tests/goldens/default/');
    }
  }finally{for(const task of tasks)task()}
}
