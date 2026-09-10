import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ok,eq} from './assert.js';

export const testMeta=Object.freeze({id:'new-file-runtime-v8260',area:'studio-e2e',version:'8374.0.0'});
const here=path.dirname(fileURLToPath(import.meta.url));
const cli=path.resolve(here,'../src/cli/main.js');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const freePort=()=>new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port))})});
async function waitReady(base,child){for(let i=0;i<100;i++){if(child.exitCode!=null)throw new Error(`dev server exited early (${child.exitCode})`);try{const response=await fetch(`${base}/__swith/project`);if(response.ok)return}catch{}await sleep(70)}throw new Error('dev server did not become ready')}
async function post(base,pathname,body){return await (await fetch(`${base}${pathname}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})).json()}

export async function testNewFileRuntimeV8260(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-new-file-v8260-'));
  const entry=path.join(root,'app.swith');
  fs.writeFileSync(entry,'app NewFileRuntime {\n  page "/" Home { view { heading "Home" } }\n}\n');
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,[cli,'dev',entry,'--port',String(port),'--strict-port'],{cwd:root,stdio:['ignore','pipe','pipe']});
  let stderr='';child.stderr.on('data',chunk=>stderr+=chunk);
  try{
    await waitReady(base,child);
    const created=await post(base,'/__swith/files/create',{kind:'file',path:'features/user-profile.swith'});
    ok(created.ok,'create-file endpoint must succeed');
    eq(created.path,'features/user-profile.swith');
    ok(/^module UserProfile \{/.test(created.source),'create response must contain a readable Swith module scaffold');
    ok(created.source.includes('Start building here.'),'new file should not look like a blank/black document');
    const opened=await (await fetch(`${base}/__swith/file?path=${encodeURIComponent(created.path)}`)).json();
    eq(opened.source,created.source,'create response and subsequent file read must be identical');
    const project=await (await fetch(`${base}/__swith/project`)).json();
    ok(project.files.includes(created.path),'new file must immediately enter the project file graph');
    eq(project.version,'8374.0.0','runtime and Studio package must expose one release identity');
    const compiled=await post(base,'/__swith/compile',{source:project.source});
    ok(!(compiled.diagnostics||[]).some(x=>x.level==='error'),`workspace must remain compilable after create: ${JSON.stringify(compiled.diagnostics||[])}`);
  }finally{
    child.kill('SIGTERM');
    await Promise.race([new Promise(resolve=>child.once('exit',resolve)),sleep(1200)]);
    if(child.exitCode==null)child.kill('SIGKILL');
    fs.rmSync(root,{recursive:true,force:true});
  }
  ok(!/unhandled|uncaught/i.test(stderr),'new-file flow must not emit unhandled runtime errors');
}
