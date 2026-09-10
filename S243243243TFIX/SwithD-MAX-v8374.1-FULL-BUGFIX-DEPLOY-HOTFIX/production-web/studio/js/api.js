import {registerStudioModule,reportStudioError} from './studio-registry.js';
registerStudioModule('js/api.js',{area:'ide',capabilities:['diagnostics','csrf-recovery','timeouts','retry','request-id','structured-errors'],version:'6800.0.0'});
let csrf='',csrfLoaded=false,csrfPromise=null,requestSeq=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function emit(name,detail){try{window.dispatchEvent(new CustomEvent(name,{detail}))}catch{}}
function requestId(){return `studio-${Date.now().toString(36)}-${(++requestSeq).toString(36)}`}
export class SwithApiError extends Error{
  constructor(message,{status=0,code='SWITH_HTTP_ERROR',data=null,requestId=null,url='',method='GET'}={}){super(message);this.name='SwithApiError';Object.assign(this,{status,code,data,requestId,url,method})}
}
async function loadCsrf({force=false}={}){
  if(force){csrf='';csrfLoaded=false;csrfPromise=null}
  if(csrfLoaded)return csrf;
  if(csrfPromise)return csrfPromise;
  csrfPromise=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort('timeout'),8000);
    try{
      const r=await fetch('/__swith/saas/bootstrap',{cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{accept:'application/json','x-swith-request-id':requestId()}});
      if(!r.ok)throw new Error(`Bootstrap HTTP ${r.status}`);
      const data=await r.json();csrf=String(data.csrf||'');csrfLoaded=true;return csrf;
    }catch(error){csrf='';csrfLoaded=false;reportStudioError?.(error,{area:'csrf-bootstrap'});emit('swith:api-error',{url:'/__swith/saas/bootstrap',method:'GET',code:'SWITH_CSRF_BOOTSTRAP_FAILED',message:error?.message||String(error)});return ''}
    finally{clearTimeout(timer);csrfPromise=null}
  })();
  return csrfPromise;
}
function parseBody(options){let request={};try{request=typeof options.body==='string'?JSON.parse(options.body||'{}'):(options.body||{})}catch{}return request}
function conflictEvent(data,options){
  const request=parseBody(options);
  emit('swith:sync-conflict',{...data,requestRevision:request.baseRevision??request.target?.projectRevision??null});
}
export async function api(url,options={}){
  const {timeoutMs=15000,retries,signal,...baseOptions}=options,method=String(baseOptions.method||'GET').toUpperCase(),safe=['GET','HEAD','OPTIONS'].includes(method),maxRetries=Number(retries??(safe?1:0));
  let csrfRetried=false;
  for(let attempt=0;;attempt++){
    const headers={accept:'application/json',...(baseOptions.headers||{})},id=requestId();headers['x-swith-request-id']=headers['x-swith-request-id']||id;
    if(!safe){const token=await loadCsrf({force:csrfRetried});if(token&&!headers['x-csrf-token'])headers['x-csrf-token']=token}
    const controller=new AbortController(),abort=()=>controller.abort(signal?.reason||'aborted'),timer=setTimeout(()=>controller.abort('timeout'),Math.max(500,Number(timeoutMs)||15000));signal?.addEventListener('abort',abort,{once:true});
    try{
      const res=await fetch(url,{cache:'no-store',credentials:'same-origin',...baseOptions,method,headers,signal:controller.signal});
      const type=res.headers.get('content-type')||'';let data;
      try{data=type.includes('application/json')?await res.json():await res.text()}catch{data={}}
      if(!res.ok){
        const msg=typeof data==='object'?(data.message||data.title||data.error||JSON.stringify(data)):data,code=data?.error||data?.code||'SWITH_HTTP_ERROR',err=new SwithApiError(msg||`HTTP ${res.status}`,{status:res.status,code,data,requestId:res.headers.get('x-swith-request-id')||id,url,method});
        if(res.status===409&&['SWITH_SYNC_CONFLICT','SWITH_ANALYSIS_TARGET_STALE','SWITH_ANALYSIS_BUFFER_CHANGED'].includes(err.code))conflictEvent(data,baseOptions);
        const csrfFailure=!safe&&res.status===403&&/csrf/i.test(`${err.code} ${err.message}`);
        if(csrfFailure&&!csrfRetried){csrfRetried=true;resetCsrf();continue}
        if(attempt<maxRetries&&[408,425,429,500,502,503,504].includes(res.status)){await sleep(200*(attempt+1));continue}
        emit('swith:api-error',{url,method,status:err.status,code:err.code,message:err.message,requestId:err.requestId});throw err;
      }
      emit('swith:api-success',{url,method,status:res.status,requestId:res.headers.get('x-swith-request-id')||id});return data;
    }catch(error){
      if(error instanceof SwithApiError)throw error;
      const timedOut=controller.signal.aborted&&controller.signal.reason==='timeout',err=new SwithApiError(timedOut?`Request timed out after ${timeoutMs}ms`:(error?.message||'Network request failed'),{status:0,code:timedOut?'SWITH_HTTP_TIMEOUT':controller.signal.aborted?'SWITH_HTTP_ABORTED':'SWITH_NETWORK_ERROR',requestId:id,url,method,data:{cause:error?.message||String(error)}});
      if(attempt<maxRetries&&!controller.signal.aborted){await sleep(200*(attempt+1));continue}
      reportStudioError?.(err,{url,method});emit('swith:api-error',{url,method,status:0,code:err.code,message:err.message,requestId:id});throw err;
    }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
  }
}
export const postJSON=(url,data,options={})=>api(url,{...options,method:'POST',headers:{'content-type':'application/json',...(options.headers||{})},body:JSON.stringify(data)});
export const resetCsrf=()=>{csrf='';csrfLoaded=false;csrfPromise=null};
