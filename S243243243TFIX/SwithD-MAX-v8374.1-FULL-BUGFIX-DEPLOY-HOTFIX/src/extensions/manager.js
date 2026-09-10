import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/manager.js',area:'extensions',role:'manager',version:'3200.0.0'});
import fs from 'node:fs';import path from 'node:path';import {bundledCatalogDir,installedFile,packagesDir,stateDir} from './paths.js';import {readExtensionManifest} from './manifest.js';
const readState=root=>{const p=installedFile(root);if(!fs.existsSync(p))return {schema:1,extensions:[]};return JSON.parse(fs.readFileSync(p,'utf8'))};
const writeState=(root,s)=>{fs.mkdirSync(stateDir(root),{recursive:true});fs.writeFileSync(installedFile(root),JSON.stringify(s,null,2)+'\n')};
export function catalog(){const root=bundledCatalogDir();if(!fs.existsSync(root))return [];return fs.readdirSync(root,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>{const dir=path.join(root,x.name);const m=readExtensionManifest(path.join(dir,'extension.json'));return {...m,_dir:dir}})}
export function installExtension(name,projectRoot,{from=null}={}){
  let src,manifest;if(from){src=path.resolve(from);manifest=readExtensionManifest(path.join(src,'extension.json'))}else{const found=catalog().find(x=>x.name===name);if(!found)throw new Error(`Unknown extension '${name}'. Available: ${catalog().map(x=>x.name).join(', ')}`);src=found._dir;manifest=found}
  const dst=path.join(packagesDir(projectRoot),manifest.name);fs.mkdirSync(packagesDir(projectRoot),{recursive:true});fs.rmSync(dst,{recursive:true,force:true});fs.cpSync(src,dst,{recursive:true});
  const s=readState(projectRoot);s.extensions=s.extensions.filter(x=>x.name!==manifest.name);s.extensions.push({name:manifest.name,version:manifest.version,enabled:true,installedAt:new Date().toISOString(),source:from?'local':'bundled'});writeState(projectRoot,s);return {manifest,path:dst,state:s};
}
export function uninstallExtension(name,projectRoot){const s=readState(projectRoot);const before=s.extensions.length;s.extensions=s.extensions.filter(x=>x.name!==name);writeState(projectRoot,s);fs.rmSync(path.join(packagesDir(projectRoot),name),{recursive:true,force:true});return before!==s.extensions.length}
export function listInstalled(projectRoot){return readState(projectRoot).extensions}
export function setExtensionEnabled(name,projectRoot,enabled){const s=readState(projectRoot),x=s.extensions.find(x=>x.name===name);if(!x)throw new Error(`Extension '${name}' is not installed`);x.enabled=enabled;writeState(projectRoot,s);return x}
export function extensionInfo(name,projectRoot){const x=readState(projectRoot).extensions.find(x=>x.name===name);if(x){const dir=path.join(packagesDir(projectRoot),name);return {...readExtensionManifest(path.join(dir,'extension.json')),installed:true,enabled:x.enabled,path:dir}}const c=catalog().find(x=>x.name===name);return c?{...c,installed:false}:null}
