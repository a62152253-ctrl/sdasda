import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {safeProjectPath} from '../src/cli/workspace-fs.js';
import {parseCookies,sessionCookie,sessionCookieName} from '../src/platform/http-security.js';

export const testMeta=Object.freeze({id:'final-hardening-v8280',area:'security-release',version:'8280.0.0'});
const here=path.dirname(fileURLToPath(import.meta.url)),cli=path.resolve(here,'../src/cli/main.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
async function wait(url,child){for(let i=0;i<100;i++){if(child.exitCode!=null)throw new Error('v8280 dev server exited early');try{const r=await fetch(url);if(r.status<500)return}catch{}await sleep(60)}throw new Error('v8280 dev server timeout')}
const jsonPost=(url,body,headers={})=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});

export default async function testFinalHardeningV8280(){
  const pureRoot=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8280-path-'));
  try{
    fs.mkdirSync(path.join(pureRoot,'.swith'),{recursive:true});
    assert.equal(safeProjectPath(pureRoot,'folder/../.swith/control.sqlite'),null,'canonical traversal must not enter .swith metadata');
    assert.doesNotThrow(()=>parseCookies({headers:{cookie:'bad=%E0%A4%A; normal=value'}}),'malformed cookie encoding must never crash request parsing');
    const old=process.env.SWITH_SESSION_COOKIE;process.env.SWITH_SESSION_COOKIE='custom_session';
    assert.equal(sessionCookieName(),'custom_session');
    assert.ok(!sessionCookie({headers:{},socket:{}},'x',null).includes('Max-Age='),'non-remembered login must use a browser-session cookie');
    if(old==null)delete process.env.SWITH_SESSION_COOKIE;else process.env.SWITH_SESSION_COOKIE=old;
  }finally{fs.rmSync(pureRoot,{recursive:true,force:true})}

  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8280-server-')),file=path.join(root,'app.swith');
  fs.writeFileSync(file,'app FinalGate { page "/" Home { view { heading "Ready" } } }\n');
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,[cli,'dev',file,'--port',String(port),'--strict-port'],{cwd:root,env:{...process.env,APP_ENV:'production',APP_URL:'https://swith.example',SWITH_REQUIRE_AUTH:'1',SWITH_EXPOSE_LOCAL_TOKENS:'0',SWITH_RATE_LIMIT_PER_MINUTE:'500'},stdio:['ignore','pipe','pipe']});
  try{
    await wait(`${base}/login`,child);
    const login=await fetch(`${base}/login`),csp=login.headers.get('content-security-policy')||'',html=await login.text(),m=csp.match(/'nonce-([^']+)'/);
    assert.equal(login.status,200);assert.ok(m?.[1],'HTML responses must receive a CSP script nonce');assert.ok(html.includes(`<script nonce="${m[1]}">`),'inline bootstrap script must carry the response CSP nonce');
    assert.equal((await fetch(`${base}/__swith/project`)).status,401,'control-plane source must not be public');
    assert.equal((await jsonPost(`${base}/__nova/compile`,{source:'app X {}'})).status,401,'Nova compatibility compile must share auth boundary');

    const reg=await jsonPost(`${base}/__swith/saas/register`,{email:'owner8280@example.com',password:'VeryStrongPassword8280!',name:'Owner 8280'});assert.equal(reg.status,201);
    const regBody=await reg.json(),setCookie=reg.headers.get('set-cookie')||'',cookie=setCookie.split(';')[0];assert.ok(cookie&&regBody.csrf,'registration must issue session + CSRF');
    assert.equal((await fetch(`${base}/__swith/project`,{headers:{cookie}})).status,200,'registered workspace owner must access its current project');
    const traversal=await fetch(`${base}/__swith/file?path=${encodeURIComponent('folder/../.swith/control.sqlite')}`,{headers:{cookie}});assert.notEqual(traversal.status,200,'reserved .swith metadata must stay unreadable after canonical traversal');

    const noCsrf=await jsonPost(`${base}/__swith/compile`,{source:'app FinalGate { page "/" Home { view { heading "Ready" } } }'},{cookie});assert.equal(noCsrf.status,403,'compile mutation must require CSRF');
    const yesCsrf=await jsonPost(`${base}/__swith/compile`,{source:'app FinalGate { page "/" Home { view { heading "Ready" } } }'},{cookie,'x-csrf-token':regBody.csrf});assert.equal(yesCsrf.status,200,'authorized compile should remain usable');

    const reset=await jsonPost(`${base}/__swith/v2/account/password-reset/request`,{email:'owner8280@example.com'});assert.equal(reset.status,200);const resetBody=await reset.json();assert.equal('token' in resetBody,false,'production reset endpoint must not expose recovery secrets');
    const audit=await fetch(`${base}/__swith/platform/audit?limit=-100`,{headers:{cookie}});assert.equal(audit.status,200,'negative audit limits must be safely bounded, not fail open');
    const malformed=await fetch(`${base}/__swith/v2/knowledge/entry/%E0%A4%A`,{headers:{cookie}});assert.equal(malformed.status,400,'malformed encoded route segments must fail as a client error');const malformedBody=await malformed.json();assert.equal('stack' in malformedBody&&Boolean(malformedBody.stack),false,'production structured errors must not leak stack traces');
    const malformedCore=await fetch(`${base}/__swith/language/entry/%E0%A4%A`,{headers:{cookie}});assert.equal(malformedCore.status,400,'core control routes must also reject malformed URL encoding without a 500');
  }finally{
    child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1200)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true});
  }
}
