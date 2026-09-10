export const testMeta=Object.freeze({id:'e2e-release-v5600',area:'release',version:'5600.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createAnalysisTarget} from '../studio/js/editor-core.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const cli=path.resolve(here,'../src/cli/main.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
async function wait(url,child){for(let i=0;i<140;i++){if(child.exitCode!=null)throw new Error(`dev server exited early (${child.exitCode})`);try{const r=await fetch(url);if(r.ok)return r}catch{}await sleep(50)}throw new Error(`release dev server timeout: ${url}`)}
const post=(url,data,headers={})=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(data)});
const requestWithHost=(port,host,pathName='/')=>new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path:pathName,headers:{host}},res=>{const chunks=[];res.on('data',d=>chunks.push(d));res.on('end',()=>resolve({status:res.statusCode||0,headers:res.headers,text:Buffer.concat(chunks).toString('utf8')}))});req.on('error',reject);req.end()});

export async function testE2EReleaseV5400(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-release-e2e-'));
  const source=`app ReleaseE2E {
  database MainDB {
    model User {
      id uuid primary auto
      email email unique index
      password hash
      name string
      createdAt datetime
    }
    model Project {
      id uuid primary auto
      ownerId uuid index
      name string
      createdAt datetime
    }
  }
  server function createProject(name: string) {
    require auth
    return MainDB.Project.add({ ownerId: auth.user.id, name: name, createdAt: now })
  }
  workflow ReleaseFlow {
    node Start type start x 40 y 80
    node End type end x 360 y 80
    edge Start success -> End id release_edge
  }
  page "/" Home {
    view {
      heading "Release E2E"
      text "Live preview"
    }
  }
}`;
  fs.writeFileSync(path.join(root,'app.swith'),source);
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,[cli,'dev',path.join(root,'app.swith'),'--port',String(port),'--strict-port'],{cwd:root,env:{...process.env,SWITH_DEPLOY_PUBLIC_AUTOVERIFY:'0'},stdio:['ignore','pipe','pipe']});
  let stderr='';child.stderr.on('data',d=>stderr+=d.toString());
  try{
    await wait(`${base}/__swith/preview/status`,child);
    const landing=await (await fetch(`${base}/`)).text();assert.match(landing,/Build software|From idea to deployed app/i,'public home must render');assert.match(landing,/SWITH INTELLIGENCE/i,'public home must surface always-on intelligence');
    const appResponse=await fetch(`${base}/app`);assert.equal(appResponse.status,200,'SaaS app shell must render');const appShell=await appResponse.text();assert.match(appShell,/data-settings-panel="intelligence"/,'Settings must expose Intelligence controls');assert.match(appShell,/data-theme-choice="light"/,'Settings must expose real light mode');
    assert.equal((await fetch(`${base}/ide`)).status,200,'Studio route must render');
    for(const route of ['/projects','/tutorial','/deployments','/domains','/monitoring','/team','/usage','/integrations','/notifications','/settings','/account','/activity','/onboarding','/login','/register'])assert.equal((await fetch(base+route)).status,200,`product route ${route} must render instead of a dead surface`);
    for(const asset of ['/style.css','/platform.css','/css/platform-adaptive.css','/app.js','/saas/app-controller.js','/js/preview.js'])assert.equal((await fetch(base+asset)).status,200,`frontend asset ${asset} must exist`);

    const project=await (await fetch(`${base}/__swith/project`)).json();assert.match(project.source,/ReleaseE2E/);assert.ok(project.files.includes('app.swith'));
    const saasReg=await post(`${base}/__swith/saas/register`,{name:'Presentation User',email:'presentation@example.com',password:'StrongPassword!5500'});assert.equal(saasReg.status,201);const cookie=(saasReg.headers.get('set-cookie')||'').split(';')[0];assert.match(cookie,/swith_session=/);const boot=await (await fetch(`${base}/__swith/saas/bootstrap`,{headers:{cookie}})).json();assert.equal(boot.authenticated,true);const slug=boot.projects?.[0]?.slug;assert.ok(slug,'registered SaaS user must have the current project');const intel=await (await fetch(`${base}/__swith/v2/code-intelligence?project=${encodeURIComponent(slug)}&file=app.swith&line=1&column=5&symbol=app&text=app%20ReleaseE2E`,{headers:{cookie}})).json();assert.equal(intel.kind,'code');assert.equal(intel.symbol,'app');assert.ok(intel.projectHealth&&Array.isArray(intel.recommendedTools),'double-click code intelligence must return real project analysis');
    const program=await (await fetch(`${base}/__swith/v2/program?project=${encodeURIComponent(slug)}`,{headers:{cookie}})).json(),callOffset=source.indexOf('MainDB.Project.add'),target=createAnalysisTarget(source,{projectId:slug,projectRevision:program.revision,file:'app.swith',fileRevision:1,editorInstanceId:'e2e-editor',selectionStart:callOffset,selectionEnd:callOffset+'MainDB.Project.add'.length,cursorOffset:callOffset+4,targetId:'e2e-exact-target'}),exactResponse=await post(`${base}/__swith/v2/code-intelligence`,{project:slug,target,source},{cookie}),exact=await exactResponse.json();assert.equal(exactResponse.status,200);assert.equal(exact.targetId,'e2e-exact-target');assert.equal(exact.analysisTarget.selectedText,'MainDB.Project.add({ ownerId: auth.user.id, name: name, createdAt: now })');assert.equal(exact.analysisTarget.startOffset,callOffset);assert.ok(Array.isArray(exact.references));
    const staleResponse=await post(`${base}/__swith/v2/code-intelligence`,{project:slug,target:{...target,projectRevision:program.revision-1},source},{cookie}),stale=await staleResponse.json();assert.equal(staleResponse.status,409);assert.equal(stale.error,'SWITH_ANALYSIS_TARGET_STALE');assert.equal(stale.currentRevision,program.revision);
    const csrfHeaders={cookie,'x-csrf-token':boot.csrf};
    const terminalWithoutCsrf=await post(`${base}/__swith/terminal`,{command:'check'},{cookie});assert.equal(terminalWithoutCsrf.status,403,'Terminal mutation must require CSRF once accounts exist');const restartWithoutCsrf=await post(`${base}/__swith/preview/restart`,{},{cookie});assert.equal(restartWithoutCsrf.status,403,'Preview restart must require CSRF once accounts exist');const dbWriteWithoutCsrf=await post(`${base}/__swith/db/delete`,{table:'Project',id:'forbidden'},{cookie});assert.equal(dbWriteWithoutCsrf.status,403,'Studio database mutations must require CSRF once accounts exist');
    const repoOverviewResponse=await fetch(`${base}/__swith/v2/repository?project=${encodeURIComponent(slug)}`,{headers:{cookie}}),repoOverview=await repoOverviewResponse.json();assert.equal(repoOverviewResponse.status,200);assert.match(repoOverview.repository.repo_uid,/^SR-\d{6}$/,'native Swith Repository must exist for the project');
    const repoRequestHeaders={...csrfHeaders,'x-request-id':'E2E-REPO-COMMIT-1'},repoCommit1=await post(`${base}/__swith/v2/repository/commit`,{project:slug,message:'E2E semantic baseline'},repoRequestHeaders),repoCommitBody1=await repoCommit1.json();assert.equal(repoCommit1.status,201);assert.equal(repoCommitBody1.ok,true);const repoCommit2=await post(`${base}/__swith/v2/repository/commit`,{project:slug,message:'E2E semantic baseline'},repoRequestHeaders),repoCommitBody2=await repoCommit2.json();assert.equal(repoCommit2.status,201);assert.equal(repoCommitBody2.operation.operation_id,repoCommitBody1.operation.operation_id,'idempotent repository retry must replay the same operation');const repoHistory=await (await fetch(`${base}/__swith/v2/repository/history?project=${encodeURIComponent(slug)}`,{headers:{cookie}})).json();assert.equal(repoHistory.items.filter(x=>x.message==='E2E semantic baseline').length,1,'idempotent retry must not duplicate commits');
    const repoCli=await (await post(`${base}/__swith/terminal`,{command:'swith repo info'},csrfHeaders)).json();assert.equal(repoCli.code,0);assert.match(repoCli.lines.join('\n'),/SWITH REPOSITORY/);
    const reservedDeploy=await post(`${base}/__swith/v2/projects/${encodeURIComponent(slug)}/test-deploy`,{subdomain:'www'},csrfHeaders),reservedError=await reservedDeploy.json();assert.equal(reservedDeploy.status,409);assert.equal(reservedError.error,'SWITH_SUBDOMAIN_RESERVED');const deployResponse=await post(`${base}/__swith/v2/projects/${encodeURIComponent(slug)}/test-deploy`,{subdomain:'222'},csrfHeaders),temporary=await deployResponse.json();assert.equal(deployResponse.status,201);assert.equal(temporary.item.status,'running');assert.equal(temporary.item.publicReady,false,'local child process must not fake public wildcard routing');assert.equal(temporary.item.routingStatus,'verifying-public-route');assert.match(temporary.item.public_url,/^https:\/\/222\.searchpoint\.pl$/);assert.ok(temporary.item.remainingSeconds>0&&temporary.item.remainingSeconds<=900);assert.equal(Date.parse(temporary.item.expires_at)-Date.parse(temporary.item.started_at),15*60*1000,'temporary deployment TTL must be exactly 15 minutes');const localApp=await fetch(temporary.item.local_url),localAppHtml=await localApp.text();assert.equal(localApp.headers.get('x-swith-app-runtime'),'1','temporary deploy must expose an app-only runtime');assert.match(localAppHtml,/Release E2E/);assert.doesNotMatch(localAppHtml,/Build software|SaaS shell|Studio/i,'temporary deploy root must not expose the Swith product shell');const localHealthResponse=await fetch(`${temporary.item.local_url}/__swith/deploy/health`),localHealth=await localHealthResponse.json();assert.equal(localHealth.mode,'app-only');assert.equal(String(localHealth.deploymentId),String(temporary.item.id),'app-only runtime health must identify the exact deployment');assert.equal(localHealth.runtime,'healthy');assert.ok(localHealth.pageCount>=1);const wildcardHealth=await requestWithHost(port,'222.searchpoint.pl','/__swith/deploy/health'),wildcardHealthJson=JSON.parse(wildcardHealth.text);assert.equal(wildcardHealth.status,200);assert.equal(wildcardHealth.headers['x-swith-deployment-id'],String(temporary.item.id));assert.equal(String(wildcardHealthJson.deploymentId),String(temporary.item.id));const wildcardLocal=await requestWithHost(port,'222.searchpoint.pl');assert.equal(wildcardLocal.status,200,'wildcard router must proxy an active deployment by Host');assert.equal(wildcardLocal.headers['x-swith-app-runtime'],'1');assert.match(wildcardLocal.text,/Release E2E/);const oldLocal=temporary.item.local_url,redeployResponse=await post(`${base}/__swith/v2/test-deploy/${temporary.item.id}/redeploy`,{},csrfHeaders),redeployed=await redeployResponse.json();assert.equal(redeployResponse.status,200);assert.equal(redeployed.item.id,temporary.item.id);assert.notEqual(redeployed.item.local_url,oldLocal,'replacement runtime must pass health check before atomic local swap');assert.equal(redeployed.item.publicReady,false);const stoppedResponse=await post(`${base}/__swith/v2/test-deploy/${temporary.item.id}/stop`,{},csrfHeaders),stopped=await stoppedResponse.json();assert.equal(stoppedResponse.status,200);assert.equal(stopped.item.status,'stopped');assert.equal(stopped.item.routingStatus,'removed');const stoppedRoute=await requestWithHost(port,'222.searchpoint.pl');assert.equal(stoppedRoute.status,404,'stopped deployment must be removed from wildcard routing immediately');const expiringResponse=await post(`${base}/__swith/v2/projects/${encodeURIComponent(slug)}/test-deploy`,{subdomain:'223'},csrfHeaders),expiring=await expiringResponse.json();assert.equal(expiringResponse.status,201);const controlDb=new DatabaseSync(path.join(root,'.swith','platform.sqlite'));controlDb.prepare("UPDATE test_deploy_sessions SET expires_at=? WHERE id=?").run(new Date(Date.now()-1000).toISOString(),expiring.item.id);controlDb.close();const expiredRoute=await requestWithHost(port,'223.searchpoint.pl');assert.equal(expiredRoute.status,404,'expired 15-minute deployment must leave wildcard routing');const afterExpiry=await (await fetch(`${base}/__swith/v2/projects/${encodeURIComponent(slug)}/test-deploy`,{headers:{cookie}})).json(),expired=afterExpiry.items.find(x=>x.id===expiring.item.id);assert.equal(expired.status,'expired');assert.equal(expired.routingStatus,'removed');
    const initialPreview=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(initialPreview.status,'ready');assert.ok(initialPreview.buildId);

    const edited=source.replace('Live preview','Live preview hot update');
    const compiled=await (await post(`${base}/__swith/compile`,{source:edited})).json();assert.equal(compiled.diagnostics.filter(x=>x.level==='error').length,0);assert.ok(compiled.preview?.buildId);
    const good=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(good.status,'ready');assert.ok(good.buildId);
    const previewHtml=await (await fetch(`${base}/__swith/preview/`)).text();assert.match(previewHtml,/Live preview hot update/);
    const rapidSources=Array.from({length:6},(_,i)=>source.replace('Live preview',`Live preview rapid ${i+1}`)),rapidResponses=await Promise.all(rapidSources.map(text=>post(`${base}/__swith/compile`,{source:text}))),rapidPayloads=await Promise.all(rapidResponses.map(r=>r.json())),rapidBuilds=rapidPayloads.map(x=>x.preview?.buildId).filter(Boolean);assert.equal(rapidBuilds.length,6,'rapid valid edits must all produce preview revisions');for(const id of rapidBuilds){const fragment=await fetch(`${base}/__swith/preview/fragment?build=${encodeURIComponent(id)}`);assert.equal(fragment.status,200,`HMR fragment ${id} must remain available during rapid edits`)}
    const recoveredCompile=await (await post(`${base}/__swith/compile`,{source:edited})).json();assert.equal(recoveredCompile.diagnostics.filter(x=>x.level==='error').length,0);const stableGood=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(stableGood.status,'ready');assert.equal(stableGood.routes.length,1,'nested Program Model pages must be exposed to Preview routing metadata');

    const emptyPageSource='app EmptySurface {\n page "/" Home {\n  view {\n  }\n }\n}';const emptyCompile=await (await post(`${base}/__swith/compile`,{source:emptyPageSource})).json();assert.equal(emptyCompile.diagnostics.filter(x=>x.level==='error').length,0,'an empty page can be syntactically valid');assert.equal(emptyCompile.preview.ok,false,'a structurally blank page must fail the Preview executable gate');assert.equal(emptyCompile.executable.accepted,false);const afterEmptyCompile=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(afterEmptyCompile.buildId,stableGood.buildId,'structurally blank output must not replace last-good');assert.ok(afterEmptyCompile.previewErrors.some(x=>x.code==='SWITH_PREVIEW_EMPTY_PAGES'));
    const emptySaved=await (await post(`${base}/__swith/save`,{source:emptyPageSource},csrfHeaders)).json();assert.equal(emptySaved.ok,true);assert.equal(emptySaved.executable,false,'save success is persistence, not executable success');assert.equal(emptySaved.usingLastGood,true);const runtimeAfterEmptySave=await (await fetch(`${base}/__swith/runtime`)).json();assert.equal(runtimeAfterEmptySave.db.ok,true,'a compile-valid but Preview-invalid save must not replace the executable runtime');const previewAfterEmptySave=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(previewAfterEmptySave.buildId,stableGood.buildId);
    const restoreAfterEmpty=await (await post(`${base}/__swith/save`,{source:edited},csrfHeaders)).json();assert.equal(restoreAfterEmpty.executable,true);const stableAfterEmpty=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(stableAfterEmpty.status,'ready');

    const bad=await (await post(`${base}/__swith/compile`,{source:'app Broken { page "/" Home {'})).json();assert.ok(bad.diagnostics.some(x=>x.level==='error'),'invalid code must produce diagnostics');
    const afterBad=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(afterBad.buildId,stableAfterEmpty.buildId,'compile error must preserve last-good preview');
    const afterBadHtml=await (await fetch(`${base}/__swith/preview/`)).text();assert.match(afterBadHtml,/Live preview hot update/,'last-good preview must remain visible');
    const invalidSaved=await (await post(`${base}/__swith/save`,{source:'app Broken { page "/" Home {'},csrfHeaders)).json();assert.equal(invalidSaved.ok,true,'source persistence may succeed even when the revision is not executable');assert.equal(invalidSaved.executable,false);assert.equal(invalidSaved.usingLastGood,true);const runtimeAfterInvalidSave=await (await fetch(`${base}/__swith/runtime`)).json();assert.equal(runtimeAfterInvalidSave.db.ok,true,'invalid saved code must not kill the last-good runtime');const previewAfterInvalidSave=await (await fetch(`${base}/__swith/preview/status`)).json();assert.equal(previewAfterInvalidSave.buildId,stableAfterEmpty.buildId,'invalid saved code must keep the executable preview revision');

    const saved=await (await post(`${base}/__swith/save`,{source:edited},csrfHeaders)).json();assert.equal(saved.ok,true);assert.equal(saved.executable,true);assert.equal(saved.usingLastGood,false);assert.ok(fs.readFileSync(path.join(root,'app.swith'),'utf8').includes('hot update'));
    const hist=await (await fetch(`${base}/__swith/history`)).json();assert.ok(Array.isArray(hist));assert.ok(hist.length>=1,'real save must produce recoverable history');

    const register=await (await post(`${base}/__swith/auth/register`,{email:'release@example.com',password:'StrongPassword!5400',name:'Release'})).json();assert.equal(register.ok,true);assert.ok(register.token);
    const rpc=await (await post(`${base}/__swith/rpc/createProject`,{args:['Real project']},{authorization:`Bearer ${register.token}`})).json();assert.equal(rpc.ok,true);assert.equal(rpc.value.name,'Real project');
    const rows=await (await fetch(`${base}/__swith/db/rows?table=Project`)).json();assert.ok(rows.items.some(x=>x.name==='Real project'),'database write must be real');const query=await (await post(`${base}/__swith/db/query`,{table:'Project',search:'real',searchFields:['name'],sort:[{field:'name',dir:'asc'}],page:1,size:25})).json();assert.equal(query.total,1,'Data Query Studio contract must use the live NovaLite repository');assert.equal(query.items[0].name,'Real project');

    const capability=await (await post(`${base}/__swith/runtime/capability/validation.rule.email`,{input:{value:'release@example.com'}})).json();assert.equal(capability.ok,true);assert.ok(capability.value!==undefined,'native capability must execute through runtime');
    const unsupported=await post(`${base}/__swith/runtime/capability/database.database.migrate`,{input:{}});assert.ok(unsupported.status>=400,'unsupported capability must never return fake success');

    const terminal=await (await post(`${base}/__swith/terminal`,{command:'check'},csrfHeaders)).json();assert.equal(terminal.code,0,'embedded terminal must execute a real command');
    const restarted=await (await post(`${base}/__swith/preview/restart`,{},csrfHeaders)).json();assert.equal(restarted.ok,true);assert.equal(restarted.status,'ready');
    const runtime=await (await fetch(`${base}/__swith/runtime`)).json();assert.equal(runtime.db.ok,true);assert.ok(Array.isArray(runtime.requests));
  }finally{
    child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1200)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true});
  }
  assert.equal(stderr.includes('UnhandledPromiseRejection'),false,stderr);
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{await testE2EReleaseV5400();console.log('PASS e2e-release-v5400')}catch(e){console.error(e?.stack||e);process.exitCode=1}
}
