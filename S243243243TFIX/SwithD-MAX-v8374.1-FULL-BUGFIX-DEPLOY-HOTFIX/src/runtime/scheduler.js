import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/scheduler.js',area:'runtime',role:'scheduler',version:'7100.0.0',capabilities:['jobs','pause','cancel','snapshot','duplicate-id-guard','overlap-guard']});
import crypto from 'node:crypto';

export class Scheduler {
  constructor(){this.jobs=new Map()}
  every(ms,fn,meta={}){return this.#register('interval',Math.max(1,Number(ms)||1),fn,meta)}
  at(delay,fn,meta={}){return this.#register('timeout',Math.max(0,Number(delay)||0),fn,meta)}
  #register(kind,ms,fn,meta){
    if(typeof fn!=='function')throw new TypeError('Scheduler job must be a function');
    const id=String(meta.id||crypto.randomUUID());
    if(this.jobs.has(id))throw Object.assign(new Error(`Scheduler job '${id}' already exists`),{code:'SWITH_SCHEDULER_DUPLICATE'});
    const job={id,kind,ms,fn,meta:{...meta},createdAt:Date.now(),runs:0,skipped:0,lastRunAt:null,lastError:null,active:true,running:false,handle:null};
    const run=async()=>{
      if(!job.active)return;
      if(job.running){job.skipped++;return}
      job.running=true;job.runs++;job.lastRunAt=Date.now();job.lastError=null;
      try{return await fn(job)}catch(e){job.lastError=String(e?.message||e)}finally{job.running=false}
    };
    if(kind==='interval')job.handle=setInterval(()=>void run(),ms);
    else job.handle=setTimeout(async()=>{await run();if(this.jobs.get(id)===job)this.jobs.delete(id);job.active=false},ms);
    job.handle.unref?.();this.jobs.set(id,job);
    const cancel=()=>this.cancel(id);cancel.id=id;return cancel;
  }
  cancel(id){const key=String(id),job=this.jobs.get(key);if(!job)return false;job.kind==='interval'?clearInterval(job.handle):clearTimeout(job.handle);job.active=false;this.jobs.delete(key);return true}
  cancelAll(){for(const id of [...this.jobs.keys()])this.cancel(id)}
  list(){return [...this.jobs.values()].map(({fn,handle,...x})=>({...x,meta:{...x.meta}}))}
  snapshot(){return {jobs:this.list(),count:this.jobs.size}}
}
