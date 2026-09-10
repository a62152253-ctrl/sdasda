import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/workspace-fs.js',area:'cli',role:'workspace-filesystem',version:'8374.0.0',capabilities:['path-boundary','symlink-boundary','atomic-write','reserved-metadata']});
import fs from 'node:fs';
import path from 'node:path';

export const safeInside=(base,target)=>{const root=path.resolve(base),absolute=path.resolve(target);return absolute===root||absolute.startsWith(root+path.sep)};
export const internalProjectPath=rel=>{const value=String(rel||'').trim().replaceAll('\\','/').replace(/^\.\//,'');return value==='.swith'||value.startsWith('.swith/')};
export const nearestExistingParent=target=>{let current=path.resolve(target);while(!fs.existsSync(current)){const parent=path.dirname(current);if(parent===current)break;current=parent}return current};
export const realInside=(base,target)=>{
  try{
    const root=fs.realpathSync(path.resolve(base)),absolute=path.resolve(target),anchor=nearestExistingParent(absolute),anchorReal=fs.realpathSync(anchor);
    if(!safeInside(root,anchorReal))return false;
    if(fs.existsSync(absolute))return safeInside(root,fs.realpathSync(absolute));
    return true;
  }catch{return false}
};
export const safeProjectPath=(root,rel,{allowInternal=false,allowRoot=false}={})=>{
  const raw=String(rel??'').trim().replaceAll('\\','/').replace(/^\.\//,'');
  if(!raw||raw.includes('\0'))return null;
  const base=path.resolve(root);let target;
  try{target=path.resolve(base,raw)}catch{return null}
  if(!safeInside(base,target)||!realInside(base,target))return null;
  const canonical=path.relative(base,target).replaceAll('\\','/');
  if((!allowRoot&&(!canonical||canonical==='.'||target===base))||(!allowInternal&&internalProjectPath(canonical)))return null;
  return Object.freeze({rel:canonical,target});
};
export const atomicWriteText=(target,text,{encoding='utf8'}={})=>{
  const absolute=path.resolve(target),dir=path.dirname(absolute),base=path.basename(absolute);
  fs.mkdirSync(dir,{recursive:true});
  const tmp=path.join(dir,`.${base}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  try{
    fs.writeFileSync(tmp,String(text),encoding);
    try{fs.renameSync(tmp,absolute)}catch(error){
      if(error?.code!=='EPERM'&&error?.code!=='EACCES'&&error?.code!=='EEXIST')throw error;
      // Windows can transiently reject replacing an existing file. Keep the original until the replacement is complete.
      const backup=path.join(dir,`.${base}.swap-${process.pid}-${Date.now()}`);
      let moved=false;
      try{if(fs.existsSync(absolute)){fs.renameSync(absolute,backup);moved=true}fs.renameSync(tmp,absolute);if(moved&&fs.existsSync(backup))fs.rmSync(backup,{force:true})}
      catch(inner){if(moved&&!fs.existsSync(absolute)&&fs.existsSync(backup))fs.renameSync(backup,absolute);throw inner}
    }
  }finally{try{if(fs.existsSync(tmp))fs.rmSync(tmp,{force:true})}catch{}}
  return absolute;
};
