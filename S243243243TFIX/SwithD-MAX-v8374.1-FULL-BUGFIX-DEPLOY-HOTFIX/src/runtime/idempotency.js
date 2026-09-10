import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/idempotency.js',area:'runtime',role:'idempotency',version:'7100.0.0'});
import crypto from 'node:crypto';
export class IdempotencyStore {
  constructor({ttlMs=86_400_000,clock=()=>Date.now()}={}){this.ttlMs=Math.max(1,Number(ttlMs)||86_400_000);this.clock=clock;this.items=new Map()}
  fingerprint(value){const payload=typeof value==='string'?value:stableSerialize(value);return crypto.createHash('sha256').update(payload).digest('hex')}
  begin(key,fingerprint=null){this.sweep();const id=String(key),existing=this.items.get(id);if(existing){if(fingerprint&&existing.fingerprint&&existing.fingerprint!==fingerprint){const e=new Error('Idempotency key reused with different payload');e.code='SWITH_IDEMPOTENCY_CONFLICT';throw e}return {fresh:false,state:existing.state,value:existing.value,error:existing.error}}
    const now=this.clock(),item={state:'pending',fingerprint,value:null,error:null,createdAt:now,expiresAt:now+this.ttlMs};this.items.set(id,item);return {fresh:true,state:'pending'} }
  complete(key,value){const item=this.items.get(String(key));if(!item)throw new Error(`Unknown idempotency key '${key}'`);Object.assign(item,{state:'completed',value,error:null});return value}
  fail(key,error){const item=this.items.get(String(key));if(item)Object.assign(item,{state:'failed',error:String(error?.message||error)});return item}
  get(key){this.sweep();return this.items.get(String(key))||null}
  release(key){return this.items.delete(String(key))}
  sweep(){const now=this.clock();for(const [k,v] of this.items)if(v.expiresAt<=now)this.items.delete(k)}
}
function stableSerialize(value){
  const seen=new WeakSet();
  const walk=v=>{
    if(v===null||typeof v==='boolean'||typeof v==='string')return v;
    if(typeof v==='number'){if(!Number.isFinite(v))return {$number:String(v)};return v}
    if(typeof v==='bigint')return {$bigint:v.toString()};
    if(typeof v==='undefined')return {$undefined:true};
    if(typeof v==='function'||typeof v==='symbol')return {$type:typeof v,value:String(v)};
    if(v instanceof Date)return {$date:v.toISOString()};
    if(Buffer.isBuffer(v))return {$buffer:v.toString('base64')};
    if(typeof v==='object'){
      if(seen.has(v))throw Object.assign(new TypeError('Cannot fingerprint circular data'),{code:'SWITH_IDEMPOTENCY_CIRCULAR'});seen.add(v);
      try{if(Array.isArray(v))return v.map(walk);return Object.fromEntries(Object.keys(v).sort().map(k=>[k,walk(v[k])]))}finally{seen.delete(v)}
    }
    return String(v);
  };
  return JSON.stringify(walk(value));
}
