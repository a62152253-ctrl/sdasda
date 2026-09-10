export const testMeta=Object.freeze({id:'kernel-hardening-v7000',area:'architecture',version:'7000.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCapabilityRuntime,ensureCapabilityRegistry} from '../src/capabilities/runtime.js';
import {createComposedCapabilityDescriptor} from '../src/capabilities/kernel.js';
import {graphDiagnostics,graphImpact,graphNeighbors,graphPath} from '../src/program/graph.js';

export async function testKernelHardeningV7000(){
  // Runtime registries are project-local overlays, never a shared mutable global registry.
  const a=createCapabilityRuntime(),b=createCapabilityRuntime();
  a.registry.define({family:'backend',facet:'resource',resource:'privateWidgets',operation:'create'});
  assert.ok(a.registry.find('@backend.resource.privateWidgets.create'));
  assert.equal(b.registry.find('@backend.resource.privateWidgets.create'),null);
  assert.equal(ensureCapabilityRegistry().find('@backend.resource.privateWidgets.create'),null);

  // Deep families route to real primitives before falling back to generic entity CRUD.
  assert.equal(createComposedCapabilityDescriptor({family:'system',facet:'file',resource:'workspace',operation:'read'}).primitive,'file.command');
  assert.equal(createComposedCapabilityDescriptor({family:'security',facet:'crypto',resource:'token',operation:'random'}).primitive,'crypto.command');
  assert.equal(createComposedCapabilityDescriptor({family:'runtime',facet:'queue',resource:'jobs',operation:'list'}).primitive,'queue.command');
  assert.equal(createComposedCapabilityDescriptor({family:'network',facet:'request',resource:'remote',operation:'get'}).primitive,'http.command');
  assert.throws(()=>createComposedCapabilityDescriptor({family:'backend',facet:'resource',resource:'../escape',operation:'create'}),/Invalid capability resource/);

  const root=await fs.mkdtemp(path.join(os.tmpdir(),'swith-cap-hardening-'));
  const outside=await fs.mkdtemp(path.join(os.tmpdir(),'swith-cap-outside-'));
  try{
    await fs.writeFile(path.join(root,'inside.txt'),'inside');
    await fs.writeFile(path.join(outside,'secret.txt'),'outside');
    const rt=createCapabilityRuntime({projectRoot:root});
    const files=rt.facade.system.facet('file').resource('workspace');
    const read=await files.read({path:'inside.txt'});
    assert.equal(read.text,'inside');
    await assert.rejects(()=>files.delete({path:'.'}),/project root/i);
    await assert.rejects(()=>files.copy({path:'inside.txt'}),/Invalid input|destination/i);
    try{
      await fs.symlink(outside,path.join(root,'escape'),'dir');
      await assert.rejects(()=>files.read({path:'escape/secret.txt'}),/symlink|outside project root/i);
    }catch(error){
      // Windows can deny symlink creation without developer/admin privileges; only skip that setup failure.
      if(!['EPERM','EACCES','ENOTSUP'].includes(error?.code))throw error;
    }
  }finally{
    await fs.rm(root,{recursive:true,force:true});await fs.rm(outside,{recursive:true,force:true});
  }

  // Observability hooks are not allowed to turn a successful capability into a failure.
  const noisy=createCapabilityRuntime({context:()=>({metrics:{increment(){throw new Error('metric down')},observe(){throw new Error('metric down')}},events:{emit(){throw new Error('event bus down')}}})});
  const created=await noisy.facade.backend.resource('telemetrySafe').create({data:{name:'ok'}});
  assert.equal(created.name,'ok');

  // Timeout cancellation reaches adapters/handlers instead of only rejecting the outer promise.
  let aborted=false;
  await assert.rejects(()=>noisy.engine.executeDescriptor({name:'@test.timeout',namespace:'test',resource:'waiter',operation:'wait',primitive:'custom.wait',inputSchema:{type:'object'},permissions:[],requires:[],sideEffects:false,idempotent:true,risk:'low',timeoutMs:100},{},{timeoutMs:100,capabilityHandlers:{'custom.wait':(_input,{ctx})=>new Promise((resolve,reject)=>{ctx.signal.addEventListener('abort',()=>{aborted=true;reject(ctx.signal.reason||new Error('aborted'))},{once:true})})}}),error=>error?.code==='SWITH_CAPABILITY_TIMEOUT');
  assert.equal(aborted,true);

  // Native HTTP primitive rejects non-web protocols before any network I/O.
  const net=createCapabilityRuntime();
  await assert.rejects(()=>net.facade.network.facet('request').resource('remote').get({url:'file:///etc/passwd'}),/protocol|http/i);

  // Graph traversal is deterministic and self-loop-safe.
  const model={entities:[{id:'a',name:'A',qualifiedName:'A',kind:'service'},{id:'b',name:'B',qualifiedName:'B',kind:'service'},{id:'c',name:'C',qualifiedName:'C',kind:'service'}],relations:[{id:'ab',from:'a',to:'b',type:'calls'},{id:'bc',from:'b',to:'c',type:'calls'},{id:'bb',from:'b',to:'b',type:'calls'},{id:'u',from:'c',to:null,toRef:'Missing',type:'calls',meta:{resolution:'unresolved'}}]};
  assert.equal(graphNeighbors(model,'B').filter(x=>x.id==='bb').length,1);
  assert.deepEqual(graphPath(model,'A','C').nodes.map(x=>x.id),['a','b','c']);
  assert.ok(graphImpact(model,'C',{direction:'in',maxDepth:4}).nodes.some(x=>x.id==='a'));
  assert.equal(graphDiagnostics(model).unresolved.length,1);
}
