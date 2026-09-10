import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/manifest.js',area:'extensions',role:'manifest',version:'3200.0.0'});
import fs from 'node:fs';
export const EXTENSION_API_VERSION=1;
const required=['name','version','apiVersion','main'];
export function readExtensionManifest(file){const x=JSON.parse(fs.readFileSync(file,'utf8'));validateManifest(x,file);return x}
export function validateManifest(x,from='extension.json'){
  for(const k of required) if(!x?.[k]) throw new Error(`SWITH-EXT-MANIFEST: ${from} missing ${k}`);
  if(!/^[a-z0-9][a-z0-9-]*$/i.test(x.name)) throw new Error(`SWITH-EXT-MANIFEST: invalid extension name ${x.name}`);
  if(Number(x.apiVersion)!==EXTENSION_API_VERSION) throw new Error(`SWITH-EXT-API: ${x.name} requires API ${x.apiVersion}, core provides ${EXTENSION_API_VERSION}`);
  x.permissions ||= []; x.contributes ||= {}; return x;
}
