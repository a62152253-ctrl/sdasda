export const testMeta=Object.freeze({id:'composition-kernel-v6900',area:'architecture',version:'6900.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createCapabilityRuntime} from '../src/capabilities/runtime.js';
import {CAPABILITY_FAMILY_IDS} from '../src/capabilities/kernel.js';
import {languageSnapshot} from '../src/language/service.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {programModelFromIR} from '../src/program/model.js';
import {projectProgramGraph} from '../src/program/graph.js';

export async function testCompositionKernelV6900(){
  const language=languageSnapshot(null,{includeCatalog:false});
  assert.equal(language.architecture,'kernel+capabilities+libraries');
  assert.ok(language.corePrimitiveCount>10&&language.corePrimitiveCount<64,'core should stay deliberately small');
  assert.equal(CAPABILITY_FAMILY_IDS.length,8,'capability architecture should use broad families, not thousands of domains');
  assert.ok(language.catalog.entryCount>language.corePrimitiveCount*100,'large compatibility catalog may exist without defining core size');

  const runtime=createCapabilityRuntime();
  const ships=runtime.facade.backend.resource('spaceships');
  const created=await ships.create({data:{name:'Astra',class:'research'}});
  assert.equal(created.name,'Astra');
  const read=await ships.get({id:created.id});
  assert.equal(read.class,'research');
  const listed=await ships.list({where:{class:'research'}});
  assert.equal(listed.length,1);
  assert.equal(runtime.registry.find('backend.spaceships.create'),null,'arbitrary resource must work without a pre-generated command');
  const descriptor=ships.describe('create');
  assert.equal(descriptor.family,'backend');
  assert.equal(descriptor.resource,'spaceships');
  assert.equal(descriptor.primitive,'entity.create');

  const source=fs.readFileSync(path.resolve('app.swith'),'utf8');
  const result=new Compiler().compile(new SourceFile('app.swith',source),{cache:false});
  assert.equal(result.diagnostics.filter(x=>x.level==='error').length,0);
  const model=programModelFromIR(result.ir,{source});
  assert.equal(model.version,2);
  assert.equal(model.architecture,'unified-graph');
  assert.ok(model.entities.some(x=>x.kind==='model'&&x.name==='Project'));
  assert.ok(model.entities.some(x=>x.kind==='worker'));
  assert.ok(model.entities.some(x=>x.kind==='service-function'));
  assert.ok(model.relations.some(x=>x.type==='contains'));
  assert.ok(model.relations.some(x=>x.type==='calls'||x.type==='queries'));
  const dbGraph=projectProgramGraph(model,'database');
  const runtimeGraph=projectProgramGraph(model,'runtime');
  assert.ok(dbGraph.nodes.some(x=>x.kind==='model'));
  assert.ok(runtimeGraph.nodes.some(x=>x.kind==='worker'));
  assert.notDeepEqual(dbGraph.nodes.map(x=>x.id),runtimeGraph.nodes.map(x=>x.id),'projections must be views of one model, not separate models');
}
