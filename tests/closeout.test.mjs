// The close-out guard, the CI step that runs it and the linter's warning (docs/plans/009_step_checks.md §4). Expected
// answers come from that section. Each guard call is a process in a throwaway repository; the commits are written with
// `git fast-import`, which needs no working folder, so one repository serves many calls.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {kit,read,write,run,ok,git,node,project,active,commitTree as commit} from './helpers.mjs';

const script=path.join(kit,'root/scripts/eng/closeout-guard.mjs');
const P='docs/plans/006_x.md', G='docs/gate-reports/plan-006/gates.md', CI='.github/workflows/ci.yml';
const short=sha=>sha.slice(0,7);
const again=': have the head checked, then write its hash in "Last check"';

const point=(r,ref,sha)=>git(r,'update-ref',ref,sha);

// At most four processes at a time.
let busy=0;const waiting=[];
async function start(cwd,cmd,args,env={}){
  if(busy>=4)await new Promise(go=>waiting.push(go));
  busy++;
  try{
    return await new Promise((done,fail)=>{
      const child=spawn(cmd,args,{cwd,env:{...process.env,ENG_DEFAULT_BRANCH:'',...env},stdio:['ignore','pipe','pipe'],windowsHide:true});
      const out={stdout:'',stderr:''};
      for(const k of ['stdout','stderr'])child[k].setEncoding('utf8').on('data',d=>{out[k]+=d});
      child.on('error',fail).on('close',status=>done({status,...out,lines:out.stdout.split(/\r?\n/).filter(Boolean)}));
    });
  }finally{busy--;waiting.shift()?.()}
}
const closed=(r,head,branch='plan/006_x',{cwd=r,base=['--base','trunk'],env}={})=>
  start(cwd,process.execPath,[script,'--plan-closed',head,'--branch',branch,...base],env);
function passes(res,...has){
  assert.equal(res.status,0,res.stdout+res.stderr);
  for(const line of has)assert.ok(res.lines.includes(line),'no line '+line+' in\n'+res.stdout);
}
// Exactly these refusals, in any order.
function refused(res,...why){
  assert.equal(res.status,1,res.stdout+res.stderr);
  assert.deepEqual(res.lines.filter(l=>l.startsWith('NOT ALLOWED: ')).map(l=>l.slice(13)).sort(),why.sort());
}

const plan=(status,tasks,header='')=>`# Plan 006: X

**Status:** ${status}
**Created:** 2026-12-28
**Risk class:** Class B
**Branch:** plan/006_x
**Task ID prefix:** ABC-NNN
**Authority docs:** None
${header}
${[1,2,3,4,5].map(i=>`## ${i}. S\n\nx\n`).join('\n')}
## 6. Tasks

${tasks}

## 7. T

- [ ] a box outside section 6 does not count

## 8. F

x
`;
const one='- [x] **ABC-001** — a. ✅ Done — 1 passed', two='- [x] **ABC-002** — b. ✅ Done — closed', open='- [ ] **ABC-002** — b';
const building=plan('IN PROGRESS',one+'\n'+open), done=plan('DONE (2026-12-28)',one+'\n'+two);
const header=(...lines)=>'# Plan 006 — gates\n\n**Plan:** x\n'+lines.join('\n')+'\n\n## CI\n\n**Last check:** FAIL at `1234567`\n';
const last=(sha,verdict='PASS')=>'**Last check:** '+verdict+' at `'+short(sha)+'`';
const ten='1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n';
const base={'src/a.mjs':ten,'src/b.mjs':'b\n','src/é.mjs':'e\n'};
const code={...base,'src/a.mjs':ten.replace('2','TWO'),[P]:building};
// A repository with a base commit on `trunk` and the final code commit of plan 006.
function begin(t,start=base){
  const r=project(t), b=commit(r,start);
  point(r,'refs/heads/trunk',b);
  const c=commit(r,{...start,...code},b);
  // The records-only commit behind the code commit.
  const close=(files={},from=c)=>commit(r,{...start,...code,[P]:done,[G]:header(last(from)),...files},from);
  return {r,b,c,close};
}

test('plan: a closed plan passes and the answer names its commits, from a subfolder too',async t=>{
  const {r,c,close}=begin(t), h=close(), line='plan 006: PASS at '+short(c)+', head '+short(h);
  fs.mkdirSync(path.join(r,'docs'));
  passes(await closed(r,h),line);
  passes(await closed(r,h,'plan/006_x',{cwd:path.join(r,'docs')}),line);
  passes(await closed(r,h,'plan/006_x',{base:[],env:{ENG_DEFAULT_BRANCH:'trunk'}}),line);
  for(const args of [['--plan-closed',h],['--plan-closed',h,'--branch'],['--plan-closed',h,'--branch','x','--base'],['--plan-closed']])
    assert.equal(node(r,script,...args).status,2,args.join(' '));
});
test('plan: a Status, a box, a tick, unreadable tasks and an open question are each refused by name',async t=>{
  const {r,b,close}=begin(t);
  const rows=[
    [plan('IN PROGRESS',one+'\n'+two),P+': Status is "IN PROGRESS", not DONE'],
    [plan('DONE (2026-12-28)',one+'\n'+open),P+': 1 of 2 tasks are open: ABC-002'],
    [plan('DONE (2026-12-28)',one+'\n* [ ] **ABC-002** — b'),P+': 1 of 2 tasks are open: ABC-002'],
    // A mark other than x is no tick, whatever it means to its author.
    ...['~','-','/','','\u00a0'].map(c=>[plan('DONE (2026-12-28)',one+'\n- ['+c+'] **ABC-002** — b'),P+': 1 of 2 tasks are open: ABC-002']),
    [plan('DONE (2026-12-28)',one+'\n- [ ](https://example.com) **ABC-002** — b'),P+': 1 of 2 tasks are open: ABC-002'],
    [plan('DONE (2026-12-28)',one+'\n2. [ ] **ABC-002** — b'),P+': 1 of 2 tasks are open: ABC-002'],
    [plan('DONE (2026-12-28)',one+'\n'+two+'\n'+[3,4,5,6,7,8].map(n=>'- [ ] **ABC-00'+n+'** — c').join('\n')),P+': 6 of 8 tasks are open: ABC-003, ABC-004, ABC-005, ABC-006, ABC-007 and 1 more'],
    [plan('DONE (2026-12-28)',one+'\n- [x] **ABC-002** — b'),P+': ABC-002 ticked without "✅ Done" and a result'],
    ...[' ✅',' ✅ passed',' ✅\n  * Done when it passes'].map(s=>[plan('DONE (2026-12-28)',one+'\n- [x] **ABC-002** — b'+s),P+': ABC-002 ticked without "✅ Done" and a result']),
    // A heading ends the task before it: what stands below is not its result.
    [plan('DONE (2026-12-28)',one+'\n- [x] **ABC-002** — b\n\n### Notes\n\n✅ Done — something else'),P+': ABC-002 ticked without "✅ Done" and a result'],
    [plan('DONE (2026-12-28)',one+'\n'+two+'\n  - [x] a step without an id'),P+': line 34 ticked without "✅ Done" and a result'],
    [plan('DONE (2026-12-28)',one.replace('**ABC-001**','✅ **ABC-001**')+'\n'+two.replace('**ABC-002**','✅ **ABC-002**')),P+': no task in section 6 can be read'],
    [done.replace('## 1. S\n\nx','## 1. S\n\n[NEEDS CLARIFICATION: which?]'),P+': unresolved [NEEDS CLARIFICATION: ...] marker at line 12 while Status is DONE (resolve it or move the plan back to PROPOSED)'],
  ];
  await Promise.all(rows.map(async([text,why])=>refused(await closed(r,close({[P]:text})),why)));
  // The checker saw the odd mark too, so nothing counts as removed.
  {const text=plan('DONE (2026-12-28)',one+'\n- [~] **ABC-002** — b'), c=commit(r,{...code,[P]:text},b);
    refused(await closed(r,commit(r,{...code,[P]:text,[G]:header(last(c))},c)),P+': 1 of 2 tasks are open: ABC-002');}
  // The same words in bold, with an emoji mark or with a no-break space; a link in a list is no task.
  for(const s of ['✅ **Done**','✅\ufe0f Done','✅\u00a0Done'])passes(await closed(r,close({[P]:plan('DONE (2026-12-28)',one+'\n'+two.replace('✅ Done',s))})));
  passes(await closed(r,close({[P]:plan('DONE (2026-12-28)',one+'\n'+two+'\n- [-](https://example.com)\n- [](https://example.com)')})));
  // A box in a comment or in fenced code is no task.
  passes(await closed(r,close({[P]:plan('DONE (2026-12-28)',one+'\n'+two+'\n<!-- '+open+' -->\n```\n'+open+'\n```')})));
});
test('plan: the record needs one readable line "Last check" with a PASS at a commit of the branch',async t=>{
  const {r,b,c,close}=begin(t), need=G+': its header needs exactly one line **Last check:** PASS at `<hash of the final code commit>`';
  const template=read(kit,'root/docs/templates/gate_report.md'), line=/^\*\*Last check:.*$/m.exec(template)?.[0];
  assert.ok(line,'the template has the line');
  const filled=line.replace('<PASS or FAIL>','PASS').replace('<hash>',short(c));
  assert.equal(filled,last(c),'the template\'s line, filled in');
  const rows=[
    ['# G\n\n## CI\n'+last(c)+'\n',need],
    [header(last(c),last(c)),need],
    [header(last(c),'**Last check**: FAIL at `'+short(c)+'`'),need],
    [header('<!--',last(c),'-->'),need],
    [header('```',last(c),'```'),need],
    [header('**Last check:** FAIL (was PASS at `'+short(c)+'`)'),need],
    [header('**Last check:** PASS'),need],
    [header(last(c)+' by the verifier'),need],
    [header('Verdict: PASS at `'+short(c)+'`'),need],
    [template,need],
    [header(last(c,'FAIL')),G+': the last check is a FAIL'+again],
    [header('**Last check:** PASS at `abcdef1`'),G+': abcdef1 is not a commit of this branch'+again],
  ];
  await Promise.all(rows.map(async([text,why])=>refused(await closed(r,close({[G]:text})),why)));
  const other=commit(r,{...base,'src/a.mjs':'other\n'},b);
  refused(await closed(r,close({[G]:header(last(other))})),G+': '+short(other)+' is not a commit of this branch'+again);
  const bare={...code,[P]:done};
  refused(await closed(r,commit(r,bare,c)),G+' does not exist');
  passes(await closed(r,close({[G]:template.replace(line,filled)})));
  passes(await closed(r,close({[G]:header('**Last check:** PASS at `'+c+'`').replaceAll('\n','\r\n'),[P]:done.replaceAll('\n','\r\n')})));
});
test('plan: code after the PASS, an authority document and code moved into a records folder are refused, records are not',async t=>{
  const {r,c,close}=begin(t), h=close(), tree={...code,[P]:done,[G]:header(last(c))};
  const since=files=>'the PASS is for '+short(c)+'; changed since, without a check: '+files+again;
  const without=(files,...gone)=>Object.fromEntries(Object.entries(files).filter(([p])=>!gone.includes(p)));
  const rows=[
    [{...tree,'src/é.mjs':'new\n'},'src/é.mjs'],
    [{...tree,'docs/authority/law.md':'law\n'},'docs/authority/law.md'],
    [{...tree,'docs/gate-reports/other.md':'x\n'},'docs/gate-reports/other.md'],
    [{...without(tree,'src/b.mjs'),'docs/gate-reports/plan-006/b.mjs':'b\n'},'src/b.mjs'],
    [{...tree,...Object.fromEntries([1,2,3,4,5,6,7].map(n=>['src/n'+n,'x']))},'src/n1, src/n2, src/n3, src/n4, src/n5 and 2 more'],
  ];
  await Promise.all(rows.map(async([files,what])=>refused(await closed(r,commit(r,files,h)),since(what))));
  // Undone again is still a change nobody checked.
  refused(await closed(r,commit(r,tree,commit(r,{...tree,'src/b.mjs':'c\n'},h))),since('src/b.mjs'));
  const records=['docs/plans/007_y.txt','docs/gate-reports/plan-123/x.png','docs/handoff/001_a.md','docs/plan_sequence.md','docs/follow_ups.md','docs/manual_smoke_check.md','docs/operations/things_to_do_at_launch.md'];
  passes(await closed(r,commit(r,{...tree,...Object.fromEntries(records.map(p=>[p,'x\n']))},h)));
});
test('plan: a task the checker saw and that is gone is refused',async t=>{
  const {r,close}=begin(t);
  refused(await closed(r,close({[P]:plan('DONE (2026-12-28)',one)})),P+': ABC-002 removed after the PASS');
  passes(await closed(r,close({[P]:plan('DONE (2026-12-28)',two+'\n'+one+'\n- [x] **ABC-003** — new. ✅ Done — 1')})));
});
test('plan: a clean merge keeps the PASS and a resolved conflict does not, whatever the git settings, and the newest default branch counts',async t=>{
  const {r,b,c,close}=begin(t), h=close(), tree={...code,[P]:done,[G]:header(last(c))};
  const far=ten.replace('9','NINE'), near=ten.replace('2','zwei');
  const m1=commit(r,{...base,'src/a.mjs':far,'src/c.mjs':'c\n'},b), m2=commit(r,{...base,'src/a.mjs':near},b);
  const clean=commit(r,{...tree,'src/a.mjs':code['src/a.mjs'].replace('9','NINE'),'src/c.mjs':'c\n'},h,m1);
  const mixed=commit(r,{...tree,'src/a.mjs':ten.replace('2','both')},h,m2);
  const late=commit(r,{...tree,'src/b.mjs':'late\n'},h);
  const sub=commit(r,{...tree,'lib':{commit:c}},c), moved=commit(r,{...tree,'lib':{commit:b}},sub);
  const conflict='the PASS is for '+short(c)+'; changed since, without a check: src/a.mjs'+again, after=conflict.replace('src/a.mjs','src/b.mjs');
  // The local branch is older than origin's: the merged commits must be read as the default branch's.
  point(r,'refs/remotes/origin/trunk',m1);
  passes(await closed(r,clean));
  point(r,'refs/remotes/origin/trunk',m2);
  refused(await closed(r,mixed),conflict);
  git(r,'update-ref','-d','refs/remotes/origin/trunk');
  refused(await closed(r,clean),'the PASS is for '+short(c)+'; changed since, without a check: src/a.mjs, src/c.mjs'+again);
  point(r,'refs/heads/trunk',m1);
  passes(await closed(r,clean));
  // The same answers under settings of the user that change what git lists. A signed commit gives log.showSignature
  // something to print.
  const raw=ok(run(r,'git',['cat-file','commit',h]));
  const signed=ok(run(r,'git',['hash-object','-t','commit','-w','--stdin'],raw.replace('\n\n','\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n iQ\n -----END PGP SIGNATURE-----\n\n'))).trim();
  const cwd=path.join(r,'docs');
  fs.mkdirSync(cwd);
  for(const [k,v] of [['diff.relative','true'],['log.showSignature','true'],['gpg.program','no-such-program'],['diff.renames','copies'],['diff.ignoreSubmodules','all'],['core.quotePath','true']])git(r,'config',k,v);
  passes(await closed(r,signed,'plan/006_x',{cwd}));
  passes(await closed(r,clean,'plan/006_x',{cwd}));
  refused(await closed(r,late,'plan/006_x',{cwd}),after);
  refused(await closed(r,moved,'plan/006_x',{cwd}),after.replace('src/b.mjs','lib'));
  refused(await closed(r,'1234567890123456789012345678901234567890'),'1234567890123456789012345678901234567890 is not in this repository: git fetch origin');
  const alone=commit(r,base);
  point(r,'refs/heads/alone',alone);
  refused(await closed(r,h,'plan/006_x',{base:['--base','alone']}),short(h)+' and the default branch have no common commit here: git fetch origin (in a shallow clone: git fetch --unshallow)');
  refused(await closed(r,h,'plan/006_x',{base:['--base','gone']}),'gone is not in this repository: git fetch origin');
});
test('plan: which plan is judged on a plan branch, on another branch, with records only and without a plan',async t=>{
  const other='claude/build-xyz', none='no plan found for this branch (a plan branch is named plan/NNN_…): the plan checks do not apply';
  const r=project(t), notDone=s=>P+': Status is "'+s+'", not DONE', aside=why=>P+' is changed here but not judged: '+why;
  const from=(before)=>{const files={...base,...(before?{[P]:before}:{})};return [files,commit(r,files)]};
  const go=async(before,after,branch=other,change={'src/b.mjs':'new\n'})=>{
    const [files,b]=from(before), next={...files,...change};
    if(after)next[P]=after; else if(after===null)delete next[P];
    const ref='base'+b.slice(0,12);
    point(r,'refs/heads/'+ref,b);
    return closed(r,commit(r,next,b),branch,{base:['--base',ref]});
  };
  const proposed=plan('PROPOSED',one.replace('[x]','[ ]').replace(' ✅ Done — 1 passed','')+'\n'+open), noRecord=G+' does not exist';
  const old=plan('DONE (2026-12-01)','- [x] ✅ **ABC-001** — a');
  refused(await go(null,null,'plan/006_x'),'no plan file docs/plans/006_….md for the branch plan/006_x');
  refused(await go(old,undefined,'plan/006_x'),P+': ABC-001 ticked without "✅ Done" and a result',P+': no task in section 6 can be read',noRecord);
  refused(await go(null,proposed),notDone('PROPOSED'),P+': 2 of 2 tasks are open: ABC-001, ABC-002',noRecord);
  refused(await go(proposed,building),notDone('IN PROGRESS'),P+': 1 of 2 tasks are open: ABC-002',noRecord);
  refused(await go(proposed,proposed.replace('- [ ] **ABC-001** — a.',one)),notDone('PROPOSED'),P+': 1 of 2 tasks are open: ABC-002',noRecord);
  refused(await go(building,done),noRecord);
  refused(await go(building,null),P+' was removed: set its Status to SUPERSEDED instead');
  // A revert of a merged plan brings its old text back. The refusal names the way out.
  const kept='if this is a revert, keep the records as they are on the default branch: run these two commands, then commit';
  for(const after of [proposed,null]){const res=await go(old,after);assert.equal(res.status,1);assert.equal(res.lines.filter(l=>l===kept).length,1,res.stdout)}
  for(const [before,after] of [[building,null],[proposed,building],[null,proposed]])assert.ok(!(await go(before,after)).lines.includes(kept));
  // The way out is walked as printed, for a plan that was there before and for one that came with the pull request: the
  // kit's own command guard lets each command run, and the result is accepted.
  const gate=read(kit,'root/dot-claude/skills/milestone-gate/SKILL.md').replaceAll('\r\n','\n'), source=read(kit,'root/scripts/eng/closeout-guard.mjs').split('\n').filter(l=>!/^\s*\/\//.test(l)).join('\n');
  for(const before of [{[P]:proposed},{}]){
    const w=project(t), start=commit(w,{...base,...before}), merged=commit(w,{...base,'src/b.mjs':'new\n',[P]:done,[G]:header(last(start))},start);
    const allowed=command=>{for(const tool_name of ['Bash','PowerShell']){
      const res=run(w,process.execPath,[path.join(kit,'root/dot-claude/hooks/guard-bash.mjs')],JSON.stringify({cwd:w,tool_name,tool_input:{command}}));
      assert.deepEqual([res.status,res.stdout,res.stderr],[0,'',''],tool_name+': '+command);
    }};
    point(w,'refs/heads/trunk',merged);
    git(w,'checkout','-q','-f','-b','revert-6',merged);
    git(w,'revert','--no-edit',merged);
    const res=await closed(w,'HEAD','revert-6'), at=res.lines.indexOf(kept), way=res.lines.slice(at+1,at+3).map(l=>l.trim());
    assert.equal(res.status,1);
    assert.ok(at>=0&&way.every(l=>l.startsWith('git ')),res.stdout);
    for(const line of way){
      assert.ok(gate.includes('\n'+line+'\n'),'milestone-gate names the same command: '+line);
      const command=line.replace('<default branch>','trunk');
      allowed(command);
      git(w,...command.split(' ').slice(1));
    }
    git(w,'commit','-qm','keep the records');
    passes(await closed(w,'HEAD','revert-6'),none);
    assert.equal(git(w,'diff','--name-only','trunk','HEAD'),'src/b.mjs');
    // Every other command a message of the script names. A new one is added here; "auth login" is for a person.
    const named=['git fetch origin','git fetch origin pull/7/head','git fetch --unshallow','gh workflow run ci.yml --ref revert-6','gh pr ready --undo','gh run rerun 7','gh auth login'];
    const words=c=>c.split(' ').slice(0,2).join(' '), prose=['git is','git work','gh is','gh could','gh gave'];
    assert.deepEqual([...new Set(source.match(/\b(?:git|gh) [a-z][a-z-]*/g))].filter(c=>!prose.includes(c)).sort(),[...new Set([...named,...way].map(words))].sort());
    named.forEach(allowed);
  }
  passes(await go(old,undefined),none);
  passes(await go(old,old+'\ncorrected\n'),aside('it was DONE before'));
  passes(await go(building,plan('SUPERSEDED by plan 007',open)),aside('it is SUPERSEDED'));
  passes(await go(proposed,proposed+'\nreworded\n'),aside('it is still PROPOSED'));
  passes(await go(building,undefined),none);
  passes(await go(null,undefined),none);
  passes(await go(null,undefined,other,{'src/b.mjs':'new\n','docs/plans/006_notes/a.md':'a file in a folder is no plan\n'}),none);
  passes(await go(null,building,'plan/006_x',{}),'only records changed: the plan checks do not apply');
  // A default branch that already holds the head compares nothing: that is no answer about an open plan.
  {const [files,b]=from(building), h=commit(r,{...files,'src/b.mjs':'new\n'},b), next=commit(r,{...files,'src/b.mjs':'newer\n'},h);
    for(const [ref,sha] of [['same',h],['ahead',next]]){
      point(r,'refs/heads/'+ref,sha);
      refused(await closed(r,h,'plan/006_x',{base:['--base',ref]}),short(h)+' has no change against '+ref+': name the default branch with --base');
    }}
  // On a plan branch another plan is named and not judged.
  const q='docs/plans/007_y.md', {b,c}=begin(t), r2=begin(t);
  const h=commit(r2.r,{...code,[P]:done,[G]:header(last(r2.c)),[q]:building.replace('Plan 006','Plan 007')},r2.c);
  passes(await closed(r2.r,h),q+' is changed here but not judged: the branch is for plan 006');
  assert.ok(b&&c);
  // Two files with the number of the branch.
  refused(await closed(r2.r,commit(r2.r,{...code,[P]:done,[G]:header(last(r2.c)),'docs/plans/006_y.md':done},r2.c)),'plan number 006 is used by 2 files: docs/plans/006_x.md, docs/plans/006_y.md');
});
test('plan: the line "Merge with open tasks" is accepted only with words and a date the checker saw, and text from outside cannot start a log line',async t=>{
  const {r,b}=begin(t), words='**Merge with open tasks:** "yes, merge 006 unfinished" (2026-12-28)';
  const go=async(line,seen=line,status='IN PROGRESS')=>{
    const text=l=>plan(status,one+'\n'+open,l+'\n');
    const c=commit(r,{...code,[P]:text(seen)},b);
    return closed(r,commit(r,{...code,[P]:text(line),[G]:header(last(c))},c));
  };
  const open1=P+': 1 of 2 tasks are open: ABC-002', bad=P+': the line "Merge with open tasks" needs the owner\'s words in quotes and a date: "<words>" (YYYY-MM-DD)', state=P+': Status is "IN PROGRESS", not DONE';
  passes(await go(words),open1,words+': compare these words with what the owner wrote');
  passes(await go(words.replace('yes','yes\u0085::error::')),words.replace('yes','yes\\u0085::error::')+': compare these words with what the owner wrote');
  for(const line of [words.replace(' (2026-12-28)',''),words.replace('12-28','02-30'),words.replace(/"[^"]*"/,'" "'),words.replaceAll('"','')])refused(await go(line),bad,open1,state);
  const late=P+': the line "Merge with open tasks" was added or changed after the PASS';
  refused(await go(words,''),late,open1,state);
  refused(await go(words,words.replace('yes','no')),late,open1,state);
  // The line allows open tasks in a plan that is being built, not another Status.
  for(const s of ['BLOCKED','PROPOSED'])refused(await go(words,words,s),P+': Status is "'+s+'", not DONE');
  const c=commit(r,{...code,'src/x\n::error::y':'x'},b);
  const res=await closed(r,commit(r,{...code,'src/x\n::error::z':'x',[P]:plan('IN\u001b[31m \u0085PROGRESS',one+'\n'+two),[G]:header(last(c))},c));
  refused(res,P+': Status is "IN\\u001b[31m \\u0085PROGRESS", not DONE',
    P+': Status must start with one of IN PROGRESS / PROPOSED / DONE / SUPERSEDED / BLOCKED, got "IN\\u001b[31m \\u0085PROGRESS"',
    'the PASS is for '+short(c)+'; changed since, without a check: src/x\\n::error::y, src/x\\n::error::z'+again);
  assert.ok(!/[\u001b\u0085]/.test(res.stdout)&&!/^::/m.test(res.stdout));
});

// ---- GitHub's answers. The stand-in for `gh` is a copy of Node with that name: a preloaded script answers when the
// program is called gh. It knows `gh api` for the addresses of plan 009 §4.3 and refuses everything else, as the `gh`
// of a cloud session does.
const standIn=String.raw`const path=require('node:path'),fs=require('node:fs');
if(/^gh(\.exe)?$/i.test(path.basename(process.execPath))){
  const refuse=(m,code=1)=>{fs.writeSync(2,m+'\n');process.exit(code)};
  const s=JSON.parse(fs.readFileSync(process.env.GH_STAND_IN,'utf8')),args=process.argv.slice(1);
  if(path.basename(args[0]||'')!=='api'||args.length!==2)refuse('GraphQL: not available in this session');
  if(s.fail&&args[1].includes(s.fail))refuse('gh: Resource\u001b[31m not accessible (HTTP 403)\n::error::x');
  const repo=['repos/{owner}/{repo}','repos/o/r'].find(p=>args[1]===p||args[1].startsWith(p+'/'));
  if(!repo||(s.repo&&repo!=='repos/'+s.repo))refuse('gh: Not Found (HTTP 404)');
  const [where,query='']=args[1].slice(repo.length).split('?'),q=new URLSearchParams(query);
  const page=l=>{const n=+(q.get('per_page')||30),p=+(q.get('page')||1);return l.slice((p-1)*n,p*n)};
  const say=v=>{fs.writeSync(1,JSON.stringify(v));process.exit(0)};
  let m;
  if(where==='')say({default_branch:s.branch});
  if(where==='/pulls'&&q.get('state')==='open')say(page(s.pulls.filter(p=>p.state==='open')));
  if((m=/^\/pulls\/(\d+)$/.exec(where))&&s.pulls.some(p=>p.number===+m[1]))say(s.pulls.find(p=>p.number===+m[1]));
  if(where==='/compare/'+s.branch+'...'+s.pulls[0].head.sha)say({behind_by:s.behind,base_commit:{sha:s.base}});
  if(where==='/actions/runs'){const l=s.runs[q.get('head_sha')]||[];say({total_count:l.length,workflow_runs:page(l.map(({jobs,...r})=>r))})}
  if((m=/^\/actions\/runs\/(\d+)\/jobs$/.exec(where))){const r=Object.values(s.runs).flat().find(r=>r.id===+m[1]);
    const l=Object.entries(r.jobs).map(([name,conclusion])=>({name,status:'completed',conclusion}));say({total_count:l.length,jobs:page(l)})}
  refuse('gh: Not Found (HTTP 404)');
}
`;
const onPath=name=>process.env.PATH.split(path.delimiter).filter(d=>d&&fs.existsSync(path.join(d,name)));
function github(t){
  const dir=path.join(path.dirname(project(t,false)),'gh'), win=process.platform==='win32', gh=path.join(dir,win?'gh.exe':'gh');
  fs.mkdirSync(dir);
  // A running program cannot be deleted on Windows under any of its names, so it gets a copy of its own.
  try{if(win)throw 0;fs.linkSync(process.execPath,gh)}catch{fs.copyFileSync(process.execPath,gh)}
  write(dir,'gh.cjs',standIn);
  let n=0;
  const env=s=>{
    const file=path.join(dir,++n+'.json');
    fs.writeFileSync(file,JSON.stringify({branch:'trunk',behind:0,runs:{},...s}));
    return {GH_STAND_IN:file,PATH:dir+path.delimiter+process.env.PATH,NODE_OPTIONS:'--require "'+path.join(dir,'gh.cjs').replaceAll('\\','/')+'"'};
  };
  const ask=(r,s,...args)=>start(r,process.execPath,[script,'--may-ready-or-merge','7',...args],env(s));
  return {dir,env,ask};
}
const pull=(sha,draft,more={})=>({number:7,state:'open',draft,title:'x',head:{ref:'plan/006_x',sha,repo:{full_name:'o/r'}},base:{ref:'trunk',repo:{full_name:'o/r'}},...more});
let ids=100;
const ran=(event,conclusion,jobs,more={})=>({id:++ids,path:CI,event,status:'completed',conclusion,run_started_at:new Date(1.7e12+ids*1000).toISOString(),jobs,...more});
const full={quick:'success',linux:'success','CI gate':'success'};
const green=(event='workflow_dispatch')=>ran(event,'success',full);
const draftRun=()=>ran('pull_request','failure',{quick:'success',linux:'skipped','CI gate':'failure'});
const workflow='on:\n  # started by hand\n  workflow_dispatch:\n  pull_request:\njobs:\n';
const start7=t=>{const x=begin(t,{...base,[CI]:workflow});return {...x,h:x.close(),gh:github(t)}};
const failed=(id,sha,jobs,draft)=>'run '+id+' failed at '+short(sha)+': '+jobs+'. '+(draft?'Fix it':'Back to draft (gh pr ready --undo), fix it')+', then: gh workflow run ci.yml --ref plan/006_x';
const nothing=sha=>'no complete green run of '+short(sha)+': gh workflow run ci.yml --ref plan/006_x, then watch it';
const noReady=sha=>'no green ready run of '+short(sha)+' yet: wait for it; if it was cancelled, run it again (gh run rerun <id>)';

test('ci: the newest run that says something decides, on recorded and made-up answers',async t=>{
  const {r,b,h,gh}=start7(t), recorded=JSON.parse(read(kit,'tests/fixtures/ci-runs.json'));
  const go=(runs,draft,...args)=>gh.ask(r,{base:b,pulls:[pull(h,draft)],runs:{[h]:runs}},...args);
  const proof=id=>'complete green run '+id+' at '+short(h);
  const ready=false, draft=true;
  const rows=[
    ['d68fe21',ready,49696818079],['5e61180',ready,52316641137],['d0ae348',ready,52330643437],['879dc71',ready,52347125653],
    ['0f9ebc4',draft,52154498612],['04c9f6d',draft,52328798496],['cb15709',draft,52342467770],['4598040',draft,52345231264],
    ['bc56ff4',ready,failed(49694619061,h,'windows',ready)],['c141d8e',draft,failed(52149925471,h,'windows',draft)],['af5d087',draft,failed(52144036517,h,'windows',draft)],
    ['b0c9c53',draft,nothing(h)],['cf95d3e',draft,nothing(h)],
  ].map(([c,d,want])=>[recorded[c],d,want]);
  assert.deepEqual([rows.length,Object.keys(recorded).length],[13,13]);
  const add=(runs,d,want)=>rows.push([runs,d,want]);
  const g=green(), going=ran('pull_request',null,{},{status:'in_progress'}), dead=ran('pull_request','startup_failure',{});
  add([g,going],draft,'run '+going.id+' is still going (at '+short(h)+')');
  add([g,dead],draft,failed(dead.id,h,'it did not start',draft));
  const bare=ran('pull_request','success',{quick:'success'});
  add([bare],ready,'run '+bare.id+' has no job "CI gate": see the drift check ci-gate (at '+short(h)+')');
  add([ran('pull_request','success',{quick:'success','CI gate':'skipped'})],ready,noReady(h));
  const lenient=ran('pull_request','success',{deploy:'skipped','CI gate':'success'});
  add([lenient],ready,lenient.id);
  const red=ran('pull_request','failure',{quick:'failure',linux:'timed_out','CI gate':'failure'});
  add([g,red],draft,failed(red.id,h,'quick, linux',draft));
  // Before the merge a run started by hand is no proof, whatever became of the ready run.
  add([g],ready,noReady(h));
  add([g,draftRun(),ran('pull_request','cancelled',{quick:'success',linux:'cancelled','CI gate':'failure'})],ready,noReady(h));
  add([draftRun(),g],draft,g.id);
  add([{...green(),path:'.github/workflows/other.yml'}],draft,nothing(h));
  const newest=green('pull_request');
  // More than one page of runs, the oldest first.
  add([...Array.from({length:101},draftRun),newest],ready,newest.id);
  await Promise.all(rows.map(async([runs,d,want])=>{
    const res=await go(runs,d);
    if(typeof want==='number')passes(res,proof(want));else refused(res,want);
  }));
});
test('ci: an earlier commit counts only before ready and only when nothing but records follow it',async t=>{
  const {r,b,c,h,close,gh}=start7(t), g=()=>[green()];
  const go=(head,draft,runs,at=b)=>gh.ask(r,{base:at,pulls:[pull(head,draft)],runs});
  passes(await go(h,true,{[c]:g()}));
  refused(await go(h,false,{[c]:[green('pull_request')]}),noReady(h));
  // A record was forgotten: the red ready run one commit back is newer than the green one, until a new full run.
  const f=close({'docs/follow_ups.md':'x\n'}), tree={...base,[CI]:workflow,...code,[P]:done,[G]:header(last(c)),'docs/follow_ups.md':'x\n'};
  const head=commit(r,tree,h), before=green(), red=ran('pull_request','failure',{quick:'failure','CI gate':'failure'});
  refused(await go(head,true,{[c]:[before],[h]:[red],[head]:[draftRun()]}),failed(red.id,h,'quick',true));
  passes(await go(head,true,{[c]:[before],[h]:[red],[head]:[draftRun(),green()]}));
  assert.ok(f);
  // The default branch is merged in: only records came, or code came.
  const start={...base,[CI]:workflow}, notes={...start,'docs/plan_sequence.md':'x\n'}, more={...start,'src/c.mjs':'c\n'};
  const m1=commit(r,notes,b), m2=commit(r,more,b);
  const merged1=commit(r,{...tree,'docs/plan_sequence.md':'x\n'},head,m1), merged2=commit(r,{...tree,'src/c.mjs':'c\n'},head,m2);
  passes(await go(merged1,true,{[c]:g()},m1),'plan 006: PASS at '+short(c)+', head '+short(merged1));
  refused(await go(merged2,true,{[c]:g(),[head]:g()},m2),nothing(merged2));
  passes(await go(merged2,true,{[merged2]:g()},m2));
});
test('ci: without a workflow file, or with one nobody can start by hand yet, the guard says so',async t=>{
  const gh=github(t), manual='.github/workflows/ci.yml cannot be started by hand from the default branch yet: the ready run is the full run';
  const bare=begin(t), h=bare.close();
  passes(await gh.ask(bare.r,{base:bare.b,pulls:[pull(h,true)]}),'.github/workflows/ci.yml does not exist at '+short(h)+': the CI run was not checked');
  passes(await gh.ask(bare.r,{base:bare.b,pulls:[pull(h,false)]}));
  // The setup's own pull request brings the file.
  const s=commit(bare.r,{...code,[CI]:workflow},bare.b), pr=draft=>pull(s,draft,{head:{ref:'setup/engineering_model',sha:s,repo:{full_name:'o/r'}}});
  const files={...base,[CI]:workflow}, setup=commit(bare.r,files,bare.b), own=draft=>({...pr(draft),head:{...pr(draft).head,sha:setup}});
  passes(await gh.ask(bare.r,{base:bare.b,pulls:[own(true)]}),manual);
  refused(await gh.ask(bare.r,{base:bare.b,pulls:[own(false)]}),noReady(setup));
  for(const text of ['on: [push]\njobs:\n  a:\n    if: github.event_name == \'workflow_dispatch\'\n','on: # not workflow_dispatch:\n  push:\n#  workflow_dispatch:\njobs:\n']){
    const x=commit(bare.r,{...base,[CI]:text}), y=commit(bare.r,{...files,'src/b.mjs':'x'},x);
    passes(await gh.ask(bare.r,{base:x,pulls:[{...own(true),head:{...own(true).head,sha:y}}]}),manual);
  }
  const x=commit(bare.r,{...base,[CI]:'on: [push, workflow_dispatch]\njobs:\n'}), y=commit(bare.r,{...files,'src/b.mjs':'x'},x);
  refused(await gh.ask(bare.r,{base:x,pulls:[{...own(true),head:{...own(true).head,sha:y}}]}),nothing(y).replace('plan/006_x','setup/engineering_model'));
});
test('ci: another ready pull request, a branch behind, a commit that is not here, and a gh that is missing or refused',async t=>{
  const {r,b,h,gh}=start7(t), s={base:b,pulls:[pull(h,true)],runs:{[h]:[green()]}};
  passes(await gh.ask(r,s),'plan 006: PASS at '+short(git(r,'rev-parse',h+'^'))+', head '+short(h));
  passes(await gh.ask(r,{...s,repo:'o/r'},'--repo','o/r'));
  const drafts=Array.from({length:105},(_,i)=>pull(h,true,{number:20+i}));
  refused(await gh.ask(r,{...s,pulls:[...s.pulls,...drafts,pull(h,false,{number:500,title:'a\n::error::b'})]}),
    'pull request #500 ("a\\n::error::b") is already ready (non-draft): only one pull request is ready at a time');
  refused(await gh.ask(r,{...s,behind:2}),'the head of #7 is 2 commit(s) behind "trunk": bring the branch up to date (while it is still a draft) first');
  refused(await gh.ask(r,{...s,pulls:[pull(h,true,{state:'closed'})]}),'pull request #7 is closed, not open');
  const away='1234567890123456789012345678901234567890', fork=pull(away,true);
  refused(await gh.ask(r,{...s,pulls:[fork]}),away+' is not in this repository: git fetch origin');
  refused(await gh.ask(r,{...s,pulls:[{...fork,head:{...fork.head,repo:{full_name:'p/r'}}}]}),away+' is not in this repository: git fetch origin pull/7/head');
  refused(await gh.ask(r,{...s,base:away}),away+' is not in this repository: git fetch origin');
  for(const fail of ['/actions/','/pulls/7','/compare/']){
    const res=await gh.ask(r,{...s,fail});
    assert.equal(res.status,2,res.stdout);
    assert.match(res.stderr,/Resource\\u001b\[31m not accessible \(HTTP 403\)/);
    assert.doesNotMatch(res.stderr,/^::/m);
  }
  // No gh on the path; git stays.
  const lone=path.join(gh.dir,'git-only'), win=process.platform==='win32';
  fs.mkdirSync(lone);
  if(!win)fs.symlinkSync(path.join(onPath('git')[0],'git'),path.join(lone,'git'));
  const kept=win?process.env.PATH.split(path.delimiter).filter(d=>!onPath('gh.exe').includes(d)).join(path.delimiter):lone;
  const missing=await start(r,process.execPath,[script,'--may-ready-or-merge','7'],{PATH:kept});
  assert.equal(missing.status,2,missing.stdout);
  assert.match(missing.stderr,/GitHub CLI \(gh\) is not installed/);
  // The Codex guard asks for the default branch in the same way and passes the call on.
  const p=active(t);
  git(p,'add','-A');git(p,'commit','-qm','fixture');
  const top=git(p,'rev-parse','HEAD'), codex=branch=>start(p,process.execPath,['.codex/guard.mjs','--may-ready-or-merge','7'],{...gh.env({branch,base:top,behind:1,pulls:[pull(top,true)],runs:{[top]:[green()]}}),ENG_DEFAULT_BRANCH:undefined});
  refused(await codex('trunk'),'the head of #7 is 1 commit(s) behind "trunk": bring the branch up to date (while it is still a draft) first',
    short(top)+' has no change against trunk: there is nothing to merge, or ENG_DEFAULT_BRANCH names the wrong branch');
  const wrong=await codex('main');
  assert.deepEqual([wrong.status,wrong.stdout],[2,'']);
  assert.match(wrong.stderr,/^Engineering guard blocked the operation \(close-out check\)/);
});

test('wiring: both workflows run the plan check on every ready pull request, with values from the environment',async t=>{
  const name='The plan of a ready pull request is closed';
  const values={EVENT_NAME:'${{ github.event_name }}',PR_DRAFT:'${{ github.event.pull_request.draft }}',HEAD_SHA:'${{ github.event.pull_request.head.sha }}',HEAD_REF:'${{ github.head_ref }}',BASE_REF:'${{ github.base_ref }}'};
  const {r,c,close}=begin(t), h=close(), openHead=close({[P]:building});
  // As the checkout of a workflow leaves it: a detached head and no local branch.
  point(r,'refs/remotes/origin/trunk',git(r,'rev-parse','trunk'));
  git(r,'checkout','-q','--detach',c);
  for(const b of git(r,'for-each-ref','--format=%(refname)','refs/heads').split('\n'))git(r,'update-ref','-d',b);
  for(const [file,id] of [['root/dot-github/workflows/ci.yml','drift-check'],['.github/workflows/ci.yml','quick']]){
    const lines=read(kit,file).replaceAll('\r\n','\n').split('\n');
    const from=lines.indexOf('  '+id+':'), job=lines.slice(from,lines.findIndex((l,i)=>i>from&&/^  \S/.test(l)&&!/^  #/.test(l)));
    const at=job.indexOf('      - name: '+name);
    assert.ok(at>0,file+' has the step in the job '+id);
    assert.ok(job.some(l=>/^          fetch-depth: 0\b/.test(l)),file+': the job reads the whole history');
    assert.ok(!job.some(l=>/^\s+(?:- )?(?:if|continue-on-error):/.test(l)),file+': no condition on the job or its steps');
    const end=job.findIndex((l,i)=>i>at&&/^      (?:- |#)/.test(l)), step=job.slice(at+1,end<0?undefined:end), run=step.indexOf('        run: |');
    assert.ok(run>0);
    const env=Object.fromEntries(step.slice(0,run).map(l=>/^          (\w+): (.+)$/.exec(l)).filter(Boolean).map(m=>[m[1],m[2]]));
    assert.deepEqual(env,values,file);
    const text=step.slice(run+1).map(l=>l.slice(10)).join('\n');
    assert.ok(!text.includes('${{'),'no value is pasted into the script');
    const program=/node (\S+closeout-guard\.mjs)/.exec(text)[1];
    for(const f of ['closeout-guard.mjs','plan-lint.mjs'])write(r,path.posix.join(path.posix.dirname(program),f),read(kit,'root/scripts/eng/'+f));
    const go=(event,draft,sha=openHead,ref='plan/006_x')=>start(r,'bash',['-e','-c',text],{EVENT_NAME:event,PR_DRAFT:draft,HEAD_SHA:sha,HEAD_REF:ref,BASE_REF:event==='pull_request'?'trunk':''});
    for(const [event,draft] of [['pull_request','true'],['workflow_dispatch',''],['push','']])passes(await go(event,draft),'not a ready pull request: this check does not apply');
    passes(await go('pull_request','false',h),'plan 006: PASS at '+short(c)+', head '+short(h));
    for(const draft of ['false',''])refused(await go('pull_request',draft),P+': Status is "IN PROGRESS", not DONE',P+': 1 of 2 tasks are open: ABC-002');
    const odd=await go('pull_request','false',h,'x"; echo owned; $(echo owned) `echo owned`');
    passes(odd);
    assert.ok(!odd.lines.includes('owned'));
  }
});
test('lint: task boxes that cannot be read give one warning with their lines, and the exit code stays 0',t=>{
  const r=project(t,false), lint=text=>{write(r,P,text);return node(r,path.join(kit,'root/scripts/eng/plan-lint.mjs'),'--root',r)};
  const odd=plan('IN PROGRESS',[one,'- [x] ✅ **ABC-002** — b','* [ ] **ABC-003** — c','+ [ ] **ABC-004** — d','1. [ ] **ABC-005** — e','2) [X] **ABC-006** — f','- [ ] ABC-007 — g','<!-- - [ ] h -->','```','- [ ] i','```'].join('\n'));
  const at=odd.split('\n').findIndex(l=>l.includes('ABC-002'))+1;
  const res=lint(odd);
  assert.deepEqual([res.status,res.stdout.split(/\r?\n/)],[0,['WARN '+P+': 6 task boxes in section 6 cannot be read (line '+[0,1,2,3,4].map(i=>at+i).join(', ')+', …): write "- [x] **ABC-001** …"','plan-lint: 1 file(s), 0 FAIL, 1 WARN','']]);
  const few=lint(plan('IN PROGRESS',one+'\n* [ ] **ABC-002** — b'));
  assert.ok(few.stdout.includes(': 1 task boxes in section 6 cannot be read (line '+at+'): write'),few.stdout);
  const fine=lint(building.replaceAll('\n','\r\n'));
  assert.deepEqual([fine.status,fine.stdout.trim()],[0,'plan-lint: 1 file(s), 0 FAIL, 0 WARN']);
});
