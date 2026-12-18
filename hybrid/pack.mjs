// Build a release solely from the reviewed kit, independent of the calling checkout.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {isUtf8} from 'node:buffer';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value)+'\n');
// Node may retain a Windows short name in import.meta.dirname. Resolve the
// kit root only, so redirects in hybrid/ or root/ still fail the input check.
const kit=fs.realpathSync.native(path.resolve(import.meta.dirname,'..'));
function input(rel){
  const file=path.join(kit,'hybrid',rel);
  const stat=fs.lstatSync(file);
  if(!stat.isFile() || stat.nlink!==1 || fs.realpathSync.native(file)!==file)
    throw Error('Unsafe release input '+rel);
  return file;
}
function source(rel){
  const bytes=fs.readFileSync(input(rel));
  if(!isUtf8(bytes))throw Error('Invalid UTF-8 in '+rel);
  return bytes.toString().replaceAll('\r\n','\n');
}
function replaceOnce(text,token,value){
  const pieces=text.split(token);
  if(pieces.length!==2)throw Error('Expected one release entry: '+token);
  return pieces.join(value);
}

export function pack(){
  const version=source('version.txt').replace(/\n$/,'');
  if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Expected a numeric release version');
  const hooks='../root/dot-claude/hooks/';
  const guard=replaceOnce(source(hooks+'guard-bash.mjs'),'if (isMain()) {','export function runGuard() {');
  const session=source(hooks+'session-start.mjs');
  const payload=json({schema:1,version,guard,session});

  const files=new Map(), hashes={};
  for(const name of ['guard-bash.mjs','session-start.mjs']){
    const adapter=Buffer.from(source(name));
    if(!adapter.includes('// engineering-hybrid-v1'))throw Error('Missing adapter marker in '+name);
    hashes[name]=sha256(adapter);
    files.set('.claude/hooks/'+name,adapter);
  }
  const bootstrap=replaceOnce(source('runtime.mjs'),'"__HYBRID_HASHES__"',JSON.stringify(hashes));
  files.set('.engineering/runtime.mjs',Buffer.from(bootstrap));
  files.set('.engineering/runtime.json',payload);
  files.set('.engineering/runtime-lock.json',json({schema:1,version,sha256:sha256(payload),adapters:1}));
  return files;
}

// The packer emits LF. Strict Git staging rejects it if checkout would use
// CRLF. Inspect settings and attributes without staging or converting bytes.
function checkLineEndings(git,attributes){
  const setting=key=>git(['config','--null','--get',key],undefined,true).slice(0,-1).toLowerCase();
  const enabled=key=>git(['config','--bool','--get',key],undefined,true).trim()==='true';
  if(setting('core.safecrlf')==='warn' || !enabled('core.safecrlf'))return;
  const input=setting('core.autocrlf')==='input';
  const automatic=!input && enabled('core.autocrlf');
  const configured=setting('core.eol');
  const defaultCRLF=configured==='crlf' || configured!=='lf' && process.platform==='win32';
  for(const [file,{text,crlf,eol}] of attributes){
    // text takes precedence over the legacy crlf attribute. Git reports
    // -text like text=unset, so allow for the latter falling back to config.
    const mode=['set','auto','input'].includes(text)?text:crlf;
    const converts=automatic || !input && defaultCRLF && ['set','auto'].includes(mode);
    if(eol==='crlf' || eol!=='lf' && mode!=='input' && converts)
      throw Error('Strict core.safecrlf requires LF-compatible checkout for '+file+'. Review text eol=lf for hybrid outputs.');
  }
}

// Both installers call this once before checking status or converting any content.
// Keep the restrictions in the CLI environment for subsequent kit Git helpers.
export function preflight(root,{activating=false}={}){
  const overrides=/^GIT_(?:DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE|EXEC_PATH|ATTR_SOURCE|CONFIG(?:_COUNT|_PARAMETERS|_KEY_\d+|_VALUE_\d+)?)$/i;
  if(Object.keys(process.env).some(key=>overrides.test(key)))throw Error('Remove Git environment overrides');
  const dot=fs.lstatSync(path.join(root,'.git'),{throwIfNoEntry:false});
  if(!dot || !(dot.isDirectory() || dot.isFile() && dot.nlink===1))throw Error('Run at the Git project root');
  Object.assign(process.env,{GIT_OPTIONAL_LOCKS:'0',GIT_NO_LAZY_FETCH:'1',GIT_ALLOW_PROTOCOL:'',GIT_CONFIG_COUNT:'0'});
  function disable(key,value){
    const i=Number(process.env.GIT_CONFIG_COUNT);
    process.env['GIT_CONFIG_KEY_'+i]=key;
    process.env['GIT_CONFIG_VALUE_'+i]=value;
    process.env.GIT_CONFIG_COUNT=String(i+1);
  }
  disable('core.fsmonitor','false');
  disable('core.hooksPath','/dev/null');
  disable('core.untrackedCache','false');
  function git(args,input,optional=false){
    const result=spawnSync('git',['-C',root,...args],{input,windowsHide:true,maxBuffer:64*1024*1024});
    if(optional && result.status===1)return '';
    if(result.status!==0 || !isUtf8(result.stdout))throw Error('Failed Git preflight: '+args[0]);
    return result.stdout.toString();
  }
  const top=git(['rev-parse','--show-toplevel']).trimEnd();
  if(fs.realpathSync.native(top)!==root)throw Error('Run from the Git project root');
  if(git(['config','--bool','--get','submodule.recurse'],undefined,true).trim()==='true')
    throw Error('Disable submodule recursion before installation');

  // check-attr reports the same value for a disabled or absent attribute
  // and a literal driver with that name. Reject ambiguous configurations
  // before any conversion. Disable other commands even on unused filters.
  const names=git(['config','--null','--name-only','--list']).split('\0');
  for(const name of new Set(names)){
    if(/^filter\.(?:unset|unspecified)\.[^.]+$/i.test(name))
      throw Error('Remove ambiguous Git filter driver named unset or unspecified');
    if(/^filter\..*\.(?:clean|smudge|process)$/is.test(name))disable(name,'');
  }
  const tracked=git(['ls-files','--stage','-v','-z']).split('\0').slice(0,-1).map(row=>{
    if(/^..160000 /.test(row))throw Error('Unsupported Git submodule');
    if(!/^H \d+ [a-f0-9]+ 0\t/.test(row))throw Error('Require a clean index without hidden changes');
    return row.slice(row.indexOf('\t')+1);
  });
  const targets=new Set(pack().keys());
  const paths=[...new Set([...tracked,...targets])];
  const attrs=git(['check-attr','-z','--stdin','filter','ident'],paths.join('\0')+'\0').split('\0');
  if(attrs.length!==6*paths.length+1)throw Error('Incomplete Git attribute check');
  for(let i=0;i<attrs.length-1;i+=3){
    const [file,key,value]=attrs.slice(i,i+3);
    if((key==='filter'||targets.has(file)) && !['unset','unspecified'].includes(value))
      throw Error('Unsupported Git attribute: '+key);
  }
  // --all omits absent attributes but includes the literal encoding "unspecified".
  // A disabled encoding and the literal "unset" still look alike. Refuse both
  // without asking Git to run a content conversion.
  const outputAttrs=git(['check-attr','-z','--all','--',...targets]).split('\0');
  if(outputAttrs.length%3!==1)throw Error('Incomplete Git attribute check');
  const attributes=new Map([...targets].map(file=>[file,Object.create(null)]));
  for(let i=0;i<outputAttrs.length-1;i+=3){
    const [file,key,value]=outputAttrs.slice(i,i+3);
    if(key==='working-tree-encoding')
      throw Error('Unsupported Git attribute: working-tree-encoding');
    attributes.get(file)[key]=value;
  }
  if(activating && names.includes('core.safecrlf'))checkLineEndings(git,attributes);
}

const direct=import.meta.main ?? (fs.existsSync(process.argv[1]) &&
  fs.realpathSync.native(process.argv[1])===fs.realpathSync.native(import.meta.filename));
if(direct){
  try{
    const [flag,out,...extra]=process.argv.slice(2);
    if(flag!=='--out'||!out||extra.length)throw Error('Usage: node hybrid/pack.mjs --out <new-directory>');
    // Node normally follows links before setting import.meta.filename. Bind
    // the module to the kit the operator named, allowing aliases above it.
    const entry=path.resolve(process.argv[1]), root=path.dirname(path.dirname(entry));
    if(fs.realpathSync.native(root)!==kit || path.relative(root,entry)!==path.join('hybrid','pack.mjs') ||
       !fs.lstatSync(path.dirname(entry)).isDirectory() || input('pack.mjs')!==fs.realpathSync.native(import.meta.filename))
      throw Error('Unsafe release input hybrid/pack.mjs');
    const files=pack();
    fs.mkdirSync(out);
    for(const [rel,bytes] of files){
      const file=path.join(out,rel);
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,bytes,{flag:'wx'});
      console.log(sha256(bytes),rel);
    }
  }catch(error){
    console.error('pack:',error.code==='EEXIST'?'Output exists. Use a new directory.':error.message);
    process.exitCode=1;
  }
}
