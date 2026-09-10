import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/version.js',area:'core',role:'version',version:'8374.0.0',capabilities:['compatibility','semver']});
export const SWITH_VERSION='8374.0.0';
export const LANGUAGE_VERSION='3200.0';
export const STUDIO_VERSION='8374.0';
export const NOVA_COMPAT_VERSION='0.2.x';
export const EXTENSION_API_VERSION=1;
export const IR_VERSION=2;
export const CONTROL_SCHEMA_VERSION=3;
export function versionInfo(){return Object.freeze({swith:SWITH_VERSION,language:LANGUAGE_VERSION,studio:STUDIO_VERSION,nova:NOVA_COMPAT_VERSION,extensionApi:EXTENSION_API_VERSION,ir:IR_VERSION,controlSchema:CONTROL_SCHEMA_VERSION,node:process.version})}
export function compareVersion(a,b){const pa=String(a).split('.').map(Number),pb=String(b).split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const d=(pa[i]||0)-(pb[i]||0);if(d)return Math.sign(d)}return 0}
