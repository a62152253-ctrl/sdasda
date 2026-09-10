import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';

const root=process.cwd(),web=path.join(root,'production-web');
const php=process.env.SWITH_PHP_CLI||'php';
const sqliteProbe=spawnSync(php,['-r','exit(extension_loaded("pdo_sqlite")?0:1);'],{stdio:'ignore'});
if(sqliteProbe.status!==0){
  console.log('SKIP production-php-v8374.integration · local PHP has no pdo_sqlite; static production gate still ran');
  process.exit(0);
}
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'swith-php-v8374-'));
const home=path.join(tmp,'home'),data=path.join(tmp,'data');fs.mkdirSync(home,{recursive:true});fs.mkdirSync(data,{recursive:true});
const port=await freePort();
fs.writeFileSync(path.join(home,'swith-production.env'),`APP_ENV=development\nAPP_URL=http://127.0.0.1:${port}\nSWITH_MODE=TEST\nSWITH_DEBUG=1\nSWITH_REQUIRE_AUTH=1\nSWITH_DATA_DIR=${data.replaceAll('\\','/')}\nSWITH_ROOT_DOMAIN=localhost\n`);
const child=spawn(php,['-S',`127.0.0.1:${port}`,'-t',web],{cwd:root,env:{...process.env,HOME:home,SWITH_DATA_DIR:data,APP_ENV:'development',SWITH_DEBUG:'1'},stdio:['ignore','pipe','pipe']});
let serverLog='';child.stdout.on('data',d=>serverLog+=d);child.stderr.on('data',d=>serverLog+=d);
let cookie='';
async function req(route,{method='GET',body,csrf}={}){
  const headers={};if(body!==undefined)headers['content-type']='application/json';if(cookie)headers.cookie=cookie;if(csrf)headers['x-csrf-token']=csrf;
  const r=await fetch(`http://127.0.0.1:${port}${route}`,{method,headers,body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});
  const sc=r.headers.get('set-cookie');if(sc)cookie=sc.split(';')[0];const text=await r.text();let json=null;try{json=JSON.parse(text)}catch{}
  return {status:r.status,text,json,headers:r.headers};
}
try{
  let healthy=false;for(let i=0;i<50;i++){try{const h=await req('/health.php');if(h.status===200){healthy=true;break}}catch{}await sleep(50)}
  assert.ok(healthy,`PHP server did not become healthy\n${serverLog}`);
  const h=await req('/health.php');assert.equal(h.json.version,'8374');assert.equal(h.json.database_integrity,'ok');
  let r=await req('/swith-api.php?route=/__swith/saas/register',{method:'POST',body:{name:'QA User',email:'qa8374@example.com',password:'StrongPassword8374!'}});assert.equal(r.status,200);assert.equal(r.json.ok,true);
  r=await req('/swith-api.php?route=/__swith/saas/bootstrap');assert.equal(r.status,200);assert.equal(r.json.authenticated,true);const csrf=r.json.csrf;assert.ok(csrf);
  r=await req('/swith-api.php?route=/__swith/v2/projects',{method:'POST',body:'{broken',csrf});assert.equal(r.status,400);assert.equal(r.json.code,'INVALID_JSON');
  r=await req('/swith-api.php?route=/__swith/v2/projects',{method:'POST',body:{name:'QA App',description:'integration'},csrf});assert.equal(r.status,201);const slug=r.json.project.slug;assert.ok(slug);
  r=await req(`/swith-api.php?route=/__swith/files/create?project=${encodeURIComponent(slug)}`,{method:'POST',body:{kind:'folder',path:'src'},csrf});assert.equal(r.status,201);
  r=await req(`/swith-api.php?route=/__swith/files/create?project=${encodeURIComponent(slug)}`,{method:'POST',body:{kind:'file',path:'src/main.swith'},csrf});assert.equal(r.status,201);
  r=await req(`/swith-api.php?route=/__swith/files/create?project=${encodeURIComponent(slug)}`,{method:'POST',body:{kind:'file',path:'src/main.swith'},csrf});assert.equal(r.status,409);
  r=await req(`/swith-api.php?route=/__swith/files/create?project=${encodeURIComponent(slug)}`,{method:'POST',body:{kind:'file',path:'../evil.php'},csrf});assert.equal(r.status,422);
  r=await req(`/swith-api.php?route=/__swith/files/rename?project=${encodeURIComponent(slug)}`,{method:'POST',body:{from:'src',to:'source'},csrf});assert.equal(r.status,200);
  r=await req(`/swith-api.php?route=/__swith/platform/backup`,{method:'POST',body:{project:slug,kind:'full'},csrf});assert.equal(r.status,201);assert.ok(r.json.backup.checksum);
  r=await req(`/swith-api.php?route=/__swith/platform/project-export?project=${encodeURIComponent(slug)}`);assert.equal(r.status,200);assert.equal(r.json.export.payload.format,'swith-project');
  r=await req('/swith-api.php?route=/__swith/saas/api-keys',{method:'POST',body:{name:'CI',scopes:['read']},csrf});assert.equal(r.status,201);assert.match(r.json.key.token,/^swith_/);
  r=await req('/swith-api.php?route=/__swith/v2/projects',{method:'POST',body:{name:'No CSRF'}});assert.equal(r.status,403);assert.equal(r.json.code,'CSRF');
  r=await req('/swith-api.php?route=/__swith/v2/guide/action',{method:'POST',body:{action:'x'},csrf});assert.equal(r.status,501);assert.equal(r.json.ok,false);
  for(const route of ['/','/login/','/register/','/app/','/projects/','/docs/']){r=await req(route);assert.equal(r.status,200,route)}
  const integrity=spawnSync(php,['-r','$d=new PDO("sqlite:".$argv[1]);echo $d->query("PRAGMA quick_check")->fetchColumn();',path.join(data,'swith.sqlite')],{encoding:'utf8'});assert.equal(integrity.status,0);assert.equal(integrity.stdout.trim(),'ok');
  console.log('PASS production-php-v8374.integration');
}finally{
  child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(800)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(tmp,{recursive:true,force:true});
}
