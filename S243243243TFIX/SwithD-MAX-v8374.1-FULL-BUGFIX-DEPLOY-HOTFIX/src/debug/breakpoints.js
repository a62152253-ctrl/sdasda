import {evaluateDebugExpression} from './expression-evaluator.js';
export class BreakpointStore {
  constructor(){this.items=new Map();this.next=1}
  add({file,line,column=1,condition=null,hitCondition=null,log=null,enabled=true}){const id=`bp${this.next++}`,bp={id,file,line,column,condition,hitCondition,log,enabled,hits:0,verified:false};this.items.set(id,bp);return bp}
  remove(id){return this.items.delete(id)}
  enable(id,value=true){const b=this.items.get(id);if(b)b.enabled=value;return b||null}
  match(file,line,column=1,context={}){const matches=[];for(const b of this.items.values()){
    if(!b.enabled||b.file!==file||b.line!==line||b.column>column)continue;
    b.hits++;
    if(!evaluateHitCondition(b.hitCondition,b.hits))continue;
    if(!evaluateCondition(b.condition,context))continue;
    matches.push({...b});
  }return matches}
  verify(id,sourceMap){const b=this.items.get(id);if(!b)return null;b.verified=Boolean(sourceMap?.has?.(b.file,b.line,b.column)||sourceMap?.lookup?.(b.file,b.line,b.column));return b}
  snapshot(){return [...this.items.values()].map(x=>({...x}))}
}
function evaluateCondition(expr,ctx){if(!expr)return true;try{return Boolean(evaluateDebugExpression(expr,ctx))}catch{return false}}
function evaluateHitCondition(expr,hits){if(!expr)return true;const text=String(expr).trim();if(/^\d+$/.test(text))return hits===Number(text);const m=/^(>=|<=|==|!=|>|<)\s*(\d+)$/.exec(text);if(!m)return false;const n=Number(m[2]);return ({'>=':hits>=n,'<=':hits<=n,'==':hits===n,'!=':hits!==n,'>':hits>n,'<':hits<n})[m[1]]}
