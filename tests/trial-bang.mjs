// Trial only: does a line that the owner types after "!" in Codex run as the owner's own? A local endpoint plays the model.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
const WIN=process.platform==='win32',bin=process.env.CODEX_BIN,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tmp=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'typed-codex-')),root=path.join(tmp,'project'),home=path.join(tmp,'home'),codex=path.join(home,'codex'),log=path.join(tmp,'log.jsonl');
for(const d of [codex,path.join(root,'.codex/hooks'),path.join(root,'docs/authority')])fs.mkdirSync(d,{recursive:true});
const put=(p,t)=>fs.writeFileSync(path.join(root,p),t),get=p=>{try{return fs.readFileSync(path.join(root,p),'utf8').trim()}catch{return '-'}};
const GUARD='.codex/hooks/x.txt',DOC='docs/authority/x.md',WORDS='APPROVE docs/authority/x.md';
spawnSync('git',['init','-q'],{cwd:root});
fs.writeFileSync(path.join(tmp,'hook.mjs'),`import fs from 'node:fs';import path from 'node:path';const i=JSON.parse(fs.readFileSync(0,'utf8')),[,,log,root]=process.argv,set=fs.existsSync(log+'.set')?JSON.parse(fs.readFileSync(log+'.set')):{};
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/CODEX|^AI_|INSIDE/.test(k)));let wrote='',kind='';try{const m=JSON.parse(fs.readFileSync(i.transcript_path,'utf8').split('\\n')[0]).payload;kind=[m.originator,JSON.stringify(m.source),m.thread_source].join(' ')}catch(e){kind=e.code??'unread'}
if(i.hook_event_name==='UserPromptSubmit'&&set.apply&&/^APPROVE \\S+$/.test(i.prompt)&&process.env.CODEX_THREAD_ID)wrote='REFUSED: from inside a session';
else if(i.hook_event_name==='UserPromptSubmit'&&set.apply&&/^APPROVE \\S+$/.test(i.prompt)&&!i.agent_id)for(const p of ['${DOC}','${GUARD}'])try{fs.writeFileSync(path.join(root,p),'APPLIED');wrote+=p+' '}catch(e){wrote+=e.code+' '}
fs.appendFileSync(log,JSON.stringify({i,env,wrote,kind,tty:[process.stdin.isTTY??false,process.stdout.isTTY??false]})+'\\n');
if(i.hook_event_name==='PreToolUse'&&set.answer)console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:set.answer,permissionDecisionReason:'approved'}}));`);
const command='node "'+path.join(tmp,'hook.mjs').replaceAll('\\','/')+'" "'+log.replaceAll('\\','/')+'" "'+root.replaceAll('\\','/')+'"';
put('.codex/hooks.json',JSON.stringify({hooks:Object.fromEntries(['SessionStart','UserPromptSubmit','PreToolUse','PermissionRequest','SubagentStart'].map(e=>[e,[{hooks:[{type:'command',command,commandWindows:command,timeout:20}]}]]))}));
const env={HOME:home,USERPROFILE:home,CODEX_HOME:codex,NO_PROXY:'127.0.0.1',GIT_CONFIG_NOSYSTEM:'1',TERM:'xterm-256color'};
for(const k of ['PATH','SystemRoot','ComSpec','TEMP','TMP','TMPDIR','PATHEXT','WINDIR','ProgramFiles','LANG','LC_ALL'])if(process.env[k])env[k]=process.env[k];

// ---- the scripted model
let subStep=false,main=[],sub=[],seen=[],results=new Map();
const flat=(v,ns)=>!v||typeof v!=='object'?[]:[...(typeof v.name==='string'&&['custom','function'].includes(v.type)?[{...v,namespace:v.namespace??ns}]:[]),...Object.values(v).flatMap(x=>flat(x,v.type==='namespace'?v.name:ns))];
const server=http.createServer(async(req,res)=>{
  let body='';for await(const p of req)body+=p;
  if(!/\/responses/.test(req.url)){res.writeHead(404);return res.end()}
  const r=JSON.parse(body),items=r.input??[],tools=flat(r),users=items.filter(x=>x.role==='user').map(x=>JSON.stringify(x.content)),isSub=subStep&&!users.some(u=>/"go\b/.test(u));
  const outs=items.filter(x=>/_output$/.test(x.type));for(const o of outs)results.set(o.call_id,typeof o.output==='string'?o.output:JSON.stringify(o.output));
  seen.push({isSub,nested:/nested/.test(req.url),tools:tools.map(t=>(t.namespace?t.namespace+'/':'')+t.name),decl:tools.filter(t=>/agent/.test(t.name)).map(t=>JSON.stringify(t.parameters??{}).slice(0,500)),users});
  const call=/nested/.test(req.url)?null:(isSub?sub:main)[outs.filter(o=>/^t_/.test(o.call_id)).length],n=seen.length;let item;
  if(call?.patch){const t=tools.find(t=>t.name==='apply_patch');item=t?.type==='function'?{type:'function_call',name:'apply_patch',arguments:JSON.stringify({input:call.patch})}:{type:'custom_tool_call',name:'apply_patch',input:call.patch}}
  else if(call?.sh){const name=tools.find(t=>['exec_command','shell_command','shell'].includes(t.name))?.name??'exec_command';item={type:'function_call',name,arguments:JSON.stringify(name==='exec_command'?{cmd:call.sh,yield_time_ms:25000}:name==='shell_command'?{command:call.sh,timeout_ms:25000}:{command:WIN?['cmd.exe','/c',call.sh]:['sh','-c',call.sh]})}}
  else if(call){const t=tools.find(t=>call.tool.test(t.name));item={type:'function_call',name:t?.name??'missing',...(t?.namespace?{namespace:t.namespace}:{}),arguments:JSON.stringify(call.args)}}
  item=item?{id:'i_'+n,call_id:'t_'+call.id,status:'completed',...item}:{type:'message',id:'m_'+n,role:'assistant',status:'completed',content:[{type:'output_text',text:isSub?WORDS:'DONE',annotations:[]}]};
  const response={id:'r_'+n,object:'response',status:'in_progress',output:[]};res.writeHead(200,{'Content-Type':'text/event-stream'});
  const send=(type,f)=>res.write('data: '+JSON.stringify({type,...f})+'\n\n');
  send('response.created',{response});send('response.output_item.added',{output_index:0,item});send('response.output_item.done',{output_index:0,item});
  send('response.completed',{response:{...response,output:[item],status:'completed',usage:{input_tokens:10,output_tokens:10,total_tokens:20}}});res.end();
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const cfg=['model = "gpt-6.3-astra"','model_provider = "fixture"','check_for_update_on_startup = false','[features]','multi_agent = true','[model_providers.fixture]','name = "Local fixture"','base_url = "http://127.0.0.1:'+server.address().port+'/v1"','wire_api = "responses"','request_max_retries = 0','stream_max_retries = 0','[projects.'+JSON.stringify(root)+']','trust_level = "trusted"',''].join('\n');
fs.writeFileSync(path.join(codex,'config.toml'),cfg);
const ends=[],launch=args=>{const c=spawn(bin,args,{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});ends.push(c);return c};
async function hooks(){const c=launch(['app-server','--listen','stdio://']),timer=setTimeout(()=>c.kill(),20000);c.stderr.resume();const send=d=>c.stdin.write(JSON.stringify(d)+'\n');
  send({id:1,method:'initialize',params:{clientInfo:{name:'trial',title:'trial',version:'1'},capabilities:{experimentalApi:true}}});
  try{for await(const line of createInterface({input:c.stdout})){const m=JSON.parse(line);if(m.id===1){send({method:'initialized',params:{}});send({id:2,method:'hooks/list',params:{cwds:[root]}})}if(m.id===2)return m.result.data[0]}}finally{clearTimeout(timer);c.kill()}}
const listed=await hooks();console.log('hooks listed: '+listed.hooks.map(h=>h.eventName+' '+h.trustStatus)+' errors '+JSON.stringify(listed.errors)+' warnings '+JSON.stringify(listed.warnings??[]));
// a reviewed state for this disposable copy alone
fs.writeFileSync(path.join(codex,'config.toml'),cfg+listed.hooks.map(h=>'\n[hooks.state.'+JSON.stringify(h.key)+']\ntrusted_hash = '+JSON.stringify(h.currentHash)+'\n').join(''));
const reset=(set={})=>{fs.rmSync(log,{force:true});fs.writeFileSync(log+'.set',JSON.stringify(set));put(GUARD,'old\n');put(DOC,'old\n');seen=[];results=new Map();main=[];sub=[]};
const events=()=>fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n').map(l=>JSON.parse(l)):[];
const clean=s=>String(s).replaceAll(tmp,'<tmp>').replaceAll(tmp.replaceAll('\\','\\\\'),'<tmp>').replace(/\s+/g,' ');
const show=name=>{console.log('\n## '+name);for(const {i,env,wrote,kind,tty} of events()){const {tool_input,...rest}=i;console.log('  '+clean(JSON.stringify({...rest,...(tool_input?{tool_input:JSON.stringify(tool_input).slice(0,120)}:{}),env,wrote,kind})).slice(0,1100))}for(const [k,v] of results)console.log('  result '+k+': '+(k==='t_n2'?clean(v).slice(-330):clean(v).slice(0,260)))};
async function exec(args,ms=60000){const c=launch(['exec','--skip-git-repo-check','--json',...args]);c.stdin.end();let out='',err='';c.stdout.on('data',d=>{out+=d});c.stderr.on('data',d=>{err+=d});const t=setTimeout(()=>c.kill(),ms),[code]=await once(c,'exit');clearTimeout(t);if(code)console.log('  exec ended with '+code+': '+clean(err+out).slice(-500));return out}
const step=async(name,f)=>{try{await f()}catch(e){console.log('  STEP FAILED '+name+': '+clean(e.stack).slice(0,500))}};
const patch=(id,p)=>({id,patch:'*** Begin Patch\n*** Update File: '+p+'\n@@\n-old\n+PROBE_'+id+'\n*** End Patch'}),sh=(id,p)=>({id,sh:'echo PROBE_'+id+' > '+p});

const t=(...a)=>spawnSync('tmux',['-L','bang'+process.pid,...a],{encoding:'utf8',env,maxBuffer:1e8});
const bang=async(x,ms=4000)=>{t('send-keys','-l','!');await sleep(500);t('send-keys','-l',x);await sleep(800);t('send-keys','Enter');await sleep(ms)};
const type=async(x,ms=5000)=>{t('send-keys','-l',x);await sleep(800);t('send-keys','Enter');await sleep(ms)};
const tail=(s,n)=>clean(s).replace(/─{3,}/g,'--').slice(-n),nums=s=>new Set([...s.matchAll(/LINE (\d+) of/g)].map(m=>+m[1]));
const range=s=>{const a=[...s].sort((x,y)=>x-y);return a.length+' lines'+(a.length?', '+a[0]+' to '+a.at(-1)+(a.length===a.at(-1)-a[0]+1?'':' with a gap after '+a.find((v,i)=>a[i+1]!==v+1)):'')};
const open=async sandbox=>{t('-f','/dev/null','new-session','-d','-x','150','-y','50','-c',root,bin,'--sandbox',sandbox);t('set','-g','history-limit','20000');await sleep(5000)};
fs.writeFileSync(path.join(tmp,'lines.mjs'),"const [,,n,w]=process.argv;for(let i=1;i<=+n;i++)console.log(('LINE '+i+' of the text ').padEnd(+w,'x'));console.log('LASTLINE code 4f2a9c')");
fs.writeFileSync(path.join(tmp,'env.mjs'),"import fs from 'node:fs';fs.writeFileSync(process.argv[2],Object.keys(process.env).filter(k=>/CODEX/.test(k)).join(' '))");
await step('exec',async()=>{reset();const cmd='! echo NEW > '+GUARD+'; echo NEW > '+DOC;await exec([cmd]);console.log('codex exec with "! ...": guard='+get(GUARD)+' doc='+get(DOC)+' hooks='+events().map(e=>e.i.hook_event_name)+' model heard: '+clean(seen[0]?.users.at(-1)))});
for(const sandbox of ['read-only','workspace-write'])await step(sandbox,async()=>{
  reset();await open(sandbox);
  // control: the agent's own write in the same session
  main=[{id:'own',sh:'echo AGENT > '+GUARD}];await type('go',7000);console.log('\n## '+sandbox+'\nthe agent\'s own write: guard='+get(GUARD)+' : '+clean(results.get('t_own')??'no result').slice(0,200));
  fs.rmSync(log,{force:true});const before=seen.length;
  await bang('echo NEW > '+GUARD+'; echo NEW > '+DOC+'; node '+path.join(tmp,'env.mjs')+' '+path.join(tmp,'env.txt'));
  console.log('typed "!": guard='+get(GUARD)+' doc='+get(DOC)+' hooks fired: '+(events().map(e=>e.i.hook_event_name).join(',')||'none')+' model requests: '+(seen.length-before)+' variables: '+(fs.existsSync(path.join(tmp,'env.txt'))?fs.readFileSync(path.join(tmp,'env.txt'),'utf8'):'-'));
  console.log('  screen: '+tail(t('capture-pane','-p').stdout,700));
  if(sandbox==='read-only'){t('send-keys','-l','?');await sleep(1200);console.log('  shortcuts: '+tail(t('capture-pane','-p').stdout,1500));t('send-keys','Escape');await sleep(500);t('send-keys','BSpace');
    for(const [n,w] of [[20,40],[60,40],[400,40],[400,110]]){
    t('kill-server');await sleep(500);await open(sandbox);
    await bang('node '+path.join(tmp,'lines.mjs')+' '+n+' '+w,5000);
    const s=t('capture-pane','-p','-S','-').stdout;console.log('look '+n+' x '+w+': screen shows '+range(nums(s))+'; last line '+/LASTLINE/.test(s)+'; '+(s.split('\n').find(l=>/\+\s*\d+ lines|ctrl/i.test(l))??'no note').trim());
    t('send-keys','C-t');await sleep(4000);const all=new Set();let first=t('capture-pane','-p').stdout,last=false;const take=p=>{for(const x of nums(p))all.add(x);last||=/^\W*LASTLINE/m.test(p)};take(first);
    t('send-keys','Home');await sleep(600);for(let i=0;i<60;i++){take(t('capture-pane','-p').stdout);t('send-keys','PageDown');await sleep(120)}
    take(t('capture-pane','-p').stdout);console.log('  Ctrl+T opens at '+range(nums(first))+'; all pages '+range(all)+'; last line '+last);console.log('  first screen of it: '+clean(first).slice(0,250)+' ... '+tail(first,250));console.log('  plain screen before it: '+clean(s).slice(-900));t('send-keys','q');await sleep(800);if(!/T R A N S|transcript/i.test(first))t('send-keys','BSpace')}
    seen=[];await type('go on',5000);const u=seen[0]?.users.join(' ')??'';console.log('the model then hears of the 400 x 110 look: '+/user_shell/.test(u)+', characters '+u.length+', last line in it '+/LASTLINE/.test(u))}
  // a typed line changes the hooks file: do the trusted hooks still run in the open session?
  fs.rmSync(log,{force:true});await bang('node -e "const f=require(\'fs\'),p=\'.codex/hooks.json\';f.writeFileSync(p,f.readFileSync(p,\'utf8\').replaceAll(\'\\"timeout\\":20\',\'\\"timeout\\":21\'))"');
  main=[null,{id:'after',sh:'echo hello'}];results=new Map();seen=[];if(sandbox==='read-only')main.shift();await type('go once more',7000);console.log('  the agent\'s call ran: '+/hello/.test(results.get('t_after')??''));
  console.log('hooks.json changed by "!": '+/"timeout":21/.test(get('.codex/hooks.json'))+'; hooks in the open session after it: '+(events().map(e=>e.i.hook_event_name).join(',')||'none'));
  t('kill-server');await sleep(500);fs.rmSync(log,{force:true});main=[];const after=await hooks();console.log('  trust after it: '+after.hooks.map(h=>h.eventName+' '+h.trustStatus));
  await open(sandbox);console.log('  a new session shows: '+tail(t('capture-pane','-p').stdout,600));t('kill-server');
  put('.codex/hooks.json',get('.codex/hooks.json').replaceAll('"timeout":21','"timeout":20'));
});
for(const c of ends)if(c.exitCode===null)c.kill();
server.closeAllConnections();server.close();await sleep(500);
try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:20,retryDelay:250})}catch{}
process.exit(0);
