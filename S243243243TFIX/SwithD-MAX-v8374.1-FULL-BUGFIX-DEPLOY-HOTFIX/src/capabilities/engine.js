import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/engine.js',area:'capabilities',role:'execution-engine',version:'7100.0.0'});

import {validateSchema} from './schema.js';
import {
  CapabilityValidationError,
  CapabilityPermissionError,
  CapabilityDependencyError,
  CapabilityTimeoutError,
  CapabilityAbortedError
} from './errors.js';
import {CapabilityMemoryStore} from './memory-store.js';
import {CapabilityAdapters} from './adapters.js';
import {createComposedCapabilityDescriptor} from './kernel.js';

const HIGH_RISK=new Set(['high','critical']);
const DESTRUCTIVE=/delete|remove|destroy|purge|revoke|clear|drop|truncate|rollback/i;
const REVERSIBLE=/update|patch|set|archive|restore|move|rename|enable|disable|pause|resume/i;

export class CapabilityEngine {
  constructor({registry,adapters=null,store=null,projectRoot=process.cwd(),timeoutMs=30_000}={}){
    this.registry=registry;
    this.store=store||new CapabilityMemoryStore();
    this.adapters=adapters||new CapabilityAdapters({store:this.store,projectRoot});
    this.timeoutMs=timeoutMs;
    this.metrics=new Map();
    this.audit=[];
  }

  preflight(name,input={},ctx={}){return this.preflightDescriptor(this.registry.get(name),input,ctx)}

  preflightDescriptor(descriptor,input={},ctx={}){
    const blockers=[];
    const warnings=[];
    const support=this.adapters.describeSupport(descriptor,ctx);
    if(!support.runnable){
      blockers.push({kind:'implementation',code:support.level==='unbound'?'CAPABILITY_UNBOUND':'CAPABILITY_UNSUPPORTED',implementation:support.level,dependency:support.dependency||null,message:support.reason||`Capability '${descriptor.name}' is not executable in this environment.`});
    }
    const validation=validateSchema(descriptor.inputSchema||{},input,'$input');
    if(!validation.ok)blockers.push(...validation.issues.map(issue=>({kind:'validation',...issue})));

    for(const permission of descriptor.permissions||[]){
      if(this.hasPermission(permission,ctx))continue;
      blockers.push({kind:'permission',code:'CAPABILITY_PERMISSION',permission,message:`Permission '${permission}' is required.`});
    }
    for(const dep of descriptor.requires||[]){
      if(!this.hasDependency(dep,ctx))blockers.push({kind:'dependency',code:'CAPABILITY_DEPENDENCY',dependency:dep,message:`Dependency '${dep}' is unavailable.`});
    }

    const risk=descriptor.risk||'low';
    const destructive=DESTRUCTIVE.test(descriptor.operation||descriptor.name);
    const confirmationRequired=Boolean(descriptor.sideEffects||HIGH_RISK.has(risk)||destructive);
    if(HIGH_RISK.has(risk))warnings.push({kind:'risk',code:'CAPABILITY_HIGH_RISK',message:`${descriptor.name} is classified as ${risk} risk.`});
    if(destructive)warnings.push({kind:'destructive',code:'CAPABILITY_DESTRUCTIVE',message:'This operation can remove or invalidate state.'});
    if(descriptor.sideEffects&&!descriptor.idempotent)warnings.push({kind:'replay',code:'CAPABILITY_NON_IDEMPOTENT',message:'Repeating this operation may produce additional side effects.'});

    return {
      ok:blockers.length===0,
      name:descriptor.name,
      namespace:descriptor.namespace,
      primitive:descriptor.primitive,
      risk,
      sideEffects:Boolean(descriptor.sideEffects),
      idempotent:descriptor.idempotent,
      destructive,
      reversible:REVERSIBLE.test(descriptor.operation||'')&&!destructive,
      confirmationRequired,
      timeoutMs:this.resolveTimeout(descriptor,ctx),
      blockers,
      warnings,
      requiredInput:[...(descriptor.inputSchema?.requiredKeys||[])],
      sampleInput:sampleInput(descriptor.inputSchema||{}),
      workflow:descriptor.workflow||null,
      visual:descriptor.visual||null,
      permissions:[...(descriptor.permissions||[])],
      dependencies:[...(descriptor.requires||[])],
      executionClass:descriptor.sideEffects?(destructive?'destructive-write':'write'):'read',
      support,
      implementationClass:support.level,
      runnable:Boolean(support.runnable),
      productionReady:Boolean(support.productionReady)
    };
  }

  preflightDynamic(spec={},input={},ctx={}){return this.preflightDescriptor(createComposedCapabilityDescriptor(spec),input,ctx)}

  async executeDynamic(spec={},input={},ctx={}){return this.executeDescriptor(createComposedCapabilityDescriptor(spec),input,ctx)}

  async execute(name,input={},ctx={}){
    const descriptor=this.registry.get(name);
    return this.executeDescriptor(descriptor,input,ctx);
  }

  async executeDescriptor(descriptor,input={},ctx={}){
    const started=performance.now();
    this.adapters.assertSupport(descriptor,ctx);
    this.authorize(descriptor,ctx);
    this.dependencies(descriptor,ctx);
    const validation=validateSchema(descriptor.inputSchema||{},input,'$input');
    if(!validation.ok)throw new CapabilityValidationError(descriptor.name,validation.issues);
    const timeoutMs=this.resolveTimeout(descriptor,ctx),timeoutController=new AbortController();
    const externalSignal=ctx?.signal||null;
    if(externalSignal?.aborted)throw abortError(descriptor.name,externalSignal.reason);
    const signal=externalSignal?AbortSignal.any([externalSignal,timeoutController.signal]):timeoutController.signal;
    const executionCtx=Object.assign(Object.create(ctx||null),{signal});
    let timer,externalAbortHandler=null;
    const timeoutError=new CapabilityTimeoutError(descriptor.name,timeoutMs);
    const timeoutPromise=new Promise((_,reject)=>{timer=setTimeout(()=>{timeoutController.abort(timeoutError);reject(timeoutError)},timeoutMs)});
    const abortPromise=externalSignal?new Promise((_,reject)=>{externalAbortHandler=()=>reject(abortError(descriptor.name,externalSignal.reason));externalSignal.addEventListener('abort',externalAbortHandler,{once:true})}):null;
    try{
      const work=Promise.resolve().then(()=>this.adapters.execute(descriptor,input,executionCtx));
      const result=await Promise.race(abortPromise?[work,timeoutPromise,abortPromise]:[work,timeoutPromise]);
      this.record(descriptor,'ok',performance.now()-started,ctx,input,result);
      return result;
    }catch(error){
      this.record(descriptor,error?.code==='SWITH_CAPABILITY_ABORTED'?'aborted':'error',performance.now()-started,ctx,input,null,error);
      throw error;
    }finally{
      clearTimeout(timer);
      if(externalSignal&&externalAbortHandler)externalSignal.removeEventListener('abort',externalAbortHandler);
    }
  }

  resolveTimeout(descriptor,ctx){return Math.max(100,Math.min(120_000,Number(ctx.timeoutMs??descriptor.timeoutMs??this.timeoutMs)||this.timeoutMs))}
  hasPermission(permission,ctx){return Boolean(ctx?.permissions?.includes?.('*')||ctx?.permissions?.includes?.(permission)||ctx?.auth?.hasPermission?.(permission)||(ctx?.auth?.user&&permission==='authenticated'))}
  hasDependency(dep,ctx){if(!String(dep).startsWith('ctx:'))return true;return ctx?.[String(dep).slice(4)]!=null}
  authorize(descriptor,ctx){for(const permission of descriptor.permissions||[])if(!this.hasPermission(permission,ctx))throw new CapabilityPermissionError(descriptor.name,permission)}
  dependencies(descriptor,ctx){for(const dep of descriptor.requires||[])if(!this.hasDependency(dep,ctx))throw new CapabilityDependencyError(descriptor.name,String(dep).replace(/^ctx:/,''))}

  record(descriptor,status,durationMs,ctx,input,result,error=null){
    const key=`${descriptor.name}:${status}`;
    const metric=this.metrics.get(key)||{count:0,totalMs:0,maxMs:0};
    metric.count++;
    metric.totalMs+=durationMs;
    metric.maxMs=Math.max(metric.maxMs,durationMs);
    this.metrics.set(key,metric);
    this.audit.push({
      at:new Date().toISOString(),
      name:descriptor.name,
      namespace:descriptor.namespace,
      operation:descriptor.operation,
      risk:descriptor.risk,
      sideEffects:Boolean(descriptor.sideEffects),
      status,
      durationMs:+durationMs.toFixed(3),
      actorId:ctx?.auth?.user?.id||ctx?.user?.id||null,
      inputSummary:summarize(input),
      resultSummary:error?String(error.code||error.message):summarize(result)
    });
    if(this.audit.length>10_000)this.audit.splice(0,this.audit.length-10_000);
    // Observability must never change the outcome of the capability itself.
    try{ctx?.metrics?.increment?.('swith_capability_total',1,{name:descriptor.name,status})}catch{}
    try{ctx?.metrics?.observe?.('swith_capability_duration_ms',durationMs,{name:descriptor.name})}catch{}
    try{const emitted=ctx?.events?.emit?.('capability.executed',{name:descriptor.name,status,durationMs});emitted?.catch?.(()=>{})}catch{}
  }

  stats(){
    return {
      capabilities:this.registry.stats(),
      executions:[...this.metrics].map(([key,value])=>({key,...value,avgMs:value.count?value.totalMs/value.count:0})),
      auditSize:this.audit.length,
      store:this.store.snapshot()
    };
  }
  history({name=null,limit=100,status=null}={}){
    let rows=name?this.audit.filter(x=>x.name===name):this.audit;
    if(status)rows=rows.filter(x=>x.status===status);
    return rows.slice(-Math.max(1,Math.min(1000,Number(limit)||100))).reverse();
  }
  support(name,ctx={}){return this.adapters.describeSupport(this.registry.get(name),ctx)}
  conformance(ctx={},{limit=null}={}){
    const rows=[];const counts={},production={ready:0,notReady:0},runnable={yes:0,no:0};
    const entries=limit==null?this.registry.entries():this.registry.entries().slice(0,Math.max(0,Number(limit)||0));
    for(const d of entries){const support=this.adapters.describeSupport(d,ctx);counts[support.level]=(counts[support.level]||0)+1;production[support.productionReady?'ready':'notReady']++;runnable[support.runnable?'yes':'no']++;rows.push({name:d.name,namespace:d.namespace,primitive:d.primitive,operation:d.operation,...support})}
    return {total:rows.length,counts,production,runnable,rows};
  }
}

function abortError(name,reason){
  if(reason?.code==='SWITH_CAPABILITY_TIMEOUT')return reason;
  if(reason?.code==='SWITH_CAPABILITY_ABORTED')return reason;
  return new CapabilityAbortedError(name,reason);
}

function sampleInput(schema){
  const out={};
  const properties=schema?.properties||{};
  const required=new Set(schema?.requiredKeys||[]);
  for(const [name,spec] of Object.entries(properties)){
    if(!required.has(name)&&Object.keys(out).length>=4)continue;
    out[name]=sampleValue(name,spec,required.has(name));
  }
  return out;
}
function sampleValue(name,spec={},required=false){
  const types=Array.isArray(spec.type)?spec.type:[spec.type].filter(Boolean);
  if(name==='id')return 'resource-id';
  if(name==='url'||name==='endpoint')return 'https://example.com/api';
  if(name==='email')return 'user@example.com';
  if(name==='path')return 'app.swith';
  if(name==='data'||name==='patch'||name==='where'||types.includes('object'))return {};
  if(types.includes('array'))return [];
  if(types.includes('integer')||types.includes('number'))return spec.minimum??0;
  if(types.includes('boolean'))return false;
  if(types.includes('string'))return required?'value':'';
  return required?null:undefined;
}
function summarize(value){
  try{return summarizeUnsafe(value)}catch{return '[unavailable]'}
}
function summarizeUnsafe(value){
  if(value==null)return value;
  if(typeof value==='string')return value.slice(0,200);
  if(Array.isArray(value))return {type:'array',length:value.length};
  if(typeof value==='object'){
    const out={};
    for(const [key,item] of Object.entries(value).slice(0,10)){
      if(/password|secret|token|key/i.test(key))out[key]='[redacted]';
      else if(typeof item==='string')out[key]=item.slice(0,100);
      else if(typeof item==='number'||typeof item==='boolean'||item==null)out[key]=item;
      else out[key]=Array.isArray(item)?`[${item.length} items]`:'{…}';
    }
    return out;
  }
  return value;
}
