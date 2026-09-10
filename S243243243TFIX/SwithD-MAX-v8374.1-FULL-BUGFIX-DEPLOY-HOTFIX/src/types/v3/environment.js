import {primitive,t,withoutNull,onlyNull,typeKey} from './type.js';

export class TypeEnvironment{
  constructor(parent=null){this.parent=parent;this.values=new Map();this.functions=new Map();this.types=new Map();this.reachable=true}
  fork(){const next=new TypeEnvironment(this);next.reachable=this.reachable;return next}
  define(name,type,meta={}){this.values.set(name,{type,mutable:meta.mutable!==false,nodeId:meta.nodeId??null,declared:Boolean(meta.declared)});return type}
  defineFunction(name,type,meta={}){this.functions.set(name,{type,nodeId:meta.nodeId??null});this.values.set(name,{type,mutable:false,nodeId:meta.nodeId??null,declared:true});return type}
  defineType(name,type){this.types.set(name,type);return type}
  lookup(name){return this.values.get(name)||this.parent?.lookup(name)||null}
  lookupFunction(name){return this.functions.get(name)||this.parent?.lookupFunction(name)||null}
  lookupType(name){return this.types.get(name)||this.parent?.lookupType(name)||null}
  get(name){return this.lookup(name)?.type||primitive('unknown')}
  set(name,type){const local=this.values.get(name);if(local){local.type=type;return local}if(this.parent)return this.parent.set(name,type);return null}
  has(name){return Boolean(this.lookup(name))}
  keys(){return new Set([...(this.parent?.keys()||[]),...this.values.keys()])}
  snapshot(){return Object.freeze(Object.fromEntries([...this.keys()].map(name=>[name,typeKey(this.get(name))])))}
  merge(other){const merged=new TypeEnvironment(this.parent);for(const name of new Set([...this.keys(),...other.keys()])){const a=this.get(name),b=other.get(name);merged.define(name,typeKey(a)===typeKey(b)?a:t.union(a,b),{mutable:true})}merged.reachable=this.reachable||other.reachable;return merged}
  narrowNotNull(name){const current=this.get(name);const next=withoutNull(current);if(typeKey(next)!=='never')this.define(name,next,{mutable:this.lookup(name)?.mutable});return next}
  narrowNull(name){const current=this.get(name);const next=onlyNull(current);this.define(name,next,{mutable:this.lookup(name)?.mutable});return next}
}

export function applyConditionNarrowing(test,truthy,env){
  if(!test||test.kind!=='Binary')return env;
  const leftIdent=test.left?.kind==='Identifier'?test.left.name:null,rightIdent=test.right?.kind==='Identifier'?test.right.name:null;
  const leftNull=test.left?.kind==='Literal'&&test.left.value===null,rightNull=test.right?.kind==='Literal'&&test.right.value===null;
  const equal=['==','==='].includes(test.op),notEqual=['!=','!=='].includes(test.op);
  if(!(equal||notEqual))return env;
  const name=leftIdent&&rightNull?leftIdent:rightIdent&&leftNull?rightIdent:null;if(!name)return env;
  const wantNull=truthy?equal:notEqual;if(wantNull)env.narrowNull(name);else env.narrowNotNull(name);return env;
}
