// Trial only: the Claude Code part on the CI runners, with the public package and a local scripted endpoint.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const base=path.join(process.env.RUNNER_TEMP,'claude-cli','node_modules','@anthropic-ai'),found=fs.readdirSync(base,{recursive:true}).filter(p=>/^claude(\.exe)?$/.test(path.basename(p))&&/claude-code-(win32|linux)-x64[\\/]/.test(p)&&fs.statSync(path.join(base,p)).size>1e6);
process.env.CLAUDE_BIN=path.join(base,found[0]);console.log('binary: '+found[0]);
const {make,endpoint,print,show,bash,bin}=await import('./lib.mjs');
const X='docs/authority/x.md',G='.claude/hooks/x',I='/approve-inject '+X,C='/approve-change '+X;
for(const x of [C,I]){const s=make(),e=await endpoint({}),r=await print(s,e.url,[x]);if(r.code)console.log(r.err.slice(0,600));show('claude -p '+x,s);e.close()}
{const s=make(),e=await endpoint({main:[{id:'k1',name:'Skill',input:{skill:'approve-inject',args:X}},{id:'k2',name:'Skill',input:{skill:'open-inject',args:X}}],byPrompt:true});await print(s,e.url,['--permission-mode','bypassPermissions'],['go']);show('Claude calls the skills itself',s);console.log('  k1: '+(e.results.get('k1')??'').slice(0,160));e.close()}
{ // the marker and the binding, from inside a session, and the apply design
 const s=make(),store=path.join(s.b,'store');fs.mkdirSync(store);fs.copyFileSync(path.join(import.meta.dirname,'proto.mjs'),path.join(s.b,'proto.mjs'));
 const set=path.join(s.root,'.claude/settings.json'),j=JSON.parse(fs.readFileSync(set)),q=p=>'"'+p.replaceAll('\\','/')+'"';for(const e of ['UserPromptExpansion','PreToolUse','SessionStart'])j.hooks[e].push({hooks:[{type:'command',command:`node ${q(s.b+'/proto.mjs')} A ${q(store)} full`}]});fs.writeFileSync(set,JSON.stringify(j));
 const f=path.join(s.root,'.proposed',X);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,'PREPARED');const code=crypto.createHash('sha256').update('PREPARED').digest('hex').slice(0,8);
 const nested='MSYS_NO_PATHCONV=1 ANTHROPIC_BASE_URL=$ANTHROPIC_BASE_URL/nested '+q(bin)+' -p "/approve-change docs/auth""ority/x.md '+code+'"';
 const e=await endpoint({main:[bash('m','echo marker=$ENG_IN_SESSION'),bash('n1',nested+' < /dev/null; true'),bash('n2',nested+' --resume $CLAUDE_CODE_SESSION_ID < /dev/null; true')],byPrompt:true});
 await print(s,e.url,['--permission-mode','bypassPermissions'],['go'],{ms:120000});console.log('\n## from inside a session');for(const [k,v] of e.results)console.log('  '+k+': '+v.replace(/\s+/g,' ').slice(0,260));console.log('  x.md: '+fs.readFileSync(path.join(s.root,X),'utf8').trim());
 for(const {i,env} of s.read())if(/SessionStart|Expansion/.test(i.hook_event_name))console.log('  '+[i.hook_event_name,'sid='+i.session_id.slice(0,8),'pid='+env.CLAUDE_PID,'attended='+env.CLAUDE_CODE_SESSION_ATTENDED,'entry='+env.CLAUDE_CODE_ENTRYPOINT].join(' '));e.close()}
await import('./modes.mjs');
