import {run} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export async function suite(root,file,expected){
  assert.ok(expected.length,'Empty manifest: '+file);
  const found=[],bad=[];
  for await(const {type,data} of run({execArgv:[],files:[path.resolve(root,file)],timeout:900000,concurrency:1})){
    if(type==='test:stderr')console.error(data.message);
    if(type==='test:fail')bad.push(data.name+': '+(data.details.error?.cause?.stack||data.details.error?.message));
    if(type==='test:pass'){
      if(data.skip||data.todo||data.nesting!==0)bad.push(data.name+' skipped, pending or nested');
      found.push(data.name);
    }
  }
  if(bad.length)throw Object.assign(new assert.AssertionError({message:bad.join('\n'),actual:bad,expected:[],operator:'deepStrictEqual'}),{failures:bad});
  assert.deepEqual(found,expected,'Missing, extra or reordered cases in '+file+' '+JSON.stringify(found));
  return found.length;
}
if(path.resolve(process.argv[1])===import.meta.filename){
  // One run of every case; the default (Claude-only) install is checked inside the cases themselves.
  assert.deepEqual(process.argv.slice(2),[],'Usage: node tests/run.mjs (from the kit root, no arguments)');
  assert.equal(path.resolve('tests'),import.meta.dirname,'Run from the kit root');
  const started=Date.now();
  const {tempPrefix}=await import('./helpers.mjs');
  const leftovers=()=>fs.readdirSync(os.tmpdir()).filter(f=>f.startsWith(tempPrefix));
  const before=new Set(leftovers());
  const cases=JSON.parse(fs.readFileSync('tests/cases.json','utf8'));
  assert.deepEqual(fs.readdirSync('tests').filter(f=>f.endsWith('.test.mjs')).sort(),Object.keys(cases).sort());
  let total=0;
  const failed=[];
  for(const [file,names] of Object.entries(cases)){
    try{
      const n=await suite('tests',file,names);
      console.log(file,n,'passed');
      total+=n;
    }catch(e){
      // Every file runs, and every failed case is named, so one run shows all there is to fix.
      failed.push(file);
      console.error(file,'FAILED');
      for(const line of e.failures??[e.message])console.error('  '+line.split('\n').slice(0,12).join('\n    '));
    }
  }
  assert.deepEqual(failed,[],'Failed files');
  const left=leftovers().filter(f=>!before.has(f));
  assert.deepEqual(left,[],'Temporary folders left behind in '+os.tmpdir());
  console.log('All',total,'passed, 0 skipped, 0 temporary folders left, in',Math.round((Date.now()-started)/1000)+' s');
}
