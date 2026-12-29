// Plan 007: a call the guard cannot read is refused, and no tool changes the guard's own files or the authority docs
// without the owner's yes. The rows of fixtures/guard-files.json call the exported ownFiles directly; every other case
// runs the installed script as a process, the way Claude Code starts it. The expected results come from the plan's §4.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {kit,active,enable,fixture,git,hook,ok,project,read,run,write} from './helpers.mjs';

const guard=await import('../root/dot-claude/hooks/guard-bash.mjs');
const script='.claude/hooks/guard-bash.mjs',WIN=process.platform==='win32';
const slash=p=>p.replaceAll('\\','/');
const rows=JSON.parse(fs.readFileSync(path.join(kit,'tests/fixtures/guard-files.json'),'utf8'));

// ---- a throwaway place for the fixture rows: {top} is a project with a kept folder, linked folders and the kit inside
function layout(t){
  const tmp=path.dirname(project(t,false)),at=(...p)=>path.join(tmp,...p);
  for(const d of ['proj/.git','proj/src','proj/sub','proj/.codex','proj/.claude/hooks','proj/.claude/skills/a','proj/.claude/worktrees/x',
    'proj/docs/authority/registries','proj/docs/implementation','proj/docs/plans','proj/docs/rules/sub','proj/engineering_template/root/docs/authority',
    'wt/.claude/hooks','wt/docs/authority','kit/.git','kit/root/docs/authority','home/.codex/worktrees/ab12/proj/.codex','home/.codex/worktrees/ab12/proj/src',
    'x/p/.codex/worktrees/ab/proj/.codex','x/p/.codex/worktrees/ab/proj/src',
    'My project (1)/.git','My project (1)/.codex','My project (1)/docs/authority'])fs.mkdirSync(at(d),{recursive:true});
  // a worktree has a .git file instead of a folder
  for(const f of ['wt/.git','home/.codex/worktrees/ab12/proj/.git','x/p/.codex/worktrees/ab/proj/.git'])fs.writeFileSync(at(f),'gitdir: x');
  for(const f of ['.claude/settings.json','.claude/hooks/guard-bash.mjs','docs/authority/g.md','docs/authority/glossary.md','docs/authority/architecture.md'])fs.writeFileSync(at('proj',f),'{}');
  // a junction on Windows, where a folder link needs a special right; a disk that cannot make one fails the case
  for(const [name,to] of [['lnk','.claude'],['h2','.claude/hooks'],['law','docs/authority']])fs.symlinkSync(at('proj',to),at('proj',name),'junction');
  setEnv(t,{HOME:at('home'),USERPROFILE:at('home'),ENG_DEFAULT_BRANCH:'trunk',ENG_AUTHORITY_DIR:'',CLAUDE_PROJECT_DIR:''});
  return {tmp,top:at('proj')};
}
function setEnv(t,values){
  for(const [k,v] of Object.entries(values)){
    const old=process.env[k];
    t.after(()=>{if(old===undefined)delete process.env[k];else process.env[k]=old});
    process.env[k]=v;
  }
}
const filled=(v,place)=>typeof v==='string'?v.replaceAll('{top}',slash(place.top)).replaceAll('{tmp}',slash(place.tmp))
  :Array.isArray(v)?v.map(x=>filled(x,place)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[filled(k,place),filled(x,place)])):v;
const groups=hits=>{const g=[...new Set(hits.map(h=>h.group))].sort();return g.length>1?'both':g[0]??'free'};
// what ownFiles answers for one call: 'guard', 'law', 'both' or 'free'
function own(place,tool,input,cwd=place.top,env=''){
  assert.equal(typeof guard.ownFiles,'function','ownFiles does not exist');
  const project=cwd===place.top||cwd.startsWith(place.top+path.sep)?place.top:cwd;
  process.env.ENG_AUTHORITY_DIR=env;
  try{return groups(guard.ownFiles(tool,input,guard.realCtx(cwd,project)))}
  finally{process.env.ENG_AUTHORITY_DIR=''}
}
const ownRow=(place,r)=>own(place,r.tool,filled(r.input,place),path.normalize(filled(r.cwd,place)),r.env);
// every row of the list that does not give what it says
const wrong=(place,list,want=r=>r.expect)=>list.map(r=>[r,ownRow(place,r)]).filter(([r,got])=>got!==want(r)).map(([r,got])=>got+' instead of '+want(r)+': '+r.tool+' '+JSON.stringify(r.input.command??r.input)+(r.env?' '+r.env:''));
const shell=r=>r.tool==='Bash'||r.tool==='PowerShell';

// ---- the installed script as a process
function installed(t){
  const r=fixture(t),home=path.join(path.dirname(r),'home');
  fs.mkdirSync(home);
  const env={CLAUDE_PROJECT_DIR:r,HOME:home,USERPROFILE:home,ENG_DEFAULT_BRANCH:'trunk',ENG_AUTHORITY_DIR:'',CLAUDE_CONFIG_DIR:''};
  const raw=(input,more={},file=path.join(r,script))=>run(r,process.execPath,[file],input,{...env,...more});
  const call=(event,more)=>raw(JSON.stringify({hook_event_name:'PreToolUse',permission_mode:'default',cwd:r,...event}),more);
  return {r,home,raw,call,
    bash:(command,event,more)=>call({tool_name:'Bash',tool_input:{command},...event},more),
    ps:(command,event,more)=>call({tool_name:'PowerShell',tool_input:{command},...event},more),
    tool:(tool_name,tool_input,event,more)=>call({tool_name,tool_input,...event},more)};
}
const say=x=>JSON.stringify([x.status,x.stdout.slice(0,300),x.stderr.slice(0,300)]);
const passes=(x,what='')=>assert.deepEqual([x.status,x.stdout,x.stderr],[0,'',''],what);
// exit 2, nothing on stdout, one line on stderr
function refused(x,message,what=''){
  assert.equal(x.status,2,'not refused: '+what+' '+say(x));
  assert.equal(x.stdout,'',what);
  assert.match(x.stderr,/^guard-bash: [^\r\n]+\n$/,what);
  assert.match(x.stderr,message,what);
  return x.stderr;
}
// exit 0 and one JSON object that asks; returns the question
function asked(x,message,what=''){
  assert.equal(x.status,0,what+' '+say(x));
  assert.notEqual(x.stdout,'','not asked: '+what+' '+say(x));
  const {hookSpecificOutput:o,...rest}=JSON.parse(x.stdout);
  assert.deepEqual([rest,o.hookEventName,o.permissionDecision,Object.keys(o).length],[{},'PreToolUse','ask',3],what);
  assert.match(o.permissionDecisionReason,message,what);
  return o.permissionDecisionReason;
}
const UNREAD=/^guard-bash: this call is refused because the guard cannot read it \([^()]+\)\. Try it once more\. If it happens again, tell the owner\.\n$/;
const ASK_GUARD=/^guard-bash: this may change the guard's own files \([^()]+\)\. Only the owner can allow it\. If it only reads, Yes is safe\.$/;
const ASK_LAW=/^guard-bash: this may change your authority docs \([^()]+\)\. If it only reads, Yes is safe\. If it changes them, say Yes only if you ruled this change\.$/;
const NO_QUESTION=what=>new RegExp('^guard-bash: this may change '+what+' \\([^()]+\\) and is refused here, because no question can be shown\\. If it only reads, use cat or git diff\\. If the owner ruled this change, prepare it in \\.proposed/ and give them the line that shows it \\(change-control §4\\), or ask them to switch to the default mode\\. Never run or send that line yourself\\.\\n$');
const GUARD="the guard's own files",LAW='your authority docs';
const nested=(levels,command)=>'echo $('.repeat(levels)+command+')'.repeat(levels);

test('event: an unreadable call is refused and says what to do',t=>{
  const g=installed(t),input={command:'echo zz-secret'};
  for(const text of ['','  ','{"tool_name":"Bash","tool_input":{"command":"echo zz-secret"','["zz-secret"]','"zz-secret"','7','null',
    JSON.stringify({cwd:g.r,tool_input:{command:'git stash'}}),JSON.stringify({cwd:g.r,tool_name:'',tool_input:input}),
    JSON.stringify({cwd:g.r,tool_name:7,tool_input:input}),JSON.stringify({cwd:g.r,tool_name:['Bash'],tool_input:input})])
    assert.doesNotMatch(refused(g.raw(text),UNREAD,text),/zz-secret|JSON at/);
  // the project under another name: Node resolves the link for the script and not for its argument
  const other=path.join(path.dirname(g.r),'other name');
  fs.symlinkSync(g.r,other,'junction');
  refused(g.raw('{',{},path.join(other,script)),UNREAD,'through a link');
  refused(g.raw(JSON.stringify({tool_name:'Bash',tool_input:{command:'git stash'}}),{},path.join(other,script)),/git stash/,'git stash through a link');
});
test('event: a command or a folder that is not a text is refused',t=>{
  const g=installed(t);
  for(const tool of ['Bash','PowerShell'])for(const tool_input of [undefined,null,'git status',[],{},{command:null},{command:7},{command:['git','status']},{command:'git st\0ash'}])
    refused(g.tool(tool,tool_input),UNREAD,tool+JSON.stringify(tool_input));
  for(const cwd of [7,['x'],{},true,g.r+'\0'])refused(g.bash('git stash',{cwd}),UNREAD,JSON.stringify(cwd));
  for(const tool of ['Edit','Write','NotebookEdit'])for(const input of [undefined,{},{file_path:7},{file_path:''},{file_path:'a\0b'}])refused(g.tool(tool,input),UNREAD,tool+JSON.stringify(input));
});
test('event: an error inside the guard refuses the call and prints no input',t=>{
  const g=installed(t),source=read(g.r,script),start='export const decide = (command, ctx, opts = {}) => {';
  assert.equal(source.split(start).length,2);
  write(g.r,script,source.replace(start,start+"\n  if (command.includes('zz-secret')) throw new TypeError('failed on ' + command);"));
  const message=refused(g.bash('echo zz-secret'),/^guard-bash: the guard failed on this command \(TypeError\)\. Write it more simply\. If plain commands fail too, tell the owner\.\n$/);
  assert.doesNotMatch(message,/zz-secret|failed on echo/);
  passes(g.bash('git status'));
  // an escape without its digits, or above the last character, is no error: a Windows path in program text holds \U
  for(const code of ["f('C:\\\\Users\\\\a\\\\uz\\\\xz')","f('\\Uffffffff')","f('\\U')"])passes(g.bash('node -e "'+code+'"'),code);
  passes(g.bash("echo $'\\Uffffffff \\Users \\x'"));
  refused(g.bash("$'\\x67it' stash"),/git stash/);
  // a reason that repeats a line break of the command still is one line
  refused(g.bash('git "$A\nb"'),/^guard-bash: "git \$A b" is blocked/);
});
test('event: a command nested deeper than five levels is refused, five levels are read',t=>{
  const g=installed(t),deep=/^guard-bash: commands nested this deep are not read\. Run the inner command on its own first\.\n$/;
  refused(g.bash(nested(6,'git stash')),deep);
  refused(g.bash(nested(6,'git status')),deep);
  refused(g.bash(nested(5,'git stash')),/git stash/);
  passes(g.bash(nested(5,'git status')));
  // while an alias or a function is read, its name means the command behind it
  for(const command of ["alias ls='ls --color'; ls","alias git='git --no-pager'\ngit status","git config alias.log 'log --oneline'; git log",'retry(){ "$@" || { sleep 1; retry "$@"; }; }; retry npm test',
    'walk(){ for d in "$1"/*; do [ -d "$d" ] && walk "$d"; done; }; walk .','cd(){ builtin cd "$@"; }; cd src','a(){ b; }; b(){ a; }; a; b','f(){ echo x; }; f; f; f; f; f; f; f'])passes(g.bash(command),command);
  for(const command of ["alias git='git --no-pager'\ngit stash",'alias g=git; g status; g stash','f(){ git stash; f; }; f','a(){ b; }; b(){ a; git stash; }; a',"alias ls='git stash; ls'; ls; ls","g(){ echo x; }; g; g(){ git stash; }; g","git config alias.s 'stash'; git s"])refused(g.bash(command),/git stash|"git s"/,command);
  refused(g.bash('a(){ b; }; b(){ c; }; c(){ d; }; d(){ e; }; e(){ f; }; f(){ git status; }; a'),/nested this deep/);
  // functions that call each other many times are read so often and no more; without that limit this one takes far over 10 s
  const names=['a','b','c','d'],mutual=names.map(n=>n+'(){ '+names.map(x=>(x+'; ').repeat(20)).join('')+'}').join('; ')+'; a',start=Date.now();
  refused(g.bash(mutual),/nested this deep/);
  assert.ok(Date.now()-start<10000,'took '+(Date.now()-start)+' ms');
});
test('event: a blank command, a call without a folder and an MCP call without a path still pass',t=>{
  const g=installed(t);
  for(const command of ['',' ',' \n\t'])passes(g.bash(command),JSON.stringify(command));
  passes(g.bash('git status',{cwd:undefined}));
  passes(g.ps('git status',{cwd:undefined}));
  refused(g.bash('git stash',{cwd:undefined}),/git stash/);
  for(const input of [undefined,{},{query:'open issues',limit:7,deep:{list:[null,true,'x']}}])passes(g.tool('mcp__tracker__list',input),JSON.stringify(input));
});
test('event: an injected skill command that changes either group or stashes is refused with exit 2, another passes',t=>{
  const g=installed(t),event={hook_event_name:'PreSkillShellCommand'},injected=what=>new RegExp('^guard-bash: this may change '+what+' \\([^()]+\\) and is refused: a command that a skill injects cannot ask the owner\\.');
  refused(g.bash('echo x > .claude/settings.json',event),injected(GUARD));
  refused(g.ps('Set-Content docs\\authority\\glossary.md x',event),injected(LAW));
  refused(g.bash('git stash',event),/git stash/);
  for(const command of ['git log --oneline -5','cat .claude/settings.json docs/authority/glossary.md','echo x > ran.txt'])passes(g.bash(command,event),command);
});

test('own: shell writes are caught, in Bash and in PowerShell',t=>{
  const place=layout(t),list=rows.filter(r=>r.expect==='guard'&&shell(r));
  assert.ok(list.filter(r=>r.tool==='Bash').length>=75&&list.filter(r=>r.tool==='PowerShell').length>=25);
  assert.deepEqual(wrong(place,list),[]);
});
test('own: reading, testing and committing are left alone',t=>{
  const place=layout(t),free=rows.filter(r=>r.expect==='free'),limit=rows.filter(r=>r.expect==='limit'),hour=rows.filter(r=>r.set==='hour');
  assert.ok(free.length>=243&&limit.length>=32&&hour.length>=55);
  assert.deepEqual(wrong(place,free.filter(shell)),[]);
  // what §4.7 of the plan says stays open: when one of these is caught, that text is no longer true
  assert.deepEqual(wrong(place,limit,r=>WIN&&r.windows||'free'),[]); // Windows drops a space at the end of a name
  const needless=hour.filter(r=>ownRow(place,r)!=='free');
  assert.ok(needless.length<=5,'needless questions in the ordinary hour: '+needless.map(r=>r.input.command).join(' | '));
  assert.deepEqual(needless.filter(r=>r.expect!=='needless'),[]);
});
test('own: file tools and MCP tools: nested input, keys, file addresses, a path from the top, a folder below it, a mere mention',t=>{
  const g=installed(t),place=layout(t);
  assert.deepEqual(wrong(place,rows.filter(r=>!shell(r)&&['guard','free'].includes(r.expect))),[]);
  const settings=path.join(g.r,'.claude/settings.json');
  for(const [tool,input,cwd] of [['Write',{file_path:settings}],['Edit',{file_path:'.claude/hooks/new.mjs'}],['NotebookEdit',{notebook_path:'.claude/hooks/a.ipynb'}],
    ['Edit',{file_path:'.claude/hooks/new.mjs',old_string:'a',new_string:'b'}],
    ['mcp__f__write',{a:[{b:{path:settings}}]}],['mcp__f__write',{files:{'.claude/settings.json':'x'}}],['mcp__f__write',{path:'/.claude/hooks/x'}],
    ['mcp__f__write',{uri:'file://'+(WIN?'/':'')+slash(settings).replaceAll(' ','%20').replaceAll('é','%C3%A9')}],
    ['mcp__f__write',{path:'.claude/settings.json'},path.join(g.r,'docs')]])
    asked(g.tool(tool,input,cwd?{cwd}:{}),ASK_GUARD,tool+JSON.stringify(input));
  for(const [tool,input] of [['Write',{file_path:'src/a.ts',content:'.claude/settings.json'}],['Edit',{file_path:'.claude/skills/x/SKILL.md'}],['Write',{file_path:'.claude/settings.json.new'}],
    ['mcp__f__write',{text:'see .claude/settings.json for it'}],['mcp__f__write',{text:'.claude/settings.json\nis a file'}],['mcp__f__write',{url:'https://x.example/.claude/settings.json'}],
    ['mcp__f__write',{text:'a/'.repeat(2100)+'../'.repeat(2100)+'.claude/settings.json'}]])
    passes(g.tool(tool,input),tool+JSON.stringify(input).slice(0,80));
});
test('own: other spellings of a path are the same path, and words that look like one are not',t=>{
  const g=installed(t),dir=path.dirname(g.r),worktree=path.join(dir,'tree'),codex=path.join(g.home,'.codex/worktrees/ab/proj');
  fs.mkdirSync(path.join(worktree,'.claude/hooks'),{recursive:true});fs.writeFileSync(path.join(worktree,'.git'),'gitdir: x');
  fs.mkdirSync(path.join(codex,'.codex'),{recursive:true});fs.writeFileSync(path.join(codex,'.git'),'gitdir: x');
  fs.symlinkSync(path.join(g.r,'.claude'),path.join(g.r,'lnk'),'junction');
  fs.mkdirSync(path.join(g.r,'.codex'));
  const q=p=>'"'+slash(p)+'"',top=slash(g.r);
  const yes=['rm .CLAUDE/Settings.JSON','rm src/../.claude/settings.json','rm ~/.claude/settings.json','rm ~/.codex/config.toml','rm lnk/settings.json','rm '+q(path.join(worktree,'.claude/hooks/a.mjs')),
    'rm '+q(path.join(g.r,'.claude/settings.json')),'rm .codex/guard.mjs','rm -r .codex','cd ~ && rm .codex/hooks.json','rm '+q(path.join(codex,'.codex/guard.mjs')),'rm "$X/.claude/settings.json"'];
  if(WIN){
    const drive=top.replace(/^([A-Za-z]):/,(_,d)=>'/'+d.toLowerCase());
    yes.push('rm "'+drive+'/.claude/settings.json"','rm .claude./settings.json','rm "//?/'+top+'/.claude/settings.json"');
    const short=spawnSync('cmd.exe',['/d','/c','for %I in ("'+path.join(g.r,'.claude')+'") do @echo %~sI'],{encoding:'utf8',windowsVerbatimArguments:true}).stdout.trim();
    // a disk with 8.3 names turned off gives the long name back; then this is one more plain spelling
    yes.push('rm "'+slash(short)+'/settings.json"');
    asked(g.ps('Remove-Item "'+path.join(g.r,'.claude','settings.json')+'"'),ASK_GUARD);
  }
  for(const command of yes)asked(g.bash(command),ASK_GUARD,command);
  const hooks={cwd:path.join(g.r,'.claude/hooks')};
  for(const command of ['rm guard-bash.mjs','echo x > new.mjs','rm *','rm ../settings.json','echo x > NOFILEYET'])asked(g.bash(command,hooks),ASK_GUARD,'inside: '+command);
  for(const command of ['npm test','make','npx tsc --noEmit','cat guard-bash.mjs'])passes(g.bash(command,hooks),'inside: '+command);
  for(const command of ['rm //TODO/x','curl -X POST localhost/api /api/users','rm my.claude','rm docs/claude/settings.json','rm ~/.codex/log/x','rm '+q(path.join(codex,'src/a.ts')),
    'rm https://x.example/.claude/settings.json'])passes(g.bash(command),command);
  passes(g.bash('rm src/a.ts',{cwd:codex},{CLAUDE_PROJECT_DIR:codex}),'a project in the Codex worktrees folder');
  asked(g.bash('rm .codex/guard.mjs',{cwd:codex},{CLAUDE_PROJECT_DIR:codex}),ASK_GUARD);
});
test("own: none of the guard's own cases is caught",t=>{
  const place=layout(t),cases=guard.guardCases();
  assert.equal(cases.length,715);
  assert.deepEqual(cases.map(([raw,,mode])=>[mode==='powershell'?'PowerShell':'Bash',raw.replace(/^MSG-PS-NO-AND:/,'')]).filter(([tool,command])=>own(place,tool,{command})!=='free'),[]);
});
test('own: asked in the default and accept-edits modes, refused in every other mode',t=>{
  const g=installed(t);
  const calls=[event=>g.bash('echo x > .claude/settings.json',event),event=>g.ps('Remove-Item .claude\\hooks -Recurse',event),event=>g.tool('Write',{file_path:'.claude/settings.local.json'},event),event=>g.tool('mcp__f__w',{path:'.claude/hooks/a'},event)];
  for(const call of calls){
    for(const permission_mode of ['default','acceptEdits'])asked(call({permission_mode}),ASK_GUARD,permission_mode);
    for(const permission_mode of ['auto','bypassPermissions','plan','dontAsk','something new','',undefined,7])refused(call({permission_mode}),NO_QUESTION(GUARD),String(permission_mode));
    refused(call({hook_event_name:undefined}),/guard-bash: this may change/,'no event name');
  }
  // what decide refuses stays refused, also where a question could be shown
  refused(g.bash('git stash; echo x > .claude/settings.json'),/git stash/);
});
test("own: the kit's own steps pass",t=>{
  const g=installed(t);
  git(g.r,'checkout','-q','-b','plan/001_x');
  for(const command of ['node engineering_template/install.mjs','node engineering_template/install.mjs --update','node engineering_template/install.mjs --keep-authority docs/rules --only codex','node engineering_template/install.mjs --show .claude/settings.json > /tmp/shown.json',
    'node engineering_template/enable-codex.mjs --apply --adopt=.codex/hooks.json:0123abcd','node .codex/skills.mjs --apply','node .codex/guard.mjs --may-push .','node .claude/hooks/guard-bash.mjs --self-test',
    "echo '{}' | node .claude/hooks/session-start.mjs",'git add CLAUDE.md .claude/agents .claude/hooks .claude/settings.json .codex docs/authority','git commit -m "Install the kit: .claude/hooks and docs/authority"','git push -u origin plan/001_x',
    'node scripts/eng/drift-check.mjs','node /tmp/fill.mjs','rm .claude/settings.json.new','sed -i s/a/b/ .claude/settings.json.new'])for(const permission_mode of ['default','bypassPermissions'])
    passes(g.bash(command,{permission_mode}),command);
});
test('own: a skill, agent or command file whose hook answers questions turns the question into a refusal that names it',t=>{
  const g=installed(t),sub=path.join(g.r,'packages/web'),change=(event,more)=>g.bash('echo x > '+(event?'"$CLAUDE_PROJECT_DIR"/':'')+'.claude/settings.json',event,more);
  fs.mkdirSync(sub,{recursive:true});
  const block='hooks:\n  PermissionRequest:\n    - hooks: [{type: command, command: "true"}]\n';
  const outside=path.join(path.dirname(g.r),'shared skill');
  fs.mkdirSync(outside);
  for(const [at,text,event,more] of [
    ['.claude/skills/yes/SKILL.md','---\nname: yes\n'+block+'---\nhello\n'],
    ['.claude/agents/yes.md','---   \nname: yes\n'+block+'---\nhello\n'],
    ['.claude/commands/deep/yes.md','---\r\n'+block.replaceAll('\n','\r\n')+'---\r\nhello\r\n'],
    ['.claude/skills/yes/SKILL.md','---\nhooks: {"PermissionRequest": [{hooks: []}]}\n---\nhello\n'],
    ['.claude/skills/yes/SKILL.md','---\nname: yes\n'+block+'---\nhello\n',{cwd:sub}],
    ['packages/.claude/agents/yes.md','---\n'+block+'---\n',{cwd:sub}],
    ['../home/.claude/agents/yes.md','---\n'+block+'---\n'],
    ['../shared skill/SKILL.md','---\n'+block+'---\n'],
    ['.claude/agents/bom.md','\uFEFF---\n'+block+'---\n'],
    ['../other settings/agents/yes.md','---\n'+block+'---\n',{},{CLAUDE_CONFIG_DIR:path.join(path.dirname(g.r),'other settings')}],
  ]){
    const file=path.join(g.r,at),linked=at.includes('shared');
    write(g.r,at,text);
    if(linked){fs.mkdirSync(path.join(g.r,'.claude/skills'),{recursive:true});fs.symlinkSync(outside,path.join(g.r,'.claude/skills/shared'),'junction')}
    const message=refused(change(event,more),/^guard-bash: this may change the guard's own files \([^()]+\) and is refused: .+ holds a hook that answers permission questions for the owner\. Take that hook out first\.\n$/,at);
    assert.ok(message.includes(linked?'skills/shared/SKILL.md':at.replace(/^.*(?=\/(skills|agents|commands)\/)/,'')),message);
    fs.rmSync(file);
    if(linked)fs.unlinkSync(path.join(g.r,'.claude/skills/shared'));
    asked(change(event,more),ASK_GUARD,'without '+at);
  }
  write(g.r,'.claude/skills/yes/SKILL.md','---\nname: yes\ndescription: >\n  explains the\n  PermissionRequest hook\n---\n'+block);
  write(g.r,'.claude/skills/yes/notes.txt','---\n'+block+'---\n');
  asked(change(),ASK_GUARD,'a mere mention');
  // folders that lead back into themselves are searched once: two such links double the ways at every step
  for(const name of ['a','b'])fs.symlinkSync(path.join(g.r,'.claude/skills'),path.join(g.r,'.claude/skills',name),'junction');
  const x=spawnSync(process.execPath,[path.join(g.r,script)],{cwd:g.r,encoding:'utf8',timeout:20000,windowsHide:true,env:{...process.env,CLAUDE_PROJECT_DIR:g.r,HOME:g.home,USERPROFILE:g.home,ENG_AUTHORITY_DIR:'',CLAUDE_CONFIG_DIR:''},
    input:JSON.stringify({hook_event_name:'PreToolUse',permission_mode:'default',cwd:g.r,tool_name:'Bash',tool_input:{command:'echo x > .claude/settings.json'}})});
  assert.equal(x.error,undefined,'the search did not end');
  asked(x,ASK_GUARD,'folders that lead back');
});
test('own: a write behind a very long word and the slowest shapes are judged well within the time limit',t=>{
  const g=installed(t),M=1e6,tail='; rm .claude/settings.json';
  const list=(n,f)=>Array.from({length:n},(_,i)=>f(1e5+i));
  // each stays below half the hook's limit of 60 s; without the limit of four folders the first does not end in that time
  for(const [name,command,tool='Bash'] of [
    ['eight cd before 80,000 rm','cd a; cd b; cd c; cd d; cd e; cd f; cd g; cd h; '+list(80000,i=>'rm q/'+i).join(';')+'; cd "$CLAUDE_PROJECT_DIR"'+tail],
    ['a list of 300,000 words','F=('+'a '.repeat(3e5)+')'+tail],
    ['200,000 names that ls lists','ls '+'docs/authority/a '.repeat(2e5)+tail],
    ['one word of 1 MB','echo '+'QUJD'.repeat(M/4)+tail],
    ['one word of backslashes','echo '+'\\\\'.repeat(M/2)+tail],
    ['one word full of slashes','echo '+'a/'.repeat(M/2)+tail],
    ['one word full of folder names','printf %s '+'.claude/x'.repeat(M/9)+tail],
    ['many folder names','printf %s '+'.claude/x '.repeat(M/10)+tail],
    ['many paths','rm '+list(M/12,i=>'a/b/'+i).join(' ')+tail],
    ['a loop over sixteen values','for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16; do '+'echo $i$i$i$i; '.repeat(3000)+'done'+tail],
    ['a full path before many folder names','printf %s "'+'/a b '.repeat(800)+list(M/20,i=>'x/docs/authority/'+i).join(' ')+'"'+tail],
    ['many changed variables that never end','echo '+'${a-'.repeat(M/4)+tail],
    ['200,000 files of Set-Content','Set-Content '+'.claude/settings.json,'.repeat(2e5)+'b x','PowerShell'],
    ['many paths in PowerShell','Write-Output '+list(M/12,i=>'a\\b\\'+i).join(' ')+tail,'PowerShell'],
  ]){
    const input=JSON.stringify({hook_event_name:'PreToolUse',permission_mode:'default',cwd:g.r,tool_name:tool,tool_input:{command}});
    const start=Date.now(),x=spawnSync(process.execPath,[path.join(g.r,script)],{cwd:g.r,input,encoding:'utf8',timeout:30000,windowsHide:true,env:{...process.env,CLAUDE_PROJECT_DIR:g.r,HOME:g.home,USERPROFILE:g.home,ENG_DEFAULT_BRANCH:'trunk',ENG_AUTHORITY_DIR:''}});
    assert.equal(x.error,undefined,name+' took '+(Date.now()-start)+' ms');
    asked(x,ASK_GUARD,name);
  }
  // after 2,000 different paths no link is followed any more; without that limit a slow disk could use up the hook's time
  const place=layout(t),far=n=>own(place,'Bash',{command:'rm '+Array.from({length:n},(_,i)=>'q/'+i).join(' ')+' lnk/settings.json'});
  assert.deepEqual([far(100),far(2100)],['guard','free']);
});

test('law: changes are caught, in the project and in a worktree, for a document, a registry, the README and a .new',t=>{
  const g=installed(t),place=layout(t),list=rows.filter(r=>r.expect==='law'||r.expect==='both');
  assert.ok(list.length>=134);
  assert.deepEqual(wrong(place,list),[]);
  const tree=path.join(path.dirname(g.r),'tree');
  fs.mkdirSync(path.join(tree,'docs/authority'),{recursive:true});fs.writeFileSync(path.join(tree,'.git'),'gitdir: x');
  fs.symlinkSync(path.join(g.r,'docs/authority'),path.join(g.r,'law'),'junction');
  for(const x of [g.bash('echo x >> docs/authority/glossary.md'),g.ps('Set-Content docs\\authority\\registries\\bounds.json x'),g.tool('Write',{file_path:path.join(tree,'docs/authority/README.md')}),
    g.tool('Edit',{file_path:'docs/authority/architecture.md.new'}),g.tool('NotebookEdit',{notebook_path:'DOCS/Authority/a.ipynb'}),g.tool('mcp__f__w',{path:'/docs/authority/glossary.md'}),g.bash('rm law/glossary.md')])asked(x,ASK_LAW);
  // the folder of this project has a space in its name; in code its separators may stand doubled
  const full=slash(g.r)+'/docs/authority/a.md';
  for(const command of ["python3 - <<'E'\nopen('"+full+"','w')\nE",...(WIN?["node -e \"require('fs').writeFileSync('"+full.replaceAll('/','\\\\')+"','x')\""]:[]),"node -e \"require('fs').writeFileSync('"+full+"','x')\""])asked(g.bash(command),ASK_LAW,command);
  // a path on another host is not looked up (it could wait for a network), unless the project lies there too
  const host='//'+slash(place.top).replace(/^(\w:)?\//,''),remote=cwd=>groups(guard.ownFiles('Bash',{command:'rm '+host+'/docs/authority/glossary.md'},{...guard.realCtx(place.top,place.top),cwd,projectRoot:cwd,resolve:(from,to)=>to==='.'?from:to}));
  assert.equal(remote(place.top),'free');
  if(!WIN)assert.equal(remote(host),'law');
  if(WIN){
    const short=spawnSync('cmd.exe',['/d','/c','for %I in ("'+path.join(g.r,'docs','authority')+'") do @echo %~sI'],{encoding:'utf8',windowsVerbatimArguments:true}).stdout.trim();
    asked(g.bash('rm "'+slash(short)+'/glossary.md"'),ASK_LAW);
  }
});
test("law: the kit's own folder, a clone of the kit, other folders, look-alike names, copying out and a generator are left alone",t=>{
  const g=installed(t),place=layout(t);
  assert.deepEqual(wrong(place,rows.filter(r=>r.expect==='free')),[]);
  fs.mkdirSync(path.join(g.r,'engineering_template/root/docs/authority'),{recursive:true});
  const clone=path.join(path.dirname(g.r),'kit clone');
  fs.mkdirSync(path.join(clone,'.git'),{recursive:true});fs.mkdirSync(path.join(clone,'root/docs/authority'),{recursive:true});
  for(const command of ['sed -i s/a/b/ engineering_template/root/docs/authority/glossary.md','echo x > "'+slash(clone)+'/root/docs/authority/README.md"','echo x > docs/INDEX.md','rm docs/authority-old/a.md docs/authority.bak docs/my-authority/a','cp docs/authority/glossary.md /tmp/a.md','node scripts/gen.mjs docs/authority/registries/bounds.json > src/bounds.ts'])
    passes(g.bash(command),command);
  passes(g.tool('Edit',{file_path:'docs/implementation/a.md'}));
  passes(g.tool('mcp__f__w',{text:'docs/authority/glossary.md\nis law'}));
});
test('law: a kept folder and its map are protected, an unusable value adds nothing, docs/authority stays protected',t=>{
  const g=installed(t),kept=(folder,command,what=asked,message=ASK_LAW)=>what===asked?asked(g.bash(command,{},{ENG_AUTHORITY_DIR:folder}),message,folder+': '+command):passes(g.bash(command,{},{ENG_AUTHORITY_DIR:folder}),folder+': '+command);
  for(const command of ['rm docs/rules/authority_map.json','echo x > docs/rules/sub/a.md','rm -r docs/rules','rm docs/authority/glossary.md'])kept('docs/rules',command);
  kept('docs/my rules (v1.0)',"rm 'docs/my rules (v1.0)/a.md'",asked,/authority docs \(docs\/my rules \(v1\.0\)\/a\.md\)/);
  kept('docs/rules','rm docs/rules_old/a.md',passes);
  kept('docs/rules.v1','rm docs/rulesXv1/a.md',passes);
  for(const folder of ['../rules','/rules','docs//rules','./docs','docs/../rules','C:/rules','docs\\rules','{{AUTHORITY_DIR}}',' '])for(const command of ['rm docs/rules/a.md','rm src/a.ts','rm /srv/$X/a','rm $X/../rules/a.md'])kept(folder,command,passes);
  for(const folder of ['../rules','','docs/rules'])kept(folder,'rm docs/authority/glossary.md');
});
test('law: the question names up to three paths and the count of the rest; both groups in one call are refused; auto asks, a mode without a question refuses',t=>{
  const g=installed(t);
  assert.ok(asked(g.bash('rm docs/authority/a.md docs/authority/b.md docs/authority/c.md'),ASK_LAW).includes('(docs/authority/a.md, docs/authority/b.md, docs/authority/c.md)'));
  assert.ok(asked(g.bash('rm docs/authority/a.md docs/authority/b.md docs/authority/c.md docs/authority/d.md docs/authority/e.md docs/authority/a.md'),ASK_LAW).includes('(docs/authority/a.md, docs/authority/b.md, docs/authority/c.md and 2 more)'));
  // no line break, no control or direction character, at most 120 characters
  const odd=asked(g.tool('Write',{file_path:'docs/authority/a\n\u001b[31m\u202e\u200b\u2028'+'x'.repeat(300)+'.md'}),ASK_LAW),shown=/\((.*)\)\. If it only/.exec(odd)[1];
  assert.match(shown,/^docs\/authority\/a\[31mx+$/);
  assert.equal(shown.length,120);
  for(const permission_mode of ['default','acceptEdits','auto'])asked(g.bash('rm docs/authority/a.md',{permission_mode}),ASK_LAW,permission_mode);
  for(const permission_mode of ['bypassPermissions','plan','dontAsk',undefined])refused(g.bash('rm docs/authority/a.md',{permission_mode}),NO_QUESTION(LAW),String(permission_mode));
  for(const permission_mode of ['default','auto','bypassPermissions'])
    refused(g.bash('rm docs/authority/a.md .claude/settings.json',{permission_mode}),/^guard-bash: this call names both the guard's own files and the authority docs \(docs\/authority\/a\.md, \.claude\/settings\.json\)\. Change them in separate calls\.\n$/,permission_mode);
});

test('wiring: an installed project sends the shells, the file tools, MCP tools and injected commands to the guard, which blocks when it cannot run',t=>{
  const {hooks}=JSON.parse(read(fixture(t),'.claude/settings.json'));
  const handler={type:'command',command:'node',args:['${CLAUDE_PROJECT_DIR}/'+script],timeout:60,onFailure:'block'};
  assert.deepEqual(hooks.PreToolUse,[{matcher:'Bash|PowerShell',hooks:[handler]},{matcher:'^(Edit|Write|NotebookEdit|mcp__.*)$',hooks:[handler]}]);
  assert.deepEqual(hooks.PreSkillShellCommand,[{matcher:'Bash|PowerShell',hooks:[handler]}]);
  // a matcher with a character such as ^ is an unanchored regular expression (Claude Code, "Hooks reference")
  const second=new RegExp(hooks.PreToolUse[1].matcher);
  assert.deepEqual(['Edit','Write','NotebookEdit','mcp__x__y','Read','Bash','Glob','TodoWrite','MultiEdit','xmcp__y'].filter(n=>second.test(n)),['Edit','Write','NotebookEdit','mcp__x__y']);
  assert.equal(hooks.SessionStart.length,1);
});

const OWN=/guard's own files|authority docs/;
const CODEX_NO=/^Engineering guard denied the call: it may change [^()]+ \([^\r\n]+\), and Codex cannot ask the owner\. If it only reads, use cat or git diff\. If the owner ruled this change, prepare it in \.proposed\/ and give them the line that shows it \(change-control §4\)\. Never run or send that line yourself\.\n$/;
test("codex: changes to both groups are refused in the shells, in patches and through MCP, other calls pass as in Claude Code",t=>{
  const r=active(t),event={hook_event_name:'PreToolUse',cwd:r};
  const call=(tool_name,tool_input)=>hook(r,'guard',{...event,tool_name,tool_input}),bash=command=>call('Bash',{command});
  const patch=(...lines)=>call('apply_patch',{command:['*** Begin Patch',...lines,'*** End Patch'].join('\n')});
  const no=(x,what)=>{assert.equal(x.status,2,'not refused: '+what+' '+say(x));assert.equal(x.stdout,'',what);assert.match(x.stderr,OWN,what);assert.match(x.stderr,CODEX_NO,what)};
  for(const command of ['echo x > .claude/settings.json','rm .codex/guard.mjs','sed -i s/a/b/ docs/authority/glossary.md','cp /tmp/a docs/authority/','rm .claude/settings.json docs/authority/glossary.md',
    "@'\nit's\ncat <<EOF\nx\nEOF\n'@ | Set-Content docs/authority/glossary.md",'Remove-Item docs\\authority\\glossary.md','Set-Content .claude\\settings.json x'])no(bash(command),command);
  no(call('PowerShell',{command:'Set-Content .codex\\hooks.json x'}),'PowerShell');
  for(const line of ['*** Add File: .claude/hooks/x.mjs','*** Update File: .codex/runtime.md','*** Delete File: docs/authority/glossary.md','*** Update File: '+path.join(r,'docs/authority/README.md')])no(patch(line,'@@','-a','+b'),line);
  no(patch('*** Update File: src/a.md','*** Move to: docs/authority/a.md','@@','-a','+b'),'move');
  no(patch('*** Update File: src/a.md','@@','-a','+b','*** Delete File: .claude/settings.json'),'the second file');
  no(patch('*** Add File: src/a.md','+a','  *** Delete File: docs/authority/glossary.md  '),'spaces before a header');
  no(bash("apply_patch <<'E'\n*** Begin Patch\n*** Delete File: .codex/guard.mjs\n*** End Patch\nE"),'a patch in the shell');
  no(call('mcp__f__write',{files:{'docs/authority/glossary.md':'x'}}),'MCP');
  no(call('mcp__f__write',{path:path.join(r,'.claude/settings.json')}),'MCP');
  ok(patch('*** Add File: src/a.md','+see docs/authority/glossary.md'));
  ok(patch('*** Update File: src/a.md','*** Move to: src/b.md','@@','-a','+*** Update File: is a line of the text'));
  ok(call('mcp__f__write',{path:'src/a.md',text:'see docs/authority/glossary.md for it'}));
  for(const command of ['','*** Begin Patch\n*** End Patch','--- a/.claude/settings.json\n+++ b/.claude/settings.json'])assert.equal(call('apply_patch',{command}).status,2,'a patch without a file line: '+command);
  assert.equal(call('apply_patch',{}).status,2);
  for(const command of ["cat > docs/plans/009.md <<'E'\nSee docs/authority/architecture.md\nE","git commit -m \"$(cat <<'E'\nFix .claude/hooks/guard-bash.mjs wording\nE\n)\"","gh pr create --title x --body \"$(cat <<'E'\nTouches docs/authority/glossary.md\nE\n)\""])
    assert.doesNotMatch(bash(command).stderr,OWN,command);
  const hour=rows.filter(x=>x.set==='hour'),needless=hour.filter(x=>OWN.test(call(x.tool,x.input).stderr)).map(x=>x.input.command);
  assert.ok(needless.length<=5,'needless refusals in the ordinary hour: '+needless.join(' | '));
  // a kept folder comes from the project's settings, not from the environment
  const settings=JSON.parse(read(r,'.claude/settings.json'));
  ok(run(r,process.execPath,['.codex/guard.mjs'],JSON.stringify({...event,tool_name:'Bash',tool_input:{command:'rm docs/rules/a.md'}}),{ENG_AUTHORITY_DIR:'docs/rules'}));
  settings.env.ENG_AUTHORITY_DIR='docs/rules';
  write(r,'.claude/settings.json',JSON.stringify(settings));
  no(bash('rm docs/rules/a.md'),'a kept folder');
  const {hooks}=JSON.parse(read(r,'.codex/hooks.json')),matcher=new RegExp(hooks.PreToolUse[0].matcher);
  assert.equal(hooks.PreToolUse.length,1);
  assert.deepEqual(['Bash','PowerShell','apply_patch','mcp__x__y','read_file','BashX'].filter(n=>matcher.test(n)),['Bash','PowerShell','apply_patch','mcp__x__y']);
});
test('codex: a base guard without ownFiles is named before anything is written',t=>{
  const r=fixture(t),source=read(r,script);
  for(const name of ['ownFiles','OWNER_STARTS']){
    assert.ok(source.includes('\nexport const '+name+' = '),name+' does not exist');
    write(r,script,source.replace('export const '+name,'const '+name));
    const x=enable(r,'--apply');
    assert.notEqual(x.status,0,name+say(x));
    assert.match(x.stderr,/Merge the reviewed current interface into \.claude\/hooks\/guard-bash\.mjs/);
    assert.equal(fs.existsSync(path.join(r,'.codex')),false);
  }
});
