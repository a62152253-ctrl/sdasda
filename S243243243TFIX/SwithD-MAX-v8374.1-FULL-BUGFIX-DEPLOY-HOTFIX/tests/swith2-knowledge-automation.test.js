export const testMeta=Object.freeze({id:'swith2-knowledge-automation',area:'knowledge',version:'4100.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';
import {guideForGoal} from '../src/knowledge/guide.js';
import {applyGuideStep,applyWorkflowMagic,helperAutopilot} from '../src/knowledge/automation.js';
import {recommendMagicConnections,validateWorkflowSemantic,autoLayoutWorkflow,simulateWorkflow} from '../src/program/workflow-intelligence.js';

export function testSwith2KnowledgeAutomation(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith2-knowledge-'));
 const minimal=`app KnowledgeDemo {\n  database MainDB {\n    engine novalite\n  }\n  page "/" Home {\n    view {\n      heading "Home" level 1\n    }\n  }\n}\n`;
 fs.writeFileSync(path.join(root,'app.swith'),minimal);
 try{
  const engine=new ProgramSyncEngine(root);let snap=engine.snapshot();assert.equal(snap.model.diagnostics.some(x=>x.level==='error'),false);
  let guide=guideForGoal(snap.model,'authentication');assert.equal(guide.next.id,'user-model');assert.equal(guide.next.canAutomate,true);
  let r=applyGuideStep(engine,'authentication','user-model',{baseRevision:snap.revision});snap=r.snapshot;assert.ok(snap.model.models.some(x=>x.name==='User'));
  r=applyGuideStep(engine,'authentication','login-page',{baseRevision:snap.revision});snap=r.snapshot;assert.ok(snap.model.pages.some(x=>x.name==='Login'));
  r=applyGuideStep(engine,'authentication','register-page',{baseRevision:snap.revision});snap=r.snapshot;assert.ok(snap.model.pages.some(x=>x.name==='Register'));
  r=applyGuideStep(engine,'authentication','auth-config',{baseRevision:snap.revision});snap=r.snapshot;assert.ok((snap.model.capabilities||[]).includes('auth')||/auth UserAuth/.test(snap.source));
  r=applyGuideStep(engine,'authentication','session',{baseRevision:snap.revision});snap=r.snapshot;assert.ok(snap.model.workflows.some(x=>x.name==='AuthenticationFlow'));
  r=applyGuideStep(engine,'dashboard','dashboard-page',{baseRevision:snap.revision});snap=r.snapshot;assert.ok(snap.model.pages.some(x=>x.name==='Dashboard'));
  const flow={name:'RegisterFlow',nodes:[{id:'Register',type:'page',label:'Register',config:{page:'Register'},position:{x:10,y:10}},{id:'Dashboard',type:'page',label:'Dashboard',config:{page:'Dashboard'},position:{x:500,y:10}}],edges:[]};
  snap=engine.replaceWorkflow(flow,{baseRevision:snap.revision});const parsed=snap.model.workflows.find(x=>x.name==='RegisterFlow');const rec=recommendMagicConnections(snap.model,parsed,{from:'Register',to:'Dashboard',event:'success'});assert.equal(rec.ok,true);assert.ok(rec.plans.some(x=>x.nodes.some(n=>n.type==='session')),'Magic Connect should infer session handoff for Register → Dashboard');
  const applied=applyWorkflowMagic(engine,'RegisterFlow',{from:'Register',to:'Dashboard',planId:'recommended',baseRevision:snap.revision});snap=applied.snapshot;const wf=snap.model.workflows.find(x=>x.name==='RegisterFlow');assert.ok(wf.nodes.some(n=>n.type==='session'));assert.ok(wf.edges.some(e=>e.to==='Dashboard'));
  assert.equal(validateWorkflowSemantic(wf,snap.model).some(x=>x.severity==='error'),false);
  const auto=helperAutopilot(snap.model);assert.ok(Array.isArray(auto));assert.ok(auto.every(x=>typeof x.priority==='number'&&typeof x.safe==='boolean'));
  const laid=autoLayoutWorkflow(wf);assert.ok(laid.nodes.every(n=>Number.isFinite(n.position.x)&&Number.isFinite(n.position.y)));
  const sim=simulateWorkflow(wf,snap.model,{startId:'Register',context:{authorized:true,valid:true}});assert.equal(sim.dryRun,true);assert.ok(sim.trace.some(x=>x.type==='session'));
  const rich={name:'RichFlow',nodes:[{id:'Start',type:'start',label:'Start',config:{},position:{x:0,y:0}},{id:'Check',type:'condition',label:'Check',config:{expression:'user.active == true'},position:{x:200,y:0}},{id:'Done',type:'end',label:'Done',config:{},position:{x:400,y:0}}],edges:[{from:'Start',event:'success',to:'Check',condition:'user.active == true',retry:2,errorTo:'Done'},{from:'Check',event:'true',to:'Done'}]};
  snap=engine.replaceWorkflow(rich,{baseRevision:snap.revision});const richRound=snap.model.workflows.find(x=>x.name==='RichFlow'),edge=richRound.edges.find(x=>x.from==='Start');assert.equal(edge.condition,'user.active == true');assert.equal(edge.retry,2);assert.equal(edge.errorTo,'Done');
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
