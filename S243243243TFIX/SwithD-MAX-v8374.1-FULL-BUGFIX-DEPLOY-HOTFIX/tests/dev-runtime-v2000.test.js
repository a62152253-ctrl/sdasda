export const testMeta=Object.freeze({id:'dev-runtime-v2000',area:'dev',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';
import {DevRuntime} from '../src/runtime/dev-runtime.js';

export async function testDevRuntimeV2000(){
  const src=`app Real {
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
    server function listProjects() {
      require auth
      return MainDB.Project.where(ownerId == auth.user.id).sort(createdAt desc).take(20)
    }
  }`;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-dev-runtime-'));
  const r=new Compiler({projectRoot:dir}).compile(new SourceFile('app.swith',src));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
  const rt=await new DevRuntime(r.ir,{projectRoot:dir,dbFile:path.join(dir,'runtime.sqlite')}).start();
  try{
    const auth=await rt.register({email:'real@example.com',password:'CorrectHorseBatteryStaple!',name:'Real'});
    ok(auth.token&&auth.user.id,'register must create a real user/session');
    const project=await rt.invoke('createProject',['Production'],{token:auth.token});
    eq(project.name,'Production');
    const rows=await rt.invoke('listProjects',[],{token:auth.token});
    eq(rows.length,1);eq(rows[0].ownerId,auth.user.id);
    const status=await rt.status();
    ok(status.db.ok&&status.dbStats.rows>=4&&status.sessions===1,'runtime telemetry must reflect real state');
  } finally {await rt.close();fs.rmSync(dir,{recursive:true,force:true})}
}
