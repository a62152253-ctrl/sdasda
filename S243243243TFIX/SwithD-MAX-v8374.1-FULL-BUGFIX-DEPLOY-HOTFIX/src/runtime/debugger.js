import {registerModule} from '../core/module-registry.js';registerModule(import.meta.url,{id:'runtime/debugger.js',area:'runtime',role:'debugger',version:'4000.0.0'});
const now=()=>new Date().toISOString();
const scopeValues=scope=>{const out={};let cur=scope,depth=0;while(cur&&depth++<8){for(const [k,v] of cur.values||[])if(!(k in out)&&typeof v!=='function')out[k]=serial(v);cur=cur.parent}return out};
const serial=v=>{try{if(v==null||['string','number','boolean'].includes(typeof v))return v;if(Array.isArray(v))return v.slice(0,50).map(serial);if(typeof v==='object')return Object.fromEntries(Object.entries(v).slice(0,50).map(([k,x])=>[k,serial(x)]));return String(v)}catch{return '[unavailable]'}};
export class RuntimeDebugger{
 constructor(){this.breakpoints=new Map();this.stack=[];this.paused=null;this.waiter=null;this.mode='continue';this.targetDepth=null;this.history=[];this.watches=new Set()}
 key(bp){return `${bp.function||'*'}:${bp.op||'*'}:${bp.line||'*'}`}
 addBreakpoint(bp={}){const item={id:bp.id||cryptoId(),function:bp.function||null,op:bp.op||null,line:bp.line==null?null:Number(bp.line),condition:bp.condition||null,enabled:bp.enabled!==false,createdAt:now()};this.breakpoints.set(item.id,item);return item}
 removeBreakpoint(id){return this.breakpoints.delete(String(id))}
 listBreakpoints(){return [...this.breakpoints.values()]}
 addWatch(expr){const x=String(expr||'').trim();if(x)this.watches.add(x);return [...this.watches]}
 removeWatch(expr){this.watches.delete(String(expr));return [...this.watches]}
 enterFunction(name,args=[]){this.stack.push({name,args:args.map(serial),enteredAt:now()})}
 leaveFunction(){this.stack.pop()}
 matches(node,ctx){for(const bp of this.breakpoints.values()){if(!bp.enabled)continue;if(bp.function&&bp.function!==ctx.functionName)continue;if(bp.op&&bp.op!==node.op)continue;if(bp.line!=null&&Number(node.span?.start?.line||node.line||0)!==bp.line)continue;if(bp.condition&&!evalCondition(bp.condition,ctx.scope))continue;return bp}return null}
 async beforeNode(node,scope,ctx={}){const depth=this.stack.length,bp=this.matches(node,{...ctx,scope}),shouldStep=this.mode==='stepInto'||(this.mode==='stepOver'&&depth<=this.targetDepth)||(this.mode==='stepOut'&&depth<this.targetDepth);if(!bp&&!shouldStep)return;this.mode='continue';this.targetDepth=null;const vars=scopeValues(scope),watches={};for(const w of this.watches)watches[w]=vars[w]??'(not in scope)';this.paused={at:now(),reason:bp?'breakpoint':'step',breakpoint:bp||null,node:{op:node.op,name:node.name||node.command||null,span:node.span||null},callStack:[...this.stack].reverse(),variables:vars,watches};this.history.push(this.paused);if(this.history.length>200)this.history.shift();await new Promise(resolve=>{this.waiter=resolve});this.waiter=null;this.paused=null}
 resume(){this.mode='continue';this.waiter?.();return this.status()}
 stepInto(){this.mode='stepInto';this.waiter?.();return this.status()}
 stepOver(){this.mode='stepOver';this.targetDepth=this.stack.length;this.waiter?.();return this.status()}
 stepOut(){this.mode='stepOut';this.targetDepth=this.stack.length;this.waiter?.();return this.status()}
 status(){return {paused:Boolean(this.paused),state:this.paused,callStack:[...this.stack].reverse(),breakpoints:this.listBreakpoints(),watches:[...this.watches],history:this.history.slice(-50)}}
}
const cryptoId=()=>`bp_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;
function evalCondition(expr,scope){const text=String(expr||'').trim(),m=text.match(/^([A-Za-z_$][\w$]*)\s*(===|!==|==|!=|>=|<=|>|<)\s*(.+)$/);if(!m)return false;const left=scope?.get?.(m[1]),right=literal(m[3]);switch(m[2]){case'===':return left===right;case'!==':return left!==right;case'==':return left==right;case'!=':return left!=right;case'>':return left>right;case'<':return left<right;case'>=':return left>=right;case'<=':return left<=right;default:return false}}
function literal(v){const s=String(v).trim();if(s==='true')return true;if(s==='false')return false;if(s==='null')return null;if(/^[-+]?\d+(?:\.\d+)?$/.test(s))return Number(s);if(/^['"].*['"]$/.test(s))return s.slice(1,-1);return s}
