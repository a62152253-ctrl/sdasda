import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/memory-driver.js',area:'novalite',role:'memory-driver',version:'3200.0.0'});
import crypto from 'node:crypto';
import {DatabaseDriver} from './driver.js';
export class MemoryDriver extends DatabaseDriver {
  constructor(){super();this.tables=new Map();this.connected=false;this.queryCount=0;this.startedAt=Date.now()}
  async connect(){this.connected=true;return this}
  async close(){this.connected=false}
  table(n){if(!this.tables.has(n))this.tables.set(n,[]);return this.tables.get(n)}
  async insert(t,row){const r={id:row.id??crypto.randomUUID(),...structuredClone(row)};this.table(t).push(r);return structuredClone(r)}
  async insertMany(t,rows){return Promise.all(rows.map(r=>this.insert(t,r)))}
  async find(t,id){const r=this.table(t).find(x=>x.id===id)||null;return r?structuredClone(r):null}
  async update(t,id,patch){const a=this.table(t),i=a.findIndex(x=>x.id===id);if(i<0)return null;a[i]={...a[i],...structuredClone(patch)};return structuredClone(a[i])}
  async updateMany(t,predicate,patch){let n=0;for(const row of this.table(t))if(matchWhere(row,predicate)){Object.assign(row,structuredClone(patch));n++}return n}
  async remove(t,id){const a=this.table(t),i=a.findIndex(x=>x.id===id);if(i<0)return false;a.splice(i,1);return true}
  async removeMany(t,predicate){const a=this.table(t);let n=0;for(let i=a.length-1;i>=0;i--)if(matchWhere(a[i],predicate)){a.splice(i,1);n++}return n}
  async query(q){this.queryCount++;let a=[...this.table(q.table)].map(x=>structuredClone(x));
    for(const f of q.filters||[])a=a.filter(x=>matchFilter(x,f));
    if(q.orFilters?.length)a=a.filter(x=>q.orFilters.some(f=>matchFilter(x,f))||(q.filters?.length>0));
    if(q.searchTerm?.term){const term=q.searchTerm.term.toLowerCase(),fields=q.searchTerm.fields?.length?q.searchTerm.fields:Object.keys(a[0]||{});a=a.filter(row=>fields.some(f=>String(row[f]??'').toLowerCase().includes(term)))}
    for(const o of q.order||[])a.sort((x,y)=>compare(x[o.field],y[o.field])*(o.dir==='desc'?-1:1));
    if(q.distinctFields?.length){const seen=new Set();a=a.filter(row=>{const k=q.distinctFields.map(f=>JSON.stringify(row[f])).join('|');if(seen.has(k))return false;seen.add(k);return true})}
    if(q.offset)a=a.slice(q.offset);if(q.limit!==null)a=a.slice(0,q.limit);
    if(q.selected?.length)a=a.map(row=>Object.fromEntries(q.selected.map(f=>[f,row[f]])));
    return a
  }
  async count(q){return (await this.query({...q,limit:null,offset:0,selected:[]})).length}
  async health(){return {ok:true,driver:'memory',connected:this.connected,tables:this.tables.size}}
  async stats(){return {driver:'memory',tables:this.tables.size,rows:[...this.tables.values()].reduce((n,a)=>n+a.length,0),queries:this.queryCount,uptimeMs:Date.now()-this.startedAt}}
}
function compare(a,b){if(a===b)return 0;if(a==null)return -1;if(b==null)return 1;return a>b?1:-1}
function matchWhere(row,where={}){return Object.entries(where||{}).every(([k,v])=>row[k]===v)}
function matchFilter(row,f){const v=row[f.field],x=f.value;switch(f.op){case'==':case'=':return v===x;case'!=':return v!==x;case'>':return v>x;case'>=':return v>=x;case'<':return v<x;case'<=':return v<=x;case'in':return Array.isArray(x)&&x.includes(v);case'notIn':return Array.isArray(x)&&!x.includes(v);case'null':return v==null;case'notNull':return v!=null;case'between':return v>=x?.[0]&&v<=x?.[1];case'contains':return String(v??'').includes(String(x));case'startsWith':return String(v??'').startsWith(String(x));default:return false}}
