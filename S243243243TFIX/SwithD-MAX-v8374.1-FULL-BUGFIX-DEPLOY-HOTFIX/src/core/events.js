import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/events.js',area:'core',role:'events',version:'7100.0.0'});
export class EventBus {
  constructor(){this.map=new Map();this.any=new Set()}
  on(name,handler,{signal}={}){
    if(typeof handler!=='function')throw new TypeError('Event handler must be a function');
    if(signal?.aborted)return()=>false;
    const set=this.map.get(name)||new Set();set.add(handler);this.map.set(name,set);let active=true;const onAbort=()=>off();
    const off=()=>{if(!active)return false;active=false;signal?.removeEventListener?.('abort',onAbort);return this.off(name,handler)};
    signal?.addEventListener?.('abort',onAbort,{once:true});return off;
  }
  once(name,handler,opts={}){let off=()=>{};off=this.on(name,payload=>{off();return handler(payload)},opts);return off}
  onAny(handler,{signal}={}){
    if(typeof handler!=='function')throw new TypeError('Event handler must be a function');
    if(signal?.aborted)return()=>false;
    this.any.add(handler);let active=true;const onAbort=()=>off();
    const off=()=>{if(!active)return false;active=false;signal?.removeEventListener?.('abort',onAbort);return this.any.delete(handler)};
    signal?.addEventListener?.('abort',onAbort,{once:true});return off;
  }
  off(name,handler){const set=this.map.get(name);if(!set)return false;const removed=set.delete(handler);if(!set.size)this.map.delete(name);return removed}
  emit(name,payload){for(const handler of [...(this.map.get(name)||[])])handler(payload);for(const handler of [...this.any])handler(name,payload);return this.listenerCount(name)}
  async emitAsync(name,payload){const handlers=[...(this.map.get(name)||[])],any=[...this.any];for(const handler of handlers)await handler(payload);for(const handler of any)await handler(name,payload);return handlers.length+any.length}
  listenerCount(name){return this.map.get(name)?.size||0}
  clear(name=null){if(name==null){this.map.clear();this.any.clear()}else this.map.delete(name)}
}
