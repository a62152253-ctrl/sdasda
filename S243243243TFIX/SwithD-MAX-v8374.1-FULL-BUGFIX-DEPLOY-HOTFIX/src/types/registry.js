import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'types/registry.js',area:'types',role:'registry',version:'7800.0.0',capabilities:['aliases','generics','nested-generics','nullable','union-awareness','array-sugar','snapshot']});
import {NovaType,T} from './type.js';
import {BUILTIN_TYPES} from '../semantic/builtins.js';

function splitTopLevel(raw,delimiter=','){
  const out=[];let start=0,angle=0,square=0,paren=0,brace=0;
  for(let i=0;i<raw.length;i++){
    const c=raw[i];if(c==='<')angle++;else if(c==='>')angle=Math.max(0,angle-1);else if(c==='[')square++;else if(c===']')square=Math.max(0,square-1);else if(c==='(')paren++;else if(c===')')paren=Math.max(0,paren-1);else if(c==='{')brace++;else if(c==='}')brace=Math.max(0,brace-1);
    else if(c===delimiter&&angle===0&&square===0&&paren===0&&brace===0){out.push(raw.slice(start,i).trim());start=i+1}
  }
  out.push(raw.slice(start).trim());return out.filter(Boolean);
}
function topLevelHas(raw,char){return splitTopLevel(raw,char).length>1}

export class TypeRegistry {
  constructor(extensionTypes=[]){
    this.types=new Map(Object.values(T).map(x=>[x.name,x]));this.aliases=new Map();
    for(const name of BUILTIN_TYPES)if(!this.types.has(name))this.types.set(name,new NovaType(name));
    for(const [alias,target] of [['Array','array'],['List','list'],['Map','map'],['Set','set'],['Promise','promise'],['Result','result'],['Option','option'],['String','string'],['Int','int'],['Bool','bool'],['Number','number']])this.aliases.set(alias,target);
    for(const name of extensionTypes)this.register(name,new NovaType(name));
  }
  get(input){
    if(input instanceof NovaType)return input;
    const raw=String(input||'any').trim();
    if(topLevelHas(raw,'|'))return new NovaType('union',{args:splitTopLevel(raw,'|').map(x=>this.get(x)),meta:{syntax:raw}});
    if(topLevelHas(raw,'&'))return new NovaType('intersection',{args:splitTopLevel(raw,'&').map(x=>this.get(x)),meta:{syntax:raw}});
    if(raw.endsWith('[]'))return this.get('array').withArgs(this.get(raw.slice(0,-2)));
    const nullable=raw.endsWith('?'),bare=nullable?raw.slice(0,-1).trim():raw;
    const generic=bare.match(/^([\w.-]+)\s*<([\s\S]+)>$/);let name=generic?.[1]||bare;
    name=this.aliases.get(name)||this.aliases.get(name.toLowerCase())||name;if(!this.types.has(name)&&this.types.has(name.toLowerCase()))name=name.toLowerCase();
    const base=this.types.get(name)||new NovaType(name);
    const typed=generic?base.withArgs(...splitTopLevel(generic[2]).map(x=>this.get(x))):base;
    return nullable?typed.withNullable(true):typed;
  }
  has(name){
    const raw=String(name||'').trim();if(!raw)return false;
    if(topLevelHas(raw,'|'))return splitTopLevel(raw,'|').every(x=>this.has(x));
    if(topLevelHas(raw,'&'))return splitTopLevel(raw,'&').every(x=>this.has(x));
    if(raw.endsWith('[]'))return this.has(raw.slice(0,-2));
    const clean=raw.replace(/\?$/,'').replace(/<.*>$/,'').trim(),mapped=this.aliases.get(clean)||clean;
    return this.types.has(mapped)||this.types.has(mapped.toLowerCase())||this.aliases.has(clean);
  }
  register(name,typeValue=new NovaType(name),{overwrite=false}={}){if(!name)throw new TypeError('Type name is required');const key=String(name);if(this.types.has(key)&&!overwrite)return this.types.get(key);this.types.set(key,typeValue);return typeValue}
  alias(name,target){const key=String(name),resolved=this.get(target);this.aliases.set(key,resolved.name);return resolved}
  list(){return [...new Set([...this.types.keys(),...this.aliases.keys()])].sort()}
  describe(name){const typeValue=this.get(name);return {name:typeValue.name,nullable:typeValue.nullable,args:typeValue.args.map(String),known:this.has(name),aliasTarget:this.aliases.get(String(name))||null,meta:typeValue.meta}}
  snapshot(){return Object.freeze({types:this.list(),aliases:Object.freeze(Object.fromEntries(this.aliases))})}
}
