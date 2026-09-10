import {satisfies,compareVersions} from './semver.js';

const cloneConstraints=source=>new Map([...source].map(([k,v])=>[k,v.map(x=>({...x}))]));
export class DependencyResolver {
  constructor(index={}){this.index=index;this.diagnostics=[];this.stats={steps:0,backtracks:0,candidates:0}}
  available(name){return [...(this.index[name]||[])].sort((a,b)=>compareVersions(b.version,a.version))}
  resolve(rootDependencies,{overrides={},maxSteps=50000}={}){
    this.diagnostics=[];this.stats={steps:0,backtracks:0,candidates:0};
    const constraints=new Map();for(const [name,range] of Object.entries(rootDependencies||{}))addConstraint(constraints,name,overrides[name]||range,'root');
    const seen=new Set();
    const search=(selected,requirements)=>{
      if(++this.stats.steps>maxSteps)return {ok:false,reason:'limit'};
      for(const [name,pkg] of [...selected])if(!fits(name,pkg.version,requirements,overrides))selected.delete(name);
      const unresolved=[...requirements.keys()].filter(name=>!selected.has(name));
      if(!unresolved.length)return {ok:true,selected,requirements};
      unresolved.sort((a,b)=>candidateCount(this,a,requirements,overrides)-candidateCount(this,b,requirements,overrides)||a.localeCompare(b));
      const name=unresolved[0],ranges=requirements.get(name)||[],candidates=this.available(name).filter(v=>fits(name,v.version,requirements,overrides));this.stats.candidates+=candidates.length;
      if(!candidates.length)return {ok:false,reason:'conflict',name,constraints:ranges};
      const signature=`${name}:${candidates.map(x=>x.version).join(',')}:${[...selected].map(([n,p])=>`${n}@${p.version}`).sort().join('|')}:${[...requirements].map(([n,rs])=>`${n}:${rs.map(x=>x.range).join('&')}`).sort().join('|')}`;
      if(seen.has(signature))return {ok:false,reason:'cycle'};seen.add(signature);
      let bestFailure=null;
      for(const candidate of candidates){
        const nextSelected=new Map(selected);nextSelected.set(name,candidate);const nextRequirements=cloneConstraints(requirements);
        for(const [dep,range] of Object.entries(candidate.dependencies||{}))addConstraint(nextRequirements,dep,overrides[dep]||range,`${name}@${candidate.version}`);
        const invalid=[...nextSelected].find(([n,p])=>!fits(n,p.version,nextRequirements,overrides));if(invalid){this.stats.backtracks++;continue}
        const result=search(nextSelected,nextRequirements);if(result.ok)return result;bestFailure=result;this.stats.backtracks++;
      }
      return bestFailure||{ok:false,reason:'conflict',name,constraints:ranges};
    };
    const result=search(new Map(),constraints);
    if(!result.ok){const name=result.name||'dependency graph',ranges=result.constraints||constraints.get(result.name)||[];this.diagnostics.push({code:result.reason==='limit'?'SWPKG429':'SWPKG409',level:'error',message:result.reason==='limit'?`Dependency resolution exceeded ${maxSteps} steps`:`No compatible resolution for ${name}${Array.isArray(ranges)&&ranges.length?` (${ranges.map(x=>x.range).join(', ')})`:''}`,constraints:ranges,stats:{...this.stats}});return {ok:false,packages:new Map(),diagnostics:this.diagnostics,constraints,stats:{...this.stats}}}
    return {ok:true,packages:result.selected,diagnostics:[],constraints:result.requirements,stats:{...this.stats}};
  }
}
function addConstraint(map,name,range,from){if(!map.has(name))map.set(name,[]);const rows=map.get(name);if(!rows.some(x=>x.range===range&&x.from===from))rows.push({range,from})}
function fits(name,version,constraints,overrides){const ranges=constraints.get(name)||[];return ranges.every(x=>satisfies(version,overrides[name]||x.range))}
function candidateCount(resolver,name,constraints,overrides){return resolver.available(name).filter(v=>fits(name,v.version,constraints,overrides)).length}
