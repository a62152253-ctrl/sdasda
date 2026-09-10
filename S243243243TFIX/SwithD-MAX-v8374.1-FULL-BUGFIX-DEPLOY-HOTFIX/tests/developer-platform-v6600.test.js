export const testMeta=Object.freeze({id:'developer-platform-v6600',area:'developer-platform',version:'6600.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {RepositoryService} from '../src/platform/repository-service.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

const throwsCode=(fn,code)=>assert.throws(fn,e=>e?.code===code);
export async function testDeveloperPlatformV6600(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-platform-v6600-'));
 fs.writeFileSync(path.join(root,'app.swith'),`app PlatformDepth {
   database MainDB { model User { id uuid primary auto email email unique index } }
   page "/" Home { view { heading "Home" } }
   page "/dashboard" Dashboard { auth required view { heading "Dashboard" text "{{session.user.displayName}}" } }
 }`);
 const platform=new PlatformService(root),repos=new RepositoryService(platform);
 try{
  const project=platform.current(),repo=repos.ensure(project.id,{name:'platform-depth'}),base=repos.commit(repo.id,'Initial production state'),stamp=new Date().toISOString();
  const reviewer=Number(platform.store.db.prepare('INSERT INTO users(email,display_name,password_hash,password_salt,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('reviewer@swith.local','Reviewer','x','x','active',stamp,stamp).lastInsertRowid);
  throwsCode(()=>repos.createBranch(repo.id,'bad..branch',{from:'main'}),'SWITH_BRANCH_NAME_INVALID');
  throwsCode(()=>repos.createBranch(repo.id,'feature/x.lock',{from:'main'}),'SWITH_BRANCH_NAME_INVALID');
  repos.createBranch(repo.id,'feature/review-fix',{from:'main'});repos.checkout(repo.id,'feature/review-fix');
  const engine=new ProgramSyncEngine(root);let snap=engine.snapshot();
  snap=engine.replaceWorkflow({name:'ReviewFlow',nodes:[{id:'Start',type:'event',label:'Start',position:{x:0,y:0}},{id:'Done',type:'action',label:'Done',position:{x:200,y:0}}],edges:[{id:'e1',from:'Start',to:'Done',event:'submit'}]},{baseRevision:snap.revision});
  snap=engine.replaceVisual({name:'DashboardVisual',page:'Dashboard',route:'/dashboard',components:[{id:'root',type:'column',children:[{id:'status',type:'text',props:{text:'{{session.user.displayName}}'}}]}]},{baseRevision:snap.revision});
  const feature=repos.commit(repo.id,'Add review lifecycle semantics');
  const cr=repos.createChangeRequest(repo.id,{title:'Review lifecycle fix',sourceBranch:'feature/review-fix',targetBranch:'main',userId:reviewer});
  assert.equal(cr.diff.semantic.workflows.count,1,'CR must expose semantic diff');
  const commented=repos.review(repo.id,cr.number,{userId:reviewer,state:'commented',body:'Context only'});assert.equal(commented.status,'open','comment-only review must not become approved when required approvals is zero');
  throwsCode(()=>repos.createChangeRequest(repo.id,{title:'Duplicate',sourceBranch:'feature/review-fix',targetBranch:'main'}),'SWITH_CHANGE_REQUEST_EXISTS');

  let reviewed=repos.review(repo.id,cr.number,{userId:reviewer,state:'changes_requested',body:'Fix ordering'});assert.equal(reviewed.changesRequested,true);assert.equal(reviewed.status,'changes_requested');
  reviewed=repos.review(repo.id,cr.number,{userId:reviewer,state:'approved',body:'Resolved'});assert.equal(reviewed.changesRequested,false,'latest reviewer decision must supersede prior request-changes');assert.equal(reviewed.approvals,1);assert.equal(reviewed.status,'approved');

  const pipeline=await repos.runPipeline(repo.id,{branch:'feature/review-fix',userId:reviewer});assert.equal(pipeline.status,'success');assert.deepEqual(pipeline.jobs.map(x=>x.name),['Build','Security','Tests','Package']);assert.deepEqual(pipeline.result.validationJobs.map(x=>x.name),['Program validation','Workflow validation','Visual validation','Data validation']);assert.equal(pipeline.result.stages.passed,8);
  const merged=repos.merge(repo.id,cr.number,{userId:reviewer,strategy:'squash'});assert.equal(merged.changeRequest.status,'merged');assert.equal(merged.commit.metadata.strategy,'squash');assert.equal(merged.commit.parent_hash,base.commit_hash);assert.equal(merged.commit.semanticDiff.workflows.count,1,'merge semantic diff must describe target -> merged state');

  repos.createBranch(repo.id,'feature/rename',{from:'main'});repos.checkout(repo.id,'feature/rename');
  fs.appendFileSync(path.join(root,'app.swith'),'\n// renamed branch evidence\n');repos.commit(repo.id,'Rename branch evidence');
  const preRenamePipes=await repos.runPipeline(repo.id,{branch:'feature/rename'});assert.equal(preRenamePipes.status,'success');
  repos.renameBranch(repo.id,'feature/rename','feature/renamed',{userId:reviewer});assert.equal(repos.history(repo.id,{branch:'feature/renamed'}).length,1,'commit history must follow branch rename');assert.ok(repos.pipelines(repo.id).some(x=>x.branch_name==='feature/renamed'),'pipeline history must follow branch rename');

  const issue=repos.createIssue(repo.id,{title:'Runtime blocker',type:'bug',priority:'critical',labels:['runtime','ship']});let updated=repos.updateIssue(repo.id,issue.number,{status:'closed'});assert.ok(updated.closed_at);updated=repos.updateIssue(repo.id,issue.number,{status:'in_progress'});assert.equal(updated.closed_at,null,'reopening must clear closed_at');throwsCode(()=>repos.updateIssue(repo.id,issue.number,{status:'banana'}),'SWITH_ISSUE_STATUS');
  const statusSearch=repos.semanticSearch(null,'status:in_progress priority:critical label:runtime');assert.ok(statusSearch.items.some(x=>x.type==='issue'&&x.label.includes('Runtime blocker')));

  repos.checkout(repo.id,'main');const mainPipe=await repos.runPipeline(repo.id,{branch:'main'});assert.equal(mainPipe.status,'success');const release=repos.createRelease(repo.id,{version:'6.6.0',publish:true});assert.equal(release.status,'published');throwsCode(()=>repos.createRelease(repo.id,{version:'v6.6.0'}),'SWITH_RELEASE_EXISTS');
  const pkg=repos.publishPackage(repo.id,{name:'@swith/platform-depth',version:'6.6.0',type:'swith',manifest:{release:'6.6.0'}});assert.equal(pkg.status,'published');throwsCode(()=>repos.publishPackage(repo.id,{name:'@swith/platform-depth',version:'6.6.0'}),'SWITH_PACKAGE_EXISTS');

  const ui=fs.readFileSync(new URL('../studio/saas/platform-hub.js',import.meta.url),'utf8');assert.match(ui,/editIssueModal/);assert.match(ui,/renameBranchModal/);assert.match(ui,/Publish package/);assert.match(ui,/Program Model, Workflow, Visual, Data, Security/);assert.match(ui,/status:<\/code>/);
  assert.notEqual(base.commit_hash,feature.commit_hash);
 }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
