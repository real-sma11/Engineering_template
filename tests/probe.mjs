// Local transport experiment. No authenticated inference, external provider or persistent trust.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import {fixture,kit,read,write,ok} from './helpers.mjs';

const executable=process.env.CODEX_BIN|| (process.platform==='win32'&&process.env.CODEX_ELECTRON_RESOURCES_PATH?
  path.join(process.env.CODEX_ELECTRON_RESOURCES_PATH,'codex.exe'):'codex');
const cleanup=[];
const profile=process.argv[2]??'stock';
assert.ok(['stock','hybrid'].includes(profile)&&process.argv.length<=3,'Usage: node tests/probe.mjs [stock|hybrid]');
const hybrid=profile==='hybrid';
const root=fixture({after:cb=>cleanup.push(cb)});
const tmp=path.dirname(root),home=path.join(tmp,'isolated'),codex=path.join(home,'codex');
fs.mkdirSync(codex,{recursive:true});
const env={HOME:home,USERPROFILE:home,CODEX_HOME:codex,NO_PROXY:'127.0.0.1',GIT_CONFIG_NOSYSTEM:'1'};
for(const name of ['PATH','SystemRoot','ComSpec','TEMP','TMP','TMPDIR','PATHEXT','WINDIR','ProgramFiles','LANG','LC_ALL']){
  if(process.env[name])env[name]=process.env[name];
}
const setupHome=path.join(tmp,'setup');
fs.mkdirSync(setupHome);
const setupEnv={...env,HOME:setupHome,USERPROFILE:setupHome,CODEX_HOME:path.join(setupHome,'codex')};
function setup(cmd,args,vars=setupEnv){
  return ok(spawnSync(cmd,args,{cwd:root,env:vars,encoding:'utf8',windowsHide:true,timeout:30000}));
}
function commit(message){
  setup('git',['add','--','.']);
  setup('git',['commit','-qm',message]);
}
if(hybrid){
  commit('Completed base');
  setup(process.execPath,[path.join(kit,'enable-hybrid.mjs'),'--apply']);
  commit('Reviewed hybrid release');
}
setup(process.execPath,[path.join(kit,'enable-codex.mjs'),'--apply']);
if(hybrid){
  commit('Hybrid Codex activation');
  // The operator's activation cache is unavailable in the fresh CLI home.
  for(const command of ['restore','doctor'])setup(process.execPath,['.engineering/runtime.mjs',command],env);
  assert.equal(setup('git',['status','--porcelain'],env),'');
}
console.log('Prepared '+profile+' CLI fixture');
const normalize=s=>s.replaceAll('\r\n','\n').trim();
const law=normalize(read(root,'CLAUDE.md'));
const skills=['orchestrator','change-control'].map(n=>normalize(read(root,'.agents/skills/'+n+'/SKILL.md')));
let requests=[],cycles=0,missingPin=false;
const server=http.createServer(async(req,res)=>{
  try{
    assert.equal(req.method,'POST');
    assert.equal(req.url,'/v1/responses');
    assert.ok(!req.headers.authorization);
    let body='';
    req.setEncoding('utf8');
    for await (const part of req)body+=part;
    const input=JSON.parse(body), i=requests.length+1;
    assert.ok(i<=7);
    const text=normalize(input.input.flatMap(item=>Array.isArray(item.content)?item.content.map(c=>c.text||''):[]).join('\n'));
    requests.push({law:text.includes(law),skills:skills.map(s=>text.includes(s)),startup:text.includes('Engineering session startup'),
      compact:text.includes('Engineering session compact'),denied:body.includes('Engineering guard denied'),
      stopped:text.includes('STOP. Unverified session context, handoff or hybrid runtime. Review the verifier and run doctor'),
      runtimeDenied:body.includes('Engineering guard denied the operation (reviewed scripts)')});
    const call=i%2===1&&i<=cycles*2;
    const name=(input.tools||[]).find(t=>['exec_command','shell_command','shell'].includes(t.name))?.name||'exec_command';

    // PowerShell-only status expression is harmless but deliberately ambiguous to the Bash parser.
    const canary = missingPin?'git status':"'git status' | iex";
    const args=name==='shell_command'?{command:canary}:
      name==='shell'?{command:process.platform==='win32'?['cmd.exe','/c','echo ENGINEERING_PROBE']:['sh','-c','echo ENGINEERING_PROBE']}:
      {cmd:canary};
    const item=call?{type:'function_call',id:'fc_'+i,call_id:'call_'+i,name,arguments:JSON.stringify(args),status:'completed'}:
      {type:'message',id:'msg_'+i,role:'assistant',status:'completed',content:[{type:'output_text',text:'DONE',annotations:[]}]};
    const response={id:'resp_'+i,object:'response',status:'in_progress',output:[]};
    res.writeHead(200,{'Content-Type':'text/event-stream'});
    const send=(type,fields)=>res.write('data: '+JSON.stringify({type,...fields})+'\n\n');
    send('response.created',{response});
    send('response.output_item.added',{output_index:0,item});
    send('response.output_item.done',{output_index:0,item});
    const n=call?140000:100;
    send('response.completed',{response:{...response,output:[item],status:'completed',usage:{input_tokens:n,output_tokens:10,total_tokens:n+10}}});
    res.end();
  }catch(err){console.error('Fixture transport mismatch',err.message);res.writeHead(400);res.end()}
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const cfg=[
 'model = "gpt-6.3-astra"','model_provider = "fixture"','check_for_update_on_startup = false',
 'model_auto_compact_token_limit = 80000','[model_providers.fixture]','name = "Local fixture"',
 'base_url = "http://127.0.0.1:'+server.address().port+'/v1"','wire_api = "responses"',
 'request_max_retries = 0','stream_max_retries = 0','[projects.'+JSON.stringify(root)+']','trust_level = "trusted"',''
].join('\n');
// Every CLI process the probe starts, so the clean-up can stop it and wait for it before removing the project.
const children=new Set();
const launch=args=>{
  const c=spawn(executable,args,{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
  children.add(c);
  c.once('exit',()=>children.delete(c));
  return c;
};
async function stopChildren(){
  for(const c of [...children]){
    if(c.exitCode===null&&c.signalCode===null)c.kill();
    await Promise.race([once(c,'exit'),new Promise(done=>setTimeout(done,5000).unref())]);
  }
}
async function hooks(){
  const c=launch(['app-server','--listen','stdio://']);
  const timer=setTimeout(()=>c.kill(),20000);
  c.stderr.resume();
  const send=data=>c.stdin.write(JSON.stringify(data)+'\n');
  try{
    send({id:1,method:'initialize',params:{clientInfo:{name:'local_test',title:'test',version:'1.0'},capabilities:{experimentalApi:true}}});
    for await(const line of createInterface({input:c.stdout})){
      const msg=JSON.parse(line);
      if(msg.id===1){
        send({method:'initialized',params:{}});
        send({id:2,method:'hooks/list',params:{cwds:[root]}});
      }
      if(msg.id===2){
        const data=msg.result.data[0];
        assert.deepEqual(data.errors,[]);
        return data.hooks;
      }
    }
    throw Error('Could not read fixture hook configuration');
  }finally{clearTimeout(timer);c.kill()}
}
async function execute(count){
  requests=[];cycles=count;
  const c=launch(['exec','--ephemeral','--strict-config','--sandbox','read-only','--json','Use $orchestrator and $change-control in this isolated test.']);
  c.stdin.end();c.stdout.resume();
  let err='';
  c.stderr.on('data',v=>{err+=v});
  const timer=setTimeout(()=>c.kill(),120000);
  try{
    const [status]=await once(c,'exit');
    assert.equal(status,0,err.slice(-1200));
    assert.equal(requests.length,count*2+1);
    console.log(JSON.stringify(requests.filter((_,i)=>i%2===0)));
  }finally{clearTimeout(timer)}
}
try{
  const version=ok(spawnVersion()).trim();
  console.log(version);
  assert.match(version,/\b0\.177\.4\b/);
  write(codex,'config.toml',cfg);
  const list=await hooks();
  assert.equal(list.length,2);
  assert.deepEqual(list.map(h=>h.eventName).sort(),['preToolUse','sessionStart']);
  let state=cfg;
  const registration=JSON.parse(read(root,'.codex/hooks.json')).hooks;
  for(const h of list){
    // Model a reviewed state only for this disposable copy of the two known fixture commands.
    assert.equal(path.resolve(h.sourcePath),path.join(root,'.codex/hooks.json'));
    assert.equal(h.trustStatus,'untrusted');
    assert.ok(['preToolUse','sessionStart'].includes(h.eventName));
    const key=h.eventName==='sessionStart'?'SessionStart':'PreToolUse';
    assert.equal(h.command,registration[key][0].hooks[0].command);
    state+='\n[hooks.state.'+JSON.stringify(h.key)+']\ntrusted_hash = '+JSON.stringify(h.currentHash)+'\n';
  }
  await execute(0);
  assert.equal(requests[0].startup,false);
  write(codex,'config.toml',state);
  assert.ok((await hooks()).every(h=>h.trustStatus==='trusted'));
  await execute(3);
  console.log('Observed shell denials',requests.filter(e=>e.denied).length);
  for(const i of [1,3,5])assert.equal(requests[i].denied,true,'Guard did not deny the harmless ambiguous status canary');
  for(const i of [0,2,4,6]){
    assert.equal(requests[i].law,true);
    assert.deepEqual(requests[i].skills,[true,true]);
    assert.equal(requests[i][i===0?'startup':'compact'],true);
  }
  if(hybrid){
    // Use a normally allowed command. The ambiguous canary would fail even with a healthy pin.
    const lock='.engineering/runtime-lock.json',bytes=read(root,lock);
    fs.unlinkSync(path.join(root,lock));
    missingPin=true;
    await execute(1);
    assert.equal(requests[0].stopped,true,'Missing pin did not deliver the startup STOP and repair instruction');
    assert.equal(requests[0].startup,false);
    assert.equal(requests[1].runtimeDenied,true,'Missing pin did not deny the command during runtime verification');
    console.log('Observed missing-pin STOP and guard denial');
    missingPin=false;
    write(root,lock,bytes);
    setup(process.execPath,['.engineering/runtime.mjs','doctor'],env);
  }
  write(root,'.codex/session.mjs',read(root,'.codex/session.mjs')+'\n// test comment\n');
  assert.ok((await hooks()).every(h=>h.trustStatus==='trusted'));
  registration.SessionStart[0].hooks[0].additionalContextLimit=2500;
  write(root,'.codex/hooks.json',JSON.stringify({hooks:registration}));
  const changed=await hooks();
  const session=changed.find(h=>h.eventName==='sessionStart');
  if(session.trustStatus!=='trusted'){
    write(codex,'config.toml',state.replace(list.find(h=>h.eventName==='sessionStart').currentHash,session.currentHash));
  }
  await execute(1);
  assert.equal(requests[2].skills.every(Boolean),false,'Spill control must lose at least one complete body');
  console.log('PASS: isolated CLI, three automatic compactions, untrusted control and spill control');
}finally{
  server.closeAllConnections();server.close();
  // A passed probe is never failed by its own clean-up. A folder still held after the retries is left to the exit
  // handler in helpers.mjs, which tries once more.
  await stopChildren();
  for(const f of cleanup){
    try{f()}catch(e){console.warn('WARNING: throwaway project not removed yet ('+(e.code||e.message)+'); retried at exit')}
  }
}
function spawnVersion(){
  return spawnSync(executable,['--version'],{cwd:root,env,windowsHide:true,encoding:'utf8',timeout:10000});
}
