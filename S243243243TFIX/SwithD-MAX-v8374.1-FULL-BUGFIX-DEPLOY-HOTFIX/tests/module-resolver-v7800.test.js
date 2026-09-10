import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ModuleResolver} from '../src/modules/resolver.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'module-resolver-v7800',area:'modules',version:'7800.0.0'};
const write=(root,file,text)=>{const full=path.join(root,file);fs.mkdirSync(path.dirname(full),{recursive:true});fs.writeFileSync(full,text)};
export async function testModuleResolverV7800(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-resolver-'));
  try{
    write(root,'src/lib/index.swith','export function local(): int { return 1 }');
    const resolver=new ModuleResolver({root,importMap:{'@/':'./src/'}});
    const local=resolver.resolve('@/lib','app.swith');assert(local.ok&&local.id==='src/lib/index.swith','prefix import map/directory index');
    assert(resolver.resolve('@/lib','app.swith').ok&&resolver.stats.cacheHits===1,'resolver cache');
    resolver.invalidate();assert(resolver.snapshot().cacheEntries===0,'resolver cache invalidation');

    write(root,'.swith/packages/demo/swith.package.json',JSON.stringify({name:'demo',version:'2.1.0',exports:{'.':{swith:'./src/index.swith',default:'./fallback.swith'},'./feature':'./src/feature.swith'}}));
    write(root,'.swith/packages/demo/src/index.swith','export function main(): int { return 1 }');
    write(root,'.swith/packages/demo/src/feature.swith','export function feature(): int { return 2 }');
    const pkg=resolver.resolve('demo','app.swith');assert(pkg.ok&&pkg.packageVersion==='2.1.0'&&pkg.path.endsWith('src/index.swith'),'package conditional export');
    const feature=resolver.resolve('demo/feature','app.swith');assert(feature.ok&&feature.path.endsWith('src/feature.swith'),'package subpath export');
    const hidden=resolver.resolve('demo/private','app.swith');assert(!hidden.ok&&hidden.code==='SWMOD414','unexported package subpath allowed');
    const absolute=resolver.resolve(path.join(root,'src/lib/index.swith'),'app.swith');assert(!absolute.ok&&absolute.code==='SWMOD402','absolute import should be blocked');
    const escaped=resolver.resolve('../../outside.swith','src/a.swith');assert(!escaped.ok&&escaped.code==='SWMOD403','relative root escape allowed');
    if(process.platform!=='win32'){
      const outside=fs.mkdtempSync(path.join(os.tmpdir(),'swith-resolver-out-'));try{write(outside,'secret.swith','export function secret(): int { return 7 }');fs.symlinkSync(path.join(outside,'secret.swith'),path.join(root,'src','leak.swith'));const leak=resolver.resolve('./leak.swith','src/app.swith');assert(!leak.ok&&leak.code==='SWMOD418','symlink root escape allowed')}finally{fs.rmSync(outside,{recursive:true,force:true})}
    }
  } finally {fs.rmSync(root,{recursive:true,force:true})}
}
