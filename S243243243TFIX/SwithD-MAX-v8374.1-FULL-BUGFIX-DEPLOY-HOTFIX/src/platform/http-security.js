import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/http-security.js',area:'platform',role:'http-security',version:'8374.0.0',capabilities:['rate-limit','trusted-proxy','secure-cookie','csp-nonce','malformed-cookie-safety']});

export class HttpRateLimiter{
  constructor({windowMs=60_000,limit=120}={}){this.windowMs=windowMs;this.limit=limit;this.buckets=new Map()}
  take(key,limit=this.limit){const t=Date.now(),bucket=(this.buckets.get(key)||[]).filter(x=>x>t-this.windowMs);if(bucket.length>=limit){this.buckets.set(key,bucket);return false}bucket.push(t);this.buckets.set(key,bucket);if(this.buckets.size>5000)for(const [k,v] of this.buckets)if(!v.some(x=>x>t-this.windowMs))this.buckets.delete(k);return true}
}

const safeDecode=value=>{try{return decodeURIComponent(value)}catch{return value}};
export const parseCookies=req=>{
  const out={};
  for(const item of String(req?.headers?.cookie||'').split(';')){
    const raw=item.trim();if(!raw)continue;const at=raw.indexOf('=');const key=safeDecode(at<0?raw:raw.slice(0,at)).trim();if(!key)continue;out[key]=safeDecode(at<0?'':raw.slice(at+1));
  }
  return out;
};
export const trustProxy=()=>process.env.SWITH_TRUST_PROXY==='1';
export const clientIp=req=>{const direct=req?.socket?.remoteAddress||'local';if(!trustProxy())return direct;return String(req?.headers?.['x-forwarded-for']||'').split(',')[0].trim()||direct};
export const secureRequest=req=>Boolean(req?.socket?.encrypted)||(trustProxy()&&String(req?.headers?.['x-forwarded-proto']||'').split(',')[0].trim().toLowerCase()==='https')||(process.env.APP_ENV==='production'&&String(process.env.APP_URL||'').toLowerCase().startsWith('https://'));
export const sessionCookieName=()=>/^[A-Za-z0-9_-]{1,64}$/.test(String(process.env.SWITH_SESSION_COOKIE||''))?String(process.env.SWITH_SESSION_COOKIE):'swith_session';
export function applySecurityHeaders(req,res,{scriptNonce=null}={}){
  res.setHeader('x-content-type-options','nosniff');
  res.setHeader('x-frame-options','SAMEORIGIN');
  res.setHeader('referrer-policy','strict-origin-when-cross-origin');
  res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('cross-origin-opener-policy','same-origin');
  const nonce=scriptNonce?` 'nonce-${String(scriptNonce).replace(/[^A-Za-z0-9+/_=-]/g,'')}'`:'';
  res.setHeader('content-security-policy',`default-src 'self'; base-uri 'self'; object-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'${nonce}; connect-src 'self' ws: wss:; worker-src 'self' blob:; form-action 'self'; frame-ancestors 'self'`);
  if(process.env.APP_ENV==='production'&&secureRequest(req))res.setHeader('strict-transport-security','max-age=31536000; includeSubDomains');
}
export const sessionCookie=(req,value,maxAge=2592000)=>{
  const age=maxAge==null?'':`; Max-Age=${Math.max(0,Math.trunc(Number(maxAge)||0))}`;
  return `${sessionCookieName()}=${encodeURIComponent(value||'')}; Path=/; HttpOnly; SameSite=Lax${age}${secureRequest(req)?'; Secure':''}`;
};
