export const testMeta=Object.freeze({id:'generated-fullstack-v2000',area:'generated',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import {spawn} from 'node:child_process';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';

const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(url,child){let last='';for(let i=0;i<80;i++){if(child.exitCode!=null)throw new Error(`generated server exited ${child.exitCode}: ${last}`);try{const r=await fetch(url);if(r.ok)return r}catch(e){last=e.message}await sleep(75)}throw new Error(`generated server did not become ready: ${last}`)}
export async function testGeneratedFullstackV2000(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-fullstack-v2000-')),out=path.join(root,'dist');
  const src=`app RealStack {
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
        status string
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
      return MainDB.Project.add({ ownerId: auth.user.id, name: name, status: "active", createdAt: now })
    }
    server function getProjects() {
      require auth
      return MainDB.Project.where(ownerId == auth.user.id).sort(createdAt desc).take(20)
    }
    page "/" Home {
      view {
        heading "RealStack"
      }
    }
  }`;
  const c=new Compiler({projectRoot:root}),r=c.compile(new SourceFile('app.swith',src));eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);c.build(r,out);
  const port=await freePort(),child=spawn(process.execPath,[path.join(out,'server','server.mjs')],{cwd:out,env:{...process.env,PORT:String(port),SWITH_DB_FILE:path.join(root,'prod.sqlite')},stdio:['ignore','pipe','pipe']});
  let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
  try{
    await wait(`http://127.0.0.1:${port}/health`,child);
    const page=await fetch(`http://127.0.0.1:${port}/`);ok(page.ok&&(await page.text()).includes('RealStack'),'generated server must serve generated web app');
    const reg=await fetch(`http://127.0.0.1:${port}/auth/register`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'e2e@example.com',password:'StrongPassword!123',name:'E2E'})});const auth=await reg.json();ok(reg.status===201&&auth.token,'generated auth registration must create token');
    const headers={'content-type':'application/json','authorization':`Bearer ${auth.token}`};
    const create=await fetch(`http://127.0.0.1:${port}/rpc/createProject`,{method:'POST',headers,body:JSON.stringify({args:['Million Scale Project']})});const created=await create.json();ok(create.ok&&created.value?.id,'generated RPC must write to NovaLite');
    const list=await fetch(`http://127.0.0.1:${port}/rpc/getProjects`,{method:'POST',headers,body:JSON.stringify({args:[]})});const rows=await list.json();eq(rows.value?.length,1);eq(rows.value?.[0]?.name,'Million Scale Project');
    const metrics=await (await fetch(`http://127.0.0.1:${port}/metrics`)).json();ok(metrics.db?.rows>=4&&metrics.db?.writes>=4,'generated metrics must report real database writes');
  } finally {child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1500)]);if(child.exitCode==null)child.kill('SIGKILL');fs.rmSync(root,{recursive:true,force:true})}
}
