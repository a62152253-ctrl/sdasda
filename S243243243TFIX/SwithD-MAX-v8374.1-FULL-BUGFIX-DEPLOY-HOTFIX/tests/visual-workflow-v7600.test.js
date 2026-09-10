export const testMeta=Object.freeze({id:'visual-workflow-v7600',area:'program',version:'7600.0.0'});
import fs from 'node:fs';
import {ok,eq} from './assert.js';
import {normalizeVisual,applyVisualOperation,visualMetrics,visualOutline,validateVisual} from '../src/program/visual.js';
import {normalizeWorkflow,applyWorkflowOperation,workflowMetrics,WORKFLOW_NODE_CATEGORIES} from '../src/program/workflow.js';

export function testVisualWorkflowV7600(){
  let visual=normalizeVisual({name:'DashboardVisual',root:[{id:'Root',type:'div',name:'Root',children:[{id:'Title',type:'h1',name:'Title',props:{text:'Dashboard'}},{id:'Action',type:'button',name:'Save',props:{label:'Save'}}]}]});
  visual=applyVisualOperation(visual,{type:'component.bind',id:'Title',binding:'text',source:'dashboard.title'});
  visual=applyVisualOperation(visual,{type:'component.event',id:'Action',event:'click',target:'SaveFlow'});
  visual=applyVisualOperation(visual,{type:'component.responsive',id:'Root',breakpoint:'phone',value:{props:{gap:8}}});
  visual=applyVisualOperation(visual,{type:'component.duplicate',id:'Action'});
  visual=applyVisualOperation(visual,{type:'component.wrap',id:'Title',wrapper:{id:'Header',type:'header',name:'Header'}});
  const outline=visualOutline(visual),metrics=visualMetrics(visual);
  ok(outline.some(x=>x.id==='Header'&&x.children===1),'Visual should expose a real layers/outline tree');
  ok(metrics.components>=5&&metrics.bindings===1&&metrics.eventHandlers>=2&&metrics.responsive===1,'Visual metrics should measure bindings/events/responsive structure');
  eq(validateVisual(visual).filter(x=>x.severity==='error').length,0,'daily HTML primitives should be valid Visual components');
  let rejected=false;try{applyVisualOperation(visual,{type:'component.move',id:'Root',parentId:'Header'})}catch{rejected=true}ok(rejected,'Visual must reject moving a component into its own descendant');

  let flow=normalizeWorkflow({name:'OrderFlow',nodes:[{id:'Start',type:'start',position:{x:10,y:20}},{id:'Validate',type:'validate',position:{x:220,y:90}},{id:'Save',type:'database',position:{x:500,y:160}},{id:'Done',type:'end',position:{x:800,y:250}}],edges:[{id:'a',from:'Start',to:'Validate'},{id:'b',from:'Validate',to:'Save',retry:2},{id:'c',from:'Save',to:'Done'}]});
  flow=applyWorkflowOperation(flow,{type:'nodes.align',ids:['Start','Validate','Save'],axis:'y',mode:'start'});
  eq(flow.nodes.find(x=>x.id==='Start').position.y,flow.nodes.find(x=>x.id==='Save').position.y,'Workflow should align selected nodes');
  flow=applyWorkflowOperation(flow,{type:'nodes.distribute',ids:['Start','Validate','Save'],axis:'x'});
  flow=applyWorkflowOperation(flow,{type:'nodes.disable',ids:['Save']});
  ok(flow.nodes.find(x=>x.id==='Save').disabled,'Workflow should enable/disable selections as a first-class edit');
  flow=applyWorkflowOperation(flow,{type:'nodes.enable',ids:['Save']});
  const wm=workflowMetrics(flow);ok(wm.nodes===4&&wm.edges===3&&wm.retries===1,'Workflow metrics should describe real flow structure');
  ok(WORKFLOW_NODE_CATEGORIES.Logic.includes('switch')&&WORKFLOW_NODE_CATEGORIES.Integration.includes('http'),'Workflow palette should be organized into semantic categories');

  const visualUi=fs.readFileSync(new URL('../studio/js/surfaces/visual-surface.js',import.meta.url),'utf8');
  const workflowUi=fs.readFileSync(new URL('../studio/js/surfaces/workflow-surface.js',import.meta.url),'utf8');
  for(const token of ['Layers','data-vis-undo','data-vis-duplicate','responsive_${x}','visualPaletteSearch'])ok(visualUi.includes(token),`Visual UI should include ${token}`);
  for(const token of ['NODE_GROUPS','workflowPaletteSearch','data-wf-align-x','data-wf-distribute-x','traced'])ok(workflowUi.includes(token),`Workflow UI should include ${token}`);
}
