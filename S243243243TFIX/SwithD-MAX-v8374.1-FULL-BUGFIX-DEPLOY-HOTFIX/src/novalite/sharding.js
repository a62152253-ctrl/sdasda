import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/sharding.js',area:'novalite',role:'sharding',version:'3200.0.0'});
import crypto from 'node:crypto';
export class ShardRouter {
  constructor(shards=[]){this.shards=shards}
  add(name,driver,{weight=1,region=null}={}){this.shards.push({name,driver,weight,region});return this}
  locate(key){if(!this.shards.length)throw new Error('No shards configured');const hash=crypto.createHash('sha256').update(String(key)).digest().readUInt32BE(0);const expanded=this.shards.flatMap(s=>Array(Math.max(1,s.weight)).fill(s));return expanded[hash%expanded.length]}
  route(key){return this.locate(key).driver}
  topology(){return this.shards.map(({name,weight,region})=>({name,weight,region}))}
}
