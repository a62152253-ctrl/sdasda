export const testMeta=Object.freeze({id:'swith2-program-sync',area:'program',version:'4000.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

export function testSwith2ProgramSync(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith2-sync-'));
  const source=fs.readFileSync(path.resolve('app.swith'),'utf8');
  fs.writeFileSync(path.join(root,'app.swith'),source);
  try{
    const engine=new ProgramSyncEngine(root);
    const initial=engine.snapshot();
    assert.equal(initial.model.kind,'SwithProgramModel');
    assert.equal(initial.model.workflows.length,0);
    assert.equal(initial.model.visuals.length,0);

    const flow={name:'RoundTripFlow',nodes:[{id:'Start',type:'start',label:'Start',position:{x:20,y:30}},{id:'Dashboard',type:'page',label:'Dashboard',position:{x:240,y:30}}],edges:[{from:'Start',event:'success',to:'Dashboard'}]};
    const afterFlow=engine.replaceWorkflow(flow,{baseRevision:initial.revision});
    assert.ok(afterFlow.revision>initial.revision);
    assert.equal(afterFlow.model.workflows.find(x=>x.name==='RoundTripFlow')?.nodes.length,2);
    assert.match(fs.readFileSync(path.join(root,'app.swith'),'utf8'),/workflow RoundTripFlow/);

    const visual={name:'RoundTripVisual',page:'Dashboard',route:'/dashboard',components:[{id:'root',type:'column',children:[{id:'title',type:'heading',props:{text:'Dashboard'}},{id:'go',type:'button',props:{text:'Continue'},events:{click:'RoundTripFlow'}}]}]};
    const afterVisual=engine.replaceVisual(visual,{baseRevision:afterFlow.revision});
    const parsedVisual=afterVisual.model.visuals.find(x=>x.name==='RoundTripVisual');
    assert.ok(parsedVisual,'visual should round-trip through compiler IR');
    assert.match(fs.readFileSync(path.join(root,'app.swith'),'utf8'),/on click -> workflow RoundTripFlow/);

    const afterModel=engine.applyDatabase({type:'model.add',database:'MainDB',name:'RoundTripModel',fields:[{name:'id',definition:'uuid primary auto'},{name:'ownerId',definition:'uuid index'}]},{baseRevision:afterVisual.revision});
    assert.ok(afterModel.model.models.some(x=>x.name==='RoundTripModel'));

    assert.throws(()=>engine.replaceWorkflow(flow,{baseRevision:afterVisual.revision}),e=>e?.code==='SYNC_CONFLICT'&&e?.status===409);

    const noVisual=engine.removeVisual('RoundTripVisual',{baseRevision:afterModel.revision});
    assert.equal(noVisual.model.visuals.some(x=>x.name==='RoundTripVisual'),false);
    const noFlow=engine.removeWorkflow('RoundTripFlow',{baseRevision:noVisual.revision});
    assert.equal(noFlow.model.workflows.some(x=>x.name==='RoundTripFlow'),false);
    const noModel=engine.applyDatabase({type:'model.remove',database:'MainDB',name:'RoundTripModel'},{baseRevision:noFlow.revision});
    assert.equal(noModel.model.models.some(x=>x.name==='RoundTripModel'),false);
    assert.equal(noModel.result?.diagnostics?.some?.(x=>x.level==='error')??false,false);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
