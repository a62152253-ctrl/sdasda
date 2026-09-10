export const testMeta=Object.freeze({id:'saas-v3100',area:'saas',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';
import {ControlDatabase} from '../src/platform/control-db.js';
import {SaasService} from '../src/platform/saas-service.js';

export function testSaasV3100(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-saas-v3100-'));fs.writeFileSync(path.join(root,'app.swith'),'app SaaS { page / { text "ok" } }\n');
  const control=new ControlDatabase(root),saas=new SaasService(control);
  try{
    const reg=saas.register({email:'owner@example.com',password:'VeryStrongPassword123!',name:'Owner User'},{ip:'127.0.0.1',userAgent:'test'});ok(reg.user?.id,'registration should create user');ok(reg.workspace?.id,'registration should create workspace');
    const session=saas.session(reg.session.token);ok(session?.user_id===reg.user.id,'session token should resolve');eq(saas.requireMembership(session).role,'owner','registered user owns workspace');
    const projects=saas.projects(session.workspace_id);ok(projects.length>=1,'workspace should own existing project');
    const invite=saas.invite(session,{email:'dev@example.com',role:'developer'});ok(invite.inviteToken&&invite.role==='developer','workspace invitation should be real');
    const key=saas.createApiKey(session,{name:'CI',scopes:['projects:read','deployments:write']});ok(key.token.startsWith('swith_'),'api key should return one-time raw token');eq(saas.apiKeys(session).length,1,'key metadata should persist');
    const before=saas.onboarding(session);ok(before.length>=7,'onboarding checklist should exist');const firstProject=before.find(x=>x.step_key==='first-project');ok(firstProject?.completed_at&&firstProject?.metadata?.source==='evidence','onboarding should verify project evidence automatically');saas.completeOnboarding(session,'profile',true);ok(saas.onboarding(session).find(x=>x.step_key==='profile')?.completed_at,'onboarding progress should persist');
    const tutorial=saas.setTutorialProgress(session,'language-basics',100);ok(tutorial.find(x=>x.key==='language-basics')?.completedAt,'tutorial progress should persist');
    const usage=saas.usage(session);ok(usage.plan?.limits!==null&&usage.metrics.projects.limit>=5,'usage and plan limits should be available');
    const integration=saas.upsertIntegration(session,{provider:'github',name:'GitHub',config:{repository:'acme/app'}});eq(integration.provider,'github','integration should persist');
    const updated=saas.updateWorkspace(session,{name:'Acme Workspace',settings:{defaultEnvironment:'staging'}});eq(updated.name,'Acme Workspace');eq(updated.settings.defaultEnvironment,'staging');
    const login=saas.login({email:'owner@example.com',password:'VeryStrongPassword123!'},{ip:'127.0.0.1'});ok(login.session.token,'login should issue a second session');
    ok(saas.logout(login.session.token)===1,'logout should revoke session');
  }finally{control.close();fs.rmSync(root,{recursive:true,force:true})}
}
