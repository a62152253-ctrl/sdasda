export const testMeta=Object.freeze({id:'studio-api-v6700',area:'studio',version:'6700.0'});
import assert from 'node:assert/strict';
import {api,resetCsrf} from '../studio/js/api.js';

export async function testStudioApiV6700(){
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window,oldCustomEvent=globalThis.CustomEvent;
  const events=[];globalThis.window={dispatchEvent:event=>{events.push(event);return true}};
  if(typeof globalThis.CustomEvent!=='function')globalThis.CustomEvent=class CustomEvent{constructor(type,{detail}={}){this.type=type;this.detail=detail}};
  try{
    resetCsrf();let bootstrap=0,posts=0;const seen=[];
    globalThis.fetch=async(url,options={})=>{
      seen.push({url:String(url),headers:{...(options.headers||{})}});
      if(String(url)==='/__swith/saas/bootstrap'){
        bootstrap++;
        if(bootstrap===1)throw new Error('temporary bootstrap outage');
        return new Response(JSON.stringify({csrf:'fresh-token'}),{status:200,headers:{'content-type':'application/json'}});
      }
      posts++;
      if(posts===1)return new Response(JSON.stringify({code:'SWITH_CSRF_INVALID',message:'CSRF token invalid'}),{status:403,headers:{'content-type':'application/json'}});
      return new Response(JSON.stringify({ok:true}),{status:200,headers:{'content-type':'application/json'}});
    };
    const result=await api('/__swith/save',{method:'POST',headers:{'content-type':'application/json'},body:'{}',timeoutMs:2000});
    assert.equal(result.ok,true);assert.equal(bootstrap,2,'CSRF bootstrap should recover after the initial outage');assert.equal(posts,2,'403 CSRF response should be retried once');
    const successfulPost=seen.filter(x=>x.url==='/__swith/save').at(-1);assert.equal(successfulPost.headers['x-csrf-token'],'fresh-token');assert.ok(successfulPost.headers['x-swith-request-id'],'request id must be attached');
    assert.ok(events.some(x=>x.type==='swith:api-error'),'bootstrap failure should be observable instead of silently swallowed');
  }finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow;if(oldCustomEvent===undefined)delete globalThis.CustomEvent;else globalThis.CustomEvent=oldCustomEvent;resetCsrf()}
}
