export const testMeta=Object.freeze({id:'e2e-release-v7300',area:'release',version:'7300.0.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const here=path.dirname(fileURLToPath(import.meta.url)),cli=path.resolve(here,'../src/cli/main.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
async function wait(url,child,stderr){for(let i=0;i<140;i++){if(child.exitCode!=null)throw new Error(`dev server exited ${child.exitCode}: ${stderr()}`);try{const r=await fetch(url);if(r.ok)return r}catch{}await sleep(50)}throw new Error(`dev server timeout: ${url}\n${stderr()}`)}
const post=(url,data,headers={})=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)});

export async function testE2EReleaseV7300(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v7300-e2e-'));
 fs.mkdirSync(path.join(root,'pages'),{recursive:true});
 fs.mkdirSync(path.join(root,'.swith'),{recursive:true});
 fs.writeFileSync(path.join(root,'.swith','workspace.json'),JSON.stringify({version:7300,languageProfile:'swith',intelligenceTier:'full'},null,2));
 fs.writeFileSync(path.join(root,'app.swith'),`app Release7300 { meta { title "Release 7300" } }\n`);
 fs.writeFileSync(path.join(root,'pages','home.swith'),`page "/" Home { view { main { heading "Release 7300" level 1 text "Frozen Screens" } } }\n`);
 fs.writeFileSync(path.join(root,'pages','dashboard.swith'),`page "/dashboard" Dashboard { view { main { heading "Dashboard" level 1 text "Frozen screen" } } }\n`);
 const port=await freePort(),base=`http://127.0.0.1:${port}`;
 let stderr='';const child=spawn(process.execPath,[cli,'dev',path.join(root,'app.swith'),'--port',String(port),'--strict-port'],{cwd:root,env:{...process.env,HOME:root,USERPROFILE:root,OneDrive:''},stdio:['ignore','pipe','pipe']});child.stderr.on('data',d=>stderr+=d.toString());
 try{
   await wait(`${base}/__swith/screens/status`,child,()=>stderr);
   const project=await (await fetch(`${base}/__swith/project`)).json();
   assert.ok(project.sourceGraph.count>=3,'dev must load the whole multi-file workspace');
   const status=await (await fetch(`${base}/__swith/screens/status`)).json();
   assert.equal(status.live,false);assert.equal(status.mode,'screens');assert.ok(status.screens.some(x=>x.route==='/dashboard'));
   const shot=await fetch(`${base}/__swith/screens/render?route=%2Fdashboard&viewport=desktop&theme=dark`),html=await shot.text();
   assert.equal(shot.status,200);assert.equal(shot.headers.get('x-swith-screen-snapshot'),'1');assert.match(html,/Dashboard/);assert.doesNotMatch(html,/EventSource\('\/__swith\/preview\/events/);
   assert.equal((await fetch(`${base}/dist`)).status,200,'DIST product page must exist');
   assert.equal((await fetch(`${base}/deployments`)).status,404,'removed deployment UI route must stay removed');
   const distResponse=await post(`${base}/__swith/dist/build`,{}),dist=await distResponse.json();assert.equal(distResponse.status,200);assert.equal(dist.ok,true);assert.equal(dist.manifest.kind,'SwithDistribution');
   assert.equal(dist.destination,'downloads');assert.ok(dist.output.startsWith(path.join(root,'Downloads')),'default DIST must be outside the source project in the user Downloads folder');for(const rel of ['public/index.html','server/server.mjs','DIST_MANIFEST.json','README_DIST.md','server-config/apache2-vhost.example.conf','server-config/nginx.example.conf'])assert.ok(fs.existsSync(path.join(dist.output,rel)),`missing DIST file ${rel}`);
   const landing=await (await fetch(base+'/')).text();assert.doesNotMatch(landing,/15-minute deploy|searchpoint\.pl deploy/i);assert.match(landing,/DIST|portable/i);
 }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1200)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
