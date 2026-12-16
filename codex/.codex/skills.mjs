import {
  project,inventory,read,skills,skillCopies,digest,verifyManifest,
  requireThat as check,planChange,printChanges,transaction
} from './files.mjs';

try{
  const mode=process.argv[2];
  if(!['--check','--dry-run','--apply'].includes(mode)||process.argv.length!==3)throw Error('Use --check, --dry-run or --apply');
  const root=project(), manifest=JSON.parse(read(root,inventory).toString());
  verifyManifest(root,manifest);
  const desired=skillCopies(root),changes=[];
  for(const p of Object.keys(manifest.files)){
    if(p.startsWith(skills)&&!desired.has(p)){
      planChange(root,changes,p,null);
      delete manifest.files[p];
    }
  }
  for(const [p,bytes] of desired){
    check(manifest.files[p]||!read(root,p),'Unmanaged skill conflict: '+p);
    manifest.files[p]=digest(p,bytes);
    planChange(root,changes,p,bytes);
  }
  if(changes.length){
    manifest.files=Object.fromEntries(Object.keys(manifest.files).sort().map(p=>[p,manifest.files[p]]));
    planChange(root,changes,inventory,Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
  }
  printChanges(changes);
  if(mode==='--check')check(!changes.length,'Run --dry-run then --apply to refresh');
  if(mode==='--apply')transaction(root,changes,()=>verifyManifest(root,manifest));
}catch(e){console.error('Skill publication:',e.message);process.exitCode=e.conflict?1:2}
