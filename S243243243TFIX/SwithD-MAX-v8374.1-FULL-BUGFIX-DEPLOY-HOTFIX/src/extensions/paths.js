import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/paths.js',area:'extensions',role:'paths',version:'3200.0.0'});
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
export function findProjectRoot(start=process.cwd()){
  const resolved=path.resolve(start);
  const fallback=fs.existsSync(resolved)&&fs.statSync(resolved).isFile()?path.dirname(resolved):resolved;
  let p=fallback;
  for(let i=0;i<32;i++){if(fs.existsSync(path.join(p,'.swith'))||fs.existsSync(path.join(p,'swith.json'))||fs.existsSync(path.join(p,'package.json')))return p;const n=path.dirname(p);if(n===p)break;p=n}
  return fallback;
}
export const stateDir=root=>path.join(root,'.swith','extensions');
export const installedFile=root=>path.join(stateDir(root),'installed.json');
export const packagesDir=root=>path.join(stateDir(root),'packages');
export function bundledCatalogDir(){const here=path.dirname(fileURLToPath(import.meta.url));return path.resolve(here,'../../extensions/catalog')}
