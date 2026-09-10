import crypto from 'node:crypto';
import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/memory-store.js',area:'capabilities',role:'memory-store',version:'7100.0.0'});
const clone=v=>structuredClone(v);
const compare=(a,b)=>{if(a===b)return 0;if(a==null)return -1;if(b==null)return 1;if(typeof a==='number'&&typeof b==='number')return a-b;if(a instanceof Date&&b instanceof Date)return a-b;return String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'})};
export class CapabilityMemoryStore{
  constructor(){this.resources=new Map();this.audit=[]}
  bucket(type,{create=true}={}){if(!this.resources.has(type)&&create)this.resources.set(type,new Map());return this.resources.get(type)||null}
  create(type,data={}){const bucket=this.bucket(type),id=data.id??crypto.randomUUID(),now=new Date().toISOString(),row={...data,id,_version:1,createdAt:data.createdAt||now,updatedAt:now};if(bucket.has(String(id)))throw Object.assign(new Error(`${type} '${id}' already exists`),{code:'SWITH_CAPABILITY_EXISTS',status:409});bucket.set(String(id),clone(row));this.record(type,'create',id,null,row);return clone(row)}
  get(type,id){const row=this.bucket(type,{create:false})?.get(String(id));return row?clone(row):null}
  list(type){return [...(this.bucket(type,{create:false})?.values()||[])].map(clone)}
  update(type,id,patch={},expectedVersion=null){const bucket=this.bucket(type,{create:false}),before=bucket?.get(String(id));if(!before)throw Object.assign(new Error(`${type} '${id}' not found`),{code:'SWITH_CAPABILITY_NOT_FOUND',status:404});if(expectedVersion!=null&&before._version!==expectedVersion)throw Object.assign(new Error(`Version conflict for ${type} '${id}'`),{code:'SWITH_CAPABILITY_CONFLICT',status:409});const after={...before,...patch,id:before.id,_version:(before._version||0)+1,updatedAt:new Date().toISOString()};bucket.set(String(id),clone(after));this.record(type,'update',id,before,after);return clone(after)}
  delete(type,id){const bucket=this.bucket(type,{create:false}),before=bucket?.get(String(id));if(!before)return false;bucket.delete(String(id));if(!bucket.size)this.resources.delete(type);this.record(type,'delete',id,before,null);return true}
  query(type,{query=null,where=null,limit=100,offset=0,sort=null}={}){let rows=this.list(type);if(where&&typeof where==='object')rows=rows.filter(r=>Object.entries(where).every(([k,v])=>Object.is(r[k],v)));if(query){const q=String(query).toLowerCase();rows=rows.filter(r=>safeJson(r).toLowerCase().includes(q))}if(sort){const [key,dir='asc']=Array.isArray(sort)?sort:String(sort).split(':');const mul=String(dir).toLowerCase()==='desc'?-1:1;rows.sort((a,b)=>compare(a?.[key],b?.[key])*mul)}const off=Math.max(0,Math.floor(Number(offset)||0)),lim=Math.max(0,Math.min(1000,Math.floor(Number(limit)||0)));return lim===0?[]:rows.slice(off,off+lim)}
  record(type,action,id,before,after){this.audit.push({at:new Date().toISOString(),type,action,id,before:before?clone(before):null,after:after?clone(after):null});if(this.audit.length>10000)this.audit.splice(0,this.audit.length-10000)}
  history(type,id=null){return this.audit.filter(x=>x.type===type&&(id==null||String(x.id)===String(id))).map(clone)}
  snapshot(){return {resources:Object.fromEntries([...this.resources].map(([k,v])=>[k,[...v.values()].map(clone)])),audit:this.audit.map(clone)}}
}
function safeJson(value){try{return JSON.stringify(value)}catch{return String(value)}}
