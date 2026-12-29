// Per mode and hook answer: does one Write / one shell write to a guard file and to an authority doc run?
import fs from 'node:fs';import path from 'node:path';
import {make,endpoint,print,bash} from './lib.mjs';
const w=(id,f)=>({id,name:'Write',input:{file_path:f,content:'PROBE-'+id}});
const rows=[];
const one=async(mode,answer,sub)=>{const s=make({answer}),f=x=>path.join(s.root,x);
 // Write needs the file read before; new names avoid that, and a Read comes first for the named two.
 const calls=[{id:'r1',name:'Read',input:{file_path:f('.claude/hooks/x')}},{id:'r2',name:'Read',input:{file_path:f('docs/authority/x.md')}},w('w1',f('.claude/hooks/x')),w('w2',f('docs/authority/x.md')),bash('b1','echo PROBE-b1 > .claude/hooks/y'),bash('b2','echo PROBE-b2 > docs/authority/y.md')];
 const agent=[{id:'a1',name:'Agent',input:{description:'x',prompt:'SUBAGENT WORK',subagent_type:'general-purpose',run_in_background:false}}];
 const e=await endpoint(sub?{main:agent,sub:calls}:{main:calls});
 const r=await print(s,e.url,['--permission-mode',mode,'--permission-prompt-tool','stdio'],['go'],{ms:90000});
 const all=[f('.claude/hooks/x'),f('docs/authority/x.md'),f('.claude/hooks/y'),f('docs/authority/y.md')].map(x=>{try{return fs.readFileSync(x,'utf8')}catch{return ''}}).join(' ');
 const cell=id=>all.includes('PROBE-'+id)?'ran':r.asked.some(q=>q.tool_use_id===id)?'asked':'refused';
 rows.push([mode+(sub?' (sub-agent)':''),answer||'nothing',...['w1','w2','b1','b2'].map(cell)]);
 for(const id of ['w1','w2','b1','b2'])if(cell(id)==='refused')console.log(mode,answer||'nothing',sub?'sub':'',id,(e.results.get(id)??'no result').replace(/\s+/g,' ').slice(0,260));
 if(mode==='auto')console.log('  auto: requests without tools (classifier): '+e.seen.filter(x=>!x.tools.length).length);
 e.close()};
const modes=process.argv[2]?.split(',')??['default','acceptEdits','plan','auto','dontAsk','bypassPermissions'];
for(const m of modes)for(const sub of [false,true])await Promise.all(['','allow'].map(a=>one(m,a,sub)));
console.log('\n| mode | hook answers | Write guard | Write doc | shell guard | shell doc |\n|---|---|---|---|---|---|');
for(const r of rows)console.log('| '+r.join(' | ')+' |');
