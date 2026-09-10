import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/registry.js',area:'capabilities',role:'registry',version:'7100.0.0'});
import {CapabilityNotFoundError} from './errors.js';
import {normalizeCapabilityDescriptor,createComposedCapabilityDescriptor,capabilityKernelSnapshot} from './kernel.js';

const clonePlain=value=>{
  if(Array.isArray(value))return value.map(clonePlain);
  if(value&&Object.getPrototypeOf(value)===Object.prototype)return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clonePlain(v)]));
  return value;
};
const deepFreeze=(value,seen=new WeakSet())=>{
  if(!value||typeof value!=='object'||seen.has(value))return value;
  seen.add(value);
  for(const child of Object.values(value))deepFreeze(child,seen);
  return Object.freeze(value);
};
const freezeDescriptor=d=>deepFreeze(clonePlain({
  ...d,
  inputSchema:d.inputSchema||{},outputSchema:d.outputSchema||{},
  requires:[...(d.requires||[])],permissions:[...(d.permissions||[])],intents:[...(d.intents||[])],errors:[...(d.errors||[])],examples:[...(d.examples||[])]
}));

export class CapabilityRegistry{
  constructor(){
    this.map=new Map();this.byNamespace=new Map();this.byPrimitive=new Map();this.byFamily=new Map();this.byFacet=new Map();this.version='7100.0.0';
  }
  register(descriptor){
    if(!descriptor?.name)throw new TypeError('Capability descriptor requires name');
    if(this.map.has(descriptor.name))throw new Error(`Duplicate capability '${descriptor.name}'`);
    const d=freezeDescriptor(normalizeCapabilityDescriptor(descriptor));
    this.map.set(d.name,d);
    push(this.byNamespace,d.namespace||d.name.split('.')[0],d.name);
    push(this.byPrimitive,d.primitive||'command.execute',d.name);
    push(this.byFamily,d.family||'system',d.name);
    push(this.byFacet,`${d.family||'system'}:${d.facet||'resource'}`,d.name);
    return d;
  }
  registerMany(items=[]){for(const item of items)this.register(item);return this}
  fork(){
    const next=new CapabilityRegistry();
    next.version=this.version;
    next.map=new Map(this.map);
    next.byNamespace=cloneIndex(this.byNamespace);
    next.byPrimitive=cloneIndex(this.byPrimitive);
    next.byFamily=cloneIndex(this.byFamily);
    next.byFacet=cloneIndex(this.byFacet);
    return next;
  }
  define(spec={}){const d=createComposedCapabilityDescriptor({...spec,userDefined:true});return this.register(d)}
  get(name){const d=this.map.get(name);if(!d)throw new CapabilityNotFoundError(name);return d}
  find(name){return this.map.get(name)||null}
  has(name){return this.map.has(name)}
  names(){return [...this.map.keys()]}
  entries(){return [...this.map.values()]}
  namespace(name){return (this.byNamespace.get(name)||[]).map(x=>this.map.get(x))}
  primitive(name){return (this.byPrimitive.get(name)||[]).map(x=>this.map.get(x))}
  family(name){return (this.byFamily.get(name)||[]).map(x=>this.map.get(x))}
  facet(family,facet){return (this.byFacet.get(`${family}:${facet}`)||[]).map(x=>this.map.get(x))}
  resolveAll({family=null,facet=null,resource=null,operation=null,name=null}={}){
    if(name){const hit=this.find(name);return hit?[hit]:[]}
    let src=family?this.family(family):this.entries();
    if(facet)src=src.filter(x=>x.facet===facet);
    if(resource)src=src.filter(x=>x.resource===resource);
    if(operation)src=src.filter(x=>x.operation===operation);
    return src;
  }
  resolve(spec={}){
    const src=this.resolveAll(spec);
    if(src.length<=1)return src[0]||null;
    const userDefined=src.filter(x=>x.userDefined);
    return userDefined.length===1?userDefined[0]:null;
  }
  resolveInfo(spec={}){const matches=this.resolveAll(spec);const resolved=this.resolve(spec);return {resolved,matches,ambiguous:!resolved&&matches.length>1,count:matches.length}}
  search(query,{limit=100,namespace=null,family=null,facet=null}={}){
    const q=String(query||'').trim().toLowerCase();
    let src=namespace?this.namespace(namespace):family?this.family(family):this.entries();
    if(facet)src=src.filter(x=>x.facet===facet);
    if(!q)return src.slice(0,limit);
    return src.map(d=>({d,score:score(d,q)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.name.localeCompare(b.d.name)).slice(0,limit).map(x=>x.d);
  }
  stats(){
    const namespaces={},primitives={},families={},facets={};
    for(const [k,v] of this.byNamespace)namespaces[k]=v.length;
    for(const [k,v] of this.byPrimitive)primitives[k]=v.length;
    for(const [k,v] of this.byFamily)families[k]=v.length;
    for(const [k,v] of this.byFacet)facets[k]=v.length;
    const userDefined=this.entries().filter(x=>x.userDefined).length;
    const compatibility=this.entries().filter(x=>x.compatibility).length;
    return {
      version:this.version,count:this.map.size,
      families:Object.keys(families).length,facets:Object.keys(facets).length,namespaces:Object.keys(namespaces).length,
      userDefined,compatibility,
      byFamily:families,byFacet:facets,byNamespace:namespaces,byPrimitive:primitives,
      kernel:capabilityKernelSnapshot()
    };
  }
  validate(){
    const issues=[];
    for(const d of this.map.values()){
      if(!d.namespace)issues.push({name:d.name,field:'namespace'});
      if(!d.family)issues.push({name:d.name,field:'family'});
      if(!d.facet)issues.push({name:d.name,field:'facet'});
      if(!d.summary)issues.push({name:d.name,field:'summary'});
      if(!d.primitive)issues.push({name:d.name,field:'primitive'});
      if(!d.inputSchema)issues.push({name:d.name,field:'inputSchema'});
      if(!d.outputSchema)issues.push({name:d.name,field:'outputSchema'});
      if(d.sideEffects&&!['low','medium','high','critical'].includes(d.risk||''))issues.push({name:d.name,field:'risk'});
    }
    return {ok:issues.length===0,issues,stats:this.stats()};
  }
}
function push(map,key,value){if(!map.has(key))map.set(key,[]);map.get(key).push(value)}
function cloneIndex(map){return new Map([...map].map(([key,values])=>[key,[...values]]))}
function score(d,q){const name=d.name.toLowerCase(),summary=String(d.summary||'').toLowerCase(),intents=(d.intents||[]).join(' ').toLowerCase(),shape=`${d.family||''} ${d.facet||''} ${d.resource||''} ${d.operation||''}`.toLowerCase();if(name===q)return 1000;if(name.startsWith(q))return 700-q.length;if(name.includes(q))return 500;if(shape.includes(q))return 430;if(intents.includes(q))return 350;if(summary.includes(q))return 250;const terms=q.split(/\s+/),hay=`${name} ${shape} ${summary} ${intents}`;return terms.reduce((n,t)=>n+(hay.includes(t)?40:0),0)}
export const capabilityRegistry=new CapabilityRegistry();
