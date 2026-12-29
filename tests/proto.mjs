// Prototype hook for the trial, not product code. R = a record the guard uses once; A = the hook applies a prepared file itself.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const [,,design,store,bind]=process.argv,i=JSON.parse(fs.readFileSync(0,'utf8')),E=process.env,root=E.CLAUDE_PROJECT_DIR;
const out=o=>console.log(JSON.stringify(o)),rec=path.join(store,'approval.json'),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,8);
const prot=/(?:^|[\\/ "'])((?:\.claude\/hooks|docs\/authority)\/[\w./-]+)/;
if(i.hook_event_name==='SessionStart'&&E.CLAUDE_ENV_FILE)fs.appendFileSync(E.CLAUDE_ENV_FILE,'export ENG_IN_SESSION=1\n');
if(i.hook_event_name==='UserPromptExpansion'&&i.command_name==='approve-change'){
  const no=r=>{out({decision:'block',reason:'NOT APPROVED: '+r});process.exit(0)};
  const args=i.command_args.trim().split(/\s+/),p=path.posix.normalize(args[0]);
  if(bind!=='sid'){if(E.ENG_IN_SESSION)no('started from inside a session');if(E.CLAUDE_CODE_SESSION_ATTENDED!=='1')no('nobody sits at this session')}
  if(!prot.test(' '+p)||p.includes('*')||args.length!==(design==='A'?2:1))no('name one protected file'+(design==='A'?' and the code of the prepared text':''));
  if(design==='R')fs.writeFileSync(rec,JSON.stringify({sid:i.session_id,pid:E.CLAUDE_PID,path:p,until:Date.now()+600000}));
  else{const from=path.join(root,'.proposed',p);if(!fs.existsSync(from)||sha(from)!==args[1])no('the prepared text is not the one with that code');
    fs.copyFileSync(from,path.join(root,p));fs.rmSync(from);out({hookSpecificOutput:{hookEventName:i.hook_event_name,additionalContext:'APPLIED '+p}})}
}
if(i.hook_event_name==='PreToolUse'){
  const t=i.tool_input.file_path?path.relative(root,i.tool_input.file_path).replaceAll('\\','/'):i.tool_input.command??'',m=prot.exec(' '+t),deny=r=>{out({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:'GUARD: '+r}});process.exit(0)};
  if(bind==='word'&&/approve-change/.test(t))deny('only the owner types this');
  if(!m||t.startsWith('.proposed/')||/\.proposed\//.test(t))process.exit(0);
  if(design==='A')deny('prepare it in .proposed and ask');
  const used=rec+'.'+process.pid;try{fs.renameSync(rec,used)}catch{deny('no approval')} // taken by one call alone
  const a=JSON.parse(fs.readFileSync(used,'utf8'));fs.rmSync(used);
  if(a.sid!==i.session_id||bind!=='sid'&&a.pid!==E.CLAUDE_PID)deny('approval of another session');
  if(a.until<Date.now())deny('approval too old');
  if(t.match(new RegExp(prot,'g')).length>1||path.posix.normalize(m[1])!==a.path)deny('approval names '+a.path);
  out({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'allow',permissionDecisionReason:'approved'}});
}
