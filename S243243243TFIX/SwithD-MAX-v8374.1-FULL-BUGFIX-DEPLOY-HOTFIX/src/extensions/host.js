import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/host.js',area:'extensions',role:'host',version:'3200.0.0'});
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {ExtensionRegistry} from './registry.js';import {createExtensionAPI} from './api.js';import {installedFile,packagesDir} from './paths.js';import {readExtensionManifest} from './manifest.js';
const require=createRequire(import.meta.url);
export class ExtensionHost{
  constructor(projectRoot){this.projectRoot=projectRoot;this.registry=new ExtensionRegistry();this.failures=[]}
  load(){const statePath=installedFile(this.projectRoot);if(!fs.existsSync(statePath))return this;const state=JSON.parse(fs.readFileSync(statePath,'utf8'));for(const item of state.extensions||[]){if(item.enabled===false)continue;try{this.activate(item.name)}catch(error){this.failures.push({name:item.name,error:String(error?.stack||error)})}}return this}
  activate(name){const dir=path.join(packagesDir(this.projectRoot),name);const manifest=readExtensionManifest(path.join(dir,'extension.json'));const main=path.resolve(dir,manifest.main);delete require.cache[main];const mod=require(main);const activate=mod.activate||mod.default||mod;if(typeof activate!=='function')throw new Error(`${name} main must export activate(api)`);this.registry.extensions.push(manifest);activate(createExtensionAPI(this.registry,manifest));return manifest}
  snapshot(){return {...this.registry.snapshot(),failures:this.failures}}
}
