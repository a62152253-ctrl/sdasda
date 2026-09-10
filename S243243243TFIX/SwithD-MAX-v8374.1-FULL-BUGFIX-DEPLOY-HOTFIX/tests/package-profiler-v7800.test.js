import {DependencyResolver} from '../src/packages/resolver.js';
import {TraceTimeline} from '../src/profiling/timeline.js';
import {MemoryTracker} from '../src/profiling/memory.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'package-profiler-v7800',area:'package-manager-profiler-performance',version:'7800.0.0'};
export async function testPackageProfilerV7800(){
  const index={
    app:[{version:'1.0.0',dependencies:{shared:'^2.0.0',plugin:'*'}}],
    plugin:[{version:'2.0.0',dependencies:{shared:'^3.0.0'}},{version:'1.0.0',dependencies:{shared:'^2.0.0'}}],
    shared:[{version:'3.1.0',dependencies:{}},{version:'2.5.0',dependencies:{}}]
  };
  const resolved=new DependencyResolver(index).resolve({app:'1.0.0'});assert(resolved.ok,'backtracking resolver failed compatible graph');assert(resolved.packages.get('plugin').version==='1.0.0','resolver did not backtrack plugin');assert(resolved.packages.get('shared').version==='2.5.0','resolver chose incompatible shared');assert(resolved.stats.backtracks>=1,'resolver did not report backtrack');
  const conflict=new DependencyResolver(index).resolve({shared:'^2.0.0',plugin:'2.0.0'});assert(!conflict.ok&&conflict.diagnostics[0].code==='SWPKG409','resolver conflict not diagnosed');

  let now=0;const timeline=new TraceTimeline({clock:()=>now});const outer=timeline.start('request');now+=4;const inner=timeline.start('query');now+=3;timeline.end(inner);now+=2;timeline.end(outer);const report=timeline.report();assert(report.spans===2&&report.groups.find(x=>x.name==='request').totalMs===9,'timeline duration/grouping');
  const mem=new MemoryTracker({samples:10});for(let i=0;i<6;i++)mem.items.push({time:i,label:'x',rss:0,heapTotal:0,heapUsed:i*20000,external:0,arrayBuffers:0});assert(mem.possibleLeak({minSlope:10000}).possible,'memory trend leak signal');
}
