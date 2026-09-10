export const testMeta=Object.freeze({id:'capability-conformance-v5400',area:'capabilities',version:'5400.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createCapabilityRuntime} from '../src/capabilities/runtime.js';
import {CapabilityUnsupportedError} from '../src/capabilities/errors.js';
import {PlatformService} from '../src/platform/services.js';

export async function testCapabilityConformanceV5400(){
  const rt=createCapabilityRuntime();
  const validation=rt.engine.preflight('validation.rule.email',{value:'dev@example.com'},{});
  assert.equal(validation.ok,true);assert.equal(validation.implementationClass,'native');assert.equal(validation.productionReady,true);
  const authorize=rt.engine.preflight('auth.policy.authorize',{permission:'project.write'},{auth:{user:{id:1}},permissions:['authenticated','project.write']});
  assert.equal(authorize.ok,true);assert.equal(authorize.implementationClass,'native');
  const login=rt.engine.preflight('auth.credential.login',{email:'dev@example.com',password:'safe-password'},{});
  assert.equal(login.ok,false);assert.equal(login.implementationClass,'unbound');assert.ok(login.blockers.some(x=>x.kind==='implementation'));
  const migrate=rt.engine.preflight('database.database.migrate',{}, {db:{MainDB:{health:async()=>({ok:true})}},auth:{user:{id:1}},permissions:['authenticated']});
  assert.equal(migrate.ok,false);assert.equal(migrate.implementationClass,'unsupported');
  await assert.rejects(()=>rt.engine.execute('database.database.migrate',{}, {db:{MainDB:{health:async()=>({ok:true})}},auth:{user:{id:1}},permissions:['authenticated']}),e=>e instanceof CapabilityUnsupportedError);
  const integration=rt.engine.preflight('integration.webhook.connect',{}, {platform:{},auth:{user:{id:1}},permissions:['authenticated']});
  assert.equal(integration.ok,false);assert.equal(integration.implementationClass,'unbound');
  const conf=rt.engine.conformance({auth:{user:{id:1}},permissions:['authenticated']});
  assert.equal(Object.values(conf.counts).reduce((a,b)=>a+b,0),rt.registry.stats().count);assert.equal(conf.runnable.yes+conf.runnable.no,rt.registry.stats().count);
  assert.equal(rt.registry.get('auth.policy.authorize').implementation.class,'native');
  assert.equal(rt.registry.get('integration.webhook.connect').implementation.class,'service-backed');

  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-zero-fake-'));fs.writeFileSync(path.join(root,'app.swith'),'app Demo { page / { text "ok" } }');
  const platform=new PlatformService(root);try{platform.resource('service','create',['api','API']);assert.throws(()=>platform.resource('service','run',['api']),e=>e?.code==='PLATFORM_EXECUTION_ADAPTER_REQUIRED')}finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
