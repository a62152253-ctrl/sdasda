import fs from 'node:fs';
import path from 'node:path';
import {DependencyResolver} from './resolver.js';
import {Lockfile} from './lockfile.js';
import {fileIntegrity} from './integrity.js';
import {loadPackageManifest} from './manifest.js';

export class PackageManager {
  constructor({root,registryIndex={},packagesDir='.swith/packages'}={}){
    this.root=path.resolve(root||process.cwd());
    this.registryIndex=registryIndex;
    this.packagesDir=path.resolve(this.root,packagesDir);
    this.lockPath=path.join(this.root,'swith.lock.json');
    fs.mkdirSync(this.packagesDir,{recursive:true});
  }

  manifest(){return loadPackageManifest(this.root)}
  readLock(){if(!fs.existsSync(this.lockPath))return new Lockfile();return Lockfile.parse(fs.readFileSync(this.lockPath,'utf8'))}
  writeLock(lock){const temp=`${this.lockPath}.tmp-${process.pid}`;fs.writeFileSync(temp,JSON.stringify(lock.toJSON(),null,2)+'\n');fs.renameSync(temp,this.lockPath)}

  plan({includeDev=false,overrides={}}={}){
    const loaded=this.manifest();if(!loaded.ok)return {ok:false,diagnostics:loaded.diagnostics};
    const deps={...loaded.manifest.dependencies,...(includeDev?loaded.manifest.devDependencies:{})};
    const resolution=new DependencyResolver(this.registryIndex).resolve(deps,{overrides});
    return {...resolution,manifest:loaded.manifest};
  }

  install({includeDev=false,overrides={},fetchPackage=null}={}){
    const plan=this.plan({includeDev,overrides});if(!plan.ok)return plan;
    const lock=new Lockfile(),installed=[];
    for(const [name,pkg] of [...plan.packages].sort(([a],[b])=>a.localeCompare(b))){
      const dest=path.join(this.packagesDir,...name.split('/'));
      fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});
      if(fetchPackage){const result=fetchPackage(name,pkg.version,dest);if(result&&typeof result.then==='function')throw new Error('PackageManager.install fetchPackage must be synchronous; use installAsync for async registries')}
      else if(pkg.path){fs.cpSync(pkg.path,dest,{recursive:true,force:true})}
      else fs.writeFileSync(path.join(dest,'swith.package.json'),JSON.stringify({name,version:pkg.version,swith:pkg.swith||'index.swith',dependencies:pkg.dependencies||{}},null,2)+'\n');
      const manifestFile=path.join(dest,'swith.package.json');
      const integrity=fs.existsSync(manifestFile)?fileIntegrity(manifestFile):{sha256:null,bytes:0,sri:null};
      lock.set(name,{version:pkg.version,dependencies:pkg.dependencies||{},integrity:integrity.sri,manifestSha256:integrity.sha256});installed.push({name,version:pkg.version,path:dest,integrity});
    }
    this.writeLock(lock);return {ok:true,installed,lock:lock.toJSON(),diagnostics:plan.diagnostics||[]};
  }

  async installAsync({includeDev=false,overrides={},fetchPackage}={}){
    const plan=this.plan({includeDev,overrides});if(!plan.ok)return plan;if(typeof fetchPackage!=='function')throw new TypeError('installAsync requires fetchPackage');
    const lock=new Lockfile(),installed=[];
    for(const [name,pkg] of [...plan.packages].sort(([a],[b])=>a.localeCompare(b))){
      const dest=path.join(this.packagesDir,...name.split('/'));fs.rmSync(dest,{recursive:true,force:true});fs.mkdirSync(dest,{recursive:true});
      await fetchPackage(name,pkg.version,dest);
      const manifestFile=path.join(dest,'swith.package.json'),integrity=fs.existsSync(manifestFile)?fileIntegrity(manifestFile):{sha256:null,bytes:0,sri:null};
      lock.set(name,{version:pkg.version,dependencies:pkg.dependencies||{},integrity:integrity.sri,manifestSha256:integrity.sha256});installed.push({name,version:pkg.version,path:dest,integrity});
    }
    this.writeLock(lock);return {ok:true,installed,lock:lock.toJSON(),diagnostics:plan.diagnostics||[]};
  }

  verify(){
    const lock=this.readLock(),diagnostics=[];
    for(const [name,entry] of lock.packages){const dir=path.join(this.packagesDir,...name.split('/')),file=path.join(dir,'swith.package.json');if(!fs.existsSync(file)){diagnostics.push({level:'error',code:'SWPKG420',message:`Locked package missing: ${name}`});continue}const current=fileIntegrity(file);if(entry.manifestSha256&&current.sha256!==entry.manifestSha256)diagnostics.push({level:'error',code:'SWPKG421',message:`Package manifest changed after lock: ${name}`})}
    return {ok:!diagnostics.some(x=>x.level==='error'),diagnostics,packages:lock.packages.size};
  }
}
