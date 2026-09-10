export const testMeta=Object.freeze({id:'capability-runtime-v5100',area:'capabilities',version:'5100.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createCapabilityRuntime} from '../src/capabilities/runtime.js';
import {GENERATED_CAPABILITY_COUNT} from '../src/capabilities/generated/index.js';
import {capabilityForGuideStep,capabilityForProblem,capabilityKnowledgeStats} from '../src/knowledge/capability-provider.js';
import {guideForGoal} from '../src/knowledge/guide.js';

export async function testCapabilityRuntimeV5100(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-capability-'));
  try{
    const runtime=createCapabilityRuntime({projectRoot:root});
    assert.ok(GENERATED_CAPABILITY_COUNT>=7_000,'expected thousands of generated executable capabilities');
    assert.equal(runtime.registry.stats().count,GENERATED_CAPABILITY_COUNT);
    assert.equal(runtime.registry.validate().ok,true);
    const stats=capabilityKnowledgeStats();
    assert.equal(stats.count,GENERATED_CAPABILITY_COUNT);
    assert.ok(stats.workflowMapped>7_000);

    const authCaps=capabilityForGuideStep({title:'Protect authenticated pages',knowledge:'auth.require',why:'Protect user routes'},{goal:'authentication',model:{capabilities:[]},limit:6});
    assert.equal(authCaps[0].name,'auth.policy.authorize');
    const issueCaps=capabilityForProblem({code:'AUTH_PUBLIC_USER',category:'Security Problem',message:'Dashboard reads authenticated identity but its route is public.',knowledge:'auth.require'},{model:{capabilities:[]},limit:6});
    assert.equal(issueCaps[0].name,'auth.policy.authorize');

    const model={pages:[],models:[],functions:[],workflows:[],visuals:[],state:[],databases:[],capabilities:[],problems:[],diagnostics:[]};
    const guide=guideForGoal(model,'authentication');
    assert.ok(guide.next.capabilities.length>0);
    assert.equal(guide.steps.find(x=>x.id==='protected-route').primaryCapability.name,'auth.policy.authorize');

    const unauth=runtime.engine.preflight('auth.credential.create',{data:{email:'a@example.com'}},{});
    assert.equal(unauth.ok,false);
    assert.ok(unauth.blockers.some(x=>x.kind==='permission'));
    const ctx={auth:{user:{id:'u1'}},permissions:['authenticated']};
    const createPlan=runtime.engine.preflight('auth.credential.create',{data:{email:'a@example.com'}},ctx);
    assert.equal(createPlan.ok,true);
    assert.equal(createPlan.confirmationRequired,true);
    assert.equal(createPlan.executionClass,'write');
    const created=await runtime.engine.execute('auth.credential.create',{data:{email:'a@example.com'}},ctx);
    assert.ok(created.id);
    const readPlan=runtime.engine.preflight('auth.credential.get',{id:created.id},ctx);
    assert.equal(readPlan.ok,true);
    assert.equal(readPlan.confirmationRequired,false);
    const loaded=await runtime.engine.execute('auth.credential.get',{id:created.id},ctx);
    assert.equal(loaded.email,'a@example.com');

    const invalid=runtime.engine.preflight('auth.credential.get',{},ctx);
    assert.equal(invalid.ok,false);
    assert.ok(invalid.blockers.some(x=>x.kind==='validation'));
    const deletePlan=runtime.engine.preflight('auth.credential.delete',{id:created.id},ctx);
    assert.equal(deletePlan.destructive,true);
    assert.equal(deletePlan.confirmationRequired,true);

    const write=await runtime.engine.execute('file.file.write',{path:'tmp/capability.txt',text:'Swith 5.1'},ctx);
    assert.equal(write.path.replaceAll('\\','/'),'tmp/capability.txt');
    const read=await runtime.engine.execute('file.file.read',{path:'tmp/capability.txt'},ctx);
    assert.equal(read.text,'Swith 5.1');
    await assert.rejects(()=>runtime.engine.execute('file.file.read',{path:'../escape.txt'},ctx),/escapes project root/i);

    const history=runtime.engine.history({name:'auth.credential.create'});
    assert.equal(history.length,1);
    assert.equal(history[0].status,'ok');
    assert.equal(history[0].sideEffects,true);
  }finally{
    fs.rmSync(root,{recursive:true,force:true});
  }
}
