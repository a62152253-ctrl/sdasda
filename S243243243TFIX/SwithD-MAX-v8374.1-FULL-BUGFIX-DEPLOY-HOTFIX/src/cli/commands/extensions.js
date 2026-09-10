import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/commands/extensions.js',area:'cli',role:'extensions',version:'3200.0.0'});
import path from 'node:path';import {findProjectRoot} from '../../extensions/paths.js';import {installExtension,uninstallExtension,listInstalled,setExtensionEnabled,extensionInfo,catalog} from '../../extensions/manager.js';
const rootFor=(opts,file=null)=>path.resolve(opts.project||findProjectRoot(file||process.cwd()));
export function install(name,opts){if(!name)throw new Error('Usage: swith install <extension>');const root=rootFor(opts);const r=installExtension(name,root,{from:opts.from||null});console.log(`Installed ${r.manifest.name}@${r.manifest.version}`);console.log(`Project: ${root}`);console.log(`No Swith core rebuild required.`);return 0}
export function uninstall(name,opts){const root=rootFor(opts);const ok=uninstallExtension(name,root);console.log(ok?`Uninstalled ${name}`:`Extension ${name} was not installed`);return ok?0:1}
export function extensions(opts){const root=rootFor(opts),xs=listInstalled(root);console.log(`Extensions in ${root}`);if(!xs.length)console.log('  (none)');for(const x of xs)console.log(`  ${x.enabled===false?'○':'●'} ${x.name}@${x.version} ${x.enabled===false?'disabled':'enabled'}`);return 0}
export function info(name,opts){const x=extensionInfo(name,rootFor(opts));if(!x){console.error(`Unknown extension ${name}`);return 1}console.log(JSON.stringify(x,(k,v)=>k==='_dir'?undefined:v,2));return 0}
export function enable(name,opts,value=true){const x=setExtensionEnabled(name,rootFor(opts),value);console.log(`${x.name} ${value?'enabled':'disabled'}`);return 0}
export function showCatalog(){for(const x of catalog())console.log(`${x.name.padEnd(12)} ${x.version.padEnd(8)} ${x.description||''}`);return 0}
