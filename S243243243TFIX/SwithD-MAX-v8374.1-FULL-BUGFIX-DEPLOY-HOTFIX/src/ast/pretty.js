import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ast/pretty.js',area:'ast',role:'pretty',version:'3200.0.0'});
const replacer=({omitIds=false,omitSpans=false}={})=>(key,value)=>omitIds&&key==='id'||omitSpans&&key==='span'?undefined:value;
export const prettyAst=(ast,options={})=>JSON.stringify(ast,replacer(options),options.indent??2);
export const astSummary=ast=>{let nodes=0,maxDepth=0;const kinds=new Map();const visit=(value,depth=0)=>{if(!value||typeof value!=='object')return;if(typeof value.kind==='string'){nodes++;maxDepth=Math.max(maxDepth,depth);kinds.set(value.kind,(kinds.get(value.kind)||0)+1)}for(const child of Array.isArray(value)?value:Object.values(value))visit(child,depth+1)};visit(ast);return {nodes,maxDepth,kinds:Object.fromEntries([...kinds].sort((a,b)=>b[1]-a[1]))}};
