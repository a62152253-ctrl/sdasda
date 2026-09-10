import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/event-bus.js',area:'runtime',role:'events',version:'7100.0.0'});
export class EventBus {
  constructor(){this.listeners=new Map();this.any=new Set()}
  on(name,fn,{signal}={}){
    if(typeof fn!=='function')throw new TypeError('Event listener must be a function');
    if(signal?.aborted)return()=>false;
    if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(fn);
    let active=true;const onAbort=()=>off();
    const off=()=>{if(!active)return false;active=false;signal?.removeEventListener?.('abort',onAbort);return this.off(name,fn)};
    signal?.addEventListener?.('abort',onAbort,{once:true});return off;
  }
  once(name,fn,opts={}){let off=()=>{};off=this.on(name,async(...args)=>{off();return fn(...args)},opts);return off}
  off(name,fn){const set=this.listeners.get(name);const removed=set?.delete(fn)||false;if(set&&!set.size)this.listeners.delete(name);return removed}
  onAny(fn,{signal}={}){
    if(typeof fn!=='function')throw new TypeError('Event listener must be a function');
    if(signal?.aborted)return()=>false;
    this.any.add(fn);let active=true;const onAbort=()=>off();
    const off=()=>{if(!active)return false;active=false;signal?.removeEventListener?.('abort',onAbort);return this.any.delete(fn)};
    signal?.addEventListener?.('abort',onAbort,{once:true});return off;
  }
  async emit(name,payload,meta={},{settled=false}={}){const handlers=[...(this.listeners.get(name)||[])],tasks=[...handlers.map(fn=>()=>fn(payload,meta)),...[...this.any].map(fn=>()=>fn(name,payload,meta))];if(settled)return Promise.allSettled(tasks.map(fn=>Promise.resolve().then(fn)));const out=[];for(const fn of tasks)out.push(await fn());return out}
  clear(name=null){if(name)this.listeners.delete(name);else{this.listeners.clear();this.any.clear()}}
  listenerCount(name){return this.listeners.get(name)?.size||0}
  snapshot(){return {events:Object.fromEntries([...this.listeners].map(([k,v])=>[k,v.size])),wildcard:this.any.size}}
}
