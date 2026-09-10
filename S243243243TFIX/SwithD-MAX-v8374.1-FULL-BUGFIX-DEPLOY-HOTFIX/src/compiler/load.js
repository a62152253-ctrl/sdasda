import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'compiler/load.js',area:'compiler',role:'load',version:'3200.0.0',capabilities:['bom','size-limit','stdin']});
import fs from 'node:fs';import {SourceFile} from '../core/source.js';
export function loadSource(file,{maxBytes=16*1024*1024,displayPath=null}={}){const stat=fs.statSync(file);if(!stat.isFile())throw new Error(`Source is not a file: ${file}`);if(stat.size>maxBytes)throw new Error(`Source exceeds ${maxBytes} bytes: ${file}`);let text=fs.readFileSync(file,'utf8');if(text.charCodeAt(0)===0xfeff)text=text.slice(1);return new SourceFile(displayPath||file,text)}
export function sourceFromText(path,text){return new SourceFile(path,String(text??''))}
