import {t,typeKey,sameType,substitute,widen,primitive} from './type.js';

const numericRank=new Map([['int',0],['float',1],['number',2],['decimal',3]]);
const isNumeric=x=>numericRank.has(typeKey(widen(x)));

export function isAssignable(source,target,options={}){
  const state={seen:new Set(),strictFunctions:options.strictFunctions!==false};
  return assign(source,target,state);
}
function assign(source,target,state){
  if(!source||!target)return false;
  const key=`${typeKey(source)}=>${typeKey(target)}`;if(state.seen.has(key))return true;state.seen.add(key);
  if(sameType(source,target))return true;
  const s=typeKey(source),d=typeKey(target);
  if(d==='any'||d==='unknown'||s==='never')return true;
  if(s==='any')return true;
  if(source.kind==='literal')return assign(widen(source),target,state)||target.kind==='literal'&&source.value===target.value;
  if(isNumeric(source)&&isNumeric(target))return numericRank.get(typeKey(widen(source)))<=numericRank.get(typeKey(widen(target)));
  if(target.kind==='union')return target.members.some(member=>assign(source,member,state));
  if(source.kind==='union')return source.members.every(member=>assign(member,target,state));
  if(target.kind==='intersection')return target.members.every(member=>assign(source,member,state));
  if(source.kind==='intersection')return source.members.some(member=>assign(member,target,state));
  if(source.kind==='record'&&target.kind==='record')return recordAssignable(source,target,state);
  if(source.kind==='tuple'&&target.kind==='tuple')return source.args.length===target.args.length&&source.args.every((x,i)=>assign(x,target.args[i],state));
  if(source.kind==='generic'&&target.kind==='generic'&&source.name===target.name&&source.args.length===target.args.length)return genericAssignable(source,target,state);
  if(source.kind==='function'&&target.kind==='function')return functionAssignable(source,target,state);
  if(target.kind==='parameter')return !target.meta.constraint||assign(source,target.meta.constraint,state);
  return false;
}
function recordAssignable(source,target,state){
  for(const [name,targetType] of Object.entries(target.fields)){
    const sourceType=source.fields[name];if(!sourceType)return false;if(!assign(sourceType,targetType,state))return false;
  }
  return true;
}
function genericAssignable(source,target,state){
  const covariant=new Set(['Array','List','Iterable','ReadonlyArray','Promise','Option','Result']);
  const contravariant=new Set(['Consumer']);
  if(covariant.has(source.name))return source.args.every((x,i)=>assign(x,target.args[i],state));
  if(contravariant.has(source.name))return source.args.every((x,i)=>assign(target.args[i],x,state));
  return source.args.every((x,i)=>assign(x,target.args[i],state)&&assign(target.args[i],x,state));
}
function functionAssignable(source,target,state){
  if(source.params.length<target.params.filter(x=>!x.optional).length)return false;
  if(source.params.length>target.params.length&&!source.meta?.variadic)return false;
  for(let i=0;i<Math.min(source.params.length,target.params.length);i++){
    const a=source.params[i].type||source.params[i],b=target.params[i].type||target.params[i];
    if(state.strictFunctions){if(!assign(b,a,state))return false}else if(!assign(a,b,state)&&!assign(b,a,state))return false;
  }
  return assign(source.returnType,target.returnType,state);
}

export function commonType(types){
  const xs=types.filter(Boolean);if(!xs.length)return primitive('never');let current=widen(xs[0]);
  for(let i=1;i<xs.length;i++){const next=widen(xs[i]);if(isAssignable(next,current))continue;if(isAssignable(current,next)){current=next;continue}current=t.union(current,next)}return current;
}

export function inferTypeParameters(signature,args){
  const bindings=new Map(),errors=[];
  const bind=(pattern,actual)=>{
    if(!pattern||!actual)return;
    if(pattern.kind==='parameter'){
      const existing=bindings.get(pattern.name);if(existing&&!sameType(existing,actual)&&!isAssignable(actual,existing)&&!isAssignable(existing,actual))errors.push(`Conflicting inference for ${pattern.name}: ${existing} and ${actual}`);else bindings.set(pattern.name,existing?commonType([existing,actual]):actual);return;
    }
    if(pattern.kind==='generic'&&actual.kind==='generic'&&pattern.name===actual.name)for(let i=0;i<pattern.args.length;i++)bind(pattern.args[i],actual.args[i]);
    if(pattern.kind==='tuple'&&actual.kind==='tuple')for(let i=0;i<pattern.args.length;i++)bind(pattern.args[i],actual.args[i]);
    if(pattern.kind==='record'&&actual.kind==='record')for(const [name,type] of Object.entries(pattern.fields))if(actual.fields[name])bind(type,actual.fields[name]);
    if(pattern.kind==='function'&&actual.kind==='function'){for(let i=0;i<pattern.params.length;i++)bind(pattern.params[i].type||pattern.params[i],actual.params[i]?.type||actual.params[i]);bind(pattern.returnType,actual.returnType)}
  };
  signature.params.forEach((param,i)=>bind(param.type||param,args[i]));
  return {ok:errors.length===0,bindings,errors,returnType:substitute(signature.returnType,bindings)};
}
