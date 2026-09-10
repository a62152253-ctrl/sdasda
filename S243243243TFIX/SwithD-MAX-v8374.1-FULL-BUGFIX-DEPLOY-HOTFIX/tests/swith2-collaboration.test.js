export const testMeta=Object.freeze({id:'swith2-collaboration',area:'saas',version:'4000.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PlatformService} from '../src/platform/services.js';
import {SaasService} from '../src/platform/saas-service.js';
import {CollaborationService} from '../src/platform/collaboration-service.js';

export function testSwith2Collaboration(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith2-collab-'));
  fs.writeFileSync(path.join(root,'app.swith'),'app Collaboration { page "/" Home { text "ok" } }\n');
  const platform=new PlatformService(root),saas=new SaasService(platform.store),collab=new CollaborationService(platform.store,saas);
  try{
    const ownerReg=saas.register({email:'owner@example.com',password:'VeryStrongPassword123!',name:'Owner'},{ip:'127.0.0.1'});
    const guestReg=saas.register({email:'guest@example.com',password:'VeryStrongPassword123!',name:'Guest'},{ip:'127.0.0.2'});
    const viewerReg=saas.register({email:'viewer@example.com',password:'VeryStrongPassword123!',name:'Viewer'},{ip:'127.0.0.3'});
    const owner=saas.session(ownerReg.session.token),guest=saas.session(guestReg.session.token),viewer=saas.session(viewerReg.session.token);
    const project=saas.projects(owner.workspace_id)[0];
    collab.ensureMember(owner,project.id);
    const invite=collab.invite(owner,project.id,{email:'guest@example.com',role:'developer'});
    assert.ok(invite.token);
    assert.throws(()=>collab.assertAccess(guest,project.id),e=>e?.code==='PROJECT_FORBIDDEN');
    const accepted=collab.accept(guest,invite.token);
    assert.equal(accepted.ok,true);
    assert.doesNotThrow(()=>collab.assertAccess(guest,project.id,{write:true}));
    assert.equal(collab.members(owner,project.id).find(x=>x.email==='owner@example.com').role,'owner');
    assert.throws(()=>collab.invite(guest,project.id,{email:'nobody@example.com'}),e=>e?.code==='PROJECT_TEAM_FORBIDDEN');
    const viewerInvite=collab.invite(owner,project.id,{email:'viewer@example.com',role:'viewer'});
    assert.equal(collab.accept(viewer,viewerInvite.token).role,'viewer');
    assert.throws(()=>collab.assertAccess(viewer,project.id,{write:true}),e=>e?.code==='PROJECT_READ_ONLY');
    assert.throws(()=>collab.sendMessage(viewer,project.id,{body:'should not write'}),e=>e?.code==='PROJECT_READ_ONLY');
    const pending=collab.invite(owner,project.id,{email:'pending@example.com',role:'developer'});
    assert.equal(collab.invitations(owner,project.id).find(x=>x.id===pending.id).role,'developer');
    assert.equal(collab.revokeInvitation(owner,project.id,pending.id).revoked,1);

    const first=collab.sendMessage(owner,project.id,{body:'Check Dashboard session.',referenceType:'file',referenceValue:'Dashboard.swith:42'});
    const second=collab.sendMessage(guest,project.id,{body:'I can see it. I will fix the flow.',referenceType:'workflow',referenceValue:'AuthFlow'});
    assert.equal(collab.messages(owner,project.id).length,2);
    assert.equal(first.reference_type,'file');
    assert.equal(second.reference_type,'workflow');

    const p1=collab.heartbeat(owner,project.id,{surface:'code',activeFile:'app.swith',cursor:{line:42,column:5}});
    const p2=collab.heartbeat(guest,project.id,{surface:'workflow',activeFile:'AuthFlow',cursor:{x:120,y:80}});
    assert.ok(p1.online.length>=1&&p2.online.length>=2,'presence should expose active editors');
    const members=collab.members(owner,project.id);
    assert.equal(members.length,3);
    assert.ok(members.filter(x=>x.email!=='viewer@example.com').every(x=>x.online));

    collab.setUserState(owner,project.id,{favorite:true,pinned:true,opened:true});
    collab.setTags(owner,project.id,[{tag:'production',color:'green'},'auth']);
    const hub=collab.projectHub(owner,{scope:'favorites'});
    assert.ok(hub.some(x=>x.id===project.id&&x.pinned&&x.team_count===3));
    assert.deepEqual(new Set(collab.tags(owner,project.id).map(x=>x.tag)),new Set(['production','auth']));
    assert.ok(collab.activityFeed(owner,project.id).some(x=>x.action==='chat.message'));
    const folder=collab.createFolder(owner,{name:'Client Apps'});assert.equal(folder.name,'Client Apps');collab.setProjectFolder(owner,folder.id,project.id,{assigned:true});assert.ok(collab.projectHub(owner,{folder:folder.id}).some(x=>x.id===project.id));
    const views=collab.saveView(owner,{name:'Pinned work',query:{scope:'pinned',sort:'updated'},isDefault:true});assert.equal(views[0].name,'Pinned work');assert.equal(views[0].query.scope,'pinned');assert.equal(collab.deleteView(owner,views[0].id).deleted,1);
  }finally{platform.close();fs.rmSync(root,{recursive:true,force:true})}
}
