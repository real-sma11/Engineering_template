import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

export const kit = path.resolve(import.meta.dirname, '..');
export const read = (r,p) => fs.readFileSync(path.join(r,p),'utf8');
export function write(r,p,data) {
  const f = path.join(r,p);
  fs.mkdirSync(path.dirname(f),{recursive:true});
  fs.writeFileSync(f,data);
}
export function run(cwd,cmd,args,input,env={}) {
  const child = spawnSync(cmd,args,{cwd,input,env:{...process.env,...env},encoding:'utf8',timeout:30000,windowsHide:true});
  if(child.error) throw child.error;
  return child;
}
export function ok(result) {
  assert.equal(result.status,0,result.stderr + result.stdout);
  return result.stdout;
}
export const node = (cwd,script,...args) => run(cwd,process.execPath,[script,...args]);
export const git = (cwd,...args) => ok(run(cwd,'git',args)).trim();
export const enable = (r,...args) => node(r,path.join(kit,'enable-codex.mjs'),...args);
export const log = 'docs/gate-reports/authority-setup/setup_log.md';
// Every throwaway project lives in a folder with this prefix in the temporary folder. It is removed when the test ends
// (t.after) and, for callers that pass no real test context or stop early, when the process exits; tests/run.mjs
// fails when any such folder is left behind.
export const tempPrefix = 'engineering-kit-test-';
const created = new Set();
// Removes a throwaway folder. On Windows a process that has not quite exited (a CLI child, a hook it started) still
// holds a folder it works in, and removal fails with EBUSY or EPERM; the removal is retried for up to `seconds`.
// Returns null when the folder is gone, or the error code when it still could not be removed (never throws).
export function removeTemp(dir, seconds = 10) {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    try { fs.rmSync(dir,{recursive:true,force:true}); created.delete(dir); return null; }
    catch (e) {
      if (!['EBUSY','EPERM','EACCES','ENOTEMPTY'].includes(e.code) || Date.now() >= until) return e.code || e.message;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}
const remove = (dir) => { const code = removeTemp(dir); if (code) throw Object.assign(Error('Could not remove '+dir+': '+code),{code}); };
process.on('exit', () => { for (const dir of [...created]) removeTemp(dir, 2); });
// An empty Git repository (branch trunk) in a new throwaway folder; `init` false leaves out the repository.
export function project(t,init=true) {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),tempPrefix));
  created.add(tmp);
  t.after(()=>remove(tmp));
  const r=path.join(tmp,'Demo project é');
  fs.mkdirSync(r);
  if(!init) return r;
  git(r,'init','--quiet','-b','trunk');
  git(r,'config','user.name','Fixture');
  git(r,'config','user.email','test@example.invalid');
  return r;
}
// A commit whose tree is exactly `files` (a text, bytes, or { commit } for a submodule), without touching the working
// folder: one process instead of three. Returns its hash.
let marks=0;
export function commitTree(r,files,...parents){
  const mark=++marks, data=v=>{const b=Buffer.from(v);return [Buffer.from('data '+b.length+'\n'),b,Buffer.from('\n')]};
  const name=p=>'"'+p.replace(/[\n"\\]/g,c=>c==='\n'?'\\n':'\\'+c)+'"';
  const parts=['commit refs/heads/made/'+mark+'\nmark :'+mark+'\ncommitter Fixture <test@example.invalid> '+(1700000000+mark)+' +0000\n',...data('step'),
    ...parents.map((p,i)=>(i?'merge ':'from ')+p+'\n'),parents.length?'deleteall\n':'',
    ...Object.entries(files).flatMap(([p,v])=>v.commit?['M 160000 '+v.commit+' '+name(p)+'\n']:['M 100644 inline '+name(p)+'\n',...data(v)]),
    'get-mark :'+mark+'\n'];
  // Git on Windows refuses a file name with a line break unless this is off; a commit made elsewhere can hold one.
  return ok(run(r,'git',['-c','core.protectNTFS=false','fast-import','--quiet'],Buffer.concat(parts.map(p=>Buffer.from(p))))).trim();
}
export const lastLine=output=>output.trim().split(/\r?\n/).at(-1);
// The setup log as the setup AI writes it: the installer's last output line under Events.
export const record=(r,...outputs)=>write(r,log,'# Test setup\n\n## Events\n\n'+outputs.map(o=>'- '+lastLine(o)+'\n').join(''));
// Fills the installed text files the way the setup does; paths under `skip` (a kept rules folder) stay as they are.
export function fill(r,skip=null) {
  for(const p of fs.readdirSync(r,{recursive:true}).map(p=>p.replaceAll('\\','/'))) {
    if(!/^(?:CLAUDE.md|\.claude\/|\.github\/|docs\/(?!templates\/))/.test(p) || !/\.(md|json|yml)$/.test(p)) continue;
    if(skip && p.startsWith(skip+'/')) continue;
    write(r,p,read(r,p).replace(/\{\{DEFAULT_BRANCH\}\}/g,'trunk')
      .replace(/\{\{(?:MIGRATIONS_DIR|DB_SETUP_SCRIPT)\}\}/g,'none')
      .replace(/\{\{[A-Z][A-Z_0-9]*\}\}/g,'sample')
      .replace(/<!--\s*(?:(?:OPTIONAL\.\s*)?FILL\b|SETUP:)[\s\S]*?-->/g,''));
  }
}
export function fixture(t,filled=true,from=kit) {
  const r=project(t);
  const output=ok(node(r,path.join(from,'install.mjs')));
  if(!filled) return r;
  record(r,output);
  fill(r);
  return r;
}
export function active(t){
  const root=fixture(t);
  ok(enable(root,'--apply'));
  return root;
}
export const hook=(r,file,event)=>run(r,process.execPath,['.codex/'+file+'.mjs'],typeof event==='string'?event:JSON.stringify(event));
