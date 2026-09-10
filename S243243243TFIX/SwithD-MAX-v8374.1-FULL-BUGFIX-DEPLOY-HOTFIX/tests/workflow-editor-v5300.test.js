export const testMeta=Object.freeze({id:'workflow-editor-v5300',area:'workflow',version:'5300.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {normalizeWorkflow,applyWorkflowOperation,workflowToSwith,validateWorkflow} from '../src/program/workflow.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

export function testWorkflowEditorV5300(){
  let flow=normalizeWorkflow({name:'EditorFlow',nodes:[
    {id:'Start',type:'start',position:{x:40,y:50}},
    {id:'Validate',type:'validate',position:{x:280,y:50},config:{rule:'email'}},
    {id:'Done',type:'end',position:{x:520,y:50}}
  ],edges:[{id:'e1',from:'Start',event:'success',to:'Validate'},{id:'e2',from:'Validate',event:'valid',to:'Done'}]});
  flow=applyWorkflowOperation(flow,{type:'nodes.group',ids:['Validate','Done'],group:{id:'AuthGroup',label:'Authentication'}});
  assert.equal(flow.groups.length,1);assert.equal(flow.nodes.find(n=>n.id==='Validate').groupId,'AuthGroup');
  flow=applyWorkflowOperation(flow,{type:'nodes.move',ids:['Validate','Done'],delta:{x:30,y:20}});
  assert.deepEqual(flow.nodes.find(n=>n.id==='Validate').position,{x:310,y:70});
  flow=applyWorkflowOperation(flow,{type:'nodes.duplicate',ids:['Validate','Done'],offset:{x:50,y:100}});
  assert.equal(flow.nodes.length,5);assert.equal(flow.edges.length,3,'internal edge should duplicate with selected nodes');
  flow=applyWorkflowOperation(flow,{type:'edge.reconnect',id:'e1',to:'Done'});assert.equal(flow.edges.find(e=>e.id==='e1').to,'Done');
  flow=applyWorkflowOperation(flow,{type:'nodes.ungroup',ids:['Done']});assert.equal(flow.nodes.find(n=>n.id==='Done').groupId,null);
  assert.equal(validateWorkflow(flow).some(x=>x.severity==='error'),false);

  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-wf5300-'));
  try{
    fs.writeFileSync(path.join(root,'app.swith'),'app WorkflowTest {\n}\n');
    const engine=new ProgramSyncEngine(root),initial=engine.snapshot();
    const stored=engine.replaceWorkflow(flow,{baseRevision:initial.revision}),round=stored.model.workflows.find(x=>x.name==='EditorFlow');
    assert.ok(round);assert.equal(round.groups.length,1);assert.equal(round.groups[0].label,'Authentication');
    assert.equal(round.nodes.find(n=>n.id==='Validate').groupId,'AuthGroup');
    assert.equal(round.edges.find(e=>e.id==='e1').to,'Done');
    const source=fs.readFileSync(path.join(root,'app.swith'),'utf8');assert.match(source,/group AuthGroup/);assert.match(source,/group AuthGroup/);assert.match(source,/edge Start success -> Done/);
    assert.equal(stored.model.diagnostics.some(x=>x.level==='error'),false);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
