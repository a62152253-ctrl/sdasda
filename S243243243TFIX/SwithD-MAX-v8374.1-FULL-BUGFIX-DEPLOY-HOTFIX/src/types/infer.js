import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'types/infer.js',area:'types',role:'infer',version:'8000.0.0',capabilities:['literal-inference','numeric-promotion','conditional-joins','array-elements','nullish-coalescing']});
import {T,type} from './type.js';
import {isNullable,stripNullable} from './null-safety.js';

const same=(a,b)=>a?.equals?.(b)||String(a)===String(b);
const numeric=t=>['int','number','float','decimal'].includes(t?.name);
const join=(a,b)=>{
  if(!a)return b||T.any;if(!b)return a;
  if(same(a,b))return a;
  if(a.name==='any'||b.name==='any')return T.any;
  if(numeric(a)&&numeric(b))return a.name==='int'&&b.name==='int'?T.int:T.number;
  if(a.name==='null')return b.withNullable?.(true)||type(b.name||'any',{nullable:true,args:b.args||[]});
  if(b.name==='null')return a.withNullable?.(true)||type(a.name||'any',{nullable:true,args:a.args||[]});
  return type('union',{args:[a,b]});
};
export function inferExpr(e,env=null){
  if(!e)return T.void;
  if(e.kind==='Literal'){
    if(typeof e.value==='string')return T.string;
    if(typeof e.value==='number')return Number.isInteger(e.value)?T.int:T.number;
    if(typeof e.value==='boolean')return T.bool;
    if(e.value===null)return T.null;
  }
  if(e.kind==='Identifier')return env?.get?.(e.name)||T.any;
  if(e.kind==='Conditional')return join(inferExpr(e.consequent,env),inferExpr(e.alternate,env));
  if(e.kind==='Binary'){
    if(['==','!=','===','!==','<','>','<=','>=','&&','||','and','or','in','notin'].includes(e.op))return T.bool;
    const l=inferExpr(e.left,env),r=inferExpr(e.right,env);
    if(e.op==='??')return isNullable(l)?join(stripNullable(l),r):l;
    if(e.op==='+'&&(l.name==='string'||r.name==='string'||l.name==='text'||r.name==='text'))return T.string;
    if(['<<','>>','&','|','^'].includes(e.op))return T.int;
    if(['+','-','*','/','%','**'].includes(e.op)){if(l.name==='int'&&r.name==='int'&&!['/','**'].includes(e.op))return T.int;return T.number}
  }
  if(e.kind==='Index')return T.any;
  if(e.kind==='Member')return T.any;
  if(e.kind==='Call')return T.any;
  if(e.kind==='Unary'){
    if(e.op==='!'||e.op==='not')return T.bool;
    if(e.op==='~')return T.int;
    return inferExpr(e.value,env);
  }
  if(e.kind==='Expr'){
    if(e.form==='array'){
      const items=e.items||[];let element=items.length?inferExpr(items[0],env):T.any;
      for(const item of items.slice(1))element=join(element,inferExpr(item,env));
      return type('array',{args:[element]});
    }
    if(e.form==='object')return T.record;
  }
  return T.any;
}
