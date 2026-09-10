export const testMeta=Object.freeze({id:'dev-server-v2000',area:'dev',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {ok,eq} from './assert.js';
const here=path.dirname(fileURLToPath(import.meta.url)),cli=path.resolve(here,'../src/cli/main.js');
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function wait(url,child){for(let i=0;i<100;i++){if(child.exitCode!=null)throw new Error('dev server exited early');try{const r=await fetch(url);if(r.ok)return}catch{}await sleep(60)}throw new Error('dev server timeout')}
export async function testDevServerV2000(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-dev-server-v2000-'));const file=path.join(root,'app.swith');
  fs.writeFileSync(file,`app DevE2E {
    database MainDB {
      model User {
        id uuid primary auto
        email email unique index
        password hash
        name string
        role string
        active bool
        createdAt datetime
      }
      model Workspace {
        id uuid primary auto
        ownerId uuid
        name string
        slug string
        plan string
        createdAt datetime
      }
      model Project {
        id uuid primary auto
        ownerId uuid
        name string
        createdAt datetime
      }
      model Notification {
        id uuid primary auto
        userId uuid
        title string
        body string
        unread bool
        createdAt datetime
      }
      model AuditEvent {
        id uuid primary auto
        actorId uuid
        action string
        risk int
        createdAt datetime
      }
    }
    server function createProject(name: string) {
      require auth
      return MainDB.Project.add({ ownerId: auth.user.id, name: name, createdAt: now })
    }
    page "/" Home {
      view { heading "Dev E2E" }
    }
  }`);
  const port=await freePort(),child=spawn(process.execPath,[cli,'dev',file,'--port',String(port),'--strict-port'],{cwd:root,stdio:['ignore','pipe','pipe']});
  try{
    await wait(`http://127.0.0.1:${port}/__swith/runtime`,child);
    const project=await (await fetch(`http://127.0.0.1:${port}/__swith/project`)).json();ok(project.source.includes('DevE2E'),'Studio project endpoint must expose real source');
    const malformedExtension=await fetch(`http://127.0.0.1:${port}/__swith/extension/`);eq(malformedExtension.status,404,'incomplete extension asset route must fail closed without a server error');
    const compile=await (await fetch(`http://127.0.0.1:${port}/__swith/compile`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source:project.source})})).json();ok(!('language' in compile),'Compile response must not resend the full language catalog while typing');
    const formatted=await (await fetch(`http://127.0.0.1:${port}/__swith/format`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source:'app X{\ntext \"a,b\"\n}'})})).json();eq(formatted.source,'app X {\n  text \"a,b\"\n}\n','Studio formatter endpoint');
    const reg=await fetch(`http://127.0.0.1:${port}/__swith/auth/register`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'studio@example.com',password:'StrongPassword!123',name:'Studio'})});const auth=await reg.json();ok(auth.token,'Studio auth must be real');
    const rpc=await fetch(`http://127.0.0.1:${port}/__swith/rpc/createProject`,{method:'POST',headers:{'content-type':'application/json','authorization':`Bearer ${auth.token}`},body:JSON.stringify({args:['Studio Project']})});const created=await rpc.json();eq(created.value?.name,'Studio Project');
    const tables=await (await fetch(`http://127.0.0.1:${port}/__swith/db/tables`)).json();ok(tables.items.includes('Project'),'Database Explorer endpoint must expose real tables');
    const rows=await (await fetch(`http://127.0.0.1:${port}/__swith/db/rows?table=Project`)).json();eq(rows.items.length,1);eq(rows.items[0].name,'Studio Project');
    const runtime=await (await fetch(`http://127.0.0.1:${port}/__swith/runtime`)).json();ok(runtime.db.ok&&runtime.requests.length>=1,'runtime telemetry must be live');
    const landing=await (await fetch(`http://127.0.0.1:${port}/`)).text();ok(landing.includes('From idea to a portable production DIST.'),'root route must be the SaaS landing page');ok(!landing.includes('class="rail"'),'landing must not use the old permanent sidebar');
    const appShell=await fetch(`http://127.0.0.1:${port}/app`);eq(appShell.status,200,'SaaS workspace pretty route');const appHtml=await appShell.text();ok(appHtml.includes('Everything you are building, in one place.'),'workspace page must expose project-first flow');
    const made=await (await fetch(`http://127.0.0.1:${port}/__swith/platform/projects`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Flow Project'})})).json();ok(made.project?.slug==='flow-project','flow test project must be created');
    const switched=await (await fetch(`http://127.0.0.1:${port}/__swith/platform/workspace`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({project:'flow-project'})})).json();ok(switched.ok&&switched.project?.slug==='flow-project','project click backend must activate selected workspace');
    const switchedProject=await (await fetch(`http://127.0.0.1:${port}/__swith/project`)).json();ok(switchedProject.source.includes('FlowProject'),'Studio APIs must follow the activated project root');
  } finally {child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1000)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
