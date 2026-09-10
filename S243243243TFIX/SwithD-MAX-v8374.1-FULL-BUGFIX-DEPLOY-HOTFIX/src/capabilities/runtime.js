import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/runtime.js',area:'capabilities',role:'runtime-bootstrap',version:'7100.0.0'});
import {capabilityRegistry} from './registry.js';
import {CapabilityEngine} from './engine.js';
import {createCapabilityFacade} from './facade.js';
import {loadGeneratedCapabilities} from './generated/index.js';

let loaded=false;
export function ensureCapabilityRegistry(){
  if(!loaded){loadGeneratedCapabilities(capabilityRegistry);loaded=true}
  return capabilityRegistry;
}

// The generated catalog is an immutable-ish baseline. Every runtime gets its own registry fork so
// project/user-defined capabilities never leak into another project or test/runtime instance.
export function createCapabilityRuntime({projectRoot=process.cwd(),context=()=>({}),adapters=null,store=null,registry=null}={}){
  const baseline=registry||ensureCapabilityRegistry();
  const localRegistry=typeof baseline.fork==='function'?baseline.fork():baseline;
  const engine=new CapabilityEngine({registry:localRegistry,projectRoot,adapters,store});
  const facade=createCapabilityFacade(engine,{context});
  return {registry:localRegistry,engine,facade,stats:()=>engine.stats()};
}
