export const testMeta=Object.freeze({id:'compatibility-workspace-v7300',area:'workspace',version:'7300.0'});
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
async function wait(url,child,stderr){for(let i=0;i<100;i++){if(child.exitCode!=null)throw new Error(`dev exited ${child.exitCode}: ${stderr()}`);try{const r=await fetch(url);if(r.ok)return r}catch{}await sleep(50)}throw new Error(`timeout ${url}\n${stderr()}`)}

export async function testCompatibilityWorkspaceV7300(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-compat-v7300-'));
  fs.writeFileSync(path.join(root,'index.html'),'<!doctype html><title>Foreign Stack</title><h1>Hello HTML</h1>');
  fs.writeFileSync(path.join(root,'styles.css'),'body{font-family:sans-serif}');fs.writeFileSync(path.join(root,'app.js'),'console.log("hello")');
  const port=await freePort(),base=`http://127.0.0.1:${port}`;let stderr='';const child=spawn(process.execPath,[cli,'dev',root,'--port',String(port),'--strict-port'],{cwd:root,stdio:['ignore','pipe','pipe']});child.stderr.on('data',d=>stderr+=d.toString());
  try{
    await wait(`${base}/__swith/project`,child,()=>stderr);
    const project=await (await fetch(`${base}/__swith/project`)).json();assert.equal(project.compatibility,true);assert.equal(project.workspaceProfile.id,'web');assert.equal(project.workspaceMeta.needsLanguageChoice,true,'an unconfigured foreign folder should open with an inferred profile and ask the user to confirm it');assert.equal(project.intelligenceTier,'compatibility');assert.equal(project.relativeFile,'index.html');assert.ok(project.files.includes('styles.css'));assert.match(project.compatibilityReason,/Typed AST|Semantic Kernel/);
    const languageChoice=await fetch(`${base}/__swith/workspace/language`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({languageProfile:'web'})});assert.equal(languageChoice.status,200);const selected=await languageChoice.json();assert.equal(selected.compatibility,true);const afterChoice=await (await fetch(`${base}/__swith/project`)).json();assert.equal(afterChoice.workspaceMeta.needsLanguageChoice,false);assert.equal(afterChoice.workspaceProfile.id,'web');
    const compiled=await (await fetch(`${base}/__swith/compile`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source:project.source})})).json();assert.equal(compiled.compatibility,true);assert.equal(compiled.executable.accepted,false);assert.equal(compiled.diagnostics.length,0,'foreign code must not receive fake Swith parser errors');
    const screens=await (await fetch(`${base}/__swith/screens/status`)).json();assert.equal(screens.status,'limited');assert.equal(screens.live,false);assert.equal(screens.profile,'web');
    const runtime=await (await fetch(`${base}/__swith/runtime`)).json();assert.equal(runtime.status,'unavailable');assert.equal(runtime.mode,'compatibility');
    const dist=await (await fetch(`${base}/__swith/dist/status`)).json();assert.equal(dist.status,'limited');
    const distBuild=await fetch(`${base}/__swith/dist/build`,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});assert.equal(distBuild.status,409);
    const file=await (await fetch(`${base}/__swith/file?path=${encodeURIComponent('app.js')}`)).json();assert.match(file.source,/hello/);
    const save=await (await fetch(`${base}/__swith/file`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({path:'app.js',source:'console.log("changed")'})})).json();assert.equal(save.ok,true);assert.match(fs.readFileSync(path.join(root,'app.js'),'utf8'),/changed/);
    const ide=await (await fetch(`${base}/ide`)).text();assert.match(ide,/COMPATIBLE WORKSPACE/);assert.match(ide,/Language & workspace options/);
  }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1200)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
