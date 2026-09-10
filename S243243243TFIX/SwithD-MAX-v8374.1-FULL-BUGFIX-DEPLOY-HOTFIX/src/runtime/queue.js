import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/queue.js',area:'runtime',role:'queue',version:'7100.0.0',capabilities:['priority','retry','cancel','dead-letter','timeout','duplicate-id-guard','delayed-wakeup']});
import crypto from 'node:crypto';

const abortError=reason=>Object.assign(new Error(`Queue job ${String(reason||'aborted')}`),{code:'SWITH_QUEUE_ABORTED',reason});

export class LocalQueue {
  constructor({concurrency=1,retries=0,backoffMs=50,maxSize=10000}={}){
    this.q=[];this.active=0;this.running=new Map();this.concurrency=Math.max(1,Number(concurrency)||1);this.retries=Math.max(0,Number(retries)||0);this.backoffMs=Math.max(0,Number(backoffMs)||0);this.maxSize=Math.max(1,Number(maxSize)||10000);this.paused=false;this.dead=[];this.completed=0;this.failed=0;this.cancelled=0;this.waiters=[];this.wakeTimer=null;
  }
  hasJob(id){const key=String(id);return this.q.some(x=>String(x.id)===key)||this.running.has(key)}
  push(job,options={}){
    if(this.q.length+this.active>=this.maxSize)throw Object.assign(new Error('Queue capacity exceeded'),{code:'SWITH_QUEUE_FULL'});
    const item=typeof job==='function'?{run:job}:{...job};
    item.id=String(item.id||crypto.randomUUID());
    if(this.hasJob(item.id))throw Object.assign(new Error(`Queue job '${item.id}' already exists`),{code:'SWITH_QUEUE_DUPLICATE'});
    item.attempt=0;item.maxRetries=Math.max(0,Number(options.retries??item.retries??this.retries)||0);item.backoffMs=Math.max(0,Number(options.backoffMs??item.backoffMs??this.backoffMs)||0);item.availableAt=options.delayMs?Date.now()+Math.max(0,Number(options.delayMs)||0):Date.now();item.priority=Number(options.priority??item.priority??0)||0;item.timeoutMs=Math.max(0,Number(options.timeoutMs??item.timeoutMs??0)||0);item.createdAt=Date.now();
    this.q.push(item);this.#sort();this.drain();return item.id;
  }
  enqueue(job,options={}){return this.push(job,options)}
  #sort(){this.q.sort((a,b)=>b.priority-a.priority||a.availableAt-b.availableAt||a.createdAt-b.createdAt)}
  #scheduleWake(delay){if(this.wakeTimer)clearTimeout(this.wakeTimer);this.wakeTimer=setTimeout(()=>{this.wakeTimer=null;this.drain()},Math.max(1,delay));this.wakeTimer.unref?.()}
  pause(){this.paused=true;if(this.wakeTimer){clearTimeout(this.wakeTimer);this.wakeTimer=null}}
  resume(){this.paused=false;this.drain()}
  size(){return this.q.length}
  deadLetters(){return this.dead.map(x=>({...x}))}
  cancel(id){
    const key=String(id),i=this.q.findIndex(x=>String(x.id)===key);
    if(i>=0){this.q.splice(i,1);this.cancelled++;this.notifyIdle();return true}
    const active=this.running.get(key);
    if(active&&!active.controller.signal.aborted){active.controller.abort('cancelled');return true}
    return false;
  }
  retryDead(id){const key=String(id),i=this.dead.findIndex(x=>String(x.id)===key);if(i<0)return false;const [item]=this.dead.splice(i,1);if(this.hasJob(item.id)){this.dead.splice(i,0,item);return false}item.attempt=0;item.error=null;item.availableAt=Date.now();this.q.push(item);this.#sort();this.drain();return true}
  clear(){this.cancelled+=this.q.length;this.q=[];if(this.wakeTimer){clearTimeout(this.wakeTimer);this.wakeTimer=null}this.notifyIdle()}
  stats(){return {queued:this.q.length,active:this.active,completed:this.completed,failed:this.failed,cancelled:this.cancelled,deadLetters:this.dead.length,concurrency:this.concurrency,paused:this.paused}}
  async drain(){
    if(this.paused)return;
    while(this.active<this.concurrency&&this.q.length){
      const now=Date.now(),i=this.q.findIndex(x=>x.availableAt<=now);
      if(i<0){this.#scheduleWake(Math.min(...this.q.map(x=>x.availableAt-now)));return}
      const [item]=this.q.splice(i,1);this.active++;
      this.runItem(item).finally(()=>{this.active--;this.drain();this.notifyIdle()});
    }
  }
  async runItem(item){
    item.attempt++;
    const controller=new AbortController(),key=String(item.id);this.running.set(key,{item,controller});let timer;
    const abortPromise=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(abortError(controller.signal.reason)),{once:true}));
    try{
      if(typeof item.run!=='function')throw new Error('Queue job has no run function');
      if(item.timeoutMs>0)timer=setTimeout(()=>controller.abort('timeout'),item.timeoutMs);
      const work=Promise.resolve().then(()=>item.run({...item,signal:controller.signal}));
      item.result=await Promise.race([work,abortPromise]);
      this.completed++;
    }catch(e){
      const reason=controller.signal.reason;
      if(reason==='cancelled'){
        this.cancelled++;
        item.cancelledAt=Date.now();
      }else if(item.attempt<=item.maxRetries){
        item.availableAt=Date.now()+item.backoffMs*Math.pow(2,item.attempt-1);this.q.push(item);this.#sort();
      }else{
        item.error=String(e?.stack||e);this.dead.push(item);this.failed++;
      }
    }finally{clearTimeout(timer);this.running.delete(key)}
  }
  whenIdle(){if(!this.q.length&&!this.active)return Promise.resolve();return new Promise(r=>this.waiters.push(r))}
  notifyIdle(){if(!this.q.length&&!this.active){for(const r of this.waiters.splice(0))r()}}
  async shutdown({cancelRunning=false}={}){this.pause();this.clear();if(cancelRunning)for(const {controller} of this.running.values())if(!controller.signal.aborted)controller.abort('cancelled');if(!this.active)return;return new Promise(resolve=>this.waiters.push(resolve))}
}
