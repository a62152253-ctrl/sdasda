import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/facade.js',area:'capabilities',role:'runtime-facade',version:'7600.0.0'});
import {CAPABILITY_FAMILY_IDS,createComposedCapabilityDescriptor} from './kernel.js';

function familyFacade(engine,family,context){
  const root=Object.create(null);
  const execute=(facet,resource,operation,input={},options={})=>engine.executeDynamic({family,facet,resource,operation,...options},input,context()||{});
  root.execute=(operation,input={},options={})=>execute(options.facet||'resource',options.resource||family,operation,input,options);
  root.facet=facet=>facetFacade(engine,family,String(facet),context);
  root.resource=(resource,facet='resource')=>resourceFacade(engine,family,String(facet),String(resource),context);
  root.define=spec=>engine.registry.define({family,...spec,userDefined:true});
  root.describe=(facet='resource',resource=family,operation='execute',options={})=>createComposedCapabilityDescriptor({family,facet,resource,operation,...options});
  Object.defineProperty(root,'$family',{value:family,enumerable:false});
  return root;
}
function facetFacade(engine,family,facet,context){
  const root=Object.create(null);
  root.resource=resource=>resourceFacade(engine,family,facet,String(resource),context);
  root.execute=(operation,input={},options={})=>engine.executeDynamic({family,facet,resource:options.resource||facet,operation,...options},input,context()||{});
  root.define=spec=>engine.registry.define({family,facet,...spec,userDefined:true});
  return root;
}
function resourceFacade(engine,family,facet,resource,context){
  const base={
    execute:(operation,input={},options={})=>engine.executeDynamic({family,facet,resource,operation,...options},input,context()||{}),
    preflight:(operation,input={},options={})=>engine.preflightDynamic({family,facet,resource,operation,...options},input,context()||{}),
    describe:(operation='execute',options={})=>createComposedCapabilityDescriptor({family,facet,resource,operation,...options})
  };
  return new Proxy(base,{get(target,prop){if(prop in target)return target[prop];if(typeof prop!=='string'||prop.startsWith('$'))return target[prop];return (input={},options={})=>engine.executeDynamic({family,facet,resource,operation:prop,...options},input,context()||{})}});
}

export function createCapabilityFacade(engine,{context=()=>({})}={}){
  const root={};
  // Composition-first API: arbitrary resources do not have to exist in the generated catalog.
  for(const family of CAPABILITY_FAMILY_IDS)root[family]=familyFacade(engine,family,context);
  root.capability={
    execute:(spec,input={})=>engine.executeDynamic(spec,input,context()||{}),
    preflight:(spec,input={})=>engine.preflightDynamic(spec,input,context()||{}),
    define:spec=>engine.registry.define({...spec,userDefined:true}),
    resolve:spec=>engine.registry.resolve(spec),
    resolveAll:spec=>engine.registry.resolveAll(spec),
    resolveInfo:spec=>engine.registry.resolveInfo(spec),
    families:()=>CAPABILITY_FAMILY_IDS.slice(),
    search:(query,options={})=>engine.registry.search(query,options)
  };
  // Compatibility layer: keep all previously generated namespace.resource.operation calls.
  for(const d of engine.registry.entries()){
    const parts=d.name.split('.');let cursor=root;
    for(const p of parts.slice(0,-1))cursor=cursor[p]??=(Object.create(null));
    const leaf=parts.at(-1);cursor[leaf]=async(input={})=>engine.execute(d.name,input,context()||{});
  }
  Object.defineProperty(root,'$engine',{value:engine,enumerable:false});
  return root;
}
export function mergeCapabilityFacade(target,facade){for(const [k,v] of Object.entries(facade)){if(target[k]&&typeof target[k]==='object'&&typeof v==='object'){const merged=Object.assign(Object.create(null),target[k],v);target[k]=merged}else if(target[k]==null)target[k]=v}return target}
