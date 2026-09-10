export class RecoveryPlanner {
 constructor(tokens){this.tokens=tokens||[]}
 lineBoundary(index){let i=index;while(i<this.tokens.length&&!['NEWLINE','}','EOF'].includes(this.tokens[i]?.type))i++;return i}
 blockBoundary(index){let depth=0;for(let i=index;i<this.tokens.length;i++){const t=this.tokens[i];if(t?.type==='{')depth++;else if(t?.type==='}'){if(depth===0)return i;depth--}else if(t?.type==='EOF')return i}return this.tokens.length-1}
 candidates(index,expected=[]){const current=this.tokens[index];const out=[];for(const token of expected)out.push({kind:'insert',token,index,cost:1});if(current?.type!=='EOF')out.push({kind:'delete',token:current?.type,index,cost:2});const line=this.lineBoundary(index);if(line>index)out.push({kind:'skip-line',from:index,to:line,cost:3+(line-index)/10});const block=this.blockBoundary(index);if(block>index)out.push({kind:'skip-block',from:index,to:block,cost:5+(block-index)/100});return out.sort((a,b)=>a.cost-b.cost)}
 best(index,expected=[]){return this.candidates(index,expected)[0]||null}
}
