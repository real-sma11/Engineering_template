// The one place where run-specific text is taken out of an output before it is compared with a golden: the throwaway
// folder, the kit folder, timestamps, and what the operating system decides (path separators, the order in which it
// lists a folder). Nothing else is changed, so any other difference fails the comparison.
import fs from 'node:fs';

const real=p=>{try{return fs.realpathSync.native(p)}catch{return p}};
// Every spelling a program may print a folder in: as given, resolved, with either separator, and JSON-escaped.
const spellings=p=>[...new Set([p,real(p),fs.existsSync(p)?fs.realpathSync(p):p].flatMap(s=>[s,s.replaceAll('\\','/'),s.replaceAll('\\','\\\\')]))]
  .sort((a,b)=>b.length-a.length);

export function mask(text,{root,kit}={}){
  let out=text.replaceAll('\r\n','\n');
  for(const [dir,name] of [[root,'<ROOT>'],[kit,'<KIT>']])if(dir)for(const s of spellings(dir))out=out.replaceAll(s,name);
  return out.replaceAll(/<(ROOT|KIT)>[^\s"]*/g,s=>s.replaceAll('\\','/'))
    .replaceAll(/\b\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z/g,'<UTC>');
}
// The findings of one check follow the order in which the system lists a folder (Windows ignores letter case), so
// they are sorted within their check.
export function maskDrift(text,where){
  const out=[];let findings=[];
  const flush=()=>{out.push(...findings.sort());findings=[]};
  for(const line of mask(text,where).split('\n')){
    if(line.startsWith('    '))findings.push(line);
    else{flush();out.push(line)}
  }
  flush();
  return out.join('\n');
}
// The hook prints one JSON object. The text inside it names files with the system's separator, and the memory folder is
// named after the throwaway folder.
export function maskHook(text,{home,...where}){
  const json=JSON.parse(text), o=json.hookSpecificOutput;
  let context=o.additionalContext.replaceAll('\\','/');
  for(const h of spellings(home))context=context.split(h.replaceAll('\\','/')+'/.claude/projects/').join('<MEMORY>');
  o.additionalContext=mask(context.replaceAll(/<MEMORY>[^/\s]+\/memory/g,'<MEMORY>'),where);
  return json;
}
