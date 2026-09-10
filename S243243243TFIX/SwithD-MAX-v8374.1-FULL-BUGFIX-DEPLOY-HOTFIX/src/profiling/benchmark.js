const percentile=(xs,p)=>xs[Math.min(xs.length-1,Math.max(0,Math.ceil(xs.length*p)-1))]??0;
export async function benchmark(name,fn,{warmup=5,iterations=30,signal=null}={}){
  warmup=Math.max(0,Number(warmup)||0);iterations=Math.max(1,Number(iterations)||1);
  for(let i=0;i<warmup;i++){if(signal?.aborted)throw signal.reason;await fn(i,{warmup:true})}
  const samples=[];
  const started=performance.now();
  for(let i=0;i<iterations;i++){
    if(signal?.aborted)throw signal.reason;
    const a=performance.now();await fn(i,{warmup:false});samples.push(performance.now()-a);
  }
  const sorted=[...samples].sort((a,b)=>a-b),sum=samples.reduce((a,b)=>a+b,0);
  return Object.freeze({name:String(name),iterations,durationMs:performance.now()-started,min:sorted[0],max:sorted.at(-1),mean:sum/samples.length,p50:percentile(sorted,.5),p90:percentile(sorted,.9),p95:percentile(sorted,.95),p99:percentile(sorted,.99),samples:Object.freeze(samples)});
}
export function checkBudget(result,budget={}){const failures=[];for(const key of ['mean','p50','p90','p95','p99','max'])if(Number.isFinite(budget[key])&&result[key]>budget[key])failures.push({metric:key,actual:result[key],limit:budget[key],ratio:result[key]/budget[key]});return {ok:failures.length===0,failures}}
export function compareBenchmarks(base,current,{regression=0.15}={}){const metrics=['mean','p50','p95','p99'],changes={};let regressed=false;for(const key of metrics){const a=Number(base?.[key])||0,b=Number(current?.[key])||0,delta=a?((b-a)/a):0;changes[key]={base:a,current:b,delta};if(delta>regression)regressed=true}return {ok:!regressed,threshold:regression,changes}}
