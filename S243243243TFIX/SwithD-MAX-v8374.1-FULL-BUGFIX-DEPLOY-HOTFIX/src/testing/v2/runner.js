const serializeError=error=>({name:error?.name||'Error',message:error?.message||String(error),stack:error?.stack||'',code:error?.code||null});
const testError=(message,code,cause=null)=>Object.assign(new Error(message),{code,cause});

function runWithTimeout(fn,ms,externalSignal){
  const controller=new AbortController();
  const signal=externalSignal?AbortSignal.any([externalSignal,controller.signal]):controller.signal;
  return new Promise((resolve,reject)=>{
    if(signal.aborted)return reject(signal.reason||testError('Test run aborted','SWTEST_ABORT'));
    let settled=false;
    const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);externalSignal?.removeEventListener?.('abort',externalAbort);fn(value)};
    const timer=setTimeout(()=>{const error=testError(`Test timeout after ${ms}ms`,'SWTEST_TIMEOUT');controller.abort(error);finish(reject,error)},ms);
    const externalAbort=()=>{const error=externalSignal.reason||testError('Test run aborted','SWTEST_ABORT');controller.abort(error);finish(reject,error)};
    externalSignal?.addEventListener?.('abort',externalAbort,{once:true});
    Promise.resolve().then(()=>fn({signal,controller})).then(v=>finish(resolve,v),e=>finish(reject,e));
  });
}

async function runPool(items,limit,worker,{signal=null,bail=false}={}){
  let index=0,failed=false;
  const count=Math.max(1,Math.min(items.length||1,Number(limit)||1));
  const workers=Array.from({length:count},async()=>{
    while(true){
      if(signal?.aborted||bail&&failed)return;
      const i=index++;if(i>=items.length)return;
      let ok=false;try{ok=await worker(items[i],i)}catch{ok=false}
      if(!ok)failed=true;
    }
  });
  await Promise.all(workers);
}

async function runHookList(hooks,context,{phase,suite,test=null}={}){
  const failures=[];
  for(const fn of hooks||[]){
    try{await fn(context)}catch(error){failures.push({phase,suite,test,error:serializeError(error)})}
  }
  return failures;
}

export class TestRunnerV2 {
  constructor({timeoutMs=5000,concurrency=1,retries=0,bail=false}={}){
    this.timeoutMs=Math.max(1,Number(timeoutMs)||5000);
    this.concurrency=Math.max(1,Number(concurrency)||1);
    this.retries=Math.max(0,Number(retries)||0);
    this.bail=Boolean(bail);
    this.suites=[];
    this.events=[];
  }
  emit(type,data={}){this.events.push({seq:this.events.length+1,time:Date.now(),type,data});if(this.events.length>10000)this.events.shift()}
  suite(name,register,options={}){
    const suite={name:String(name),tests:[],beforeEach:[],afterEach:[],beforeAll:[],afterAll:[],options};
    const api={
      test:(name,fn,opts={})=>suite.tests.push({name:String(name),fn,opts}),
      beforeEach:fn=>suite.beforeEach.push(fn),afterEach:fn=>suite.afterEach.push(fn),
      beforeAll:fn=>suite.beforeAll.push(fn),afterAll:fn=>suite.afterAll.push(fn)
    };
    register(api);this.suites.push(suite);return suite;
  }
  async run({filter=null,signal=null,bail=this.bail}={}){
    const result={passed:0,failed:0,skipped:0,durationMs:0,suites:[],failures:[],hookFailures:[],events:this.events};
    const start=performance.now(),match=filter instanceof RegExp?x=>filter.test(x):filter?x=>String(x).includes(String(filter)):()=>true;
    this.emit('run:start',{suites:this.suites.length});
    for(const suite of this.suites){
      if(signal?.aborted)break;
      const sr={name:suite.name,tests:[],passed:0,failed:0,skipped:0,durationMs:0,hookFailures:[]};const suiteStart=performance.now();
      this.emit('suite:start',{suite:suite.name});
      const beforeAllFailures=await runHookList(suite.beforeAll,{signal,suite:suite.name},{phase:'beforeAll',suite:suite.name});
      if(beforeAllFailures.length){
        sr.hookFailures.push(...beforeAllFailures);result.hookFailures.push(...beforeAllFailures);this.emit('suite:hook-fail',{suite:suite.name,phase:'beforeAll',failures:beforeAllFailures});
      }
      const selected=suite.tests.filter(t=>{
        if(t.opts?.skip||!match(`${suite.name} ${t.name}`)){result.skipped++;sr.skipped++;return false}
        return true;
      });
      const only=selected.filter(t=>t.opts?.only),queue=only.length?only:selected;
      if(beforeAllFailures.length){
        for(const test of queue){const tr={name:test.name,ok:false,durationMs:0,attempts:0,error:beforeAllFailures[0].error,hook:'beforeAll'};sr.tests.push(tr);sr.failed++;result.failed++;result.failures.push({suite:suite.name,test:test.name,error:tr.error,attempts:0,hook:'beforeAll'})}
      } else await runPool(queue,suite.options.concurrency||this.concurrency,async test=>{
        const tr={name:test.name,ok:false,durationMs:0,attempts:0};const ts=performance.now();
        const maxAttempts=1+Math.max(0,Number(test.opts.retries??this.retries)||0);
        this.emit('test:start',{suite:suite.name,test:test.name});
        for(let attempt=1;attempt<=maxAttempts;attempt++){
          tr.attempts=attempt;let attemptError=null;
          const context={signal:null,attempt,suite:suite.name,test:test.name};
          const beforeFailures=await runHookList(suite.beforeEach,context,{phase:'beforeEach',suite:suite.name,test:test.name});
          if(beforeFailures.length){attemptError=Object.assign(new Error(beforeFailures[0].error.message),{...beforeFailures[0].error,code:beforeFailures[0].error.code||'SWTEST_BEFORE_EACH'});tr.hook='beforeEach';sr.hookFailures.push(...beforeFailures);result.hookFailures.push(...beforeFailures)}
          if(!attemptError){
            try{
              await runWithTimeout(async timeoutContext=>{context.signal=timeoutContext.signal;return test.fn(context)},test.opts.timeoutMs||this.timeoutMs,signal);
            }catch(error){attemptError=error}
          }
          const afterFailures=await runHookList(suite.afterEach,context,{phase:'afterEach',suite:suite.name,test:test.name});
          if(afterFailures.length){sr.hookFailures.push(...afterFailures);result.hookFailures.push(...afterFailures);if(!attemptError){attemptError=Object.assign(new Error(afterFailures[0].error.message),{...afterFailures[0].error,code:afterFailures[0].error.code||'SWTEST_AFTER_EACH'});tr.hook='afterEach'}}
          if(!attemptError){tr.ok=true;break}
          tr.error=serializeError(attemptError);
          if(attempt<maxAttempts)this.emit('test:retry',{suite:suite.name,test:test.name,attempt,error:tr.error});
        }
        tr.durationMs=performance.now()-ts;sr.tests.push(tr);
        if(tr.ok){result.passed++;sr.passed++;this.emit('test:pass',{suite:suite.name,test:test.name,durationMs:tr.durationMs,attempts:tr.attempts})}
        else{result.failed++;sr.failed++;result.failures.push({suite:suite.name,test:test.name,error:tr.error,attempts:tr.attempts,hook:tr.hook||null});this.emit('test:fail',{suite:suite.name,test:test.name,error:tr.error})}
        return tr.ok;
      },{signal,bail});
      const afterAllFailures=await runHookList(suite.afterAll,{signal,suite:suite.name},{phase:'afterAll',suite:suite.name});
      if(afterAllFailures.length){sr.hookFailures.push(...afterAllFailures);result.hookFailures.push(...afterAllFailures);result.failed+=afterAllFailures.length;sr.failed+=afterAllFailures.length;for(const failure of afterAllFailures)result.failures.push({suite:suite.name,test:'<afterAll>',error:failure.error,attempts:1,hook:'afterAll'});this.emit('suite:hook-fail',{suite:suite.name,phase:'afterAll',failures:afterAllFailures})}
      sr.tests.sort((a,b)=>a.name.localeCompare(b.name));sr.durationMs=performance.now()-suiteStart;result.suites.push(sr);
      this.emit('suite:end',{suite:suite.name,passed:sr.passed,failed:sr.failed,skipped:sr.skipped});
      if(bail&&sr.failed)break;
    }
    result.durationMs=performance.now()-start;result.ok=result.failed===0&&!signal?.aborted;this.emit('run:end',{passed:result.passed,failed:result.failed,skipped:result.skipped,durationMs:result.durationMs});
    return result;
  }
}
