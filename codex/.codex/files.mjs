// Common filesystem rules for the offline installer and the installed skill publisher.
import fs from 'node:fs';
import {isUtf8} from 'node:buffer';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const inventory = '.codex/inventory.json';
export const setup = 'docs/gate-reports/authority-setup/setup_log.md';
export const skills = '.agents/skills/';
export const source = '.claude/skills/';
export const hash = data => createHash('sha256').update(data).digest('hex');
export const text = /\.(md|json|toml|mjs|txt|js|ts|css|html|yml|yaml|sh|ps1|py|svg)$/i;
export function requireThat(condition,message){
  if(!condition)throw Object.assign(Error(message),{conflict:true});
}
export function git(root,...args){
  return execFileSync('git',['-C',root,...args],{encoding:'utf8',timeout:8000,windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
}
export function project(){
  for(const key of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE'])requireThat(!process.env[key],'Remove Git override '+key);
  const root=fs.realpathSync.native(process.cwd());
  requireThat(fs.realpathSync.native(git(root,'rev-parse','--show-toplevel'))===root,'Run from the Git root');
  requireThat(fs.lstatSync(path.join(root,'.git')).isSymbolicLink()===false,'Invalid Git root');
  return root;
}
export function safe(root,rel){
  let p=root;
  for(const name of rel.split('/')){
    requireThat(name && !/^(?:\.{1,2}|\.git)$/i.test(name) && !/[\\:\0-\x1f]|[. ]$/.test(name),'Invalid relative path '+rel);
    const parent=p;
    p=path.join(p,name);
    const st=fs.lstatSync(p,{throwIfNoEntry:false});
    requireThat(!st || (!st.isSymbolicLink() && (st.isDirectory() || st.isFile() && st.nlink===1)),'Refuse link or special file '+rel);
    if(fs.existsSync(parent)){
      const matches=fs.readdirSync(parent).filter(s=>s.toLowerCase()===name.toLowerCase());
      requireThat(!matches.length || matches.length===1 && matches[0]===name,'Ambiguous path '+rel);
    }
  }
  return p;
}
export function list(root,dir){
  return fs.readdirSync(safe(root,dir)).sort().flatMap(name=>{
    const rel=dir+'/'+name, file=safe(root,rel);
    return fs.statSync(file).isDirectory()?list(root,rel):[rel];
  });
}
export function read(root,p){
  const file=safe(root,p);
  return fs.existsSync(file)?fs.readFileSync(file):null;
}
export function digest(p,bytes){
  const binary=!text.test(p);
  if(!binary)requireThat(isUtf8(bytes),'Invalid UTF-8 '+p);
  return {binary,sha256:hash(binary?bytes:bytes.toString().replaceAll('\r\n','\n'))};
}
export function validate(root,p,entry){
  const bytes=read(root,p);
  requireThat(bytes && digest(p,bytes).sha256===entry?.sha256 && entry.binary===!text.test(p),'Missing or independently modified '+p);
  return bytes;
}
export function skillCopies(root){
  const result=new Map();
  const files=list(root,'.claude/skills');
  const names=files.filter(p=>p.endsWith('/SKILL.md'));
  requireThat(names.length>=16,'Incomplete base skill set');
  for(const p of files){
    const bytes=read(root,p);
    if(text.test(p))requireThat(!/\{\{(?!PLACEHOLDER\}\})[A-Z][A-Z0-9_]*\}\}/.test(bytes.toString()),'Unfilled skill '+p);
    result.set(skills+p.slice(source.length),bytes);
  }
  const paths=[...files,...result.keys()];
  const attrs=execFileSync('git',['-C',root,'check-attr','-z','--stdin','text','filter','working-tree-encoding','ident'],{
    input:paths.join('\0')+'\0',encoding:'utf8',windowsHide:true,timeout:8000
  }).split('\0');
  requireThat(attrs.length===paths.length*12+1,'Incomplete attribute read');
  for(let i=0;i<attrs.length-1;i+=3){
    const [file,key,value]=attrs.slice(i,i+3);
    if(key==='text')requireThat(text.test(file) || value==='unset','Pin binary files with -text on source and copy: '+file);
    else requireThat(['unspecified','unset'].includes(value),'Unsupported Git filter or encoding: '+file);
  }
  return result;
}
export const managed=p=>/^(?:\.codex\/|\.agents\/skills\/)/.test(p);
const allowed=p=>managed(p)||p===setup;
const journal=root=>path.join(git(root,'rev-parse','--absolute-git-dir'),'engineering-codex-journal');
// Remove the folders a removal emptied: only empty ones, only the Codex-managed trees inside the project.
export function pruneEmpty(root,paths){
  for(const p of paths){
    for(let dir=path.posix.dirname(p);dir!=='.'&&(dir==='.agents'||managed(dir+'/'));dir=path.posix.dirname(dir)){
      const full=safe(root,dir);
      if(!fs.existsSync(full)||fs.readdirSync(full).length)break;
      fs.rmdirSync(full);
    }
  }
}
export function recover(root,{dryRun=false}={}){
  const dir=journal(root);
  if(!fs.existsSync(dir)){console.log('No recovery journal: nothing to recover');return}
  requireThat(fs.lstatSync(dir).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink(),'Unsafe recovery directory');
  const file=path.join(dir,'backup.json');
  const data=JSON.parse(fs.readFileSync(file,'utf8'));
  requireThat(data.root===root && Array.isArray(data.rows),'Journal belongs to another tree');
  const removed=[];
  for(const {p,before,after} of data.rows.slice().reverse()){
    requireThat(allowed(p),'Unsafe recovery target');
    const old=before===null?null:Buffer.from(before,'base64'), now=read(root,p);
    if(now===null ? old===null : old && now.equals(old))continue;
    requireThat(!now || hash(now)===after,'Preserve unexpected edits during recovery: '+p);
    if(dryRun){console.log((old?'restore ':'remove ')+p);continue}
    if(now)fs.unlinkSync(safe(root,p));
    if(old)fs.writeFileSync(safe(root,p),old,{flag:'wx'});
    else removed.push(p);
  }
  if(dryRun){console.log('Preview only: nothing written; the journal stays until --recover --apply');return}
  pruneEmpty(root,removed);
  fs.unlinkSync(file);
  fs.rmdirSync(dir);
}
export function transaction(root,changes,verify,afterWrite=()=>{}){
  if(!changes.length)return;
  const dir=journal(root);
  requireThat(!fs.existsSync(dir),'Interrupted change. Inspect the journal and use --recover --apply');
  const rows=changes.map(({p,before,after})=>{
    requireThat(allowed(p),'Unsafe target '+p);
    return {p,before:before?.toString('base64')??null,after:after?hash(after):null};
  });
  fs.mkdirSync(dir,{mode:0o700});
  const file=path.join(dir,'backup.json');
  fs.writeFileSync(file,JSON.stringify({root,rows}),{flag:'wx',mode:0o600,flush:true});
  try{
    for(const {p,before,after} of changes){
      const now=read(root,p);
      requireThat(before?now?.equals(before):!now,'Changed after preview: '+p);
      if(p===setup)verify();
      const dest=safe(root,p);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      if(now)fs.unlinkSync(safe(root,p));
      if(after)fs.writeFileSync(safe(root,p),after,{flag:'wx',flush:true});
      afterWrite(p);
    }
    verify();
  }catch(error){recover(root);throw error}
  fs.unlinkSync(file);
  fs.rmdirSync(dir);
}
export function planChange(root,changes,p,after){
  const before=read(root,p);
  if(after?before?.equals(after):!before)return;
  changes.push({p,before,after});
}
export function verifyManifest(root,manifest){
  requireThat(manifest.schema===1 && manifest.files && typeof manifest.version==='string','Unknown inventory');
  for(const [p,entry] of Object.entries(manifest.files)){
    requireThat(managed(p)&&p!==inventory,'Unexpected managed path '+p);
    validate(root,p,entry);
  }
}
export function printChanges(changes){
  for(const {p,after} of changes)console.log(after?hash(after):'remove',p);
  console.log(changes.length+' change(s)');
}
