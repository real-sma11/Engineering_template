// Finds every text block of section 4 of docs/plans/005_skill_wording.md in the file it belongs to.
//   node docs/gate-reports/plan-005/check-text.mjs            all blocks and new files
//   node docs/gate-reports/plan-005/check-text.mjs W1 W2      only these; a new file is named by its path
// Exit 0: each block stands exactly once in its file (a new file equals its block), and what it replaces is gone. Exit 1: names each that does not.
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replaceAll('\r\n','\n');
const plan=read('docs/plans/005_skill_wording.md');
const blocks=[...plan.matchAll(/^\*\*(W\d+|New file)\*\* · .*?`([^`]+)`$[^]*?^~~~~markdown\n([^]*?)\n~~~~$/gm)]
  .map(([all,id,file,text])=>({id:id==='New file'?file:id,file,text,whole:id==='New file',
    old:all.match(/^Replaces the text starting `([^`]+)`(?: and ending `([^`]+)`)?:$/m)?.slice(1).filter(Boolean)??[]}));
const plain=s=>s.replaceAll('`','').replaceAll('<!-- ','');
const wanted=process.argv.slice(2), known=new Set(blocks.map(b=>b.id));
const unknown=wanted.filter(id=>!known.has(id));
if(!blocks.length||unknown.length){console.error('No such block: '+(unknown.join(', ')||'(none found in the plan)'));process.exit(1)}
let missing=0;
for(const b of blocks.filter(b=>!wanted.length||wanted.includes(b.id))){
  const text=fs.existsSync(path.join(root,b.file))?read(b.file):'';
  const count=b.whole?Number(text.trimEnd()===b.text):text.split(b.text).length-1;
  if(count===1&&b.old.some(o=>plain(text.replace(b.text,'')).includes(plain(o)))){missing++;console.log(`${b.id}: the text it replaces is still in ${b.file}`)}
  if(count!==1){missing++;console.log(`${b.id}: found ${count} times in ${b.file}`)}
}
console.log(missing?`${missing} missing`:`${wanted.length||blocks.length} blocks found`);
process.exitCode=missing?1:0;
