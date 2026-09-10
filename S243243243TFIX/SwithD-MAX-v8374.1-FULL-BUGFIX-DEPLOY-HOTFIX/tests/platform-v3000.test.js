export const testMeta=Object.freeze({id:'platform-v3000',area:'platform',version:'3200.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {createPlatformStdlib,PLATFORM_STDLIB_COMMAND_COUNT} from '../src/stdlib/platform.js';
import {executeTerminalCommand} from '../src/cli/terminal-service.js';
import {LANGUAGE_CATALOG} from '../src/language/catalog.js';
import {RESOURCE_TYPES,RESOURCE_ACTIONS} from '../src/platform/resource-spec.js';

export async function testPlatformV3000(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v3000-'));fs.writeFileSync(path.join(root,'app.swith'),'app Demo {\n page / {\n  text "ok"\n }\n}\n');
 const svc=new PlatformService(root);try{
  assert.equal(svc.listProjects().length,1);
  const p=svc.createProject('Client Portal',{description:'test project'});assert.equal(p.slug,'client-portal');
  const clone=svc.cloneProject(p.slug,{name:'Client Portal Copy'});assert.equal(clone.slug,'client-portal-copy');assert.equal(fs.readFileSync(path.join(clone.root_path,'app.swith'),'utf8'),fs.readFileSync(path.join(p.root_path,'app.swith'),'utf8'));
  const snap=svc.versionProject(p.slug,'before test');assert.ok(fs.existsSync(snap.snapshot_path));
  const backup=svc.backup(p.slug);assert.ok(fs.existsSync(backup.path));assert.ok(backup.checksum);
  const r=svc.resource('service','create',['api','API service'],{port:8080});assert.equal(r.resource_key,'api');
  assert.equal(svc.resource('service','exists',['api']).exists,true);
  assert.throws(()=>svc.resource('service','run',['api']),e=>e?.code==='PLATFORM_EXECUTION_ADAPTER_REQUIRED');
  assert.equal(svc.resource('service','metrics',['api']).total,1);
 }finally{svc.close()}
 const sdk=createPlatformStdlib(root);try{assert.equal(PLATFORM_STDLIB_COMMAND_COUNT,RESOURCE_TYPES.length*RESOURCE_ACTIONS.length);const x=sdk.api.monitor.create('uptime','Uptime monitor',{target:'http://127.0.0.1'});assert.equal(x.resource_type,'monitor');assert.equal(sdk.api.monitor.health('uptime').ok,true)}finally{sdk.close()}
 const platformEntries=LANGUAGE_CATALOG.filter(x=>x.category==='platform-runtime-api');assert.equal(platformEntries.length,PLATFORM_STDLIB_COMMAND_COUNT);for(const label of ['platform.monitor.create','platform.endpoint.validate','platform.workflow.graph'])assert.ok(platformEntries.some(x=>x.label===label),`missing platform compatibility entry ${label}`);
 const terminal=await executeTerminalCommand('swith build --out dist-terminal',{projectRoot:root,file:path.join(root,'app.swith'),source:fs.readFileSync(path.join(root,'app.swith'),'utf8')});assert.equal(terminal.ok,true);assert.ok(terminal.lines.join('\n').includes('Build complete'));assert.ok(fs.existsSync(path.join(root,'dist-terminal')));
 fs.rmSync(root,{recursive:true,force:true});
}
