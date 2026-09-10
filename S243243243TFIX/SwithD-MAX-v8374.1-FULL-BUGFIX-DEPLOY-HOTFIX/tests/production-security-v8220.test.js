import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {clientIp,sessionCookie} from '../src/platform/http-security.js';import {ok,eq} from './assert.js';
export const testMeta=Object.freeze({id:'production-security-v8220',area:'security',version:'8220.0.0'});
const here=path.dirname(fileURLToPath(import.meta.url)),cli=path.resolve(here,'../src/cli/main.js');
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function wait(url,child){for(let i=0;i<100;i++){if(child.exitCode!=null)throw new Error('production dev server exited early');try{const r=await fetch(url);if(r.status<500)return}catch{}await sleep(60)}throw new Error('production server timeout')}
export async function testProductionSecurityV8220(){
  const old={trust:process.env.SWITH_TRUST_PROXY,env:process.env.APP_ENV,url:process.env.APP_URL};
  try{
    process.env.SWITH_TRUST_PROXY='0';eq(clientIp({headers:{'x-forwarded-for':'203.0.113.9'},socket:{remoteAddress:'127.0.0.1'}}),'127.0.0.1','must ignore spoofed X-Forwarded-For when proxy trust is disabled');
    process.env.SWITH_TRUST_PROXY='1';eq(clientIp({headers:{'x-forwarded-for':'203.0.113.9, 10.0.0.2'},socket:{remoteAddress:'127.0.0.1'}}),'203.0.113.9','trusted proxy should expose original client IP');
    process.env.APP_ENV='production';process.env.APP_URL='https://swith.example';const cookie=sessionCookie({headers:{},socket:{remoteAddress:'127.0.0.1'}},'token');ok(cookie.includes('; Secure'),'production HTTPS session cookies must be Secure');ok(cookie.includes('HttpOnly')&&cookie.includes('SameSite=Lax'),'session cookie baseline missing');
  }finally{for(const [k,v] of Object.entries({SWITH_TRUST_PROXY:old.trust,APP_ENV:old.env,APP_URL:old.url})){if(v==null)delete process.env[k];else process.env[k]=v}}

  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-prod-security-v8220-')),file=path.join(root,'app.swith');
  fs.writeFileSync(file,'app ProdGate { page "/" Home { view { heading "Prod" } } }\n');const port=await freePort();
  const child=spawn(process.execPath,[cli,'dev',file,'--port',String(port),'--strict-port'],{cwd:root,env:{...process.env,APP_ENV:'production',APP_URL:`https://swith.example`,SWITH_REQUIRE_AUTH:'1',SWITH_TRUST_PROXY:'1',SWITH_AUTH_RATE_LIMIT_PER_MINUTE:'7',SWITH_RATE_LIMIT_PER_MINUTE:'60'},stdio:['ignore','pipe','pipe']});
  try{
    await wait(`http://127.0.0.1:${port}/`,child);
    const project=await fetch(`http://127.0.0.1:${port}/__swith/project`);eq(project.status,401,'production control-plane reads must require authentication');
    const logs=await fetch(`http://127.0.0.1:${port}/__swith/logs`);eq(logs.status,401,'production logs must require authentication');
    const bootstrap=await fetch(`http://127.0.0.1:${port}/__swith/saas/bootstrap`);eq(bootstrap.status,200,'public auth bootstrap must remain reachable');
    const html=await fetch(`http://127.0.0.1:${port}/login`);eq(html.status,200,'login page must remain public');
  }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1000)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
