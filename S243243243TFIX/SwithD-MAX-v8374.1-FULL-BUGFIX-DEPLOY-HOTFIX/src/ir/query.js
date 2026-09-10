import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ir/query.js',area:'ir',role:'query',version:'3200.0.0',capabilities:['collect','find','walk','path']});
export function walkIR(ir,visitor,{includeAlternate=true}={}){const visit=(node,parent=null,path=[])=>{if(!node||typeof node!=='object')return;visitor(node,{parent,path});for(const [key,value] of Object.entries(node)){if(key==='span'||key==='index')continue;if(Array.isArray(value)&&(key==='body'||includeAlternate&&['alternate','catchBody'].includes(key)))value.forEach((x,i)=>visit(x,node,[...path,key,i]))}};if(Array.isArray(ir))ir.forEach((x,i)=>visit(x,null,[i]));else visit(ir);return ir}
export function collect(ir,op,out=[]){walkIR(ir,n=>{if(op==null||n.op===op)out.push(n)});return out}
export function findIR(ir,predicate){let found=null;walkIR(ir,n=>{if(found==null&&predicate(n))found=n});return found}
export function countIR(ir){let count=0;walkIR(ir,()=>count++);return count}
