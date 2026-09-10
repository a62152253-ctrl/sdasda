import {registerModule} from '../core/module-registry.js';registerModule(import.meta.url,{id:'runtime/profiler.js',area:'runtime',role:'profiler',version:'4000.0.0'});
export class RuntimeProfiler{
 constructor({max=5000}={}){this.max=max;this.samples=[]}
 record(kind,name,durationMs,meta={}){this.samples.push({at:new Date().toISOString(),kind:String(kind),name:String(name),durationMs:+Number(durationMs||0).toFixed(3),...meta});if(this.samples.length>this.max)this.samples.splice(0,this.samples.length-this.max)}
 summary({limit=20}={}){const groups=new Map();for(const x of this.samples){const k=`${x.kind}:${x.name}`,g=groups.get(k)||{kind:x.kind,name:x.name,count:0,totalMs:0,maxMs:0,errors:0};g.count++;g.totalMs+=x.durationMs;g.maxMs=Math.max(g.maxMs,x.durationMs);if(x.error)g.errors++;groups.set(k,g)}return [...groups.values()].map(x=>({...x,totalMs:+x.totalMs.toFixed(2),avgMs:+(x.totalMs/x.count).toFixed(2)})).sort((a,b)=>b.totalMs-a.totalMs).slice(0,Number(limit)||20)}
 snapshot({limit=200}={}){return {samples:this.samples.slice(-Math.min(1000,Number(limit)||200)),slow:this.summary({limit:30}),totals:{samples:this.samples.length,totalMs:+this.samples.reduce((n,x)=>n+x.durationMs,0).toFixed(2)}}}
 clear(){this.samples=[];return {ok:true}}
}
