// The drift check's search for leaked keys and its option --only (docs/plans/009_step_checks.md §4.9, the source of
// every expected answer). Every sample key is put together here at run time, so that neither GitHub nor the check
// itself finds one in this repository. One run of the check reads many files, one sample each.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {kit,read,write,ok,git,node,project,commitTree} from './helpers.mjs';

const script=path.join(kit,'root/scripts/eng/drift-check.mjs'), LIST='scripts/eng/allowed_keys.json';
const check=(r,...args)=>{const res=node(r,script,'--root',r,'--only','leaked-keys',...args);return {...res,lines:res.stdout.split(/\r?\n/).filter(Boolean)}};
const print=key=>createHash('sha256').update(key.replace(/\s/g,'')).digest('hex').slice(0,16);
// n characters that look random and are the same in every run.
const mixed='aB3dE5gH7jK9mN1pQ2sT4vW6yZ8bC0fJxLrUqA';
const chars=(n,from=mixed,step=7)=>Array.from({length:n},(_,i)=>from[(i*step+3)%from.length]).join('');
const small=n=>chars(n,'0123456789abcdef',5), upper=n=>chars(n,'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',5);
const pem=(kind='')=>'-----BEGIN '+kind+'PRIVATE '+'KEY-----', end=(kind='')=>'-----'+'END '+kind+'PRIVATE '+'KEY-----';
const body=chars(64)+'\n'+chars(64,mixed,11)+'\n'+chars(30);
// The first 52 characters are the same in every OpenSSH key without a passphrase.
const openssh=tail=>pem('OPENSSH ')+'\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAAB'+'AAAA'+tail+'\n'+chars(70)+'\n';
const github='gh'+'p_'+chars(36);
const samples={
  github:[github,'gh'+'o_'+chars(36),'gh'+'u_'+chars(36),'gh'+'s_'+chars(36),'gh'+'r_'+chars(36),'gh'+'s_12345_ey'+'J'+chars(60),'github'+'_pat_'+chars(22)+'_'+chars(59)],
  aws:['AK'+'IA'+upper(16),'AS'+'IA'+upper(16)],
  stripe:['sk'+'_live_'+chars(24),'rk'+'_live_'+chars(24),'sk'+'_org_live_'+chars(24)],
  // The last one is an old kind with small letters and digits only.
  slack:['xo'+'xb-123456789012-1234567890123-'+chars(24),'xo'+'xe-1-'+chars(40),'xo'+'xe.xo'+'xp-1-'+chars(40),'xa'+'pp-1-A012345678-1234567890123-'+small(64),'xo'+'xe.xa'+'pp-1-'+chars(40),'xw'+'fp-1-'+chars(30),'xo'+'xp-123456789012-123456789012-123456789012-'+small(32)],
  google:['AI'+'za'+chars(35)],
  npm:['np'+'m_'+chars(36)],
  openai:['sk-'+'proj-'+chars(48),'sk-'+'svcacct-'+chars(48),'sk-'+'admin-'+chars(48),'sk-'+chars(20)+'T3Blb'+'kFJ'+chars(20)],
  anthropic:['sk-'+'ant-api03-'+chars(90)],
  'private-key':[pem()+'\n'+body+'\n',pem('RSA ')+'\nProc-Type: 4,ENCRYPTED\n\n'+body+'\n',openssh(chars(10)),pem('PGP ').replace('KEY-----','KEY BLOCK-----')+'\n\n'+body+'\n'],
};
const advice={google:'If it is a web key made to be public (Firebase), restrict it and list it as allowed; otherwise revoke it first',
  'private-key':'If it is a certificate made only for tests, list it as allowed; otherwise revoke it first'};
const hit=(file,line,kind,key,blob)=>'    FAIL '+file+':'+line+' looks like a '+kind+' key (starts "'+key.slice(0,4)+'", fingerprint '+print(key)
  +(blob?', in an earlier commit of this branch, blob '+blob.slice(0,10):'')+'). '+(advice[kind]??'Revoke it first, then remove it')+': drift-check skill, section 6';
const settings={'.claude/settings.json':'{"env":{"ENG_DEFAULT_BRANCH":"trunk"}}\n'};
// A repository whose default branch is `trunk`, with these files committed on a branch.
function repo(t,files={},before={}){
  const r=project(t), b=commitTree(r,{...settings,...before});
  git(r,'update-ref','refs/heads/trunk',b);
  const go=(files,...parents)=>{const c=commitTree(r,{...settings,...files},...parents);git(r,'checkout','-q','-f','--detach',c);return c};
  const c=go({...before,...files},b);
  return {r,b,c,go};
}
const says=(res,status,level,...lines)=>{
  const sum={PASS:0,WARN:0,FAIL:0,[level]:1};
  assert.deepEqual([...res.lines].sort(),[level+' leaked-keys',...lines,'drift-check: PASS '+sum.PASS+' / WARN '+sum.WARN+' / FAIL '+sum.FAIL].sort());
  assert.equal(res.status,status,res.stderr);
};

test('keys: each kind is found and named without the key, whatever stands before or behind it',t=>{
  const files={}, want=[];
  const add=(kind,key,text,line,found=key)=>{const f='f'+Object.keys(files).length+'.txt';files[f]=text;want.push(hit(f,line,kind,found));};
  for(const [kind,keys] of Object.entries(samples))for(const key of keys){
    const whole=kind==='private-key'?key+end():key;
    add(kind,key,'first line\n\nkey = "'+whole+'"\n',3);
    add(kind,key,whole+'==========',1);
    add(kind,key,whole+'/example/your.git',1);
    // A ruled line of "-" is read as part of the key: the characters are allowed in one.
    add(kind,key,whole+'----------\n',1,kind==='private-key'?key:key+'----------');
  }
  for(const before of ['\\n','\\r','\\t','\\0','\\x3d','\\u003D','%3D','%20','\u001b[32m','\\033[0m','\u001b[38;2;255;100;200;001m','TOKEN_','é','.','a'+'sk-'+'proj-'+chars(20)+' ','sk-'+'proj-'+'x'.repeat(24)+' ','a'+'sk-'+'proj-'])add('github',github,'x'.repeat(30)+' '+before+github+'\n',1);
  // The digits are missing by chance: that is no name.
  add('openai','sk-'+'proj-'+chars(48).replace(/\d/g,'k'),'sk-'+'proj-'+chars(48).replace(/\d/g,'k'),1);
  // In a JSON text the line breaks of a private key are escapes too.
  const escaped=(pem()+'\n'+body+'\n').replaceAll('\n','\\n');
  add('private-key',escaped,'{"a":"x\\n'+escaped+end()+'"}',1);
  // Program text between the lines of a key belongs to it as well.
  const joined=(pem()+'\n'+body+'\n').replaceAll('\n','\\n" +\n"');
  add('private-key',joined,'"'+joined+end()+'"',1);
  // Without its last line the key text decides.
  add('private-key',pem()+'\n'+chars(64)+'\n'+chars(64,mixed,11),pem()+'\n'+chars(64)+'\n'+chars(64,mixed,11)+'\n\n(cut off here)\n',1);
  // The END line of the next block is not this key's, and a key without an end near by is cut.
  const cut=pem()+'\n'+chars(64)+'\n'+chars(64,mixed,11)+'\n', long=pem()+' '+chars(25000), tail=github+chars(3000);
  add('private-key',cut,cut+'-----BEGIN '+'CERTIFICATE-----\n'+chars(64)+'\n-----END '+'CERTIFICATE-----\n',1);
  add('private-key',long,long+'\n'+end(),1,long.slice(0,20000));
  add('github',tail,tail,1,tail.slice(0,40+2000));
  const {r}=repo(t,files), res=check(r);
  says(res,1,'FAIL',...want);
  for(const key of [...Object.values(samples).flat()])assert.ok(!res.stdout.includes(key.slice(key.startsWith('-')?40:4,60).trim().slice(0,8)),'the output holds a part of a key');
});
test('keys: near misses and placeholders of each kind pass',t=>{
  const x=(n,c='x')=>c.repeat(n);
  const texts=['a'+github,'\u001b['+'1'.repeat(21)+'m'+github,'9'+samples.openai[0],'gh'+'p_'+chars(35),'gh'+'x_'+chars(36),'gh'+'p_'+x(36),'gh'+'p_ABCDEFGHIJKLMNOPQRSTUVWXYZ'+'abcdefghijklmnopqrstuvwxyz','gh'+'p_'+small(36),'gh'+'p_'+upper(36),
    'gh'+'p_'+chars(15)+'Example'+chars(14),'gh'+'p_'+chars(12)+'PLACEHOLDER'+chars(13),
    'AK'+'IAIOSFODNN7EXAMPLE','AK'+'IA'+x(16,'X'),'AK'+'IA'+upper(15),'AK'+'IA'+upper(17),'ak'+'ia'+upper(16),
    'sk'+'_test_'+chars(24),'pk'+'_live_'+chars(24),'sk'+'_live_'+x(20),'sk'+'_live_YourStripeSecretKeyHere','sk'+'_live_'+chars(15),
    'xo'+'xb-1234567890-your-bot-token-here','xo'+'xb-1234567890-your_bot_token_here','xo'+'xb-123456789012-123456789012-'+x(24),'xo'+'xb-123456789012-123456789012-short','xo'+'xb-123456789012-123456789012-short-----------------','xo'+'xb-not-a-number-'+chars(24),
    'AI'+'za'+x(35,'X'),'AI'+'za'+chars(34),'np'+'m_'+x(36),'np'+'m_'+chars(35),'np'+'m_config_registry_and_a_long_name_of_a_setting',
    'sk-'+'proj-your-openai-api-key-here','sk-'+'proj-YourOpenAIApiKeyGoesHere','sk-'+'proj-'+x(24),'sk-'+'proj-'+chars(19),'ta'+'sk-'+'proj-'+chars(30),
    'sk-'+'ant-api03-your-api-key-here','sk-'+'ant-api03-YOUR_API_KEY_HERE','sk-'+'ant-'+x(20),'sk-'+'ant-'+chars(19),
    pem()+'\n'+x(64)+'\n'+end(),pem()+'\\n'+x(64)+'\\n'+end(),pem()+'\n.....\n'+end(),pem()+'\n...\n'+end()+'\n-----BEGIN '+'CERTIFICATE-----\n'+chars(64)+'\n-----END '+'CERTIFICATE-----',pem()+end()+' '+small(64),pem(),pem().replace('PRIVATE','PUBLIC')+'\n'+body,pem()+'\n'+'short lines\n'.repeat(20)+body,
    // Keys people invent for a test, and names in a style sheet or a text file.
    'gh'+'p_'+chars(12)+'Fake'+chars(20),'sk'+'_live_ReplaceMe'+chars(16),'np'+'m_'+chars(10)+'DUMMY'+chars(21),'sk-'+'ant-api03-FakeKeyForUnitTests1',
    'AK'+'IA0123456789ABCDEF','AK'+'IA1234567890ABCDEF','AK'+'IAABCDABCDEFGH2345','.sk-'+'admin-dashboardHeaderContainer { }',
    "if (s.includes('"+pem()+"')) {\nimport x from './"+'some/long/path/'.repeat(4)+"';",'const a = "'+pem()+'";\nconst b = "'+chars(64)+'";'];
  const {r}=repo(t,Object.fromEntries(texts.map((v,i)=>['f'+i+'.txt',v+'\n'])));
  says(check(r),0,'PASS');
});
test('keys: UTF-16, Windows line endings and binary files are read, links are not, missing files are counted',t=>{
  const wide=Buffer.from('\ufeffone\r\ntwo '+github+'\r\n','utf16le'), text='one\r\n\r\n'+github+'\r\n';
  const rsa=samples['private-key'][0];
  const {r}=repo(t,{'le.txt':wide,'be.txt':Buffer.from(wide).swap16(),'crlf.txt':text,'crlf.pem':(rsa+end()).replaceAll('\n','\r\n'),
    'é b.bin':Buffer.concat([Buffer.from([0,1,2,255,0]),Buffer.from(github),Buffer.from([0,254])]),'gone.txt':'x\n','away.txt':github});
  fs.unlinkSync(path.join(r,'gone.txt'));
  // A link is not followed: what it leads to is not in the repository.
  write(path.dirname(r),'outside.txt',samples.npm[0]);
  let link=true;
  try{fs.symlinkSync(path.join(path.dirname(r),'outside.txt'),path.join(r,'link.txt'),'file')}catch(e){if(e.code!=='EPERM')throw e;link=false;console.log('NOT RUN: a link to a file ('+e.code+')')}
  if(link)git(r,'add','link.txt');
  write(r,'untracked.txt',samples.npm[0]);
  // A file over 100 MB is not read; git holds another text for it here.
  for(const [name,size] of [['big.bin',100_000_001],['fits.bin',100_000_000]]){
    write(r,name,github);fs.truncateSync(path.join(r,name),size);
    git(r,'update-index','--add','--cacheinfo','100644,'+git(r,'rev-parse','HEAD:gone.txt')+','+name);
  }
  says(check(r),1,'FAIL',hit('le.txt',2,'github',github),hit('be.txt',2,'github',github),hit('crlf.txt',3,'github',github),hit('crlf.pem',1,'private-key',rsa),
    hit('é b.bin',1,'github',github),hit('away.txt',1,'github',github),hit('fits.bin',1,'github',github),'    WARN 1 tracked file(s) are not in the working folder (deleted, or a sparse checkout) and were not checked');
  // A folder whose place a file took holds no tracked file any more. One that cannot be read is named, and the others
  // are still checked. The stand-in refuses to read it: a test that runs as root can read everything.
  const s=repo(t,{'d/x.txt':'x\n','a.txt':'a\n','locked.txt':'x\n','z.txt':github}).r, stop=path.join(path.dirname(s),'locked.cjs');
  fs.rmSync(path.join(s,'d'),{recursive:true});
  write(s,'d','a file now\n');
  write(path.dirname(s),'locked.cjs',"const fs=require('node:fs'),read=fs.readFileSync;fs.readFileSync=(p,...a)=>{if(String(p).endsWith('locked.txt'))throw Object.assign(Error('EACCES: '+p),{code:'EACCES'});return read(p,...a)};\n");
  const missing='    WARN 1 tracked file(s) are not in the working folder (deleted, or a sparse checkout) and were not checked';
  says(check(s),1,'FAIL',hit('z.txt',1,'github',github),missing);
  const res=node(s,'--require',stop,script,'--root',s,'--only','leaked-keys');
  says({...res,lines:res.stdout.split(/\r?\n/).filter(Boolean)},1,'FAIL','    FAIL locked.txt could not be read (EACCES)',hit('z.txt',1,'github',github),missing);
});
test('keys: a key in an earlier commit of the branch fails, one the default branch had does not',t=>{
  const old='gh'+'o_'+chars(36), merged='gh'+'u_'+chars(36), gone='gh'+'r_'+chars(36);
  const r=project(t), first=commitTree(r,{...settings,'old.txt':old}), base=commitTree(r,{...settings,'a.txt':'a\n'},first);
  git(r,'update-ref','refs/heads/trunk',base);
  const at=files=>({...settings,'a.txt':'a\n',...files});
  const one=commitTree(r,at({'b.txt':'\n'+gone}),base), two=commitTree(r,at({'b.txt':'clean\n'}),one);
  const side=commitTree(r,at({'c.txt':'c\n'}),base), merge=commitTree(r,at({'b.txt':'clean\n','c.txt':merged}),two,side), last=commitTree(r,at({'b.txt':'clean\n','c.txt':'c\n','d.txt':github}),merge);
  const blob=(c,f)=>git(r,'rev-parse',c+':'+f);
  git(r,'checkout','-q','-f','--detach',last);
  const later=[hit('b.txt',2,'github',gone,blob(one,'b.txt')),hit('c.txt',1,'github',merged,blob(merge,'c.txt'))];
  says(check(r),1,'FAIL',...later,hit('d.txt',1,'github',github));
  // An earlier commit that git cannot read is no pass.
  const id=blob(one,'b.txt'), file=path.join(r,'.git/objects',id.slice(0,2),id.slice(2));
  fs.renameSync(file,file+'.x');
  says(check(r),1,'FAIL','    FAIL the check crashed: git could not read the earlier commits of this branch');
  fs.renameSync(file+'.x',file);
  // More than one portion of 50 MB: what comes after the first is read too.
  const big=Buffer.alloc(50_000_001,10);
  big.write(gone,0);
  const all=commitTree(r,at({'a.bin':big,'b.txt':merged}),base);
  git(r,'checkout','-q','-f','--detach',commitTree(r,at({}),all));
  says(check(r),1,'FAIL',hit('a.bin',1,'github',gone,blob(all,'a.bin')),hit('b.txt',1,'github',merged,blob(all,'b.txt')));
  // origin's copy of the default branch comes first; there the branch is merged already.
  git(r,'update-ref','refs/remotes/origin/trunk',last);
  git(r,'checkout','-q','-f','--detach',commitTree(r,at({}),last));
  says(check(r),0,'PASS');
});
test('keys: an entry of the list allows one text in one file, and warns until the default branch has it',t=>{
  const a=openssh(chars(10)), b=openssh(small(10));
  assert.equal(a.slice(0,90),b.slice(0,90));
  const entry=(file,kind,key,more={})=>({file,kind,fingerprint:print(key),reason:'made for a test',words:'yes, allow it',on:'2026-12-28',...more});
  const list=(...e)=>JSON.stringify(e,null,1), mine=entry('t/a.pem','private-key',a);
  const warn=(f,kind)=>'    WARN '+LIST+' has a new entry for '+f+' ('+kind+', "made for a test", 2026-12-28). Compare the words with what the owner wrote: "yes, allow it"';
  const {r,b:base,c,go}=repo(t,{'t/a.pem':a+end(),[LIST]:list(mine)});
  says(check(r),0,'WARN',warn('t/a.pem','private-key'));
  go({'t/a.pem':b+end(),'t/b.pem':a+end(),[LIST]:list(mine)},base);
  says(check(r),1,'FAIL',hit('t/a.pem',1,'private-key',b),hit('t/b.pem',1,'private-key',a),warn('t/a.pem','private-key'));
  go({'t/a.pem':a+end(),[LIST]:list({...mine,kind:'github'})},base);
  says(check(r),1,'FAIL',hit('t/a.pem',1,'private-key',a),warn('t/a.pem','github'));
  // Windows PowerShell writes a mark before the first character.
  go({'t/a.pem':a+end(),[LIST]:'\ufeff'+list(mine)},base);
  says(check(r),0,'WARN',warn('t/a.pem','private-key'));
  // On the default branch the entry is known; a changed one is new.
  git(r,'update-ref','refs/heads/trunk',c);
  go({'t/a.pem':a+end(),[LIST]:list(mine)},c);
  says(check(r),0,'PASS');
  go({'t/a.pem':a+end(),[LIST]:list({...mine,reason:'made for a test '})},c);
  assert.equal(check(r).lines[0],'WARN leaked-keys');
  go({'t/a.pem':a+end(),[LIST]:list(mine)},c);
  git(r,'update-ref','-d','refs/heads/trunk');
  says(check(r),0,'WARN',warn('t/a.pem','private-key'),'    WARN trunk could not be read here (no such branch, or a shallow clone), so only today\'s files were checked, not the earlier commits of this branch');
  // In a project that is a folder of a bigger repository the default branch's list is found too.
  const sub=commitTree(r,{'app/.claude/settings.json':settings['.claude/settings.json'],'app/t/a.pem':a+end(),['app/'+LIST]:list(mine)});
  git(r,'update-ref','refs/heads/trunk',sub);
  git(r,'checkout','-q','-f','--detach',sub);
  says(check(path.join(r,'app')),0,'PASS');
  // A revoked key in an earlier commit is allowed the same way.
  git(r,'update-ref','refs/heads/trunk',base);
  const leaked=commitTree(r,{...settings,'k.txt':github},base);
  go({[LIST]:list(entry('k.txt','github',github))},leaked);
  says(check(r),0,'WARN',warn('k.txt','github'));
  // A list with a fault stops the check, and its text is not repeated.
  const bad=(text,why)=>{write(r,LIST,text);says(check(r),1,'FAIL','    FAIL '+LIST+' '+why,hit('k.txt',1,'github',github,git(r,'rev-parse',leaked+':k.txt')))};
  bad('["half a secret','is not valid JSON');
  bad('{}','must be a list');
  bad(list(entry('k.txt','github',github,{words:' '})),'entry 1 needs a text in "words"');
  bad(list(entry('k.txt','github',github,{on:undefined})),'entry 1 needs a text in "on"');
  bad('[null]','entry 1 needs a text in "file"');
});
test('keys: twenty hits of a file are printed, and text from outside cannot start a log line',t=>{
  const many=Array.from({length:23},(_,i)=>i%2?github:samples.google[0]);
  const e={file:'x\n::error::f',kind:'github',fingerprint:'0',reason:'r\u001b[31m',words:'yes\n::error::w',on:'2026-12-28'};
  const {r}=repo(t,{'many.txt':many.join('\n'),'one.pem':samples['private-key'][0],[LIST]:JSON.stringify([e])});
  const res=check(r);
  says(res,1,'FAIL',...many.slice(0,20).map((k,i)=>hit('many.txt',i+1,i%2?'github':'google',k)),'    FAIL many.txt: 3 more',hit('one.pem',1,'private-key',samples['private-key'][0]),
    '    WARN '+LIST+' has a new entry for x\\n::error::f (github, "r\\u001b[31m", 2026-12-28). Compare the words with what the owner wrote: "yes\\n::error::w"');
  assert.ok(!/^\s*::/m.test(res.stdout));
});
test('keys: no default branch is a warning, no commit yet is none, and no repository fails',t=>{
  const r=project(t), only='    WARN main could not be read here (no such branch, or a shallow clone), so only today\'s files were checked, not the earlier commits of this branch';
  write(r,'a.txt','a\n');git(r,'add','a.txt');
  says(check(r),0,'PASS');
  write(r,'b.txt',github);git(r,'add','b.txt');
  says(check(r),1,'FAIL',hit('b.txt',1,'github',github));
  git(r,'rm','-q','--cached','b.txt');git(r,'commit','-qm','one');
  says(check(r),0,'WARN',only);
  git(r,'branch','main');
  says(check(r),0,'PASS');
  // A name that is no branch is never read as an option or as another commit.
  write(r,'.claude/settings.json','{"env":{"ENG_DEFAULT_BRANCH":"{{DEFAULT_BRANCH}}"}}');
  says(check(r),0,'PASS');
  const none=project(t,false);
  write(none,'a.txt',github);
  says(check(none),1,'FAIL','    FAIL git cannot list the files here (no git repository, or git is missing): nothing was checked');
});
test('keys: --only runs one check, says when it does not apply and refuses an unknown name',t=>{
  const {r}=repo(t,{'docs/plans/README.md':'x\n'}), only=(...a)=>node(r,script,'--root',r,'--only',...a);
  const lint=only('plan-lint');
  assert.deepEqual([lint.status,lint.stdout.trim().split(/\r?\n/)],[0,['PASS plan-lint','drift-check: PASS 1 / WARN 0 / FAIL 0']]);
  const away=only('kit-files');
  assert.deepEqual([away.status,away.stdout.trim()],[0,'kit-files does not apply']);
  for(const [args,why] of [[['no-such'],/unknown check "no-such"/],[[],/Usage/]]){
    const res=only(...args);
    assert.deepEqual([res.status,res.stdout],[2,'']);
    assert.match(res.stderr,why);
  }
  const all=node(r,script,'--root',r).stdout.split(/\r?\n/).filter(l=>/^\w+ [\w-]+$/.test(l));
  assert.ok(all.length>5&&all.includes('PASS leaked-keys'),all.join());
});
test('keys: the kit holds none, and its own workflow looks on every event',()=>{
  const res=check(kit);
  assert.equal(res.status,0,res.stdout+res.stderr);
  assert.match(res.lines[0],/^(?:PASS|WARN) leaked-keys$/);
  const lines=read(kit,'.github/workflows/ci.yml').replaceAll('\r\n','\n').split('\n'), from=lines.indexOf('  quick:');
  const job=lines.slice(from,lines.findIndex((l,i)=>i>from&&/^  \S/.test(l)));
  assert.equal(job.filter(l=>l.trim()==='node root/scripts/eng/drift-check.mjs --root . --only leaked-keys').length,1);
  assert.ok(job.some(l=>/^          fetch-depth: 0\b/.test(l)));
  assert.ok(!job.some(l=>/^\s+(?:- )?(?:if|continue-on-error):/.test(l)));
});
