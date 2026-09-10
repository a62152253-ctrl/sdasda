import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/tracing.js',area:'runtime',role:'tracing',version:'3200.0.0'});
import crypto from 'node:crypto';
export class Tracer {
  constructor({sampleRate=1}={}){this.sampleRate=sampleRate;this.finished=[]}
  start(name,{traceId=null,parentId=null,attributes={}}={}){const span={traceId:traceId||crypto.randomUUID(),spanId:crypto.randomUUID(),parentId,name,attributes:{...attributes},startedAt:Date.now(),endedAt:null,status:'ok',error:null,sampled:Math.random()<this.sampleRate};return new SpanHandle(this,span)}
  _finish(span){if(span.sampled){this.finished.push(span);if(this.finished.length>5000)this.finished.shift()}}
  snapshot(){return [...this.finished]}
}
class SpanHandle {constructor(tracer,span){this.tracer=tracer;this.span=span}attribute(k,v){this.span.attributes[k]=v;return this}error(e){this.span.status='error';this.span.error=String(e?.message||e);return this}end(){if(!this.span.endedAt){this.span.endedAt=Date.now();this.span.durationMs=this.span.endedAt-this.span.startedAt;this.tracer._finish(this.span)}return this.span}async run(fn){try{return await fn(this)}catch(e){this.error(e);throw e}finally{this.end()}}}
