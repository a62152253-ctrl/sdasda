import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/ids.js',area:'core',role:'ids',version:'3200.0.0',capabilities:['monotonic','scoped','stable']});
import crypto from 'node:crypto';
let id=0;
export const nextId=(prefix='n')=>`${String(prefix||'n')}${++id}`;
export const resetIds=(value=0)=>{id=Math.max(0,Number(value)||0)};
export const peekId=()=>id;
export const stableId=(value,prefix='s')=>`${prefix}_${crypto.createHash('sha256').update(String(value)).digest('hex').slice(0,16)}`;
export const randomId=(prefix='r')=>`${prefix}_${crypto.randomUUID()}`;
export function idFactory(prefix='n'){let local=0;return()=>`${prefix}${++local}`}
