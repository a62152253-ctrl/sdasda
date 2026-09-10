export const testMeta=Object.freeze({id:'swith2-project-engine',area:'saas',version:'4000.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {SaasService} from '../src/platform/saas-service.js';
import {ProjectCreationEngine} from '../src/platform/project-engine.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

export function testSwith2ProjectEngine(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith2-project-engine-'));fs.writeFileSync(path.join(root,'app.swith'),'app Bootstrap { page "/" Home { text "bootstrap" } }\n');
 const platform=new PlatformService(root),saas=new SaasService(platform.store),engine=new ProjectCreationEngine(platform.store,platform,saas);
 try{
  const reg=saas.register({email:'builder@example.com',password:'VeryStrongPassword123!',name:'Builder'},{ip:'127.0.0.1'}),session=saas.session(reg.session.token);
  const analyzed=engine.analyze(session,{name:'Restaurant Cloud',type:'saas',description:'Restaurants create accounts, add menu items, receive bookings, manage employees, upload photos and search bookings.'});
  assert.ok(analyzed.architecture.pages.includes('Menu'));assert.ok(analyzed.architecture.models.includes('Restaurant'));assert.ok(analyzed.architecture.models.includes('Booking'));assert.ok(analyzed.architecture.systems.includes('File Upload'));assert.deepEqual(analyzed.architecture.flow,['Register','Create Restaurant','Onboarding','Dashboard']);
  const edited=engine.update(session,analyzed.id,{...analyzed.architecture,pages:[...analyzed.architecture.pages,'Reports'],models:[...analyzed.architecture.models,'AuditEntry']});
  assert.ok(edited.architecture.pages.includes('Reports'));
  const created=engine.create(session,analyzed.id);assert.ok(fs.existsSync(path.join(created.project.root_path,'app.swith')));assert.ok(saas.projects(session.workspace_id).some(x=>x.id===created.project.id));
  const program=new ProgramSyncEngine(created.project.root_path).snapshot();
  assert.equal(program.model.diagnostics.some(x=>x.level==='error'),false);assert.ok(program.model.pages.some(x=>x.name==='Reports'));assert.ok(program.model.models.some(x=>x.name==='AuditEntry'));assert.ok(program.model.workflows.some(x=>x.name==='MainFlow'));
  assert.throws(()=>engine.create(session,analyzed.id),e=>e?.status===409);
 }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
