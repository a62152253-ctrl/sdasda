export const testMeta=Object.freeze({id:'generated-backend-v1000',area:'generated',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';import {ServerTarget} from '../src/targets/server/generator.js';import {MemoryDriver,Repository} from '../src/novalite/index.js';
export async function testGeneratedBackendV1000(){const src=`app Backend {
 server function listProjects() {
  require auth
  return MainDB.Project.where(ownerId == auth.user.id).sort(updatedAt desc).take(10)
 }
 server function createProject(name: string) {
  require auth
  idempotent required
  return MainDB.Project.add({ ownerId: auth.user.id, name: name })
 }
 page "/" Home { view { heading "Home" } }
}`;const result=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('backend.swith',src));const files=new ServerTarget().generate(result.ir),dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-backend-'));for(const [name,data] of Object.entries(files))fs.writeFileSync(path.join(dir,name),data);const mod=await import(`${pathToFileURL(path.join(dir,'rpc-handlers.mjs')).href}?t=${Date.now()}`);const driver=new MemoryDriver();await driver.connect();const Project=new Repository(driver,'Project');await Project.add({id:'a',ownerId:'u1',name:'A',updatedAt:'2026-02-01'});await Project.add({id:'b',ownerId:'u2',name:'B',updatedAt:'2026-03-01'});const ctx={db:{MainDB:{Project}},auth:{user:{id:'u1'},require(){}},validate(){},log:console};const rows=await mod.listProjects(ctx);eq(rows.length,1);eq(rows[0].id,'a');const created=await mod.createProject(ctx,'New');ok(created.id&&created.ownerId==='u1');eq(await Project.count({ownerId:'u1'}),2);fs.rmSync(dir,{recursive:true,force:true})}
