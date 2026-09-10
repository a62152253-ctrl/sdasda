import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/rpc.js',area:'runtime',role:'rpc',version:'7100.0.0'});
const rpcAbort=reason=>Object.assign(new Error(`RPC aborted${reason?`: ${reason instanceof Error?reason.message:String(reason)}`:''}`),{code:'SWITH_RPC_ABORTED',status:499,cause:reason instanceof Error?reason:undefined});
export class RPCRegistry {
  constructor({defaultTimeoutMs=30_000}={}){this.handlers=new Map();this.middleware=[];this.defaultTimeoutMs=Math.max(0,Number(defaultTimeoutMs)||0);this.metrics={calls:0,errors:0,timeouts:0,aborted:0}}
  use(fn){if(typeof fn!=='function')throw new TypeError('RPC middleware must be a function');this.middleware.push(fn);return this}
  register(name,fn,options={}){if(!name||typeof fn!=='function')throw new TypeError('RPC handler requires name and function');this.handlers.set(name,{fn,options:{timeoutMs:this.defaultTimeoutMs,...options}});return this}
  unregister(name){return this.handlers.delete(name)}has(name){return this.handlers.has(name)}list(){return [...this.handlers].map(([name,x])=>({name,...x.options}))}
  async call(name,args=[],context={}){
    const entry=this.handlers.get(name);if(!entry)throw Object.assign(new Error(`Unknown SwithRPC function ${name}`),{code:'SWITH_RPC_NOT_FOUND',status:404});this.metrics.calls++;
    const controller=new AbortController(),external=context?.signal;if(external?.aborted)throw rpcAbort(external.reason);
    let externalAbortHandler=null;if(external){externalAbortHandler=()=>controller.abort(external.reason);external.addEventListener('abort',externalAbortHandler,{once:true})}
    const ctx={...context,signal:controller.signal},stack=[...this.middleware,...(entry.options.middleware||[])];let lastIndex=-1;
    const dispatch=async index=>{if(index<=lastIndex)throw Object.assign(new Error('RPC middleware called next() multiple times'),{code:'SWITH_RPC_NEXT_MULTIPLE',status:500});lastIndex=index;if(index<stack.length)return stack[index]({name,args,context:ctx,options:entry.options},()=>dispatch(index+1));return entry.fn(...args,ctx)};
    const timeout=Math.max(0,Number(entry.options.timeoutMs)||0);let timer;
    const work=Promise.resolve().then(()=>dispatch(0));
    const races=[work];
    if(timeout)races.push(new Promise((_,reject)=>{timer=setTimeout(()=>{this.metrics.timeouts++;const error=Object.assign(new Error(`RPC '${name}' timed out after ${timeout}ms`),{code:'SWITH_RPC_TIMEOUT',status:504});controller.abort(error);reject(error)},timeout)}));
    if(external)races.push(new Promise((_,reject)=>{const rejectAbort=()=>reject(rpcAbort(external.reason));external.addEventListener('abort',rejectAbort,{once:true});work.finally(()=>external.removeEventListener('abort',rejectAbort)).catch(()=>{})}));
    try{return races.length===1?await work:await Promise.race(races)}catch(e){this.metrics.errors++;if(e?.code==='SWITH_RPC_ABORTED')this.metrics.aborted++;throw e}finally{clearTimeout(timer);if(external&&externalAbortHandler)external.removeEventListener('abort',externalAbortHandler)}}
  snapshot(){return {handlers:this.list(),middleware:this.middleware.length,metrics:{...this.metrics}}}
}
