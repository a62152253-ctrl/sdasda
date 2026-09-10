import {TestRunnerV2} from '../src/testing/v2/runner.js';
import {benchmark,checkBudget,compareBenchmarks} from '../src/profiling/benchmark.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'tooling-runtime-v7800',area:'tooling-performance',version:'7800.0.0'};
export async function testToolingRuntimeV7800(){
  const runner=new TestRunnerV2({concurrency:2,retries:1,timeoutMs:1000});let active=0,maxActive=0,flakyAttempts=0;
  runner.suite('runtime',({test})=>{
    test('parallel-a',async()=>{active++;maxActive=Math.max(maxActive,active);await new Promise(r=>setTimeout(r,15));active--});
    test('parallel-b',async()=>{active++;maxActive=Math.max(maxActive,active);await new Promise(r=>setTimeout(r,15));active--});
    test('flaky',async()=>{flakyAttempts++;if(flakyAttempts===1)throw new Error('first attempt')});
  },{concurrency:2});
  const result=await runner.run();assert(result.failed===0&&result.passed===3,'test runner concurrency/retry run should pass');assert(maxActive===2,'test runner should honor concurrency');
  const flaky=result.suites[0].tests.find(x=>x.name==='flaky');assert(flaky?.attempts===2,'flaky test should be retried once');
  assert(result.events.some(x=>x.type==='test:retry'),'structured retry event missing');

  const perf=await benchmark('tiny',async()=>{let n=0;for(let i=0;i<100;i++)n+=i;return n},{warmup:1,iterations:5});
  assert(perf.iterations===5&&perf.p95>=0&&checkBudget(perf,{p95:100}).ok,'benchmark/budget tooling failed');
  const cmp=compareBenchmarks({...perf,mean:10,p50:10,p95:10,p99:10},{...perf,mean:10.5,p50:10,p95:10,p99:10},{regression:.2});assert(cmp.ok,'benchmark comparison should tolerate small change');
}
