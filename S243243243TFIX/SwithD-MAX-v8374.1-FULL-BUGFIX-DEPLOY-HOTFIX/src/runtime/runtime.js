import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/runtime.js',area:'runtime',role:'runtime',version:'7800.0.0'});
import {StateStore} from './state.js';
import {Scheduler} from './scheduler.js';
import {LocalQueue} from './queue.js';
import {MemoryCache} from './cache.js';
import {RPCRegistry} from './rpc.js';
import {EventBus} from './event-bus.js';
import {RateLimiterRegistry} from './rate-limiter.js';
import {IdempotencyStore} from './idempotency.js';
import {MetricsRegistry} from './metrics.js';
import {Tracer} from './tracing.js';
import {HealthRegistry} from './health.js';
import {ResourceServiceRegistry} from './resource-service.js';
import {createCapabilityRuntime} from '../capabilities/runtime.js';

import {SwithHeaders,SwithRequest,SwithResponse,SwithURL,SwithURLSearchParams,swithFetch,sleep as webSleep,interval as webInterval,SwithEvent,SwithCustomEvent,SwithEventTarget,SwithStorage,SwithBlob,SwithFile,SwithFormData,SwithReadableStream,SwithWritableStream,SwithTransformStream,readableFrom,collectStream,SwithTextEncoder,SwithTextDecoder,encodeUtf8,decodeUtf8,base64Encode,base64Decode,SwithAbortController,SwithAbortSignal,timeoutSignal,anySignal} from '../webapi/index.js';
import {CancellationSource,Semaphore,Channel,TaskGroup,withTaskGroup,mapConcurrent,forEachConcurrent} from './concurrency/index.js';
import {ErrorRegistry} from '../errors/v2/registry.js';
import * as securityV2 from '../security/v2/index.js';

export class SwithRuntime {
  constructor({extensionHost=null,repositoryFactory=null,queue=null,cache=null}={}){
    this.state=new StateStore();
    this.scheduler=new Scheduler();
    this.queue=queue||new LocalQueue({concurrency:4,retries:3});
    this.cache=cache||new MemoryCache();
    this.rpc=new RPCRegistry();
    this.events=new EventBus();
    this.rateLimits=new RateLimiterRegistry();
    this.idempotency=new IdempotencyStore();
    this.metrics=new MetricsRegistry();
    this.tracer=new Tracer();
    this.health=new HealthRegistry();
    this.resources=new ResourceServiceRegistry({repositoryFactory,defaults:{cache:this.cache}});
    this.extensionHost=extensionHost;
    this.extensions=extensionHost?.snapshot()||null;
    this.capabilities=new Map(extensionHost?.registry?.runtimeCapabilities||[]);this.languageCapabilities=createCapabilityRuntime({context:()=>({runtime:this,resources:this.resources,cache:this.cache,queue:this.queue,events:this.events,metrics:this.metrics})});
    this.web=Object.freeze({Headers:SwithHeaders,Request:SwithRequest,Response:SwithResponse,URL:SwithURL,URLSearchParams:SwithURLSearchParams,fetch:swithFetch,sleep:webSleep,interval:webInterval,Event:SwithEvent,CustomEvent:SwithCustomEvent,EventTarget:SwithEventTarget,Storage:SwithStorage,Blob:SwithBlob,File:SwithFile,FormData:SwithFormData,ReadableStream:SwithReadableStream,WritableStream:SwithWritableStream,TransformStream:SwithTransformStream,readableFrom,collectStream,TextEncoder:SwithTextEncoder,TextDecoder:SwithTextDecoder,encodeUtf8,decodeUtf8,base64Encode,base64Decode,AbortController:SwithAbortController,AbortSignal:SwithAbortSignal,timeoutSignal,anySignal});
    this.security=Object.freeze({...securityV2});
    this.concurrency=Object.freeze({CancellationSource,Semaphore,Channel,TaskGroup,withTaskGroup,map:mapConcurrent,forEach:forEachConcurrent});
    this.errors=new ErrorRegistry();
    this.startedAt=Date.now();
    this.health.register('runtime',()=>({uptimeMs:Date.now()-this.startedAt}));
    this.rpc.use(async(info,next)=>{
      const started=Date.now();const span=this.tracer.start(`rpc.${info.name}`,{traceId:info.context?.traceId});
      try{const value=await next();this.metrics.increment('swith_rpc_requests_total',1,{rpc:info.name,status:'ok'});this.metrics.observe('swith_rpc_duration_ms',Date.now()-started,{rpc:info.name});return value}
      catch(e){span.error(e);this.metrics.increment('swith_rpc_requests_total',1,{rpc:info.name,status:'error'});throw e}
      finally{span.end()}
    });
  }
  hasCapability(name){return this.capabilities.has(name)}
  capability(name){return this.capabilities.get(name)||null}
  createNovaLiteDriver(name,...args){const x=this.extensionHost?.registry?.novaliteDrivers?.get(name);if(!x)throw new Error(`NovaLite driver '${name}' is not registered`);return x.factory(...args)}
  resource(name){return this.resources.get(name)}
  async ready(){return this.health.run()}
  snapshot(){return {uptimeMs:Date.now()-this.startedAt,queue:this.queue.stats(),cache:this.cache.stats(),metrics:this.metrics.snapshot(),extensions:this.extensions,languageCapabilities:this.languageCapabilities.registry.stats(),capabilityExecutions:this.languageCapabilities.engine.stats().executions,webApi:true,webApiSurface:Object.keys(this.web).length,securityCore:Object.keys(this.security).length,structuredConcurrency:true,errorDefinitions:this.errors.snapshot().length}}
}
export const NovaRuntime=SwithRuntime;
