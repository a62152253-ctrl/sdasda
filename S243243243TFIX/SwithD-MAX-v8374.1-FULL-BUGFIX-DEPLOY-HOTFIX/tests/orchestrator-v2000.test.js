export const testMeta=Object.freeze({id:'orchestrator-v2000',area:'orchestrator',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';import {DevRuntime} from '../src/runtime/dev-runtime.js';
export async function testOrchestratorV2000(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-orchestrator-'));
  const src=`app Jobs {
    database MainDB { model Ping { id uuid primary auto value string } }
    worker EmailWorker {
      concurrency 2
      job hello(userId) {
        log.info("hello", userId)
      }
    }
    queue Emails {
      retries 1
      concurrency 2
    }
    schedule every 1h {
      log.info("tick")
    }
    socket Live {
      on "ping" {
        log.info("socket-ping")
      }
    }
  }`;
  const r=new Compiler({projectRoot:root}).compile(new SourceFile('jobs.swith',src));eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
  const rt=await new DevRuntime(r.ir,{projectRoot:root,dbFile:path.join(root,'jobs.sqlite')}).start();
  try{
    await rt.orchestrator.runJob('EmailWorker','hello',['u1']);
    rt.orchestrator.enqueueNamed('Emails','hello',['u2']);await rt.orchestrator.queues.get('Emails').queue.whenIdle();
    await rt.orchestrator.runSchedule(0);
    await rt.orchestrator.emitSocket('Live','ping',{x:1});
    const st=await rt.status();
    ok(st.background.workers.EmailWorker.completed>=0,'worker telemetry must exist');
    eq(st.background.schedules[0].runs,1);
    ok(st.logs.some(x=>x.message.includes('hello u1'))&&st.logs.some(x=>x.message.includes('tick'))&&st.logs.some(x=>x.message.includes('socket-ping')),'jobs/schedule/socket must execute Swith bodies');
    const backup=await rt.db.MainDB.backup(path.join(root,'backup.sqlite'));ok(backup.ok&&fs.existsSync(backup.file),'NovaLite backup must create a real file');
  } finally {await rt.close();fs.rmSync(root,{recursive:true,force:true})}
}
