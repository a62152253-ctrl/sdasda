import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/rate-limiter.js',area:'runtime',role:'rate-limiter',version:'7100.0.0'});
const positive=(value,name)=>{const n=Number(value);if(!Number.isFinite(n)||n<=0)throw new TypeError(`${name} must be a positive finite number`);return n};
export class FixedWindowRateLimiter {
  constructor({limit=100,windowMs=60_000,clock=()=>Date.now()}={}){this.limit=positive(limit,'limit');this.windowMs=positive(windowMs,'windowMs');this.clock=clock;this.buckets=new Map()}
  #bucket(key){const now=this.clock(),start=Math.floor(now/this.windowMs)*this.windowMs;let b=this.buckets.get(key);if(!b||b.start!==start)b={start,count:0};return {now,start,b}}
  peek(key,cost=1){cost=positive(cost,'cost');const {now,start,b}=this.#bucket(key),allowed=b.count+cost<=this.limit;return {allowed,limit:this.limit,remaining:Math.max(0,this.limit-b.count),resetAt:start+this.windowMs,retryAfterMs:allowed?0:Math.max(0,start+this.windowMs-now)}}
  check(key,cost=1){cost=positive(cost,'cost');const {now,start,b}=this.#bucket(key),allowed=b.count+cost<=this.limit;if(allowed)b.count+=cost;this.buckets.set(key,b);return {allowed,limit:this.limit,remaining:Math.max(0,this.limit-b.count),resetAt:start+this.windowMs,retryAfterMs:allowed?0:Math.max(0,start+this.windowMs-now)}}
  consume(key,cost=1){const r=this.check(key,cost);if(!r.allowed){const e=new Error('Rate limit exceeded');e.code='SWITH_RATE_LIMIT';e.retryAfterMs=r.retryAfterMs;throw e}return r}
  reset(key){this.buckets.delete(key)}
  sweep(){const now=this.clock();for(const [k,b] of this.buckets)if(now-b.start>this.windowMs*2)this.buckets.delete(k)}
}
export class RateLimiterRegistry {constructor(){this.rules=new Map()}define(name,options){this.rules.set(name,new FixedWindowRateLimiter(options));return this}peek(name,key,cost=1){const rule=this.rules.get(name);if(!rule)throw new Error(`Unknown rate-limit rule '${name}'`);return rule.peek(key,cost)}check(name,key,cost=1){const rule=this.rules.get(name);if(!rule)throw new Error(`Unknown rate-limit rule '${name}'`);return rule.check(key,cost)}consume(name,key,cost=1){const rule=this.rules.get(name);if(!rule)throw new Error(`Unknown rate-limit rule '${name}'`);return rule.consume(key,cost)}}
