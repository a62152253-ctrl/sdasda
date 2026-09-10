import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/objects.js',area:'stdlib',role:'objects',version:'3200.0.0'});
const BLOCKED=new Set(['__proto__','prototype','constructor']);
const pathParts=path=>(Array.isArray(path)?path:String(path).split('.')).filter(Boolean).map(String).filter(x=>!BLOCKED.has(x));
const isPlain=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype);
export const objects={
 get:(o,path,fallback=null)=>pathParts(path).reduce((x,k)=>x?.[k],o)??fallback,
 has:(o,path)=>{let x=o;for(const k of pathParts(path)){if(x==null||!Object.prototype.hasOwnProperty.call(x,k))return false;x=x[k]}return true},
 set:(o,path,value)=>{const keys=pathParts(path),root=structuredClone(o??{});if(!keys.length)return value;let x=root;for(const k of keys.slice(0,-1)){if(!isPlain(x[k]))x[k]={};x=x[k]}x[keys.at(-1)]=value;return root},
 unset:(o,path)=>{const keys=pathParts(path),root=structuredClone(o??{});let x=root;for(const k of keys.slice(0,-1)){if(!isPlain(x[k]))return root;x=x[k]}delete x[keys.at(-1)];return root},
 pick:(o,keys)=>Object.fromEntries((keys||[]).filter(k=>k in(o||{})).map(k=>[k,o[k]])),omit:(o,keys)=>{const banned=new Set(keys||[]);return Object.fromEntries(Object.entries(o||{}).filter(([k])=>!banned.has(k)))},
 merge:(...xs)=>Object.assign({},...xs),deepMerge:(a,b)=>{const out=structuredClone(a??{});for(const [k,v] of Object.entries(b??{}))out[k]=isPlain(v)?objects.deepMerge(isPlain(out[k])?out[k]:{},v):structuredClone(v);return out},
 equals:(a,b)=>{if(Object.is(a,b))return true;if(typeof a!==typeof b)return false;if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>objects.equals(v,b[i]));if(isPlain(a)&&isPlain(b)){const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&objects.equals(a[k],b[k]))}return false},
 clone:v=>structuredClone(v),keys:Object.keys,values:Object.values,entries:Object.entries,fromEntries:Object.fromEntries,
 mapValues:(o,fn)=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,fn(v,k,o)])),filter:(o,fn)=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>fn(v,k,o))),compact:o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v!==undefined&&v!==null))
};
