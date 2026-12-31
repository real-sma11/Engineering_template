// Plan 012: the owner looks at a prepared change of the guard's own files or the authority docs with one typed line and
// makes exactly that change with a second one, which holds a code. The cases run the installed script as a process in
// throwaway projects. The expected results come from the plan's §4.3 and §4.4.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {active,fixture,git,hook,ok,read,run,write} from './helpers.mjs';

const guard=await import('../root/dot-claude/hooks/guard-bash.mjs');
const script='.claude/hooks/approve-change.mjs',WIN=process.platform==='win32';
const slash=p=>WIN?p.replaceAll('\\','/'):p;
const LAW='authority doc',OWN="guard's own file";

// ---- a project with two authority docs whose text and line endings are known, and a user folder of its own
function start(t){
  const r=fixture(t,false),home=path.join(path.dirname(r),'home');
  fs.mkdirSync(home);
  write(r,'docs/authority/a.md','one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\n');
  write(r,'docs/authority/b.md','b\n');
  return place(r,home);
}
function place(r,home){
  const real=fs.realpathSync.native(r),env={HOME:home,USERPROFILE:home,XDG_CONFIG_HOME:'',ENG_AUTHORITY_DIR:''};
  const go=(args=[],{node=[],more={},cwd=path.dirname(home)}={})=>run(cwd,process.execPath,[...node,path.join(r,script),...args],undefined,{...env,...more});
  return {r,home,env,go,line:'! node "'+slash(real)+'/'+script+'"',project:slash(real),
    prepare:(p,data)=>write(r,'.proposed/'+p,data),
    clear:()=>fs.rmSync(path.join(r,'.proposed'),{recursive:true,force:true})};
}
const say=x=>JSON.stringify([x.status,x.stdout.slice(0,1500),x.stderr.slice(0,600)]);
// Every file of the project with its bytes, and every link; a link is not entered.
function bytes(r,dir=''){
  return Object.fromEntries(fs.readdirSync(path.join(r,dir)).filter(n=>n!=='.git').flatMap(n=>{
    const p=dir+n,s=fs.lstatSync(path.join(r,p));
    return s.isSymbolicLink()?[[p,'link']]:s.isDirectory()?[[p+'/','folder'],...Object.entries(bytes(r,p+'/'))]:[[p,fs.readFileSync(path.join(r,p),'latin1')]];
  }));
}
// A look that shows the change: nothing is written, and the code is the very last thing on the screen.
function look(g,options){
  const before=bytes(g.r),x=g.go([],options);
  assert.equal(x.status,0,say(x));
  assert.equal(x.stderr,'');
  const code=/\n! node [^\n]+ ([bcdfghjkmnpqrtvw]{6})\n$/.exec(x.stdout)?.[1];
  assert.ok(code,'no code at the end: '+say(x));
  assert.equal(x.stdout.split(code).length,2,'the code stands there once');
  assert.deepEqual(bytes(g.r),before,'a look changes nothing');
  return {text:x.stdout,code};
}
// A refusal: exit 1, the reason, no code, and not one byte changed.
function refused(g,args,message,what='',options){
  const before=bytes(g.r),x=g.go(args,options);
  assert.equal(x.status,1,what+' '+say(x));
  assert.match(x.stdout,/^approve-change: nothing was changed\. /,what+' '+say(x));
  assert.match(x.stdout,message,what);
  assert.doesNotMatch(x.stdout,/^! node/m,what+': a line to type');
  assert.equal(x.stderr,'',what);
  assert.deepEqual(bytes(g.r),before,what+': something was changed');
  return x.stdout;
}
function approve(g,code,options){
  const x=g.go([code],options);
  assert.equal(x.status,0,say(x));
  assert.equal(x.stderr,'');
  return x.stdout;
}
const link=(to,at)=>fs.symlinkSync(to,at,'junction'); // a folder link that Windows allows without a special right

test('look: a change and a new file are shown whole, nothing is written, and the code comes last',t=>{
  const g=start(t);
  // settings of the user that would leave lines out, colour them or call another program
  fs.writeFileSync(path.join(g.home,'.gitconfig'),'[diff]\n\tcontext = 0\n\texternal = false\n\tmnemonicPrefix = true\n[color]\n\tui = always\n');
  g.prepare('docs/authority/a.md','one\ntwo\nthree\nfour\nFIVE\nsix\nseven\neight\n');
  g.prepare('docs/authority/new/c d.md','first\n\tsecond é');
  write(g.r,'docs/authority/a.md.new','the kit\'s\n');
  const {text,code}=look(g,{more:{GIT_DIFF_OPTS:'-u0'}});
  assert.equal(text,['approve-change: nothing is changed yet. Project: '+g.project,'(Codex: press Ctrl+T to read all of it.)','',
    '## docs/authority/a.md - '+LAW,'@@ -2,7 +2,7 @@ one',' two',' three',' four','-five','+FIVE',' six',' seven',' eight','',
    '## docs/authority/new/c d.md (new file) - '+LAW,'@@ -0,0 +1,2 @@','+first','+\tsecond é','\\ No newline at end of file','',
    'Files: docs/authority/a.md, docs/authority/new/c d.md','Also removed: docs/authority/a.md.new','Only if this is what you want, type this line:','',g.line+' '+code,''].join('\n'));
  // started inside the project, whose own attributes would have git show another text than the file of today holds
  g.clear();write(g.r,'.gitattributes','*.md ident\n');write(g.r,'docs/authority/b.md','$Id: one $\n');g.prepare('docs/authority/b.md','$Id: two $\n');
  assert.ok(look(g,{cwd:g.r}).text.includes('\n-$Id: one $\n+$Id: two $\n'),'the text of today as it is');
  fs.unlinkSync(path.join(g.r,'.gitattributes'));write(g.r,'docs/authority/b.md','b\n');
  // a file equal to today's is left out, and with nothing else there is nothing to approve
  g.clear();g.prepare('docs/authority/b.md','b\n');
  refused(g,[],/differs from the files of today/,'equal');
  g.clear();refused(g,[],/differs from the files of today/,'nothing prepared');
  // another letter case is the same file on Windows and macOS: no second file, no "new file"
  g.prepare('docs/authority/B.md','B\n');
  const twin=fs.existsSync(path.join(g.r,'docs/authority/B.MD')),other=look(g);
  assert.ok(other.text.includes(twin?'## docs/authority/b.md - ':'## docs/authority/B.md (new file) - '),other.text);
  approve(g,other.code);
  assert.deepEqual(fs.readdirSync(path.join(g.r,'docs/authority')).filter(n=>/^b\.md/i.test(n)),twin?['b.md']:['B.md','b.md']);
});

test('look: a file that is not protected, is a link, is no text, does not parse or cannot be compared refuses the whole set; both groups together pass',t=>{
  const g=start(t),outside=path.join(path.dirname(g.r),'outside'),at=p=>path.join(g.r,p);
  fs.mkdirSync(outside);fs.writeFileSync(path.join(outside,'z.md'),'z\n');
  const GOOD=['docs/authority/a.md','changed\n'];
  // a git that stops halfway: the start of a difference on its output, and exit code 2
  const halfway=path.join(path.dirname(g.r),'halfway.mjs');
  fs.writeFileSync(halfway,"import cp from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';const run=cp.spawnSync;cp.spawnSync=(c,a,o)=>{const x=run(c,a,o);return c==='git'&&a.includes('--no-index')?{...x,status:2}:x};syncBuiltinESMExports();");
  // [what, prepare the unfit file, the file and the reason, tidy up, how the script is started]
  for(const [what,make,message,undo,options] of [
    ['not protected',()=>g.prepare('src/a.ts','x\n'),/^- src\/a\.ts: it is not a protected file$/m],
    ['a skill',()=>g.prepare('dot-claude/skills/plan/SKILL.md','x\n'),/^- \.claude\/skills\/plan\/SKILL\.md: it is not a protected file$/m],
    ['a linked folder in .proposed',()=>{fs.mkdirSync(at('.proposed/docs/authority'),{recursive:true});link(outside,at('.proposed/docs/authority/far'))},/^- docs\/authority\/far: it goes through a link$/m],
    ['a linked folder at the target',()=>{link(outside,at('docs/authority/far'));g.prepare('docs/authority/far/z.md','Z\n')},/^- docs\/authority\/far\/z\.md: it goes through a link$/m,()=>fs.unlinkSync(at('docs/authority/far'))],
    ...(WIN?[]:[['a linked file in .proposed',()=>{g.prepare(...GOOD);fs.symlinkSync(path.join(outside,'z.md'),at('.proposed/docs/authority/l.md'))},/^- docs\/authority\/l\.md: it goes through a link$/m],
      ['a linked file at the target',()=>{fs.symlinkSync(path.join(outside,'z.md'),at('docs/authority/l.md'));g.prepare('docs/authority/l.md','Z\n')},/^- docs\/authority\/l\.md: it goes through a link$/m,()=>fs.unlinkSync(at('docs/authority/l.md'))]]),
    ['UTF-16',()=>g.prepare('docs/authority/u.md',Buffer.from('\uFEFFtext\n','utf16le')),/^- docs\/authority\/u\.md: it is not UTF-8 text$/m],
    ['a zero byte',()=>g.prepare('docs/authority/u.md','a\0b\n'),/^- docs\/authority\/u\.md: it is not UTF-8 text$/m],
    ['no text today',()=>{write(g.r,'docs/authority/old.md',Buffer.from([0xe9,0x0a]));g.prepare('docs/authority/old.md','é\n')},/^- docs\/authority\/old\.md: it is not UTF-8 text$/m,()=>fs.unlinkSync(at('docs/authority/old.md'))],
    ['broken JSON',()=>g.prepare('dot-claude/settings.json','{"env":{},}\n'),/^- \.claude\/settings\.json: it is not valid JSON$/m],
    ['a broken script',()=>g.prepare('dot-claude/hooks/x.mjs','import fs from "node:fs";\nconst = 1;\n'),/^- \.claude\/hooks\/x\.mjs: Node cannot read it$/m],
    ['a git that stops halfway',()=>{},/^- docs\/authority\/a\.md: the difference could not be shown$/m,undefined,{node:['--import',pathToFileURL(halfway).href]}],
    ['an empty new file',()=>g.prepare('docs/authority/e.md',''),/^- docs\/authority\/e\.md: the difference could not be shown$/m],
    ['a folder of that name',()=>{fs.mkdirSync(at('docs/authority/d.md'));g.prepare('docs/authority/d.md','x\n')},/^- docs\/authority\/d\.md: a folder has this name$/m,()=>fs.rmdirSync(at('docs/authority/d.md'))],
    ['prepared under both names',()=>{g.prepare('dot-claude/hooks/x.mjs','let x\n');g.prepare('.claude/hooks/x.mjs','let y\n')},/^- \.claude\/hooks\/x\.mjs: it is prepared twice$/m],
  ]){
    g.clear();g.prepare(...GOOD);make();
    const text=refused(g,[],message,what,options);
    assert.equal(text.match(/^- /gm).length,1,what+': only the unfit file is named\n'+text);
    g.clear();undo?.();
  }
  fs.mkdirSync(path.join(outside,'docs/authority'),{recursive:true});fs.writeFileSync(path.join(outside,'docs/authority/a.md'),'Z\n');
  link(outside,at('.proposed'));refused(g,[],/\.proposed is a link/,'.proposed itself');fs.unlinkSync(at('.proposed'));
  g.prepare(...GOOD);
  const guardFile=at('.claude/hooks/guard-bash.mjs'),source=fs.readFileSync(guardFile);
  fs.writeFileSync(guardFile,'const = 1;\n');
  refused(g,[],/The guard itself does not load/,'the guard does not load');
  fs.writeFileSync(guardFile,source);
  // control: a guard file and an authority doc in one set, each shown with its group; a user-wide "* -diff" or "* text"
  // neither hides a change nor turns it into "binary"
  fs.writeFileSync(path.join(g.home,'attributes'),'* -diff\n* text\n');
  fs.writeFileSync(path.join(g.home,'.gitconfig'),'[core]\n\tattributesFile = '+slash(path.join(g.home,'attributes'))+'\n');
  write(g.r,'docs/authority/b.md','b\r\nc\n');write(g.r,'.claude/settings.json','{}\n');
  g.prepare('docs/authority/b.md','b\nC\n');
  g.prepare('dot-claude/settings.json','{"env":{"A":"1"}}\n');
  g.prepare('dot-claude/hooks/x.mjs','import fs from "node:fs";\nawait 1;\nexport default fs;\n');
  const {text,code}=look(g);
  assert.match(text,/^## \.claude\/hooks\/x\.mjs \(new file\) - guard's own file$/m);
  assert.match(text,/^## \.claude\/settings\.json - guard's own file$/m);
  assert.match(text,/^## docs\/authority\/a\.md - authority doc$/m);
  assert.ok(text.includes('\n-b<U+000D>\n-c\n+b\n+C\n'),text);
  assert.match(text,/^Files: \.claude\/hooks\/x\.mjs, \.claude\/settings\.json, docs\/authority\/a\.md, docs\/authority\/b\.md$/m);
  assert.match(approve(g,code),/changed \.claude\/hooks\/x\.mjs, \.claude\/settings\.json, docs\/authority\/a\.md, docs\/authority\/b\.md/);
  assert.equal(read(g.r,'.claude/settings.json'),'{"env":{"A":"1"}}\n');
  assert.equal(read(g.r,'docs/authority/b.md'),'b\nC\n');
});

test('look: up to 20,000 characters get a code, one more or one line of 21,000 gets none',t=>{
  const g=start(t),long=n=>g.prepare('docs/authority/long.md','y'.repeat(n)+'\n');
  long(1000);
  const frame=look(g).text.length-1-1000; // the last line break is not counted
  long(20000-frame);
  const full=look(g);
  assert.equal(full.text.length-1,20000);
  assert.ok(full.text.includes('\n+'+'y'.repeat(20000-frame)+'\n'));
  const TOO=/This is too long to show whole\. Make the change smaller, or make it in the default mode \(Codex: by hand, with the clients closed\)\.\n$/;
  for(const n of [20001-frame,21000]){
    long(n);
    assert.ok(refused(g,[],TOO,n+' characters').length<400);
    refused(g,[full.code],TOO,'a code does not help');
  }
  g.prepare('docs/authority/long.md','a line of text\n'.repeat(1500));
  refused(g,[],TOO,'many lines');
});

test('look: line endings follow the file of today, a changed ending and every hidden character are shown',t=>{
  const g=start(t),shown=text=>text.split('\n').filter(l=>/^[-+]/.test(l));
  fs.writeFileSync(path.join(g.home,'.gitconfig'),'[core]\n\tautocrlf = true\n\tsafecrlf = true\n');
  for(const [what,today,prepared,lines,result] of [
    ['CRLF today, LF prepared','one\r\ntwo\r\n','one\n2\n',['-two','+2'],'one\r\n2\r\n'],
    ['CRLF in both','one\r\ntwo\r\n','one\r\n2\r\n',['-two','+2'],'one\r\n2\r\n'],
    ['LF today, CRLF prepared','one\ntwo\n','one\r\n2\r\n',['-two','+2'],'one\n2\n'],
    ['both endings today','one\r\ntwo\nthree\n','one\ntwo\n3\n',['-one<U+000D>','+one','-three','+3'],'one\ntwo\n3\n'],
    ['a new file',null,'one\r\ntwo\n',['+one<U+000D>','+two'],'one\r\ntwo\n'],
    ['a bare CR at the end','one\r\ntwo','one\r\ntwo\r',['-two','+two<U+000D>'],'one\r\ntwo\r'],
    ['a doubled CR','one\r\ntwo\r\n','one\r\ntwo\r\r\n',['-two','+two<U+000D>'],'one\r\ntwo\r\r\n'],
    ['a byte order mark','one\n','\uFEFFone\n',['-one','+<U+FEFF>one'],'\uFEFFone\n'],
    ['blanks at the end of a line','one\ntwo\n','one  \ntwo\t \n \n x y\n',['-one','-two','+one<U+0020><U+0020>','+two<U+0009><U+0020>','+<U+0020>','+ x y'],'one  \ntwo\t \n \n x y\n'],
    ['blanks at the end, CRLF today','one \r\ntwo\r\n','one\ntwo\n',['-one<U+0020>','+one'],'one\r\ntwo\r\n'],
    // control, format, private use, unassigned, line and paragraph separator, ignorable, other spaces, the empty braille cell
    ['hidden characters','one\n','\t é a\u001b[1mb\u0085c\u00add\u202ee\u200bf\ue000g\u0378h\u2028i\u2029j\u3164k\ufe0fl\u00a0m\u2003n\u3000o\u2800p\u{e0041}q\n',
      ['-one','+\t é a<U+001B>[1mb<U+0085>c<U+00AD>d<U+202E>e<U+200B>f<U+E000>g<U+0378>h<U+2028>i<U+2029>j<U+3164>k<U+FE0F>l<U+00A0>m<U+2003>n<U+3000>o<U+2800>p<U+E0041>q'],null],
  ]){
    g.clear();
    if(today===null)fs.unlinkSync(path.join(g.r,'docs/authority/b.md'));else write(g.r,'docs/authority/b.md',today);
    g.prepare('docs/authority/b.md',prepared);
    const {text,code}=look(g);
    assert.deepEqual(shown(text),lines,what);
    approve(g,code);
    assert.equal(read(g.r,'docs/authority/b.md'),result??prepared,what);
  }
  // only the endings differ and today's file has one kind: nothing is left to change
  write(g.r,'docs/authority/b.md','one\r\ntwo\r\n');g.prepare('docs/authority/b.md','one\ntwo\n');
  refused(g,[],/differs from the files of today/);
  g.clear();g.prepare('docs/authority/x\u202e\u00a0y.md','x\n');
  const {text}=look(g);
  assert.match(text,/^## docs\/authority\/x<U\+202E><U\+00A0>y\.md \(new file\)/m);
  assert.match(text,/^Files: docs\/authority\/x<U\+202E><U\+00A0>y\.md$/m);
});

test('apply: two files are written, .proposed is emptied and a .new beside them is removed',t=>{
  const g=start(t),before=bytes(g.r);
  g.prepare('docs/authority/a.md','A\n');g.prepare('docs/authority/deep/er/n.md','new\n');g.prepare('docs/authority/b.md','b\n');
  write(g.r,'docs/authority/a.md.new','x\n');write(g.r,'docs/authority/b.md.new','stays\n');
  write(g.r,'docs/authority/a.md.approve-tmp','left behind by a run that was killed\n');
  if(!WIN)fs.chmodSync(path.join(g.r,'docs/authority/a.md'),0o755);
  const said=approve(g,look(g).code);
  assert.equal(said,'approve-change: changed docs/authority/a.md, docs/authority/deep/er/n.md\n');
  assert.deepEqual(bytes(g.r),{...before,'docs/authority/a.md':'A\n','docs/authority/b.md.new':'stays\n','docs/authority/deep/':'folder','docs/authority/deep/er/':'folder','docs/authority/deep/er/n.md':'new\n'});
  if(!WIN)assert.equal(fs.statSync(path.join(g.r,'docs/authority/a.md')).mode&0o777,0o755);
  // a .new that is itself prepared in the set is written, not removed
  g.prepare('docs/authority/b.md','B\n');g.prepare('docs/authority/b.md.new','written\n');
  const both=look(g);
  assert.doesNotMatch(both.text,/Also removed/);
  approve(g,both.code);
  assert.deepEqual([read(g.r,'docs/authority/b.md'),read(g.r,'docs/authority/b.md.new')],['B\n','written\n']);
  // a change of Codex's folder says what the next Codex session asks
  g.prepare('dot-codex/config.toml','a = 1\n');
  const codex=look(g);
  assert.match(codex.text,/^## \.codex\/config\.toml \(new file\) - guard's own file$/m);
  assert.match(approve(g,codex.code),/^approve-change: changed \.codex\/config\.toml\nCodex asks you to review the hooks in its next session\. The guard does not run there until you trust them\.\n$/);
  assert.equal(read(g.r,'.codex/config.toml'),'a = 1\n');
});

test('apply: a prepared text, a file of today or a set that changed after the look is refused, and so is any other code',t=>{
  const g=start(t),NO=/This code does not fit what is prepared now\. Look again\.\n$/,WORDS=/Type the line without anything after it, or with the code of six letters\.\n$/;
  g.prepare('docs/authority/a.md','A\n');
  const {code}=look(g),other=code==='bbbbbb'?'cccccc':'bbbbbb';
  refused(g,[other],NO,'another code');
  for(const args of [[code,code],[code+'b'],[code.toUpperCase()],['yes'],['--help'],['']])refused(g,args,WORDS,JSON.stringify(args));
  g.prepare('docs/authority/a.md','A \n');refused(g,[code],NO,'the prepared text');g.prepare('docs/authority/a.md','A\n');
  const today=read(g.r,'docs/authority/a.md');
  write(g.r,'docs/authority/a.md',today+'9\n');refused(g,[code],NO,'the file of today');write(g.r,'docs/authority/a.md',today);
  // the .new that would be removed: one that appears, changes or goes away after the look
  const beside='docs/authority/a.md.new';
  write(g.r,beside,'x\n');refused(g,[code],NO,'a .new that appeared');
  const withNew=look(g).code;
  write(g.r,beside,'y\n');refused(g,[withNew],NO,'a .new that changed');
  fs.unlinkSync(path.join(g.r,beside));refused(g,[withNew],NO,'a .new that is gone');
  g.prepare('docs/authority/b.md','B\n');refused(g,[code],NO,'one file more');
  // the same text for another file
  fs.unlinkSync(path.join(g.r,'.proposed/docs/authority/a.md'));write(g.r,'docs/authority/b.md',today);g.prepare('docs/authority/b.md','A\n');
  refused(g,[code],NO,'another file');
  write(g.r,'docs/authority/b.md','b\n');g.clear();
  // the same change in a copy of the project
  fs.cpSync(g.r,path.join(path.dirname(g.r),'copy of é'),{recursive:true});
  const copy=place(path.join(path.dirname(g.r),'copy of é'),g.home);
  copy.prepare('docs/authority/a.md','A\n');
  refused(copy,[code],NO,'another project');
  refused(g,[code],/differs from the files of today/,'nothing prepared');
  g.prepare('docs/authority/a.md','A\n');
  approve(g,code);
  assert.equal(read(g.r,'docs/authority/a.md'),'A\n');
  refused(g,[code],/differs from the files of today/,'the same line again');
});

test('apply: a stop between two renames names what is changed, and the next look shows only the rest',t=>{
  const g=start(t),preload=path.join(path.dirname(g.r),'stop.mjs');
  // the second rename fails as on Windows while another program holds the file
  const fail=at=>fs.writeFileSync(preload,"import fs from 'node:fs';const rename=fs.renameSync;let n=0;fs.renameSync=(...a)=>{if(++n==="+at+")throw Object.assign(Error('held'),{code:'EPERM'});return rename(...a)};");
  const options={node:['--import',pathToFileURL(preload).href]};
  g.prepare('docs/authority/a.md','A\n');g.prepare('docs/authority/b.md','B\n');g.prepare('docs/authority/c.md','C\n');
  const {code}=look(g),before=bytes(g.r);
  fail(1);
  let x=g.go([code],options);
  assert.equal(x.status,1,say(x));
  assert.equal(x.stdout,'approve-change: stopped (EPERM).\nChanged: nothing\nNot changed: docs/authority/a.md, docs/authority/b.md, docs/authority/c.md\nType the first line again to see what is left.\n');
  assert.deepEqual(bytes(g.r),before);
  fail(2);
  x=g.go([code],options);
  assert.equal(x.status,1,say(x));
  assert.equal(x.stdout,'approve-change: stopped (EPERM).\nChanged: docs/authority/a.md\nNot changed: docs/authority/b.md, docs/authority/c.md\nType the first line again to see what is left.\n');
  assert.deepEqual(bytes(g.r),{...before,'docs/authority/a.md':'A\n'});
  const rest=look(g);
  assert.notEqual(rest.code,code);
  assert.match(rest.text,/^Files: docs\/authority\/b\.md, docs\/authority\/c\.md$/m);
  assert.doesNotMatch(rest.text,/a\.md/);
  approve(g,rest.code);
  assert.deepEqual([read(g.r,'docs/authority/b.md'),read(g.r,'docs/authority/c.md'),fs.existsSync(path.join(g.r,'.proposed'))],['B\n','C\n',false]);
});

test('apply: a changed guard that does not load or fails its own test is put back with the whole set',t=>{
  const g=start(t),file='.claude/hooks/guard-bash.mjs',source=read(g.r,file),nl=source.includes('\r\n')?'\r\n':'\n';
  if(!WIN)fs.chmodSync(path.join(g.r,file),0o755);
  write(g.r,'docs/authority/a.md.new','stays\n');
  g.prepare('docs/authority/a.md','A\n');g.prepare('docs/authority/n.md','new\n');g.prepare('dot-claude/hooks/new.mjs','let x;\n');
  const BACK='approve-change: nothing was changed. After the change the guard did not pass its own test, so the old files were put back. The change may be the reason, or the guard may have failed before. What was prepared is still in .proposed. If the change is right, make it in the default mode (Codex: by hand, with the clients closed).\n';
  for(const [what,text] of [
    ['an import of a file that is not there',source.replace(/^import /m,"import './not-there.mjs';"+nl+'import ')],
    ['a rule that is gone',source.replace("const COMMIT_LIKE = new Set(['commit', ","const COMMIT_LIKE = new Set([")],
    ['a guard that ends at once and says nothing',source.replace(/^import /m,'process.exit(0);'+nl+'import ')],
  ]){
    assert.notEqual(text,source,what);
    g.prepare('dot-claude/hooks/guard-bash.mjs',text);
    const {code}=look(g),before=bytes(g.r),x=g.go([code]);
    assert.deepEqual([x.status,x.stdout,x.stderr],[1,BACK,''],what);
    assert.deepEqual(bytes(g.r),before,what);
    if(!WIN)assert.equal(fs.statSync(path.join(g.r,file)).mode&0o777,0o755,what);
    assert.equal(look(g).code,code,what+': the same can be looked at again');
  }
  // a guard that fails its own test already today: a change of another hook ends the same way, and the text says so
  const today=read(g.r,file);
  write(g.r,file,source.replace("const COMMIT_LIKE = new Set(['commit', ","const COMMIT_LIKE = new Set(["));
  fs.unlinkSync(path.join(g.r,'.proposed/dot-claude/hooks/guard-bash.mjs'));
  assert.equal(g.go([look(g).code]).stdout,BACK);
  write(g.r,file,today);g.prepare('dot-claude/hooks/guard-bash.mjs',source.replace(/^import /m,'process.exit(0);'+nl+'import '));
  // the put-back itself is held up: the text says what still stands changed. Four renames make the set, the sixth puts back a.md
  const preload=path.join(path.dirname(g.r),'held.mjs'),{code}=look(g),before=bytes(g.r);
  fs.writeFileSync(preload,"import fs from 'node:fs';const rename=fs.renameSync;let n=0;fs.renameSync=(...a)=>{if(++n===6)throw Object.assign(Error('held'),{code:'EPERM'});return rename(...a)};");
  const x=g.go([code],{node:['--import',pathToFileURL(preload).href]});
  assert.deepEqual([x.status,x.stdout],[1,'approve-change: stopped (EPERM).\nChanged: docs/authority/a.md, docs/authority/n.md\nNot changed: .claude/hooks/guard-bash.mjs, .claude/hooks/new.mjs\nType the first line again to see what is left.\n']);
  assert.deepEqual(bytes(g.r),{...before,'docs/authority/a.md':'A\n','docs/authority/n.md':'new\n'});
  g.prepare('docs/authority/a.md','A2\n');g.prepare('docs/authority/n.md','new2\n');
  // control: a guard that works is written with the rest of the set
  g.prepare('dot-claude/hooks/guard-bash.mjs',source+'// one more line'+nl);
  assert.equal(approve(g,look(g).code),'approve-change: changed .claude/hooks/guard-bash.mjs, .claude/hooks/new.mjs, docs/authority/a.md, docs/authority/n.md\n');
  assert.equal(read(g.r,file),source+'// one more line'+nl);
});

test('apply: a worktree, a kept folder, broken settings, a path with a space and é, and the printed line run by a shell',t=>{
  const g=start(t),dir=path.dirname(g.r),settings=read(g.r,'.claude/settings.json');
  git(g.r,'config','core.autocrlf','false');
  git(g.r,'add','--','.claude','docs');git(g.r,'commit','-qm','kit');
  // the folder the authority docs were kept in counts only through the project's settings, never through the environment
  g.prepare('docs/my rules é/k.md','k\n');
  refused(g,[],/k\.md: it is not a protected file/,'not kept',{more:{ENG_AUTHORITY_DIR:'docs/my rules é'}});
  write(g.r,'.claude/settings.json',JSON.stringify({env:{ENG_AUTHORITY_DIR:'docs/my rules é'}}));
  approve(g,look(g).code);
  assert.equal(read(g.r,'docs/my rules é/k.md'),'k\n');
  // settings that do not parse do not stop their own repair
  write(g.r,'.claude/settings.json','{"env":');
  g.prepare('dot-claude/settings.json',settings);
  approve(g,look(g).code);
  assert.equal(read(g.r,'.claude/settings.json').replaceAll('\r\n','\n'),settings.replaceAll('\r\n','\n'));
  // the shells the clients run a typed line with; Git Bash lies beside git
  const shells=WIN?[[path.resolve(ok(run(g.r,'git',['--exec-path'])).trim(),'../../../bin/bash.exe'),'-c'],['powershell.exe','-NoProfile','-Command']]:[['bash','-c'],['sh','-c']];
  const typed=(shell,line)=>run(dir,shell[0],[...shell.slice(1),line.slice(2)],undefined,g.env);
  let n=0;
  for(const name of ["it's é",'a$b `c','plain','wéird & (co)','50% ~x']){
    const at=path.join(dir,name);
    git(g.r,'worktree','add','-q','-b','w'+(++n),at);
    const tree=place(at,g.home),shell=shells[n%2];
    write(at,'docs/authority/a.md','today\n');tree.prepare('docs/authority/a.md',name+'\n');g.prepare('docs/authority/a.md',name+'\n');
    const x=tree.go(),line=x.stdout.trimEnd().split('\n').at(-1);
    assert.match(line,name==='plain'?/^! node [^"' ]+ \w{6}$/:name.includes('$')?/^! node '[^']+' \w{6}$/:/^! node "[^"]+" \w{6}$/);
    const main=read(g.r,'docs/authority/a.md'),done=typed(shell,line);
    assert.equal(done.status,0,shell[0]+' '+line+' '+say(done));
    assert.deepEqual([read(at,'docs/authority/a.md'),read(g.r,'docs/authority/a.md')],[name+'\n',main],'only the worktree is changed');
  }
  // the main copy under this name has a space and é; its line works in both shells
  for(const shell of shells){
    g.clear();write(g.r,'docs/authority/a.md','today\n');g.prepare('docs/authority/a.md',shell[0]+'\n');
    // PowerShell may write the é of its output in another code page, so the second line is taken from the script itself
    assert.match(ok(typed(shell,g.line)),/nothing is changed yet/);
    ok(typed(shell,g.line+' '+look(g).code));
    assert.equal(read(g.r,'docs/authority/a.md'),shell[0]+'\n');
  }
  const odd=path.join(dir,"it's $5");
  git(g.r,'worktree','add','-q','-b','odd',odd);
  const last=place(odd,g.home);
  last.prepare('docs/authority/a.md','A\n');
  refused(last,[],/holds signs that no typed line can carry/,'a name with both');
});

const RULE=/only the owner starts approve-change\.mjs, with a line they type after "!"\. Give them that line \(change-control §4\)\. To read the script, use cat\./;
test('guard: the script and the typed line are refused to the AI in both shells and both clients; reading, committing and testing pass',t=>{
  const r=active(t),home=path.join(path.dirname(r),'home'),ctx=guard.realCtx(r,r),S='.claude/hooks/approve-change.mjs';
  fs.mkdirSync(home);
  git(r,'checkout','-qb','plan/001_x');
  const both=['node '+S,'node '+S+' bcdfgh','node "C:/my shop/'+S+'" bcdfgh','node ./'+S.toUpperCase(),'cd .claude/hooks; node approve-change.mjs','node --no-warnings --require ./x.cjs '+S,
    'node --import ./'+S+' x.mjs','node --test '+S,'node.exe '+S,"tmux send-keys -t x '! node C:/shop/"+S+" bcdfgh' Enter","tmux send-keys -t x '! node C:/shop/"+S+"' Enter","tmux send-keys -t x '"+S+" bcdfgh' Enter",
    "claude -p '! node "+S+"'",'node send.mjs "! node '+S+' bcdfgh"','node -e "import(\'./'+S+'\')"','bash -c "node '+S+'"','./'+S];
  const bash=['timeout 5 node '+S,'X=1 node '+S,'S='+S+'; node "$S" bcdfgh','echo $(node '+S+')','/usr/bin/node '+S,"printf '! node "+S+"\\n' > /tmp/pipe",
    'export F='+S+'; node "$F" bcdfgh','for f in '+S+'; do node $f bcdfgh; done','node .claude/hooks/approve*.mjs bcdfgh','find .claude/hooks -name approve-change.mjs -exec node {} bcdfgh \\;','nodejs '+S,'node --disable-warning X '+S];
  const ps=['& "C:\\Program Files\\nodejs\\node.exe" C:\\shop\\.claude\\hooks\\approve-change.mjs','node .claude\\hooks\\approve-change.mjs bcdfgh','$x = node '+S,'Start-Process node -ArgumentList "'+S+'"','$s = "'+S+'"; node $s',
    'node (Resolve-Path '+S+') bcdfgh','$f = Join-Path .claude/hooks approve-change.mjs; node $f bcdfgh','$env:F="'+S+'"; node $env:F bcdfgh'];
  for(const [list,modes] of [[both,['bash','powershell']],[bash,['bash']],[ps,['powershell']]])for(const command of list)for(const mode of modes){
    const x=guard.decide(command,ctx,{mode});
    assert.equal(x.block,true,'not refused in '+mode+': '+command);
    assert.match(x.reason,RULE,mode+': '+command);
  }
  const free=['cat '+S,'grep -rn approve-change.mjs docs','rg "node '+S+'" docs','git diff --no-index a '+S,'diff a.mjs '+S,'sha256sum '+S,'node --test tests/approve-change.test.mjs','node --check '+S,'node scripts/eng/drift-check.mjs '+S,
    'git add '+S,'git commit -m "TYP-003: approve-change.mjs shows the change"','git commit -m "The owner types: ! node '+S+' bcdfgh"','node -v; cat '+S,"node -e \"console.log(require('fs').readFileSync('"+S+"','utf8').length)\"",'echo approve-change.mjs'];
  for(const command of free)for(const mode of ['bash','powershell'])assert.equal(guard.decide(command,ctx,{mode}).block,false,'refused in '+mode+': '+command);
  assert.equal(guard.decide("cat > docs/x.md <<'E'\n! node "+S+' bcdfgh\nE',ctx,{mode:'bash'}).block,false,'a text that names the line');
  // the installed hooks of both clients, in a mode that shows no question
  const claude=(tool_name,command)=>run(r,process.execPath,['.claude/hooks/guard-bash.mjs'],JSON.stringify({hook_event_name:'PreToolUse',permission_mode:'bypassPermissions',cwd:r,tool_name,tool_input:{command}}),{CLAUDE_PROJECT_DIR:r,HOME:home,USERPROFILE:home,ENG_AUTHORITY_DIR:''});
  const codex=(tool_name,command)=>hook(r,'guard',{hook_event_name:'PreToolUse',cwd:r,tool_name,tool_input:{command}});
  for(const call of [claude,codex])for(const tool of ['Bash','PowerShell']){
    for(const command of [both[1],both[9]]){
      const x=call(tool,command);
      assert.deepEqual([x.status,x.stdout],[2,''],command+say(x));
      assert.match(x.stderr,RULE);
      assert.equal(x.stderr.trimEnd().split('\n').length,1);
    }
    for(const command of ['cat '+S,'node --test tests/approve-change.test.mjs','git add '+S])ok(call(tool,command));
  }
});
