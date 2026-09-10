import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/retry.js',area:'runtime',role:'retry',version:'7100.0.0'});
const aborted=signal=>signal?.reason instanceof Error?signal.reason:Object.assign(new Error('Retry aborted'),{code:'SWITH_ABORTED',reason:signal?.reason});
const sleep=(ms,signal)=>new Promise((resolve,reject)=>{if(signal?.aborted)return reject(aborted(signal));let timer;const onAbort=()=>{clearTimeout(timer);reject(aborted(signal))};timer=setTimeout(()=>{signal?.removeEventListener?.('abort',onAbort);resolve()},Math.max(0,ms));signal?.addEventListener?.('abort',onAbort,{once:true})});
export class RetryPolicy {
  constructor({attempts=3,baseDelayMs=50,maxDelayMs=5_000,factor=2,jitter=.15,retryIf=()=>true}={}){this.attempts=Math.max(1,Math.floor(Number(attempts)||1));this.baseDelayMs=Math.max(0,Number(baseDelayMs)||0);this.maxDelayMs=Math.max(this.baseDelayMs,Number(maxDelayMs)||0);this.factor=Math.max(1,Number(factor)||1);this.jitter=Math.max(0,Math.min(1,Number(jitter)||0));this.retryIf=typeof retryIf==='function'?retryIf:()=>true}
  delayFor(attempt){const base=Math.min(this.maxDelayMs,this.baseDelayMs*Math.pow(this.factor,Math.max(0,attempt-1)));const delta=base*this.jitter;return Math.max(0,Math.round(base-delta+Math.random()*delta*2))}
  async execute(fn,{onRetry=null,signal=null}={}){if(typeof fn!=='function')throw new TypeError('Retry execute requires a function');let last;for(let attempt=1;attempt<=this.attempts;attempt++){if(signal?.aborted)throw aborted(signal);try{return await fn(attempt,signal)}catch(e){last=e;if(attempt>=this.attempts||!this.retryIf(e,attempt))throw e;const delay=this.delayFor(attempt);await onRetry?.(e,{attempt,delay});await sleep(delay,signal)}}throw last}
}
export const retry=(fn,options={})=>new RetryPolicy(options).execute(fn,options);
