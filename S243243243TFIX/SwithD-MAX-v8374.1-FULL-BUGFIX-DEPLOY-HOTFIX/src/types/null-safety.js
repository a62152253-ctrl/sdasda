import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'types/null-safety.js',area:'types',role:'null-safety',version:'8000.0.0',capabilities:['nullable','coalesce','assignability','union-nullability']});

const nameOf=t=>String(t?.name??t??'');
export const isNullable=t=>{
  if(t==null)return true;
  if(typeof t==='string')return t==='null'||t.endsWith('?')||t.split('|').map(x=>x.trim()).includes('Null')||t.split('|').map(x=>x.trim().toLowerCase()).includes('null');
  if(t.nullable||nameOf(t)==='null')return true;
  if(nameOf(t)==='union')return (t.args||[]).some(isNullable);
  return false;
};
export const stripNullable=t=>{
  if(typeof t==='string')return t.replace(/\?$/,'').split('|').map(x=>x.trim()).filter(x=>x.toLowerCase()!=='null').join('|')||'never';
  if(!t||typeof t!=='object')return t;
  if(nameOf(t)==='union'){
    const args=(t.args||[]).filter(x=>!isNullable(x)||nameOf(x)!=='null').map(stripNullable);
    if(args.length===1)return args[0];
    return {...t,args,nullable:false};
  }
  return typeof t.withNullable==='function'?t.withNullable(false):{...t,nullable:false};
};
export const makeNullable=t=>{
  if(typeof t==='string')return isNullable(t)?t:`${t}?`;
  if(!t||typeof t!=='object')return {name:'any',nullable:true};
  if(isNullable(t))return t;
  return typeof t.withNullable==='function'?t.withNullable(true):{...t,nullable:true};
};
export const assertNonNullable=(t,message='Nullable value is not allowed here')=>{if(isNullable(t))throw new TypeError(message);return t};
export const canAssignNull=t=>isNullable(t)||nameOf(t)==='any';
export const coalesceType=(a,b)=>isNullable(a)?(b||stripNullable(a)):a;
