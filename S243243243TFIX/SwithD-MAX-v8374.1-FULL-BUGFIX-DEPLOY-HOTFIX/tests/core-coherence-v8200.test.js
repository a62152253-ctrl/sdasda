import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ControlDatabase} from '../src/platform/control-db.js';
import {SaasService} from '../src/platform/saas-service.js';
import {DebuggerModel} from '../studio/js/v2/debugger-model.js';
import {ProblemsModel} from '../studio/js/v2/problems-model.js';
export const testMeta=Object.freeze({id:'core-coherence-v8200',area:'core',version:'8200.0.0'});

export async function run(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8200-'));
  try{
    const store=new ControlDatabase(dir);
    const saas=new SaasService(store);
    const reg=saas.register({email:'core@example.com',password:'VeryStrong#Pass123',name:'Core User'},{ip:'127.0.0.1',userAgent:'test'});
    assert.equal(reg.user.email,'core@example.com');
    for(let i=0;i<8;i++){try{saas.login({email:'core@example.com',password:'wrong-password'},{ip:'127.0.0.1'})}catch{}}
    assert.throws(()=>saas.login({email:'core@example.com',password:'VeryStrong#Pass123'},{ip:'127.0.0.1'}),e=>e.code==='ACCOUNT_TEMPORARILY_LOCKED');
    const snapshot={revision:12,diagnostics:[{code:'E1',level:'error',message:'one'},{code:'W1',level:'warning',message:'two'}],intelligence:{revision:12,diagnostics:[{code:'E1',level:'error',message:'one'},{code:'W1',level:'warning',message:'two'}]}};
    const problems=new ProblemsModel().setAnalysis(snapshot);
    const debuggerModel=new DebuggerModel().setAnalysis(snapshot);
    assert.equal(problems.summaryRaw().total,2);
    assert.equal(debuggerModel.diagnostics().filter(x=>x.source==='compiler').length,2);
  }finally{try{store?.close?.()}catch{};fs.rmSync(dir,{recursive:true,force:true})}
}
