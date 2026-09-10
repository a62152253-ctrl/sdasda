import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/state.js',area:'runtime',role:'state',version:'3200.0.0'});
export class StateStore {
  constructor(seed={}){this.data=structuredClone(seed);this.listeners=new Set();this.version=0}
  get(key,fallback=undefined){return this.data[key]??fallback}
  has(key){return Object.prototype.hasOwnProperty.call(this.data,key)}
  set(key,value,{silent=false}={}){const previous=this.data[key];if(Object.is(previous,value))return value;this.data[key]=value;this.version++;if(!silent)this.notify({type:'set',key,value,previous,version:this.version});return value}
  update(key,fn,options={}){return this.set(key,fn(this.get(key)),options)}
  delete(key,{silent=false}={}){if(!this.has(key))return false;const previous=this.data[key];delete this.data[key];this.version++;if(!silent)this.notify({type:'delete',key,previous,version:this.version});return true}
  patch(values,{silent=false}={}){const changed=[];for(const [key,value] of Object.entries(values||{})){const previous=this.data[key];if(Object.is(previous,value))continue;this.data[key]=value;changed.push({key,value,previous})}if(changed.length){this.version++;if(!silent)this.notify({type:'patch',changes:changed,version:this.version})}return this.snapshot()}
  snapshot(){return structuredClone(this.data)}
  subscribe(listener,{signal}={}){this.listeners.add(listener);const off=()=>this.listeners.delete(listener);if(signal){if(signal.aborted)off();else signal.addEventListener('abort',off,{once:true})}return off}
  notify(event){for(const listener of [...this.listeners])listener(event.key,event.value,event)}
}
