export const testMeta=Object.freeze({id:'runtime-executable-gate-v6100',area:'screen-runtime',version:'6100.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url)),cli=path.resolve(here,'../src/cli/main.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const post=(url,data)=>fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});

export async function testRuntimeExecutableGateV6100(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-runtime-gate-')),file=path.join(root,'app.swith'),port=await freePort(),base=`http://127.0.0.1:${port}`;
  fs.writeFileSync(file,'app BlankBoot {\n page "/" Home {\n  view {\n  }\n }\n}\n');
  const child=spawn(process.execPath,[cli,'dev',file,'--port',String(port),'--strict-port'],{cwd:root,stdio:['ignore','pipe','pipe']});let stderr='';child.stderr.on('data',d=>stderr+=d);
  try{
    let status=null;for(let i=0;i<160;i++){if(child.exitCode!=null)throw new Error(`server exited (${child.exitCode}) ${stderr}`);try{const r=await fetch(`${base}/__swith/screens/status`);if(r.ok){status=await r.json();break}}catch{}await sleep(40)}
    assert.equal(status?.status,'screen-error');assert.equal(status?.buildId,null,'an invalid initial Screen render must not create last-good');
    const blocked=await fetch(`${base}/__swith/runtime`),blockedJson=await blocked.json();assert.equal(blocked.status,409);assert.equal(blockedJson.error,'SWITH_RUNTIME_NO_EXECUTABLE_BUILD','runtime must never boot a Screen-rejected initial revision');
    const good='app Recovered {\n page "/" Home {\n  view {\n   heading "Recovered runtime" level 1\n  }\n }\n}\n',saved=await (await post(`${base}/__swith/save`,{source:good})).json();assert.equal(saved.executable,true);
    const runtime=await fetch(`${base}/__swith/runtime`);assert.equal(runtime.status,200,'a later executable save must recover the blocked runtime');const recovered=await (await fetch(`${base}/__swith/screens/status`)).json();assert.equal(recovered.status,'ready');assert.ok(recovered.buildId);
  }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(800)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
