import {registerStudioModule,reportStudioError} from '../js/studio-registry.js';
registerStudioModule('saas/api.js',{area:'saas',capabilities:['csrf','timeouts','retry','request-id','structured-errors']});
let csrf='';
let requestSeq=0;
export const setCsrf=value=>{csrf=String(value||'')};
export const getCsrf=()=>csrf;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class ApiError extends Error{constructor(message,{status=0,code='SWITH_HTTP_ERROR',data=null,requestId=null,url=''}={}){super(message);this.name='ApiError';Object.assign(this,{status,code,data,requestId,url})}}
export async function api(url,options={}){
  const {timeoutMs=15000,retries=0,retryDelayMs=250,signal,...fetchOptions}=options;
  const method=String(fetchOptions.method||'GET').toUpperCase();
  for(let attempt=0;;attempt++){
    const controller=new AbortController(),requestId=`web-${Date.now().toString(36)}-${(++requestSeq).toString(36)}`;
    const abort=()=>controller.abort(signal?.reason||'aborted');signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(()=>controller.abort('timeout'),Math.max(500,Number(timeoutMs)||15000));
    const headers={accept:'application/json','x-swith-request-id':requestId,...(fetchOptions.body!=null?{'content-type':'application/json'}:{}),...(fetchOptions.headers||{})};
    if(!['GET','HEAD','OPTIONS'].includes(method)&&csrf)headers['x-csrf-token']=csrf;
    try{
      const res=await fetch(url,{...fetchOptions,method,headers,signal:controller.signal,credentials:'same-origin'});
      const text=await res.text();let data={};try{data=text?JSON.parse(text):{}}catch{data={message:text||`HTTP ${res.status}`}}
      if(!res.ok){const err=new ApiError(data.message||data.error||`HTTP ${res.status}`,{status:res.status,code:data.code||'SWITH_HTTP_ERROR',data,requestId:res.headers.get('x-swith-request-id')||requestId,url});if(attempt<retries&&[408,425,429,500,502,503,504].includes(res.status)){await sleep(retryDelayMs*(attempt+1));continue}throw err}
      return data;
    }catch(error){if(error?.name==='AbortError'||controller.signal.aborted){const e=new ApiError(controller.signal.reason==='timeout'?`Request timed out after ${timeoutMs}ms`:'Request aborted',{status:0,code:controller.signal.reason==='timeout'?'SWITH_HTTP_TIMEOUT':'SWITH_HTTP_ABORTED',requestId,url});reportStudioError(e,{url,method});throw e}if(attempt<retries&&!(error instanceof ApiError)){await sleep(retryDelayMs*(attempt+1));continue}if(!(error instanceof ApiError))reportStudioError(error,{url,method});throw error}
    finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
  }
}
export const get=(url,options={})=>api(url,{...options,method:'GET'});
export const post=(url,data={},options={})=>api(url,{...options,method:'POST',body:JSON.stringify(data)});
export const patch=(url,data={},options={})=>api(url,{...options,method:'PATCH',body:JSON.stringify(data)});
export const put=(url,data={},options={})=>api(url,{...options,method:'PUT',body:JSON.stringify(data)});
export const del=(url,data=null,options={})=>api(url,{...options,method:'DELETE',body:data==null?undefined:JSON.stringify(data)});
export const query=(path,params={})=>{const u=new URL(path,location.origin);for(const [k,v] of Object.entries(params))if(v!=null&&v!=='')u.searchParams.set(k,String(v));return `${u.pathname}${u.search}`};
