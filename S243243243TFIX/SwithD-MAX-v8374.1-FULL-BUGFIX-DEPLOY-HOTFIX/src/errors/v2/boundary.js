import {normalizeError} from './error.js';
export class ErrorBoundary{
  constructor({onError=null,fallback=null,shouldCatch=null}={}){this.onError=onError;this.fallback=fallback;this.shouldCatch=shouldCatch;this.count=0;this.last=null}
  async run(fn,context={}){try{return await fn()}catch(raw){const error=normalizeError(raw,{context});if(this.shouldCatch&&!this.shouldCatch(error,context))throw raw;this.count++;this.last=error;try{await this.onError?.(error,context)}catch{}if(typeof this.fallback==='function')return this.fallback(error,context);if(this.fallback!==null)return this.fallback;throw error}}
  snapshot(){return {count:this.count,last:this.last?.toJSON?.()||null}}
}
