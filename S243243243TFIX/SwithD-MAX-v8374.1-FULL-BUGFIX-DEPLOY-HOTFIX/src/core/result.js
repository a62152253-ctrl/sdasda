import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/result.js',area:'core',role:'result',version:'3200.0.0'});
export const ok=(value,meta={})=>({ok:true,value,errors:[],meta});
export const fail=(errors,meta={})=>({ok:false,value:null,errors:Array.isArray(errors)?errors:[errors],meta});
export const fromThrowable=async(fn)=>{try{return ok(await fn())}catch(error){return fail(error)}};
export const mapResult=(result,fn)=>result.ok?ok(fn(result.value),result.meta):result;
export const mapError=(result,fn)=>result.ok?result:fail(result.errors.map(fn),result.meta);
export const unwrap=result=>{if(result?.ok)return result.value;const error=result?.errors?.[0];throw error instanceof Error?error:new Error(String(error||'Result failed'))};
export const combine=results=>{const errors=results.flatMap(x=>x?.ok?[]:x?.errors||[]);return errors.length?fail(errors):ok(results.map(x=>x.value))};
