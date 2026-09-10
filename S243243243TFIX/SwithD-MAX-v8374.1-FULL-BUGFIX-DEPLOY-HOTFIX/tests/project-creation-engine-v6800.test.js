export const testMeta=Object.freeze({id:'project-creation-engine-v6800',area:'platform',version:'6800.0.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {SaasService} from '../src/platform/saas-service.js';
import {ProjectCreationEngine} from '../src/platform/project-engine.js';
import {RepositoryService} from '../src/platform/repository-service.js';
import {projectDomainRegistry} from '../src/platform/project-domain-registry.js';
import {projectTemplateRegistry} from '../src/platform/project-template-registry.js';
import {projectFeatureCatalog} from '../src/platform/project-feature-catalog.js';
import {ProgramSyncEngine} from '../src/program/sync-engine.js';

export async function testProjectCreationEngineV6800(){
 assert.ok(projectDomainRegistry.count()>0,'starter recipe registry must provide useful discovery recipes without making recipe count a language KPI');
 assert.ok(projectTemplateRegistry.count()>0,'template registry must expose complete app starters');
 assert.equal(projectTemplateRegistry.all().every(x=>x.distReady&&x.pages.length&&x.workflows.length&&x.models.length),true,'all app templates must contain a real program blueprint');
 const resolved=projectFeatureCatalog.resolve(['billing'],{platform:'fullstack'});assert.equal(resolved.ok,true);assert.ok(resolved.resolved.includes('payments'));assert.ok(resolved.resolved.includes('orders'));assert.ok(resolved.resolved.includes('cart'));assert.ok(resolved.resolved.includes('catalog'));assert.ok(resolved.resolved.includes('auth'));
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v6800-create-'));fs.writeFileSync(path.join(root,'app.swith'),'app Bootstrap { page "/" Home { text "bootstrap" } }\n');
 const platform=new PlatformService(root),saas=new SaasService(platform.store),repositories=new RepositoryService(platform),engine=new ProjectCreationEngine(platform.store,platform,saas,{repositories});
 try{
  const reg=saas.register({email:'v6800@example.com',password:'VeryStrongPassword123!',name:'Creation Builder'},{ip:'127.0.0.1'}),session=saas.session(reg.session.token);
  const catalog=engine.catalog(session,{q:'restaurant booking',limit:10});assert.ok(catalog.stats.recipes.count>0);assert.ok(catalog.stats.templates.count>0);assert.ok(catalog.recipes.some(x=>x.industry==='restaurant'));assert.ok(catalog.templates.some(x=>/booking/i.test(x.name)));
  const backendResolution=engine.resolveFeatures(session,{features:['billing'],platform:'fullstack'});assert.equal(backendResolution.ok,true);assert.ok(backendResolution.implicit.includes('payments'));assert.ok(backendResolution.impact.models.includes('Payment'));assert.ok(backendResolution.metrics.resolved>backendResolution.metrics.requested);
  const pref=engine.setTemplateFavorite(session,'restaurant-booking',true);assert.equal(pref.favorite,1);assert.equal(engine.template(session,'restaurant-booking').preference.favorite,1);
  const analyzed=engine.analyze(session,{name:'RestaurantOS',description:'Restaurant booking SaaS with tables, customer messages, files and reports',mode:'advanced',templateId:'restaurant-booking',features:['messaging','files','reports']});
  assert.equal(analyzed.validation.ok,true);assert.equal(analyzed.architecture.templateId,'restaurant-booking');assert.ok(analyzed.architecture.features.includes('booking'));assert.ok(analyzed.architecture.features.includes('calendar'));assert.ok(analyzed.architecture.models.includes('Booking'));assert.ok(analyzed.architecture.pages.includes('Messages'));assert.ok(analyzed.architecture.workflows.length>=4);assert.ok(analyzed.architecture.capabilities.length>=5);
  const source=engine.sourcePreview(session,analyzed.id);assert.equal(source.ok,true);assert.ok(source.lines>40);assert.ok(source.source.includes('workflow MainFlow'));assert.ok(source.source.includes('database MainDB'));
  const edited=engine.update(session,analyzed.id,{architecture:{...analyzed.architecture,pages:[...analyzed.architecture.pages,'Operations Center']}});assert.ok(edited.architecture.pages.includes('Operations Center'));assert.ok(edited.revision>=2);assert.ok(engine.history(session,analyzed.id).length>=2);
  const created=await engine.createLifecycle(session,analyzed.id,{runPipeline:true});assert.equal(created.pipeline.status,'success');assert.ok(created.repository.repo_uid.startsWith('SR-'));assert.ok(created.commit.commit_hash.length>=12);assert.equal(created.steps.some(x=>x.name==='Initial pipeline'&&x.status==='success'),true);
  const appFile=path.join(created.project.root_path,'app.swith');assert.ok(fs.existsSync(appFile));assert.ok(fs.existsSync(path.join(created.project.root_path,'pages')),'native Swith creation must produce a multi-file workspace');const snap=new ProgramSyncEngine(created.project.root_path).snapshot();assert.equal(snap.model.diagnostics.some(x=>x.level==='error'),false);assert.ok(snap.model.pages.some(x=>x.name==='OperationsCenter'));
  const repo=engine.repositories.forProject(created.project.id);assert.equal(repo.current_branch,'main');assert.ok(engine.repositories.head(repo.id));assert.equal(engine.repositories.latestPipeline(repo.id)?.status,'success');
  const run=engine.creationRun(session,created.runId);assert.equal(run.status,'success');assert.equal(run.progress,100);assert.equal(run.result.projectId,created.project.id);
  assert.throws(()=>engine.update(session,analyzed.id,{name:'After Create'}),e=>e?.code==='PROJECT_BLUEPRINT_LOCKED');
 }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
