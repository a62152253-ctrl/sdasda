export const testMeta=Object.freeze({id:'capability-semantics-v5200',area:'capabilities',version:'5200.0'});
import assert from 'node:assert/strict';
import {createCapabilityRuntime} from '../src/capabilities/runtime.js';
import {planGuideFromIntent} from '../src/knowledge/guide-planner.js';
import {CapabilityUnsupportedError} from '../src/capabilities/errors.js';

export async function testCapabilitySemanticsV5200(){
  const runtime=createCapabilityRuntime();
  const empty={capabilities:[],pages:[],models:[],workflows:[],functions:[]};

  const authPlan=planGuideFromIntent(empty,'authentication',{maxCapabilities:6});
  assert.deepEqual(authPlan.capabilities.slice(0,5),[
    'auth.credential.register','auth.credential.login','session.session.current','session.session.list','auth.policy.authorize'
  ]);
  assert.equal(authPlan.next.capability,'auth.credential.register');
  assert.equal(authPlan.next.automation.mode,'review');
  assert.ok(!authPlan.steps.some(x=>String(x.title).includes('ctx:')));

  const teamPlan=planGuideFromIntent(empty,'team collaboration',{maxCapabilities:6});
  assert.equal(teamPlan.capabilities[0],'team.invite.invite');
  assert.equal(teamPlan.capabilities[4],'team.chat.create');
  const distPlan=planGuideFromIntent(empty,'production dist',{maxCapabilities:5});
  assert.deepEqual(distPlan.capabilities.slice(0,3),['package.package.pack','project.project.doctor','server.server.health']);
  assert.equal(distPlan.capabilities.some(x=>/^deploy\.|^domain\./.test(x)),false,'DIST guidance must never reintroduce hosting/deploy capabilities');
  const emailPlan=planGuideFromIntent(empty,'validate email',{maxCapabilities:3});
  assert.equal(emailPlan.capabilities[0],'validation.rule.email');

  const login=runtime.registry.get('auth.credential.login');
  assert.equal(login.primitive,'auth.command');
  assert.deepEqual(login.inputSchema.requiredKeys,['email','password']);
  assert.ok(login.examples[0].code.includes('user@example.com'));
  const loginBad=runtime.engine.preflight('auth.credential.login',{},{authService:{}});
  assert.equal(loginBad.ok,false);
  assert.ok(loginBad.blockers.some(x=>x.kind==='validation'));
  const authCalls=[];
  const authService={
    login(input){authCalls.push(['login',input]);return {user:{id:9,email:input.email},session:{token:'t'}}},
    register(input){authCalls.push(['register',input]);return {user:{id:10,email:input.email},session:{token:'r'}}}
  };
  const signedIn=await runtime.engine.execute('auth.credential.login',{email:'dev@example.com',password:'very-secret'},{authService});
  assert.equal(signedIn.user.email,'dev@example.com');
  assert.equal(authCalls[0][0],'login');

  const authorize=runtime.engine.preflight('auth.policy.authorize',{resource:'Dashboard',action:'open'},{auth:{user:{id:9}},permissions:['authenticated']});
  assert.equal(authorize.ok,true);
  assert.equal(authorize.sideEffects,false);
  assert.equal(authorize.confirmationRequired,false);
  const allowed=await runtime.engine.execute('auth.policy.authorize',{permission:'project.write'},{auth:{user:{id:9}},permissions:['authenticated','project.write']});
  assert.equal(allowed.authorized,true);

  const inviteCalls=[];
  const session={user_id:9,user:{id:9,email:'dev@example.com'}};
  const collaboration={
    invite(s,ref,input){inviteCalls.push(['invite',s.user_id,ref,input.email]);return {id:1,email:input.email}},
    members(){return [{id:9}]}, accept(){return {ok:true}}, heartbeat(){return {ok:true}}, sendMessage(){return {id:2}}, activityFeed(){return []}
  };
  const invitePreflight=runtime.engine.preflight('team.invite.invite',{email:'friend@example.com'},{auth:{user:{id:9}},permissions:['authenticated'],collaboration,session});
  assert.equal(invitePreflight.ok,true);
  assert.equal(invitePreflight.confirmationRequired,true);
  const invite=await runtime.engine.execute('team.invite.invite',{email:'friend@example.com'},{auth:{user:{id:9}},permissions:['authenticated'],collaboration,session,projectRef:'demo'});
  assert.equal(invite.email,'friend@example.com');
  assert.deepEqual(inviteCalls[0],['invite',9,'demo','friend@example.com']);

  const dbNs={
    health:async()=>({ok:true,driver:'test'}),stats:async()=>({tables:2,rows:5}),backup:async destination=>({ok:true,file:destination||'backup.db'}),raw:async(sql,params)=>({sql,params})
  };
  const db={MainDB:dbNs};
  const dbHealth=await runtime.engine.execute('database.database.health',{}, {auth:{user:{id:9}},permissions:['authenticated'],db});
  assert.equal(dbHealth.ok,true);
  const sqlPlan=runtime.engine.preflight('database.database.execute',{sql:'DELETE FROM User',params:[]},{auth:{user:{id:9}},permissions:['authenticated'],db});
  assert.equal(sqlPlan.confirmationRequired,true);
  assert.equal(sqlPlan.risk,'high');
  const sqlResult=await runtime.engine.execute('database.database.execute',{sql:'SELECT 1',params:[]},{auth:{user:{id:9}},permissions:['authenticated'],db});
  assert.equal(sqlResult.sql,'SELECT 1');
  await assert.rejects(()=>runtime.engine.execute('database.database.migrate',{}, {auth:{user:{id:9}},permissions:['authenticated'],db}),e=>e instanceof CapabilityUnsupportedError);

  assert.equal(runtime.registry.find('domain.domain.attach'),null,'hosting/domain capabilities must stay outside the active runtime catalog');
}
