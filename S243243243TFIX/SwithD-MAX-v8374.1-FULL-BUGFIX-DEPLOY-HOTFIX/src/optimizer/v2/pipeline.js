import {foldConstants} from './constant-fold.js';
import {removeDeadStatements} from './dead-code.js';
import {simplifyAlgebra,simplifyBranches,flattenBlocks} from './simplify.js';
import {propagateConstants} from './constant-propagation.js';

export class OptimizerV2 {
  constructor(){this.passes=[];this.stats=[]}
  use(name,fn){this.passes.push({name,fn});return this}
  run(program,{rounds=6,onPass=null}={}){
    let current=structuredClone(program);this.stats=[];
    for(let round=0;round<rounds;round++){
      let changes=0;
      for(const pass of this.passes){
        const start=performance.now(),result=pass.fn(current)||{};
        if(result.node)current=result.node;
        else if(result.body)current={...current,body:result.body};
        const n=Number(result.changes??0)+Number(result.removed??0);
        changes+=n;
        const stat={round,name:pass.name,changes:n,durationMs:Number((performance.now()-start).toFixed(3))};
        this.stats.push(stat);onPass?.(stat,current);
      }
      if(!changes)break;
    }
    return {program:current,stats:this.stats,totalChanges:this.stats.reduce((a,b)=>a+b.changes,0),rounds:Math.max(0,...this.stats.map(x=>x.round))+1};
  }
}
export const createDefaultOptimizerV2=()=>new OptimizerV2()
  .use('constant-propagation',propagateConstants)
  .use('constant-fold',foldConstants)
  .use('algebraic-simplification',simplifyAlgebra)
  .use('branch-simplification',simplifyBranches)
  .use('flatten-blocks',flattenBlocks)
  .use('dead-code',x=>{const r=removeDeadStatements(x.body);return {node:{...x,body:r.body},removed:r.removed}});
