import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ir/serializer.js',area:'ir',role:'serializer',version:'3200.0.0',capabilities:['stable-json','validation']});
import {validateIR} from './validate.js';
export const serializeIR=(ir,{pretty=true}={})=>JSON.stringify(ir,null,pretty?2:0);
export function deserializeIR(source,{validate=true}={}){const value=JSON.parse(String(source));if(validate){const errors=validateIR(value);if(errors.length)throw new Error(`Invalid Swith IR: ${errors.join('; ')}`)}return value}
export function stableSerializeIR(value){const normalize=x=>Array.isArray(x)?x.map(normalize):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,normalize(x[k])])):x;return JSON.stringify(normalize(value))}
