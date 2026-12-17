// Build a release solely from the reviewed kit, independent of the calling checkout.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {isUtf8} from 'node:buffer';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value)+'\n');
function source(rel){
  const file=path.join(import.meta.dirname,rel);
  const stat=fs.lstatSync(file);
  if(!stat.isFile() || stat.nlink!==1 || fs.realpathSync.native(file)!==file)
    throw Error('Unsafe release input '+rel);
  const bytes=fs.readFileSync(file);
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

if(import.meta.main){
  try{
    const [flag,out,...extra]=process.argv.slice(2);
    if(flag!=='--out'||!out||extra.length)throw Error('Usage: node hybrid/pack.mjs --out <new-directory>');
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
