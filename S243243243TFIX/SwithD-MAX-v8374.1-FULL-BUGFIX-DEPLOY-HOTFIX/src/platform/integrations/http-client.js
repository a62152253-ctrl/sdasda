import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/integrations/http-client.js',area:'platform',role:'integration-http-client',version:'5300.0.0'});
import dns from 'node:dns/promises';
import net from 'node:net';
import crypto from 'node:crypto';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const private4=ip=>{const p=ip.split('.').map(Number);return p[0]===10||p[0]===127||p[0]===0||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)};
const private6=ip=>ip==='::1'||ip==='::'||ip.startsWith('fc')||ip.startsWith('fd')||ip.startsWith('fe80:');
export async function assertPublicUrl(raw,{allowPrivate=false}={}){
  let u;try{u=new URL(String(raw))}catch{const e=new Error('A valid absolute URL is required');e.code='INTEGRATION_URL_INVALID';e.status=422;throw e}
  if(!['http:','https:'].includes(u.protocol)){const e=new Error('Only http/https integration endpoints are allowed');e.code='INTEGRATION_URL_SCHEME';e.status=422;throw e}
  if(!allowPrivate){const addresses=await dns.lookup(u.hostname,{all:true,verbatim:true}).catch(()=>[]);if(!addresses.length){const e=new Error(`Could not resolve ${u.hostname}`);e.code='INTEGRATION_DNS_FAILED';e.status=422;throw e}for(const a of addresses){if((net.isIPv4(a.address)&&private4(a.address))||(net.isIPv6(a.address)&&private6(a.address))){const e=new Error('Private/loopback integration endpoints are blocked unless explicitly enabled');e.code='INTEGRATION_PRIVATE_URL';e.status=422;throw e}}}
  return u;
}
export class IntegrationHttpClient{
  constructor({timeoutMs=10000,retries=1,userAgent='Swith-Integration/5300'}={}){Object.assign(this,{timeoutMs,retries,userAgent})}
  async request(raw,{method='GET',headers={},body=null,timeoutMs=this.timeoutMs,retries=this.retries,allowPrivate=false,expectJson=true}={}){
    const u=await assertPublicUrl(raw,{allowPrivate});let last;
    for(let attempt=0;attempt<=retries;attempt++){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort('timeout'),Math.max(500,timeoutMs)),started=performance.now();
      try{
        const h={'user-agent':this.userAgent,'accept':expectJson?'application/json':'*/*',...headers};let payload=body;
        if(body!=null&&typeof body!=='string'&&!Buffer.isBuffer(body)&&!(body instanceof Uint8Array)){payload=JSON.stringify(body);if(!Object.keys(h).some(k=>k.toLowerCase()==='content-type'))h['content-type']='application/json'}
        const res=await fetch(u,{method,headers:h,body:payload,signal:controller.signal,redirect:'manual'});const text=await res.text();let data=text;if(expectJson&&text){try{data=JSON.parse(text)}catch{data={raw:text}}}
        const out={ok:res.ok,status:res.status,headers:Object.fromEntries(res.headers.entries()),data,text,latencyMs:Math.round((performance.now()-started)*10)/10,url:u.toString()};
        if(res.ok)return out;const e=new Error(data?.message||data?.error||`HTTP ${res.status}`);Object.assign(e,{code:'INTEGRATION_HTTP_ERROR',status:res.status>=400&&res.status<500?422:502,remoteStatus:res.status,response:out});throw e;
      }catch(e){last=e;if(attempt>=retries||(!['AbortError','TypeError'].includes(e.name)&&e.code!=='INTEGRATION_HTTP_ERROR'))throw e;if(e.remoteStatus&&![408,425,429,500,502,503,504].includes(e.remoteStatus))throw e;await sleep(180*(attempt+1));}
      finally{clearTimeout(timer)}
    }
    throw last;
  }
}
export function hmacSignature(secret,body){return 'sha256='+crypto.createHmac('sha256',String(secret)).update(typeof body==='string'?body:JSON.stringify(body)).digest('hex')}
