import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/cache.js',area:'runtime',role:'cache',version:'7100.0.0',capabilities:['ttl','tags','stampede-protection','lru','null-values','tag-consistency']});

export class MemoryCache {
  constructor({maxEntries=10000,clock=()=>Date.now()}={}){this.m=new Map();this.tags=new Map();this.inflight=new Map();this.maxEntries=Math.max(1,Number(maxEntries)||10000);this.clock=clock;this.hits=0;this.misses=0;this.evictions=0;this.generation=0}
  #expired(entry){return Boolean(entry?.exp&&entry.exp<=this.clock())}
  #entry(k,{touch=false,count=false}={}){
    const x=this.m.get(k);
    if(!x){if(count)this.misses++;return {hit:false,value:null,entry:null}}
    if(this.#expired(x)){this.delete(k);if(count)this.misses++;return {hit:false,value:null,entry:null}}
    if(touch){this.m.delete(k);this.m.set(k,x)}
    if(count)this.hits++;
    return {hit:true,value:x.v,entry:x};
  }
  set(k,v,ttl=0,{tags=[]}={}){
    if(this.m.has(k))this.delete(k);
    else if(this.m.size>=this.maxEntries){const first=this.m.keys().next().value;this.delete(first);this.evictions++}
    const normalizedTags=new Set((tags||[]).map(String));
    this.m.set(k,{v,exp:ttl?this.clock()+Math.max(0,Number(ttl)||0):0,tags:normalizedTags});
    for(const tag of normalizedTags){if(!this.tags.has(tag))this.tags.set(tag,new Set());this.tags.get(tag).add(k)}
    return v;
  }
  get(k){return this.#entry(k,{touch:true,count:true}).value}
  peek(k){return this.#entry(k).value}
  has(k){return this.#entry(k).hit}
  async getOrSet(k,fn,ttl=0,options={}){
    const cached=this.#entry(k,{touch:true,count:true});if(cached.hit)return cached.value;
    if(this.inflight.has(k))return this.inflight.get(k);
    const generation=this.generation;
    const pending=Promise.resolve().then(fn).then(v=>{if(generation===this.generation)this.set(k,v,ttl,options);return v}).finally(()=>this.inflight.delete(k));
    this.inflight.set(k,pending);return pending;
  }
  remember(k,ttl,fn,options={}){return this.getOrSet(k,fn,ttl,options)}
  delete(k){const x=this.m.get(k);if(x)for(const tag of x.tags||[]){const set=this.tags.get(tag);set?.delete(k);if(set&&!set.size)this.tags.delete(tag)}return this.m.delete(k)}
  invalidate(tagOrPrefix){
    const tag=String(tagOrPrefix);
    if(this.tags.has(tag)){const keys=[...this.tags.get(tag)];for(const k of keys)this.delete(k);return keys.length}
    let n=0;for(const k of [...this.m.keys()])if(String(k).startsWith(tag)){this.delete(k);n++}return n;
  }
  clear(){this.generation++;this.m.clear();this.tags.clear();this.inflight.clear()}
  keys(prefix=''){this.sweep();return [...this.m.keys()].filter(k=>String(k).startsWith(String(prefix)))}
  ttl(k){const hit=this.#entry(k);return !hit.hit||!hit.entry.exp?null:Math.max(0,hit.entry.exp-this.clock())}
  increment(k,amount=1,ttl=0){const hit=this.#entry(k);const current=hit.hit?Number(hit.value):0;const delta=Number(amount);if(!Number.isFinite(current)||!Number.isFinite(delta))throw new TypeError('Cache increment requires finite numeric values');const v=current+delta;this.set(k,v,ttl);return v}
  decrement(k,amount=1,ttl=0){return this.increment(k,-Number(amount),ttl)}
  sweep(){for(const [k,x] of this.m)if(this.#expired(x))this.delete(k)}
  stats(){this.sweep();const total=this.hits+this.misses;return {entries:this.m.size,maxEntries:this.maxEntries,hits:this.hits,misses:this.misses,hitRate:total?this.hits/total:0,evictions:this.evictions,inflight:this.inflight.size,tags:this.tags.size}}
}
