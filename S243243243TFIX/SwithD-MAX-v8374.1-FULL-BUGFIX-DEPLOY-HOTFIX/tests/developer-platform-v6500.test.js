export const testMeta=Object.freeze({id:'developer-platform-v6500',area:'developer-platform',version:'6500.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {RepositoryService} from '../src/platform/repository-service.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

export async function testDeveloperPlatformV6500(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-platform-v6500-'));
 fs.writeFileSync(path.join(root,'app.swith'),`app PlatformPro {
   database MainDB { model User { id uuid primary auto email email unique index } }
   page "/" Home { view { heading "Home" } }
   page "/dashboard" Dashboard { view { heading "Dashboard" text "{{session.user.displayName}}" } }
 }`);
 const platform=new PlatformService(root),repos=new RepositoryService(platform);
 try{
  const project=platform.current(),repo=repos.ensure(project.id,{name:'platform-pro'});
  const initial=repos.commit(repo.id,'Initialize platform repository');
  repos.createBranch(repo.id,'feature/auth',{from:'main'});repos.checkout(repo.id,'feature/auth');
  const engine=new ProgramSyncEngine(root);let snap=engine.snapshot();
  snap=engine.replaceWorkflow({name:'AuthenticationFlow',nodes:[{id:'LoginButton',type:'event',label:'Login button',position:{x:20,y:20}},{id:'CreateSession',type:'action',label:'Create session',position:{x:260,y:20}}],edges:[{from:'LoginButton',event:'click',to:'CreateSession',id:'login_edge'}]},{baseRevision:snap.revision});
  snap=engine.replaceVisual({name:'DashboardVisual',page:'Dashboard',route:'/dashboard',components:[{id:'dashboard-root',type:'column',children:[{id:'login-button',type:'button',props:{text:'Continue {{session.user.displayName}}'},events:{click:'AuthenticationFlow'}}]}]},{baseRevision:snap.revision});
  snap=engine.applyDatabase({type:'model.add',database:'MainDB',name:'Session',fields:[{name:'id',definition:'uuid primary auto'},{name:'userId',definition:'uuid index'}]},{baseRevision:snap.revision});
  const featureCommit=repos.commit(repo.id,'Add authentication program path');
  const issue=repos.createIssue(repo.id,{title:'Protect dashboard route',priority:'high',type:'security',labels:['auth','dashboard']});
  const cr=repos.createChangeRequest(repo.id,{title:'Upgrade authentication',sourceBranch:'feature/auth',targetBranch:'main'});
  const pipeline=await repos.runPipeline(repo.id,{branch:'feature/auth'});assert.equal(pipeline.status,'success');
  const pkg=repos.publishPackage(repo.id,{name:'@swith/auth',version:'1.0.0',type:'workflow',manifest:{workflow:'AuthenticationFlow'}});

  const index=repos.workspaceRepositories(null);assert.equal(index.length,1);assert.equal(index[0].repo_uid,repo.repo_uid);assert.equal(index[0].open_issues,1);assert.equal(index[0].open_change_requests,1);
  const work=repos.platformWork(null);assert.equal(work.stats.repositories,1);assert.equal(work.stats.initializedRepositories,1);assert.equal(work.stats.openIssues,1);assert.equal(work.stats.openChangeRequests,1);assert.equal('deployments' in work,false,'repository platform work must not expose hosting/deployment state');assert.equal(work.packages[0].name,pkg.name);
  const home=repos.developerHome(null);assert.equal(home.continueBuilding.length,1);assert.equal(home.continueBuilding[0].project_slug,project.slug);assert.ok(home.continueBuilding[0].summary.workflows>=1);assert.ok(home.continueBuilding[0].summary.visuals>=1);assert.ok(home.continueBuilding[0].summary.models>=2);

  const route=repos.semanticSearch(null,'route:/dashboard auth:false');assert.ok(route.items.length>=1);assert.ok(route.items.every(x=>x.type==='route'));assert.ok(route.items.some(x=>x.label==='/dashboard'));
  const workflow=repos.semanticSearch(null,'workflow:AuthenticationFlow');assert.ok(workflow.items.some(x=>x.type==='workflow'&&x.label==='AuthenticationFlow'));assert.ok(workflow.items.every(x=>x.type==='workflow'));
  const node=repos.semanticSearch(null,'node:CreateSession');assert.ok(node.items.some(x=>x.type==='node'&&/Create session/i.test(x.label)));
  const event=repos.semanticSearch(null,'event:click');assert.ok(event.items.some(x=>x.type==='event'&&x.label==='click'));
  const model=repos.semanticSearch(null,'model:Session');assert.ok(model.items.some(x=>x.type==='model'&&x.label==='Session'));
  const binding=repos.semanticSearch(null,'binding:session.user.displayName');assert.ok(binding.items.some(x=>x.type==='binding'));
  const issueSearch=repos.semanticSearch(null,`issue:${issue.number}`);assert.ok(issueSearch.items.some(x=>x.type==='issue'&&x.label.includes('Protect dashboard')));
  const crSearch=repos.semanticSearch(null,`cr:${cr.number}`);assert.ok(crSearch.items.some(x=>x.type==='cr'&&x.label.includes('Upgrade authentication')));
  const commitSearch=repos.semanticSearch(null,`commit:${featureCommit.commit_hash.slice(0,8)}`);assert.ok(commitSearch.items.some(x=>x.type==='commit'));
  const pipeSearch=repos.semanticSearch(null,`pipeline:${pipeline.id}`);assert.ok(pipeSearch.items.some(x=>x.type==='pipeline'));
  const envSearch=repos.semanticSearch(null,'env:staging');assert.ok(envSearch.items.some(x=>x.type==='environment'&&x.label==='staging'));
  const pkgSearch=repos.semanticSearch(null,'package:@swith/auth');assert.ok(pkgSearch.items.some(x=>x.type==='package'));
  const recent=repos.semanticSearch(null,'commit:authentication changed:30d');assert.ok(recent.items.some(x=>x.type==='commit'));
  const appShell=fs.readFileSync(new URL('../studio/app.html',import.meta.url),'utf8'),hubUi=fs.readFileSync(new URL('../studio/saas/platform-hub.js',import.meta.url),'utf8'),apiSource=fs.readFileSync(new URL('../src/platform/swith2-api.js',import.meta.url),'utf8');
  assert.match(appShell,/data-view="repository"/);assert.match(appShell,/href="\/repositories"/);assert.match(appShell,/href="\/change-requests"/);
  assert.match(hubUi,/Repository Hub|repo-hub/);assert.match(hubUi,/SEMANTIC PROJECT SEARCH/);assert.match(hubUi,/data-open-studio/);
  assert.match(apiSource,/\/__swith\/v2\/platform\/home/);assert.match(apiSource,/\/__swith\/v2\/platform\/search/);
  const devServerSource=fs.readFileSync(new URL('../src/cli/commands/dev.js',import.meta.url),'utf8');assert.match(devServerSource,/\/repositories/);assert.match(devServerSource,/pathname\.startsWith\('\/repository\/'\)/);
  assert.notEqual(initial.commit_hash,featureCommit.commit_hash);
 }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
