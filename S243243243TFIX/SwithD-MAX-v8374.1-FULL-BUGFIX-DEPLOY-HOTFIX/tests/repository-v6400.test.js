export const testMeta=Object.freeze({id:'repository-v6400',area:'repository',version:'6400.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {RepositoryService} from '../src/platform/repository-service.js';
import {OperationLedger} from '../src/platform/operation-ledger.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';
import {executeTerminalCommand} from '../src/cli/terminal-service.js';

export async function testRepositoryV6400(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-repo-v6400-'));
  fs.writeFileSync(path.join(root,'app.swith'),`app RepoPro {
    database MainDB {
      model User { id uuid primary auto email email unique index }
    }
    page "/" Home { view { heading "Repo Pro" } }
  }`);
  const platform=new PlatformService(root),ledger=new OperationLedger(platform.store),repos=new RepositoryService(platform,{ledger});
  try{
    const project=platform.current(),repo=repos.ensure(project.id,{userId:null});
    assert.match(repo.repo_uid,/^SR-\d{6}$/);
    assert.equal(repo.current_branch,'main');
    const base=repos.commit(repo.id,'Initial semantic snapshot',{userId:null});
    assert.equal(base.branch_name,'main');
    assert.equal(base.semanticDiff.code.changed,true);

    const feature=repos.createBranch(repo.id,'feature/auth',{userId:null});
    assert.equal(feature.head_commit_hash,base.commit_hash);
    repos.checkout(repo.id,'feature/auth');

    let engine=new ProgramSyncEngine(root),snap=engine.snapshot();
    snap=engine.replaceWorkflow({name:'AuthFlow',nodes:[{id:'Start',type:'start',label:'Start',position:{x:20,y:20}},{id:'Home',type:'page',label:'Home',position:{x:250,y:20}}],edges:[{from:'Start',event:'success',to:'Home',id:'auth_edge'}]},{baseRevision:snap.revision});
    snap=engine.replaceVisual({name:'HomeVisual',page:'Home',route:'/',components:[{id:'root',type:'column',children:[{id:'title',type:'heading',props:{text:'Repository aware UI'}},{id:'go',type:'button',props:{text:'Continue'},events:{click:'AuthFlow'}}]}]},{baseRevision:snap.revision});
    snap=engine.applyDatabase({type:'model.add',database:'MainDB',name:'Session',fields:[{name:'id',definition:'uuid primary auto'},{name:'userId',definition:'uuid index'}]},{baseRevision:snap.revision});
    const featureCommit=repos.commit(repo.id,'Add auth workflow, visual and session model',{userId:null});
    assert.ok(featureCommit.semanticDiff.workflows.added.includes('AuthFlow'));
    assert.ok(featureCommit.semanticDiff.visuals.added.includes('HomeVisual'));
    assert.ok(featureCommit.semanticDiff.database.added.includes('Session'));
    const semantic=repos.diff(repo.id,{from:base.commit_hash,to:featureCommit.commit_hash});
    assert.ok(semantic.semantic.workflows.count>=1);
    assert.ok(semantic.semantic.visuals.count>=1);
    assert.ok(semantic.semantic.database.count>=1);

    repos.checkout(repo.id,'main');
    assert.doesNotMatch(fs.readFileSync(path.join(root,'app.swith'),'utf8'),/HomeVisual/,'branch checkout must restore main snapshot');
    repos.setBranchRules(repo.id,'main',{protected:true,requiredChangeRequest:true,requiredApprovals:1,requiredPipeline:true},null);
    assert.throws(()=>repos.commit(repo.id,'Direct protected push',{userId:null}),e=>e?.code==='SWITH_PROTECTED_BRANCH_CHANGE_REQUEST_REQUIRED');
    const branchCompare=repos.compareBranches(repo.id,'main','feature/auth');assert.ok(branchCompare.semantic.workflows.count>=1);
    const cr=repos.createChangeRequest(repo.id,{title:'Ship auth foundation',sourceBranch:'feature/auth',targetBranch:'main',userId:null});
    assert.equal(cr.required_approvals,1);
    assert.throws(()=>repos.merge(repo.id,cr.number,{userId:null}),e=>e?.code==='SWITH_APPROVAL_REQUIRED');
    repos.review(repo.id,cr.number,{userId:null,state:'approved',body:'Reviewed semantic changes'});
    assert.throws(()=>repos.merge(repo.id,cr.number,{userId:null}),e=>e?.code==='SWITH_PIPELINE_REQUIRED');
    const pipeline=await repos.runPipeline(repo.id,{branch:'feature/auth',userId:null});
    assert.equal(pipeline.status,'success',JSON.stringify(pipeline.result));
    assert.deepEqual(pipeline.jobs.map(x=>x.name),['Build','Security','Tests','Package']);
    const merged=repos.merge(repo.id,cr.number,{userId:null});
    assert.equal(merged.changeRequest.status,'merged');
    repos.checkout(repo.id,'main');
    const scratch=repos.createBranch(repo.id,'scratch/cleanup',{userId:null}),renamed=repos.renameBranch(repo.id,scratch.name,'scratch/renamed',{userId:null});assert.equal(renamed.name,'scratch/renamed');assert.equal(repos.deleteBranch(repo.id,renamed.name,{userId:null}).deleted,true);
    assert.match(fs.readFileSync(path.join(root,'app.swith'),'utf8'),/HomeVisual/,'merged target branch must carry full Program Model snapshot');

    const issue=repos.createIssue(repo.id,{title:'Polish repository UX',type:'improvement',priority:'high',userId:null,labels:['repository','ux'],links:[{type:'workflow',value:'AuthFlow'}]});
    assert.equal(issue.status,'open');
    assert.equal(repos.updateIssue(repo.id,issue.number,{status:'closed'}).status,'closed');

    const mergedHead=repos.head(repo.id,'main');
    const mainPipeline=await repos.runPipeline(repo.id,{branch:'main',userId:null});
    assert.equal(mainPipeline.status,'success');
    const release=repos.createRelease(repo.id,{version:'6.4.0',commitHash:mergedHead.commit_hash,publish:true,userId:null,changelog:'TOTAL PRO repository release'});
    assert.equal(release.status,'published');
    const pkg=repos.publishPackage(repo.id,{name:'repo-pro-components',version:'1.0.0',type:'component',manifest:{entry:'app.swith'},userId:null});
    assert.equal(pkg.status,'published');

    const safeSource=fs.readFileSync(path.join(root,'app.swith'),'utf8');
    fs.writeFileSync(path.join(root,'app.swith'),safeSource+'\n// api_key = \"super-secret-token-123456\"\n');
    assert.throws(()=>repos.commit(repo.id,'Should be blocked',{userId:null,metadata:{bypassProtection:true}}),e=>e?.code==='SWITH_SECRET_PUSH_BLOCKED');
    fs.writeFileSync(path.join(root,'app.swith'),safeSource);

    let sideEffects=0;
    const first=await ledger.run({kind:'repository.test',projectId:project.id,targetType:'repository',targetId:repo.id,requestId:'REQ-IDEMPOTENT-1'},async()=>({count:++sideEffects}));
    const replay=await ledger.run({kind:'repository.test',projectId:project.id,targetType:'repository',targetId:repo.id,requestId:'REQ-IDEMPOTENT-1'},async()=>({count:++sideEffects}));
    assert.equal(sideEffects,1,'same request id must not execute a repository mutation twice');
    assert.equal(first.result.count,1);assert.equal(replay.replayed,true);assert.equal(replay.result.count,1);

    const cliInfo=await executeTerminalCommand('swith repo info',{projectRoot:root,file:path.join(root,'app.swith'),source:safeSource,platform,repositories:repos,session:{user_id:null}});
    assert.equal(cliInfo.ok,true);assert.match(cliInfo.lines.join('\n'),/SWITH REPOSITORY/);
    const cliHistory=await executeTerminalCommand('swith history',{projectRoot:root,file:path.join(root,'app.swith'),source:safeSource,platform,repositories:repos,session:{user_id:null}});
    assert.equal(cliHistory.ok,true);assert.match(cliHistory.lines.join('\n'),/Initial semantic snapshot|merge:/i);
  }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
