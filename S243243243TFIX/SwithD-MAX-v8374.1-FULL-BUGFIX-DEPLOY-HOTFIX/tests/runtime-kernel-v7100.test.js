export const testMeta=Object.freeze({id:'runtime-kernel-v7100',area:'runtime+capabilities',version:'7100.0'});
import assert from 'node:assert/strict';
import {LocalQueue} from '../src/runtime/queue.js';
import {Scheduler} from '../src/runtime/scheduler.js';
import {MemoryCache} from '../src/runtime/cache.js';
import {EventBus} from '../src/runtime/event-bus.js';
import {FixedWindowRateLimiter} from '../src/runtime/rate-limiter.js';
import {IdempotencyStore} from '../src/runtime/idempotency.js';
import {RPCRegistry} from '../src/runtime/rpc.js';
import {RetryPolicy} from '../src/runtime/retry.js';
import {Bulkhead} from '../src/runtime/bulkhead.js';
import {CircuitBreaker} from '../src/runtime/circuit-breaker.js';
import {Money} from '../src/stdlib/money.js';
import {validateSchema} from '../src/capabilities/schema.js';
import {CapabilityRegistry} from '../src/capabilities/registry.js';
import {createCapabilityRuntime} from '../src/capabilities/runtime.js';
import {buildUnifiedProgramModel} from '../src/program/unified-model.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';
import {RuntimeOrchestrator} from '../src/runtime/orchestrator.js';
import {DevRuntime} from '../src/runtime/dev-runtime.js';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));

export async function testRuntimeKernelV7100(){
  // Queue cancellation must work even when no timeout was configured, and cancellation is not a failure/dead-letter.
  const q=new LocalQueue({concurrency:1});
  let started=false;
  const id=q.push(async()=>{started=true;await sleep(1000);return 1});
  while(!started)await sleep(1);
  assert.equal(q.cancel(id),true);
  assert.equal(q.cancel(id),false,'repeated active cancellation should be idempotent');
  await q.whenIdle();
  assert.equal(q.stats().cancelled,1);
  assert.equal(q.stats().failed,0);
  assert.equal(q.stats().deadLetters,0);
  const duplicate=new LocalQueue({concurrency:1});duplicate.pause();duplicate.push({id:'same',run:async()=>1});
  assert.throws(()=>duplicate.push({id:'same',run:async()=>2}),error=>error?.code==='SWITH_QUEUE_DUPLICATE');duplicate.clear();

  // Cache supports null as a real cached value and retagging never leaves stale tag membership.
  const cache=new MemoryCache();cache.set('nullable',null,0,{tags:['old']});
  assert.equal(cache.has('nullable'),true);let calls=0;assert.equal(await cache.getOrSet('nullable',async()=>{calls++;return 'wrong'}),null);assert.equal(calls,0);
  cache.set('nullable','new',0,{tags:['new']});assert.equal(cache.invalidate('old'),0);assert.equal(cache.get('nullable'),'new');assert.equal(cache.invalidate('new'),1);assert.equal(cache.has('nullable'),false);
  let resolveInflight;const pending=cache.getOrSet('late',()=>new Promise(r=>{resolveInflight=r}));await Promise.resolve();cache.clear();resolveInflight('value');await pending;assert.equal(cache.has('late'),false,'clear must not be undone by an older inflight fill');

  // Event subscriptions respect already-aborted signals, including wildcard listeners.
  const bus=new EventBus(),ac=new AbortController();ac.abort('done');let events=0;bus.onAny(()=>events++,{signal:ac.signal});await bus.emit('x',{});assert.equal(events,0);

  // Scheduler IDs are unique and overlapping interval runs are suppressed.
  const scheduler=new Scheduler();let running=0,maxRunning=0;const cancel=scheduler.every(5,async()=>{running++;maxRunning=Math.max(maxRunning,running);await sleep(20);running--},{id:'tick'});
  assert.throws(()=>scheduler.every(5,()=>{}, {id:'tick'}),error=>error?.code==='SWITH_SCHEDULER_DUPLICATE');await sleep(55);cancel();assert.equal(maxRunning,1);assert.ok(scheduler.snapshot().count===0);

  // Negative/zero costs cannot refund or bypass a rate limit.
  const limiter=new FixedWindowRateLimiter({limit:2,windowMs:1000});assert.throws(()=>limiter.check('u',-1),/positive/);assert.throws(()=>limiter.consume('u',0),/positive/);assert.equal(limiter.check('u').allowed,true);assert.equal(limiter.check('u').allowed,true);assert.equal(limiter.check('u').allowed,false);

  // RPC cancellation is enforced and middleware cannot invoke next() twice.
  const rpc=new RPCRegistry({defaultTimeoutMs:5000});rpc.register('slow',async()=>{await sleep(1000);return 1});const rpcAbort=new AbortController();setTimeout(()=>rpcAbort.abort('stop'),20);const rpcStarted=performance.now();await assert.rejects(()=>rpc.call('slow',[],{signal:rpcAbort.signal}),error=>error?.code==='SWITH_RPC_ABORTED');assert.ok(performance.now()-rpcStarted<500);
  const rpcNext=new RPCRegistry();rpcNext.use(async(_ctx,next)=>{await next();return next()});rpcNext.register('once',async()=>1);await assert.rejects(()=>rpcNext.call('once'),error=>error?.code==='SWITH_RPC_NEXT_MULTIPLE');

  // Retry aborts during backoff instead of sleeping through cancellation.
  const retryAbort=new AbortController(),retryPolicy=new RetryPolicy({attempts:3,baseDelayMs:1000,jitter:0});setTimeout(()=>retryAbort.abort('stop-retrying'),20);const retryStarted=performance.now();await assert.rejects(()=>retryPolicy.execute(async()=>{throw new Error('fail')},{signal:retryAbort.signal}),/abort|stop-retrying/i);assert.ok(performance.now()-retryStarted<500);

  // Bulkhead resize reserves slots before waking waiters, so it cannot oversubscribe concurrency.
  const bulk=new Bulkhead({concurrency:1,maxQueue:5}),releases=[];let bulkRunning=0,bulkMax=0;const bulkJob=()=>bulk.execute(()=>new Promise(resolve=>{bulkRunning++;bulkMax=Math.max(bulkMax,bulkRunning);releases.push(()=>{bulkRunning--;resolve()})}));const b1=bulkJob(),b2=bulkJob(),b3=bulkJob();while(bulk.stats().queued<2)await sleep(1);bulk.resize(2);await sleep(10);assert.equal(bulkMax,2);assert.equal(bulk.stats().queued,1);releases.shift()();await sleep(10);assert.ok(bulkMax<=2);while(releases.length)releases.shift()();await Promise.all([b1,b2,b3]);

  // Half-open circuit breaker allows only one probe at a time.
  let clock=0,releaseProbe;const breaker=new CircuitBreaker({failureThreshold:1,recoveryMs:10,successThreshold:1,clock:()=>clock});await assert.rejects(()=>breaker.execute(async()=>{throw new Error('down')}));clock=20;const probe=breaker.execute(()=>new Promise(r=>{releaseProbe=r}));await Promise.resolve();await assert.rejects(()=>breaker.execute(async()=>1),error=>error?.code==='SWITH_CIRCUIT_OPEN');releaseProbe('ok');assert.equal(await probe,'ok');assert.equal(breaker.snapshot().state,'closed');

  // Equivalent payloads fingerprint identically regardless of object key insertion order.
  const idem=new IdempotencyStore();assert.equal(idem.fingerprint({a:1,b:{x:2,y:3}}),idem.fingerprint({b:{y:3,x:2},a:1}));assert.doesNotThrow(()=>idem.fingerprint({n:12n}));

  // Schema validation is robust for JSON-hostile edge cases and strict IP/number handling.
  assert.equal(validateSchema({type:'number'},NaN).ok,false);assert.equal(validateSchema({type:'number'},Infinity).ok,false);
  assert.equal(validateSchema({type:'string',format:'ip'},'999.999.999.999').ok,false);assert.equal(validateSchema({type:'string',format:'ip'},'not:an:ip').ok,false);assert.equal(validateSchema({type:['string','null']},null).ok,true);
  assert.equal(validateSchema({type:'array',uniqueItems:true},[{x:1},{x:1}]).ok,false);assert.doesNotThrow(()=>validateSchema({type:'string',pattern:'['},'x'));
  assert.equal(validateSchema({type:'object',requiredKeys:['id'],properties:{id:{type:'string',required:true}}},{}).issues.length,1);

  // Registry descriptors are deeply immutable and shape resolution never silently picks one of multiple user abstractions.
  const registry=new CapabilityRegistry(),schema={type:'object',properties:{nested:{type:'object',properties:{x:{type:'string'}}}}};
  const d=registry.register({name:'one.create',namespace:'one',family:'backend',facet:'resource',resource:'thing',operation:'create',primitive:'entity.create',summary:'one',inputSchema:schema,outputSchema:{any:true}});
  schema.properties.nested.properties.x.type='number';assert.equal(d.inputSchema.properties.nested.properties.x.type,'string');assert.equal(Object.isFrozen(d.inputSchema.properties.nested.properties),true);
  registry.register({name:'two.create',namespace:'two',family:'backend',facet:'resource',resource:'thing',operation:'create',primitive:'entity.create',summary:'two',inputSchema:{type:'object'},outputSchema:{any:true}});
  assert.equal(registry.resolve({family:'backend',facet:'resource',resource:'thing',operation:'create'}),null);assert.equal(registry.resolveInfo({family:'backend',facet:'resource',resource:'thing',operation:'create'}).ambiguous,true);

  // External AbortSignal is enforced by the capability engine even if a custom handler ignores it.
  const rt=createCapabilityRuntime();const external=new AbortController();setTimeout(()=>external.abort('caller-cancelled'),20);
  const startedAt=performance.now();
  await assert.rejects(()=>rt.engine.executeDescriptor({name:'@test.external-abort',namespace:'test',family:'runtime',facet:'task',resource:'slow',operation:'wait',primitive:'custom.external',summary:'slow',inputSchema:{type:'object'},outputSchema:{any:true},permissions:[],requires:[],sideEffects:false,idempotent:true,risk:'low',timeoutMs:5000},{},{signal:external.signal,capabilityHandlers:{'custom.external':()=>sleep(1000)}}),error=>error?.code==='SWITH_CAPABILITY_ABORTED');
  assert.ok(performance.now()-startedAt<500,'external cancellation should not wait for capability timeout');

  // Language control-flow: return inside try is not an exception and execution budgets are per invocation.
  const source=`app Logic {
 server function choose() {
  try {
   return 7
  } catch (error) {
   return 9
  }
 }
}`;
  const compiled=new Compiler().compile(new SourceFile('try-return.swith',source),{cache:false});assert.equal(compiled.diagnostics.filter(x=>(x.level||'error')==='error').length,0);const interpreter=new SwithInterpreter(compiled.ir,{maxSteps:20});assert.equal(await interpreter.call('choose'),7);
  const tinyIr={body:[{op:'function',name:'tiny',params:[],body:[{op:'return',value:{kind:'Literal',value:1}}]}]};const tiny=new SwithInterpreter(tinyIr,{maxSteps:2});assert.equal(await tiny.call('tiny'),1);assert.equal(await tiny.call('tiny'),1);assert.deepEqual(await Promise.all([tiny.call('tiny'),tiny.call('tiny')]),[1,1]);

  // Program graph does not guess a target from the last arbitrary path segment.
  const ir={body:[
    {op:'function',name:'update',body:[]},
    {op:'function',name:'caller',body:[{op:'expression',value:{kind:'Call',callee:{kind:'Member',object:{kind:'Identifier',name:'Unknown'},property:'update'},args:[]}}]}
  ]};
  const graph=buildUnifiedProgramModel(ir),call=graph.relations.find(r=>r.type==='calls'&&r.toRef==='Unknown.update');assert.ok(call);assert.equal(call.to,null);assert.equal(call.meta?.resolution,'unresolved');

  // Runtime shutdown must not hang on a running background job, and logging must never crash execution on BigInt/circular values.
  const lifecycle=new RuntimeOrchestrator({body:[]},{interpreter:{run:async()=>null}}),lifecycleQueue=new LocalQueue({concurrency:1});
  lifecycle.workers.set('W',{queue:lifecycleQueue,jobs:new Map(),name:'W'});let lifecycleStarted=false;lifecycleQueue.push(async()=>{lifecycleStarted=true;await sleep(1000)});while(!lifecycleStarted)await sleep(1);const closeStarted=performance.now();await lifecycle.close();assert.ok(performance.now()-closeStarted<500,'runtime close should cancel active background work');
  const dev=Object.create(DevRuntime.prototype);dev.logs=[];const log=dev.logger(),circular={a:1};circular.self=circular;assert.doesNotThrow(()=>log.info({big:12n},circular,new Error('boom')));assert.match(dev.logs[0].message,/12n/);assert.match(dev.logs[0].message,/Circular/);

  // Money arithmetic stays exact beyond Number.MAX_SAFE_INTEGER and decimal rounding is deterministic.
  assert.equal(Money.from('1.005','USD',2).minor,101n);assert.equal(new Money(9007199254740993n,'USD',2).multiply(2).minor,18014398509481986n);assert.equal(Money.from('10.00').divide(4).minor,250n);
}
