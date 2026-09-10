export const testMeta=Object.freeze({id:'data-query-v5900',area:'data',version:'5900.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';
import {DevRuntime} from '../src/runtime/dev-runtime.js';

export async function testDataQueryV5900(){
  const source=`app QueryLab {
    database MainDB {
      model User {
        id uuid primary auto
        email email unique
        password hash
        name string
        role string
        active bool
        createdAt datetime
      }
      model Project {
        id uuid primary auto
        ownerId uuid
        name string
        status string
        createdAt datetime
      }
    }
    server function createProject(name: string, status: string) {
      require auth
      return MainDB.Project.add({ ownerId: auth.user.id, name: name, status: status, createdAt: now })
    }
  }`;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-data-query-'));
  const compiled=new Compiler({projectRoot:dir}).compile(new SourceFile('app.swith',source));
  eq(compiled.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
  const rt=await new DevRuntime(compiled.ir,{projectRoot:dir,dbFile:path.join(dir,'runtime.sqlite')}).start();
  try{
    const auth=await rt.register({email:'data@example.com',password:'CorrectHorseBatteryStaple!',name:'Data'});
    await rt.invoke('createProject',['Zeta','archived'],{token:auth.token});
    await rt.invoke('createProject',['Alpha','active'],{token:auth.token});
    await rt.invoke('createProject',['Beta','active'],{token:auth.token});
    const filtered=await rt.queryRows('Project',{filters:[{field:'status',op:'==',value:'active'}],sort:[{field:'name',dir:'asc'}],page:1,size:1});
    eq(filtered.total,2);eq(filtered.pages,2);eq(filtered.items.length,1);eq(filtered.items[0].name,'Alpha');
    const page2=await rt.queryRows('Project',{filters:[{field:'status',op:'==',value:'active'}],sort:[{field:'name',dir:'asc'}],page:2,size:1});
    eq(page2.items[0].name,'Beta');
    const searched=await rt.queryRows('Project',{search:'zet',searchFields:['name'],page:1,size:20});
    eq(searched.total,1);eq(searched.items[0].name,'Zeta');
    let bad=null;try{await rt.queryRows('Project',{filters:[{field:'status',op:'drop-table',value:'active'}]})}catch(e){bad=e}
    ok(bad&&bad.code==='SWITH_DB_QUERY_OPERATOR','query builder must reject unsupported operators');
    const profile=rt.profilerSnapshot({limit:50});
    ok(profile.samples?.some?.(x=>x.kind==='database'&&String(x.name).includes('query:Project')),'queries should be observable in profiler');
  } finally {await rt.close();fs.rmSync(dir,{recursive:true,force:true})}
}
