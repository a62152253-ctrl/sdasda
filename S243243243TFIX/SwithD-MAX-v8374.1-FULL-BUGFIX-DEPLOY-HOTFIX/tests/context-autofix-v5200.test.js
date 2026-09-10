export const testMeta=Object.freeze({id:'context-autofix-v5200',area:'knowledge',version:'5200.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ProjectHealthService} from '../src/platform/project-health.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';
import {contextIntelligence} from '../src/knowledge/context-engine.js';

export function testContextAutofixV5200(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-context-fix-'));
  try{
    fs.writeFileSync(path.join(root,'app.swith'),`app Web {
      state { dashboard = null }
      page "/dashboard" Dashboard {
        view {
          rpcLoad "getDashboard" into dashboard
          rpcTable "getDashboard" "Projects" field projects columns "name,status"
        }
      }
    }`);
    const project={id:1,slug:'demo',name:'Demo',root_path:root};
    const platform={
      store:{},current(){return project},domains(){return[]},deployments(){return[]},backups(){return[]},
      backup(){return {ok:true}}
    };
    const health=new ProjectHealthService(platform);
    const before=health.inspect(1);
    assert.ok(before.problems.some(x=>x.code==='PAGE_MISSING_LOADING_STATE'));
    assert.ok(before.problems.some(x=>x.code==='PAGE_MISSING_ERROR_STATE'));

    const first=health.fix(1,'PAGE_MISSING_LOADING_STATE');
    assert.equal(first.action,'visual');
    assert.ok(first.snapshot.model.visuals.some(v=>v.page==='Dashboard'));
    const mid=health.inspect(1);
    assert.ok(!mid.problems.some(x=>x.code==='PAGE_MISSING_LOADING_STATE'),'loading issue must disappear after verified fix');
    assert.ok(mid.problems.some(x=>x.code==='PAGE_MISSING_ERROR_STATE'));

    const second=health.fix(1,'PAGE_MISSING_ERROR_STATE');
    assert.equal(second.action,'visual');
    const after=health.inspect(1);
    assert.ok(!after.problems.some(x=>x.code==='PAGE_MISSING_LOADING_STATE'));
    assert.ok(!after.problems.some(x=>x.code==='PAGE_MISSING_ERROR_STATE'),'error issue must disappear after verified fix');

    const snap=new ProgramSyncEngine(root).snapshot();
    const ctx=contextIntelligence.analyze(snap);
    assert.ok(!ctx.problems.some(x=>x.code==='PAGE_MISSING_LOADING_STATE'));
    assert.ok(!ctx.problems.some(x=>x.code==='PAGE_MISSING_ERROR_STATE'));
    assert.match(snap.source,/visual dashboardStates/i);
    assert.match(snap.source,/progress .*state/i);
    assert.match(snap.source,/alert .*danger/i);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
