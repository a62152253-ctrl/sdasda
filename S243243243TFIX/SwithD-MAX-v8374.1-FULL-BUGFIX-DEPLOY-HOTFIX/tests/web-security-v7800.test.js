import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {SwithEvent,SwithEventTarget,SwithStorage,SwithBlob,SwithFormData,readableFrom,collectStream} from '../src/webapi/index.js';
import {createCsrfToken,verifyCsrfToken} from '../src/security/v2/csrf.js';
import {escapeHtml,redactSecrets} from '../src/security/v2/encoding.js';
import {inspectOutboundUrl} from '../src/security/v2/ssrf.js';
import {safePath} from '../src/security/v2/path.js';
import {secureHeaders} from '../src/security/v2/headers.js';
import {hashPassword,verifyPassword} from '../src/security/v2/password.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'web-security-v7800',area:'web-security',version:'7800.0.0'};
export async function testWebSecurityV7800(){
  const target=new SwithEventTarget();let count=0;target.addEventListener('save',()=>count++,{once:true});
  const cancel=new SwithEvent('save',{cancelable:true});target.addEventListener('save',e=>e.preventDefault());
  assert(target.dispatchEvent(cancel)===false&&cancel.defaultPrevented,'cancelable event semantics failed');target.dispatchEvent(new SwithEvent('save'));assert(count===1,'once listener should execute once');
  const storage=new SwithStorage();storage.setItem('n',7);assert(storage.getItem('n')==='7'&&storage.length===1,'Storage should follow string semantics');
  const blob=new SwithBlob(['hello',' world'],{type:'text/plain'});assert(blob.size===11&&await blob.text()==='hello world','Blob semantics failed');
  const fd=new SwithFormData();fd.append('tag','a');fd.append('tag','b');assert(fd.getAll('tag').join(',')==='a,b','FormData duplicate values failed');
  const collected=await collectStream(readableFrom(['a','b']));assert(collected.length===2,'stream collection failed');

  const token=createCsrfToken();assert(verifyCsrfToken(token,token),'fresh CSRF token should verify');assert(!verifyCsrfToken(token,token+'x'),'tampered CSRF token must fail');
  assert(escapeHtml('<script>"x"</script>').includes('&lt;script&gt;'),'HTML escaping failed');
  const redacted=redactSecrets({password:'secret',nested:{token:'abc'},safe:'ok'});assert(redacted.password==='[REDACTED]'&&redacted.nested.token==='[REDACTED]'&&redacted.safe==='ok','secret redaction failed');
  assert(!inspectOutboundUrl('https://127.0.0.1').ok&&!inspectOutboundUrl('https://localhost').ok,'SSRF policy must block loopback');
  assert(inspectOutboundUrl('https://example.com').ok,'SSRF policy should allow normal public HTTPS URL');
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-sec-'));try{let escaped=false;try{safePath(root,'../escape')}catch{escaped=true}assert(escaped,'safePath must reject traversal')}finally{fs.rmSync(root,{recursive:true,force:true})}
  const headers=secureHeaders();assert(headers['content-security-policy']&&headers['strict-transport-security']&&headers['x-content-type-options']==='nosniff','secure header baseline missing');
  const password=await hashPassword('correct horse battery staple',{N:1024});assert(await verifyPassword('correct horse battery staple',password),'password hash verify failed');assert(!(await verifyPassword('wrong password',password)),'wrong password should not verify');
}
