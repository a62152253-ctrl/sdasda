export const SwithAbortController=globalThis.AbortController;
export const SwithAbortSignal=globalThis.AbortSignal;
export function timeoutSignal(ms){if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(Math.max(0,Number(ms)||0));const c=new AbortController();setTimeout(()=>c.abort(new DOMException('Timeout','TimeoutError')),Math.max(0,Number(ms)||0));return c.signal}
export function anySignal(signals=[]){if(typeof AbortSignal.any==='function')return AbortSignal.any(signals);const c=new AbortController();for(const signal of signals){if(signal?.aborted){c.abort(signal.reason);break}signal?.addEventListener?.('abort',()=>c.abort(signal.reason),{once:true})}return c.signal}
