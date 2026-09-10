import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/orchestrator.js',area:'runtime',role:'orchestrator',version:'7100.0.0'});
import {LocalQueue} from './queue.js';

const units={ms:1,s:1000,m:60_000,h:3_600_000,d:86_400_000};
export class RuntimeOrchestrator {
  constructor(ir,{interpreter,contextFactory=()=>({}),events=null,logger=console}={}){
    this.ir=ir;this.interpreter=interpreter;this.contextFactory=contextFactory;this.events=events;this.logger=logger;
    this.workers=new Map();this.jobs=new Map();this.queues=new Map();this.schedules=[];this.timers=new Set();this.started=false;this.runs=[];this.unsub=[];
    this.discover();
  }
  discover(){
    const blocks=[];walk(this.ir?.body||[],n=>{if(n.op==='block')blocks.push(n)});
    for(const n of blocks){const kind=String(n.head?.[0]||'');if(kind==='worker')this.addWorker(n);else if(kind==='queue')this.addQueue(n);else if(kind==='schedule')this.addSchedule(n);else if(kind==='socket')this.addSocket(n)}
  }
  addWorker(node){
    const name=String(node.head?.[1]||node.name||'Worker'),concurrency=numCommand(node,'concurrency',1),retries=numCommand(node,'retries',0),queue=new LocalQueue({concurrency,retries});
    const jobs=new Map();for(const child of node.body||[]){if(child.op!=='block'||child.head?.[0]!=='job')continue;const jobName=String(child.head?.[1]||child.name||'job'),params=paramsFromHead(child.head||[]);const spec={worker:name,name:jobName,params,body:child.body||[],queue};jobs.set(jobName,spec);this.jobs.set(`${name}.${jobName}`,spec);if(!this.jobs.has(jobName))this.jobs.set(jobName,spec)}
    this.workers.set(name,{name,queue,jobs,node});
  }
  addQueue(node){const name=String(node.head?.[1]||node.name||'Queue'),retries=numCommand(node,'retries',0),concurrency=numCommand(node,'concurrency',1),backoffMs=parseDuration(commandArgs(node,'backoff')[0])||50;this.queues.set(name,{name,queue:new LocalQueue({retries,concurrency,backoffMs}),node})}
  addSchedule(node){const head=node.head||[],spec={id:`schedule-${this.schedules.length+1}`,head,body:node.body||[],runs:0,lastRun:null,lastError:null};if(head[1]==='every')spec.everyMs=parseDuration(`${head[2]||1}${head[3]||'m'}`);else if(head[1]==='daily'){spec.dailyAt=stripQuotes(head[3]||'00:00')}this.schedules.push(spec)}
  addSocket(node){if(!this.events)return;const socket=String(node.head?.[1]||node.name||'Socket');for(const child of node.body||[]){if(child.op!=='block'||child.head?.[0]!=='on')continue;const event=stripQuotes(child.head?.[1]||child.name||'event'),key=`socket.${socket}.${event}`;const off=this.events.on(key,async payload=>this.interpreter.run(child.body||[],this.contextFactory(),{event,payload,data:payload}));this.unsub.push(off)}}
  roots(){const out={};for(const [name,w] of this.workers){const api={stats:()=>w.queue.stats(),whenIdle:()=>w.queue.whenIdle(),enqueue:(job,...args)=>this.enqueueWorker(name,String(job),args),run:(job,...args)=>this.runJob(name,String(job),args)};for(const job of w.jobs.keys())api[job]=(...args)=>this.runJob(name,job,args);out[name]=api}for(const [name,q] of this.queues){out[name]={enqueue:(job,...args)=>this.enqueueNamed(name,String(job),args),push:(job,...args)=>this.enqueueNamed(name,String(job),args),stats:()=>q.queue.stats(),whenIdle:()=>q.queue.whenIdle(),pause:()=>q.queue.pause(),resume:()=>q.queue.resume()}}return out}
  async runJob(worker,job,args=[]){const spec=this.workers.get(worker)?.jobs.get(job)||this.jobs.get(`${worker}.${job}`);if(!spec)throw Object.assign(new Error(`Unknown worker job ${worker}.${job}`),{code:'SWITH_WORKER_JOB'});const seed={};spec.params.forEach((p,i)=>seed[p]=args[i]);const started=performance.now();try{const value=await this.interpreter.run(spec.body,this.contextFactory(),seed);this.record('worker',`${worker}.${job}`,true,performance.now()-started);return value}catch(e){this.record('worker',`${worker}.${job}`,false,performance.now()-started,e);throw e}}
  enqueueWorker(worker,job,args=[]){const w=this.workers.get(worker);if(!w)throw new Error(`Unknown worker ${worker}`);return w.queue.push(()=>this.runJob(worker,job,args))}
  enqueueNamed(queue,job,args=[]){const q=this.queues.get(queue);if(!q)throw new Error(`Unknown queue ${queue}`);const spec=this.jobs.get(job);if(!spec)throw new Error(`Unknown job ${job}`);return q.queue.push(()=>this.runJob(spec.worker,spec.name,args))}
  async runSchedule(idOrIndex){const spec=typeof idOrIndex==='number'?this.schedules[idOrIndex]:this.schedules.find(x=>x.id===idOrIndex);if(!spec)throw new Error(`Unknown schedule ${idOrIndex}`);const started=performance.now();try{const value=await this.interpreter.run(spec.body,this.contextFactory());spec.runs++;spec.lastRun=new Date().toISOString();spec.lastError=null;this.record('schedule',spec.id,true,performance.now()-started);return value}catch(e){spec.runs++;spec.lastRun=new Date().toISOString();spec.lastError=e.message;this.record('schedule',spec.id,false,performance.now()-started,e);throw e}}
  start(){if(this.started)return this;this.started=true;for(const spec of this.schedules)this.arm(spec);return this}
  arm(spec){if(spec.everyMs){const t=setInterval(()=>this.runSchedule(spec.id).catch(e=>this.logger?.error?.('schedule',spec.id,e.message)),Math.max(10,spec.everyMs));t.unref?.();this.timers.add(t);return}if(spec.dailyAt){const schedule=()=>{const delay=msUntilDaily(spec.dailyAt),t=setTimeout(async()=>{this.timers.delete(t);try{await this.runSchedule(spec.id)}catch(e){this.logger?.error?.('schedule',spec.id,e.message)}if(this.started)schedule()},delay);t.unref?.();this.timers.add(t)};schedule()}}
  async close(){this.started=false;for(const t of this.timers){clearTimeout(t);clearInterval(t)}this.timers.clear();for(const off of this.unsub.splice(0))off();const queues=[...this.workers.values()].map(w=>w.queue).concat([...this.queues.values()].map(q=>q.queue));await Promise.allSettled(queues.map(q=>q.shutdown?.({cancelRunning:true})||q.whenIdle()));}
  emitSocket(socket,event,payload){return this.events?.emit?.(`socket.${socket}.${event}`,payload,{socket,event})}
  record(kind,name,ok,duration,error=null){this.runs.push({at:new Date().toISOString(),kind,name,ok,durationMs:+duration.toFixed(2),error:error?.message||null});if(this.runs.length>500)this.runs.shift()}
  stats(){return {workers:Object.fromEntries([...this.workers].map(([k,v])=>[k,v.queue.stats()])),queues:Object.fromEntries([...this.queues].map(([k,v])=>[k,v.queue.stats()])),schedules:this.schedules.map(({body,...x})=>x),runs:this.runs.slice(-100)}}
}
function walk(nodes,fn){for(const n of nodes||[]){fn(n);walk(n.body,fn);walk(n.alternate,fn);walk(n.catchBody,fn)}}
function commandArgs(node,name){return (node.body||[]).find(x=>x.op==='command'&&x.command===name)?.args||[]}
function numCommand(node,name,fallback){const n=Number(commandArgs(node,name)[0]);return Number.isFinite(n)&&n>0?n:fallback}
function paramsFromHead(head){const a=head.slice(head.indexOf('(')+1,head.lastIndexOf(')'));return a.filter(x=>x!==','&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(x)))}
function stripQuotes(v){return String(v||'').replace(/^['"]|['"]$/g,'')}
function parseDuration(v){const m=String(v||'').replace(/\s+/g,'').match(/^(\d+(?:\.\d+)?)(ms|s|m|h|d)$/i);return m?Math.max(1,Number(m[1])*units[m[2].toLowerCase()]):0}
function msUntilDaily(value){const [h,m]=String(value||'00:00').split(':').map(Number),now=new Date(),next=new Date(now);next.setHours(Number.isFinite(h)?h:0,Number.isFinite(m)?m:0,0,0);if(next<=now)next.setDate(next.getDate()+1);return next-now}
