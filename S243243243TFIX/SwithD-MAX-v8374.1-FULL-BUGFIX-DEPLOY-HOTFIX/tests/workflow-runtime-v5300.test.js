export const testMeta=Object.freeze({id:'workflow-runtime-v5300',area:'workflow',version:'5300.0'});
import assert from 'node:assert/strict';
import {simulateWorkflow} from '../src/program/workflow-intelligence.js';
import {workflowToSwith} from '../src/program/workflow.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';

export function testWorkflowRuntimeV5300(){
  const loop={name:'LoopFlow',nodes:[
    {id:'Start',type:'start'},{id:'Loop',type:'loop',config:{while:'index < 2',maxIterations:5}},{id:'Done',type:'end'}
  ],edges:[{id:'a',from:'Start',event:'success',to:'Loop'},{id:'b',from:'Loop',event:'continue',to:'Loop',condition:'loopContinue == true'},{id:'c',from:'Loop',event:'done',to:'Done'}]};
  const lr=simulateWorkflow(loop,null,{context:{payload:{}}});
  assert.equal(lr.ok,true);assert.equal(lr.trace.filter(x=>x.node==='Loop').length,3);assert.ok(lr.visited.includes('Done'));

  const sw={name:'SwitchFlow',nodes:[{id:'Start',type:'start'},{id:'Choice',type:'switch',config:{field:'payload.status'}},{id:'Active',type:'end'},{id:'Other',type:'end'}],edges:[{id:'s1',from:'Start',event:'success',to:'Choice'},{id:'s2',from:'Choice',event:'active',to:'Active'},{id:'s3',from:'Choice',event:'default',to:'Other'}]};
  const active=simulateWorkflow(sw,null,{context:{payload:{status:'active'}}});assert.ok(active.visited.includes('Active'));assert.equal(active.visited.includes('Other'),false);
  const fallback=simulateWorkflow(sw,null,{context:{payload:{status:'unknown'}}});assert.ok(fallback.visited.includes('Other'));assert.equal(fallback.visited.includes('Active'),false);

  const each={name:'EachFlow',nodes:[{id:'Start',type:'start'},{id:'Each',type:'foreach',config:{source:'payload.items'}},{id:'Done',type:'end'}],edges:[{id:'f1',from:'Start',event:'success',to:'Each'},{id:'f2',from:'Each',event:'success',to:'Done'}]};
  const er=simulateWorkflow(each,null,{context:{payload:{items:[1,2,3]}}});assert.deepEqual(er.trace.find(x=>x.node==='Each').output,[1,2,3]);assert.ok(er.visited.includes('Done'));

  const source=`app WorkflowRuntime {\n${workflowToSwith(loop).split('\n').map(x=>'  '+x).join('\n')}\n${workflowToSwith(sw).split('\n').map(x=>'  '+x).join('\n')}\n${workflowToSwith(each).split('\n').map(x=>'  '+x).join('\n')}\n  page "/" Home { view { heading "Workflow" } }\n}`;
  const compiler=new Compiler({projectRoot:process.cwd()}),compiled=compiler.compile(new SourceFile('workflow-runtime.swith',source));
  assert.equal(compiled.diagnostics.filter(x=>(x.level||'error')==='error').length,0,JSON.stringify(compiled.diagnostics));
  const html=new WebTarget(compiler.extensionHost.registry).generate(compiled.ir)['index.html'];
  assert.ok(html.includes("type==='foreach'"));assert.ok(html.includes("type==='switch'"));assert.ok(html.includes("type==='loop'"));assert.ok(html.includes("loopContinue"));
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert.ok(script);assert.doesNotThrow(()=>new Function(script),'generated Workflow runtime JavaScript must parse');
}
