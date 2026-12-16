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
export function fixture(t,filled=true) {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),tempPrefix));
  created.add(tmp);
  t.after(()=>remove(tmp));
  const r=path.join(tmp,'Demo project é');
  fs.mkdirSync(r);
  git(r,'init','--quiet','-b','trunk');
  git(r,'config','user.name','Fixture');
  git(r,'config','user.email','test@example.invalid');
  const output=ok(node(r,path.join(kit,'install.mjs')));
  if(!filled) return r;
  write(r,log,'# Test setup\n\n## Events\n\n- '+output.trim().split('\n').at(-1)+'\n');
  for(const p of fs.readdirSync(r,{recursive:true}).map(p=>p.replaceAll('\\','/'))) {
    if(!/^(?:CLAUDE.md|\.claude\/|\.github\/|docs\/(?!templates\/))/.test(p) || !/\.(md|json|yml)$/.test(p)) continue;
    write(r,p,read(r,p).replace(/\{\{DEFAULT_BRANCH\}\}/g,'trunk')
      .replace(/\{\{(?:MIGRATIONS_DIR|DB_SETUP_SCRIPT)\}\}/g,'none')
      .replace(/\{\{[A-Z][A-Z_0-9]*\}\}/g,'sample')
      .replace(/<!--\s*(?:(?:OPTIONAL\.\s*)?FILL\b|SETUP:)[\s\S]*?-->/g,''));
  }
  return r;
}
export function active(t){
  const root=fixture(t);
  ok(enable(root,'--apply'));
  return root;
}
export const hook=(r,file,event)=>run(r,process.execPath,['.codex/'+file+'.mjs'],typeof event==='string'?event:JSON.stringify(event));
