// Checks the Codex CLI that CI installed against tests/codex-cli-pins.json. npm verifies each downloaded tarball
// against the registry's integrity and records that integrity in node_modules/.package-lock.json; this compares the
// recorded values with the committed pins, so a different tarball for the same version fails the run.
export function checkPins(lock,pins,platformKey){
  const packages=lock?.packages;
  if(!packages||typeof packages!=='object')throw Error('No installed package list (node_modules/.package-lock.json)');
  // A package may be hoisted (node_modules/@openai/x) or nested (node_modules/a/node_modules/@openai/x).
  const own=k=>k.slice(k.lastIndexOf('node_modules/'));
  const installed=Object.keys(packages).filter(k=>own(k).startsWith('node_modules/@openai/'));
  for(const key of ['node_modules/@openai/codex',platformKey]){
    if(!installed.some(k=>own(k)===key))throw Error('Missing installed package '+key);
  }
  for(const key of installed){
    const entry=packages[key];
    if(!Object.hasOwn(pins.packages,own(key)))throw Error('Unpinned package '+key);
    if(entry.integrity!==pins.packages[own(key)])throw Error('Integrity mismatch for '+key);
    if(!String(entry.version).startsWith(pins.version))throw Error('Version mismatch for '+key);
  }
  return installed.length;
}
