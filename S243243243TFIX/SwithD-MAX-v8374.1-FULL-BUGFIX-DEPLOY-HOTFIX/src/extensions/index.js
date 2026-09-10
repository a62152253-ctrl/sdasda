import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/index.js',area:'extensions',role:'index',version:'3200.0.0'});
export {ExtensionHost} from './host.js';export {installExtension,uninstallExtension,listInstalled,setExtensionEnabled,extensionInfo,catalog} from './manager.js';export {findProjectRoot} from './paths.js';
