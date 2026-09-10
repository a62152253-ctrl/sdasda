import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/ir.js',{area:'ide',capabilities:['diagnostics','v3200-contract']});
export function flatten(nodes,out=[]){for(const n of nodes||[]){out.push(n);flatten(n.body,out)}return out}
export function nodesOf(ir,op){return flatten(ir?.body||[]).filter(n=>n.op===op)}
export function symbols(ir){return flatten(ir?.body||[]).filter(n=>['app','page','database','model','table','function'].includes(n.op)).map(n=>({kind:n.op,name:n.name||n.route||'(anonymous)',route:n.route||null,node:n}))}
export function commands(ir,name=null){return flatten(ir?.body||[]).filter(n=>n.op==='command'&&(!name||n.command===name))}
export function pageName(p){return p?.head?.find((x,i)=>i>1&&!String(x).startsWith('"'))||String(p?.route||'').replace(/^\//,'')||'Home'}
export function outlineFromSource(source){const rows=[];String(source).split('\n').forEach((line,index)=>{const m=line.match(/^\s*(app|page|database|model|table|server\s+function|function|worker|queue|schedule|component|auth|mobile|desktop|web)\s+(?:"([^"]+)"\s+)?([A-Za-z0-9_.-]+)?/);if(m)rows.push({kind:m[1],name:m[3]||m[2]||m[1],line:index+1})});return rows}
