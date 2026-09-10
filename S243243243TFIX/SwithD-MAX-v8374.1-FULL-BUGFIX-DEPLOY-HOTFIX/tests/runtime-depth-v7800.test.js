import {createDefaultOptimizerV2} from '../src/optimizer/v2/pipeline.js';
import {evaluateDebugExpression} from '../src/debug/expression-evaluator.js';
import {BreakpointStore} from '../src/debug/breakpoints.js';
import {WatchStore} from '../src/debug/watch.js';
import {StepController} from '../src/debug/stepping.js';
import {inspectResolvedOutboundUrl,isPrivateAddress} from '../src/security/v2/ssrf.js';
import {SwithHeaders} from '../src/webapi/headers.js';
import {SwithCookieJar,parseSetCookie} from '../src/webapi/cookies.js';
import {SwithDOMException} from '../src/webapi/dom-exception.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'runtime-depth-v7800',area:'optimizer-debugger-web-security',version:'7800.0.0'};
export async function testRuntimeDepthV7800(){
  const P='Program',L='Literal',I='Identifier';
  const program={kind:P,body:[
    {kind:'Const',name:'factor',value:{kind:L,value:2}},
    {kind:'Let',name:'x',value:{kind:'Binary',op:'*',left:{kind:I,name:'factor'},right:{kind:L,value:1}}},
    {kind:'If',test:{kind:L,value:false},consequent:[{kind:'ExprStmt',expression:{kind:L,value:'dead'}}],alternate:[]},
    {kind:'Return',value:{kind:I,name:'x'}},
    {kind:'ExprStmt',expression:{kind:L,value:'unreachable'}}
  ]};
  const optimized=createDefaultOptimizerV2().run(program);
  assert(optimized.totalChanges>=3,'optimizer should combine passes');
  assert(!JSON.stringify(optimized.program).includes('unreachable'),'unreachable statement survived optimizer');

  const ctx={count:3,user:{active:true,score:9},items:[{price:4}]};
  assert(evaluateDebugExpression('count >= 2 && user.active === true',ctx)===true,'debug expression boolean');
  assert(evaluateDebugExpression('items[0].price * 2 + 1',ctx)===9,'debug expression arithmetic/path');
  let unsafe=false;try{evaluateDebugExpression('process.exit()',ctx)}catch{unsafe=true}assert(unsafe,'debug evaluator accepted arbitrary call');
  const watches=new WatchStore();watches.add('user.score >= 9');assert(watches.evaluate(ctx)[0].value===true,'watch evaluation');
  const bps=new BreakpointStore();bps.add({file:'a.swith',line:10,condition:'count >= 2',hitCondition:'>= 2'});
  assert(bps.match('a.swith',10,1,ctx).length===0,'hit condition first hit');
  assert(bps.match('a.swith',10,1,ctx).length===1,'hit condition second hit');
  const step=new StepController().over({file:'a.swith',line:1,column:1},2);assert(!step.shouldPause({file:'b.swith',line:2,column:1},3),'step over paused in child frame');assert(step.shouldPause({file:'a.swith',line:2,column:1},2),'step over missed next statement');

  assert(isPrivateAddress('127.0.0.1')&&isPrivateAddress('::1')&&isPrivateAddress('::ffff:127.0.0.1'),'private address detection');
  const fakePublic=async()=>[{address:'93.184.216.34',family:4}],fakePrivate=async()=>[{address:'127.0.0.1',family:4}];
  assert((await inspectResolvedOutboundUrl('https://example.com',{resolver:fakePublic})).ok,'public DNS result blocked');
  assert(!(await inspectResolvedOutboundUrl('https://example.com',{resolver:fakePrivate})).ok,'DNS rebinding/private result allowed');

  const headers=new SwithHeaders({'x-test':'ok'});assert(headers.get('X-Test')==='ok','header case normalization');let headerInjection=false;try{headers.set('x','ok\r\nInjected: true')}catch{headerInjection=true}assert(headerInjection,'header injection accepted');
  const jar=new SwithCookieJar();assert(parseSetCookie('sid=abc; Path=/; Secure; HttpOnly; SameSite=Lax','https://app.example.com/login'),'cookie parse');jar.setCookie('sid=abc; Path=/; Secure; HttpOnly','https://app.example.com/login');assert(jar.getCookieHeader('https://app.example.com/dashboard')==='sid=abc','cookie matching');assert(jar.getCookieHeader('http://app.example.com/dashboard')==='','secure cookie sent over http');
  const ex=new SwithDOMException('cancelled','AbortError');assert(ex.name==='AbortError'&&ex.code===20,'DOMException compatibility');
}
