// The reviewed bootstrap, lock, registrations and their parent directories must be
// protected by the operator. This detects drift, not replacement of the trust root.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {isUtf8} from 'node:buffer';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const embedded="__HYBRID_HASHES__";
const canon=fs.realpathSync.native;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const recover='Recover the project files from a trusted revision.';
const quarantine='Have the operator quarantine damaged cache entries, then run restore.';
const memoryHelp='Review worktree and memory ownership before binding from the main checkout.';

class Refusal extends Error {}
function check(ok,message){
  if(!ok)throw new Refusal(message);
}
// Never expose raw filesystem, JSON or subprocess errors to clients.
function inspect(subject,remedy,fn){
  try{return fn()}
  catch(e){
    const reason=e instanceof Refusal?e.message:'unavailable or unsafe';
    throw new Refusal(subject+': '+reason+'. '+remedy);
  }
}
function text(bytes){
  check(isUtf8(bytes),'invalid UTF-8');
  return bytes.toString('utf8');
}
function parse(raw){
  try{return JSON.parse(raw)}
  catch{throw new Refusal('invalid JSON')}
}
const normalized=bytes=>text(bytes).replaceAll('\r\n','\n');
const stat=file=>fs.lstatSync(file,{throwIfNoEntry:false});
const regular=st=>st.isFile()&&st.nlink===1;

// Each path segment is fixed or validated before use. Walk from a canonical
// directory, never following links (including dangling links and junctions).
function directory(root,segments,create=false){
  let current=root;
  for(const part of segments){
    current=path.join(current,part);
    if(!stat(current)){
      if(!create)return null;
      fs.mkdirSync(current,{mode:0o700});
    }
    check(stat(current).isDirectory(),'unsafe directory or link');
  }
  return current;
}
function read(root,rel,optional=false){
  const parts=rel.split('/'),name=parts.pop(),dir=directory(root,parts);
  const file=dir&&path.join(dir,name),before=file&&stat(file);
  if(!before&&optional)return null;
  check(before,'missing file');
  check(regular(before),'unsafe link or non-regular file');
  const fd=fs.openSync(file,fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try{
    const opened=fs.fstatSync(fd);
    check(regular(opened)&&opened.ino===before.ino&&opened.dev===before.dev,'unsafe or changed file');
    return fs.readFileSync(fd);
  }finally{fs.closeSync(fd)}
}
function home(){
  const dir=os.homedir();
  check(path.isAbsolute(dir),'unsafe home path');
  // Use the same path normalization as session-start before resolving aliases.
  return canon(path.resolve(dir));
}

function release(lockBytes,payloadBytes){
  const pin=inspect('runtime lock',recover,()=>{
    const value=parse(text(lockBytes));
    check(value?.schema===1&&value.adapters===1&&Object.keys(value).length===4,'unsupported schema or adapters');
    check(typeof value.version==='string'&&/^\d+\.\d+\.\d+$/.test(value.version),'invalid version');
    check(typeof value.sha256==='string'&&/^[a-f0-9]{64}$/.test(value.sha256),'invalid hash');
    return value;
  });
  const bytes=inspect('runtime vendor payload',recover,()=>{
    const raw=text(payloadBytes).replace(/\r\n$/,'\n');
    const value=parse(raw);
    check(value?.schema===1&&value.version===pin.version,'schema or version mismatch');
    const {schema,version,guard,session}=value;
    check(typeof guard==='string'&&guard&&typeof session==='string'&&session,'missing engine source');
    check(raw===JSON.stringify({schema,version,guard,session})+'\n','noncanonical payload');
    check(hash(raw)===pin.sha256,'digest mismatch');
    return Buffer.from(raw);
  });
  return {pin,bytes};
}
function project(root,expected){
  inspect('runtime bootstrap',recover,()=>text(read(root,'.engineering/runtime.mjs')));
  for(const file of ['guard-bash.mjs','session-start.mjs']){
    inspect('hook adapter '+file,recover,()=>{
      const actual=hash(normalized(read(root,'.claude/hooks/'+file)));
      check(actual===expected?.[file],'adapter digest mismatch');
    });
  }
  const lock=inspect('runtime lock',recover,()=>read(root,'.engineering/runtime-lock.json'));
  const payload=inspect('runtime vendor',recover,()=>read(root,'.engineering/runtime.json'));
  return release(lock,payload);
}
function cache(root,{pin,bytes},mode){
  const contents=inspect('runtime cache',quarantine,()=>{
    const base=home(),parts=['.engineering-runtime',pin.version,pin.sha256];
    const relative=path.relative(root,path.join(base,...parts,'runtime.json'));
    check(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep),'cache inside project');
    const dir=directory(base,parts,mode==='restore');
    if(!dir)return null;
    const existing=read(dir,'runtime.json',true);
    if(!existing&&mode==='restore'){
      fs.writeFileSync(path.join(dir,'runtime.json'),bytes,{flag:'wx',mode:0o600,flush:true});
      return bytes;
    }
    check(!existing||existing.equals(bytes),'corrupt cache bytes');
    return existing;
  });
  check(contents||mode==='preview','Missing runtime cache. Run node .engineering/runtime.mjs restore.');
  return contents;
}

export function seed(root,lockBytes,payloadBytes,dryRun){
  const data=release(lockBytes,payloadBytes);
  cache(canon(root),data,dryRun?'preview':'restore');
  return data.pin;
}
export function restore(root,expected=embedded){
  root=canon(root);
  const data=project(root,expected);
  cache(root,data,'restore');
  return data.pin;
}
function verified(root,expected){
  const data=project(root,expected);
  // Parse exactly the verified cache buffer. No path is reopened by the engine.
  const payload=parse(text(cache(root,data,'load')));
  return {pin:data.pin,payload};
}
export function load(root,expected=embedded){
  return verified(canon(root),expected).payload;
}

function git(root,...args){
  return text(execFileSync('git',['-C',root,...args],{
    stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:5000,
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_NO_LAZY_FETCH:'1'}
  }));
}
function identity(root){
  for(const key of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE']){
    check(!process.env[key],'remove Git context overrides');
  }
  const top=dir=>canon(git(dir,'rev-parse','--show-toplevel').trim());
  const commonDir=dir=>git(dir,'rev-parse','--path-format=absolute','--git-common-dir').trim();
  const metadata=stat(path.join(root,'.git'));
  check(metadata&&(metadata.isDirectory()||regular(metadata))&&top(root)===root,'invalid project root');
  const rawCommon=commonDir(root),common=canon(rawCommon);
  const trees=git(root,'worktree','list','--porcelain','-z').split('\0\0')
    .filter(Boolean).map(record=>record.split('\0')[0]);
  check(trees.length&&trees.every(line=>line.startsWith('worktree ')),'invalid worktree list');
  const main=canon(trees[0].slice(9));
  check(trees.some(line=>{
    try{return canon(line.slice(9))===root}catch{return false} // stale registrations cannot match
  }),'unregistered worktree');
  check(top(main)===main&&canon(commonDir(main))===common,'invalid main checkout');
  // Match session-start's spelling exactly, including Git for Windows paths.
  const candidates=[root];
  if(path.basename(rawCommon)==='.git'){
    const parent=path.resolve(path.dirname(rawCommon));
    check(canon(parent)===main,'ambiguous main checkout');
    candidates.push(parent);
  }
  return {main,common,candidates};
}
const binding='.engineering-binding.json';
function memoryDir(base,dir){
  const slug=path.resolve(dir).replace(/[^A-Za-z0-9]/g,'-');
  return directory(base,['.claude','projects',slug,'memory']);
}
function memoryFiles(dir){
  const entries=fs.readdirSync(dir);
  for(const name of entries){
    const st=stat(path.join(dir,name));
    check(regular(st)||st.isDirectory(),'unsafe memory link or special file');
  }
  for(const name of ['MEMORY.md','project_state.md',binding]){
    const st=stat(path.join(dir,name));
    check(!st||regular(st),'invalid memory file');
  }
  return entries.length;
}
export function checkMemory(root){
  inspect('Claude memory',memoryHelp,()=>{
    const base=home(),{main,common,candidates}=identity(canon(root));
    for(const candidate of new Set(candidates)){
      const dir=memoryDir(base,candidate);
      if(!dir||!memoryFiles(dir))continue;
      const proof=read(dir,binding,true);
      check(proof,'unbound memory');
      const owner=parse(text(proof));
      check(owner?.main===main&&owner.common===common,'foreign memory');
    }
  });
}
function bind(root){
  return inspect('Claude memory',memoryHelp,()=>{
    const {main,common}=identity(root);
    check(root===main&&canon(process.cwd())===main,'run from main checkout');
    const dir=memoryDir(home(),main);
    check(dir,'missing existing memory directory');
    memoryFiles(dir);
    check(!stat(path.join(dir,binding)),'binding already exists');
    fs.writeFileSync(path.join(dir,binding),JSON.stringify({main,common})+'\n',{flag:'wx',mode:0o600,flush:true});
    return dir;
  });
}

function checkCodex(root){
  inspect('Codex hooks',recover,()=>{
    const log=read(root,'docs/gate-reports/authority-setup/setup_log.md',true);
    const last=log&&text(log).split(/\r?\n/).filter(s=>s.startsWith('- codex-event: ')).at(-1);
    const event=last&&parse(last.slice(15));
    const inventory=read(root,'.codex/inventory.json',true);
    check(Boolean(inventory)===(event?.action==='activate'),'activation history and inventory disagree');
    if(!inventory)return;
    const manifest=parse(text(inventory));
    check(manifest?.schema===1&&manifest.version===event.version,'invalid inventory');
    for(const file of ['.codex/guard.mjs','.codex/session.mjs']){
      const source=normalized(read(root,file));
      check(source.includes('// engineering-hybrid-v1')&&hash(source)===manifest.files?.[file]?.sha256,
        'missing hybrid marker or digest mismatch in '+file);
    }
  });
}
function main(){
  const entry=process.argv[1],parent=path.resolve(entry,'../..'),root=canon(parent);
  const bootstrap='.engineering/runtime.mjs';
  check(!path.relative(path.join(parent,bootstrap),entry)&&!path.relative(path.join(root,bootstrap),canon(import.meta.filename)),
    'Unsafe bootstrap path. '+recover);
  const [command,...args]=process.argv.slice(2);
  let pin;
  if(command==='restore'&&!args.length)pin=restore(root);
  else if(command==='doctor'&&!args.length){
    pin=verified(root,embedded).pin;
    checkCodex(root);
  }else if(command==='bind'&&args.length===2&&args.includes('--consent')&&args.includes('--existing')){
    load(root);
    console.log(bind(root));
    return;
  }else throw new Refusal('Usage: node .engineering/runtime.mjs restore | doctor | bind --consent --existing');
  console.log('Verified runtime '+pin.version+' SHA256 '+pin.sha256);
}
// Early Node 24 builds do not expose import.meta.main.
const direct=import.meta.main??(fs.existsSync(process.argv[1])&&
  !path.relative(canon(process.argv[1]),canon(import.meta.filename)));
if(direct){
  try{main()}
  catch(error){
    console.error(error instanceof Refusal?error.message:'Cannot inspect runtime. '+recover);
    process.exitCode=1;
  }
}
