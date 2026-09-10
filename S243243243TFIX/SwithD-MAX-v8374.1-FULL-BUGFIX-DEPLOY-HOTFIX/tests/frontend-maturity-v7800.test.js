import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {VisualWorkspaceModel} from '../studio/js/v2/visual-model.js';
import {WorkflowGraphModel} from '../studio/js/v2/workflow-model.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'frontend-maturity-v7800',area:'studio',version:'7800.0.0'};
export async function testFrontendMaturityV7800(){
  const html=fs.readFileSync(path.join(root,'studio/ide-v2.html'),'utf8'),css=fs.readFileSync(path.join(root,'studio/css/v2-workbench.css'),'utf8'),contracts=fs.readFileSync(path.join(root,'studio/js/v2/component-contracts.js'),'utf8');
  for(const landmark of ['role="banner"','aria-label="Primary"','aria-label="Explorer"','aria-label="Workspace"','aria-label="Bottom panel"'])assert(html.includes(landmark),`missing landmark ${landmark}`);
  assert(html.includes('tpl-screens-loading')&&html.includes('tpl-debug-error'),'missing state templates');
  assert(css.includes('[data-theme="light"]')&&css.includes('[data-theme="dark"]'),'theme matrix missing');
  assert(css.includes('@media'),'responsive CSS missing');
  assert((contracts.match(/Object\.freeze\(\{"id":"component/g)||[]).length>=400,'component contracts too small');
  const surface=JSON.parse(fs.readFileSync(path.join(root,'studio/contracts/v7800-surface-contracts.json'),'utf8')),matrix=JSON.parse(fs.readFileSync(path.join(root,'studio/contracts/v7800-interaction-matrix.json'),'utf8'));
  assert(surface.contracts.length===1500,'surface contracts');assert(matrix.cases.length===1800,'interaction matrix');

  const visual=VisualWorkspaceModel.from({route:'/dashboard',components:[{id:'root',type:'section',children:[{id:'card',type:'card',children:[]}]}]});
  visual.select(['card']);visual.bind('card','value',{source:'stats.revenue'});visual.event('card','click',{action:'openDetails'});visual.responsive('card','phone',{hidden:true});
  const exact=visual.exactTarget('card');
  assert(exact.nodeId==='card'&&visual.metrics().bindings===1&&visual.diagnostics().length===0,'visual v2 model');
  visual.duplicate(['card']);assert(visual.metrics().nodes===3,'visual duplicate');assert(visual.undo(),'visual undo');

  const workflow=WorkflowGraphModel.from({nodes:[{id:'Start',type:'start',position:{x:0,y:0}},{id:'Load',type:'query',position:{x:100,y:0}},{id:'End',type:'end',position:{x:200,y:0}}],edges:[{id:'e1',from:'Start',to:'Load'},{id:'e2',from:'Load',to:'End'}]});
  assert(workflow.reachable('Start','End'),'workflow reachability');assert(workflow.topological()?.length===3,'workflow topological plan');workflow.layout();assert(workflow.metrics().diagnostics===0,'workflow v2 diagnostics');assert(workflow.executionPlan().length===3,'workflow execution plan');
}
